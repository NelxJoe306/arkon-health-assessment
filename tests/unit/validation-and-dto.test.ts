import { describe, expect, it } from "vitest";
import { computeHealthAssessment } from "@/lib/domain/health-engine";
import {
  toFreeResultDto,
  toFullResultDto,
  type ResultDtoBuildContext,
} from "@/lib/domain/result-dto";
import {
  activitySafetyStepSchema,
  bodyMetricsInputSchema,
  normalizeBodyMetrics,
  parseAndNormalizeStepPayload,
  patchStepRequestSchema,
  payRequestSchema,
  profileStepSchema,
  validateCrossStepConsistency,
} from "@/lib/validation/schemas";

describe("validation schemas & strict injection defense", () => {
  describe("numeric & type injection defense", () => {
    it("rejects NaN, Infinity, -Infinity, string numbers, and negative values", () => {
      const badPayloads = [
        {
          unitSystem: "metric",
          age: Number.NaN,
          heightCm: 170,
          weightKg: 70,
          targetWeightKg: 65,
        },
        {
          unitSystem: "metric",
          age: 28,
          heightCm: Number.POSITIVE_INFINITY,
          weightKg: 70,
          targetWeightKg: 65,
        },
        {
          unitSystem: "metric",
          age: 28,
          heightCm: 170,
          weightKg: Number.NEGATIVE_INFINITY,
          targetWeightKg: 65,
        },
        {
          unitSystem: "metric",
          age: "28",
          heightCm: 170,
          weightKg: 70,
          targetWeightKg: 65,
        },
        {
          unitSystem: "metric",
          age: -5,
          heightCm: 170,
          weightKg: 70,
          targetWeightKg: 65,
        },
        {
          unitSystem: "metric",
          age: 28.5, // non-integer age
          heightCm: 170,
          weightKg: 70,
          targetWeightKg: 65,
        },
      ];

      for (const payload of badPayloads) {
        const res = bodyMetricsInputSchema.safeParse(payload);
        expect(res.success).toBe(false);
      }
    });

    it("rejects out-of-range age, height, weight, and targetWeight", () => {
      const outOfBounds = [
        { age: 15, heightCm: 170, weightKg: 70, targetWeightKg: 65 },
        { age: 91, heightCm: 170, weightKg: 70, targetWeightKg: 65 },
        { age: 30, heightCm: 119.9, weightKg: 70, targetWeightKg: 65 },
        { age: 30, heightCm: 230.1, weightKg: 70, targetWeightKg: 65 },
        { age: 30, heightCm: 170, weightKg: 29.9, targetWeightKg: 65 },
        { age: 30, heightCm: 170, weightKg: 250.1, targetWeightKg: 65 },
        { age: 30, heightCm: 170, weightKg: 70, targetWeightKg: 29.9 },
        { age: 30, heightCm: 170, weightKg: 70, targetWeightKg: 250.1 },
      ];

      for (const payload of outOfBounds) {
        const res = bodyMetricsInputSchema.safeParse({
          unitSystem: "metric",
          ...payload,
        });
        expect(res.success).toBe(false);
      }
    });

    it("rejects unknown extra fields and prototype pollution keys via .strict()", () => {
      expect(
        profileStepSchema.safeParse({
          gender: "male",
          goal: "lose_weight",
          isAdmin: true,
        }).success,
      ).toBe(false);

      expect(
        patchStepRequestSchema.safeParse({
          payload: { gender: "male", goal: "lose_weight" },
          paid: true,
        }).success,
      ).toBe(false);

      const protoInjectedProfile = JSON.parse(
        '{"gender":"male","goal":"lose_weight","__proto__":{"polluted":true}}',
      );
      expect(profileStepSchema.safeParse(protoInjectedProfile).success).toBe(
        false,
      );

      const protoInjectedMetrics = JSON.parse(
        '{"unitSystem":"metric","age":30,"heightCm":175,"weightKg":75,"targetWeightKg":70,"constructor":{"prototype":{"polluted":true}}}',
      );
      expect(
        bodyMetricsInputSchema.safeParse(protoInjectedMetrics).success,
      ).toBe(false);

      expect(
        activitySafetyStepSchema.safeParse({
          activityFrequency: "light_1_2",
          workoutEnvironment: "home",
          sensitivities: [],
          extraField: "nope",
        }).success,
      ).toBe(false);
    });
  });

  describe("imperial to metric normalization", () => {
    it("normalizes ft/in and lbs into rounded metric cm and kg", () => {
      const parsed = parseAndNormalizeStepPayload("body_metrics", {
        unitSystem: "imperial",
        age: 29,
        heightFeet: 5,
        heightInches: 9, // 69 in = 175.26 cm -> 175.3
        weightLbs: 176.4, // 80.01 kg -> 80.0
        targetWeightLbs: 154.3, // 69.99 kg -> 70.0
      });

      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data).toEqual({
          unitSystem: "imperial",
          age: 29,
          heightCm: 175.3,
          weightKg: 80,
          targetWeightKg: 70,
        });
      }
    });

    it("rejects imperial values whose converted metric equivalents exceed bounds", () => {
      // 3 ft 0 in = 91.44 cm < 120 cm
      const tooShort = bodyMetricsInputSchema.safeParse({
        unitSystem: "imperial",
        age: 25,
        heightFeet: 3,
        heightInches: 0,
        weightLbs: 120,
        targetWeightLbs: 115,
      });
      expect(tooShort.success).toBe(false);
    });

    it("defaults unitSystem to metric when omitted", () => {
      const parsed = bodyMetricsInputSchema.safeParse({
        age: 30,
        heightCm: 175,
        weightKg: 78,
        targetWeightKg: 72,
      });
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(normalizeBodyMetrics(parsed.data).unitSystem).toBe("metric");
      }
    });
  });

  describe("cross-step goal vs targetWeight validation", () => {
    it("rejects lose_weight when targetWeightKg >= weightKg", () => {
      const eq = validateCrossStepConsistency(
        { gender: "male", goal: "lose_weight" },
        {
          unitSystem: "metric",
          age: 30,
          heightCm: 175,
          weightKg: 75,
          targetWeightKg: 75,
        },
      );
      expect(eq.valid).toBe(false);
      expect(eq.code).toBe("INVALID_TARGET_WEIGHT_FOR_GOAL");

      const higher = validateCrossStepConsistency(
        { gender: "male", goal: "lose_weight" },
        {
          unitSystem: "metric",
          age: 30,
          heightCm: 175,
          weightKg: 75,
          targetWeightKg: 80,
        },
      );
      expect(higher.valid).toBe(false);
    });

    it("rejects gain_muscle when targetWeightKg < weightKg", () => {
      const res = validateCrossStepConsistency(
        { gender: "female", goal: "gain_muscle" },
        {
          unitSystem: "metric",
          age: 26,
          heightCm: 165,
          weightKg: 58,
          targetWeightKg: 54,
        },
      );
      expect(res.valid).toBe(false);
      expect(res.code).toBe("INVALID_TARGET_WEIGHT_FOR_GOAL");
    });

    it("rejects maintain when |targetWeightKg - weightKg| > 2", () => {
      const res = validateCrossStepConsistency(
        { gender: "non_binary", goal: "maintain" },
        {
          unitSystem: "metric",
          age: 30,
          heightCm: 170,
          weightKg: 68,
          targetWeightKg: 65,
        },
      );
      expect(res.valid).toBe(false);
    });
  });

  describe("payRequestSchema validation", () => {
    const validSessionId = "11111111-1111-4111-8111-111111111111";

    it("accepts wechat, alipay, and credit_card and defaults properly", () => {
      for (const method of ["wechat", "alipay", "credit_card"] as const) {
        const parsed = payRequestSchema.safeParse({
          sessionId: validSessionId,
          paymentMethod: method,
          planCode: "monthly_4w",
        });
        expect(parsed.success).toBe(true);
      }

      const defaulted = payRequestSchema.parse({ sessionId: validSessionId });
      expect(defaulted.paymentMethod).toBe("credit_card");
      expect(defaulted.planCode).toBe("monthly_4w");
    });

    it("rejects invalid paymentMethod, planCode, sessionId, and unknown fields", () => {
      expect(
        payRequestSchema.safeParse({
          sessionId: validSessionId,
          paymentMethod: "crypto",
        }).success,
      ).toBe(false);

      expect(
        payRequestSchema.safeParse({
          sessionId: validSessionId,
          planCode: "lifetime_free",
        }).success,
      ).toBe(false);

      expect(
        payRequestSchema.safeParse({
          sessionId: "not-a-uuid",
        }).success,
      ).toBe(false);

      expect(
        payRequestSchema.safeParse({
          sessionId: validSessionId,
          amountCents: 0,
        }).success,
      ).toBe(false);
    });
  });
});

describe("Result DTO strict whitelist isolation", () => {
  const input = {
    gender: "female" as const,
    goal: "lose_weight" as const,
    age: 29,
    heightCm: 165,
    weightKg: 66,
    targetWeightKg: 58,
    activityFrequency: "light_1_2" as const,
    workoutEnvironment: "home" as const,
    sensitivities: ["knee" as const],
  };

  const computation = computeHealthAssessment(
    input,
    new Date("2026-05-01T00:00:00.000Z"),
  );

  const ctx: ResultDtoBuildContext = {
    sessionId: "22222222-2222-4222-8222-222222222222",
    assessmentId: "22222222-2222-4222-8222-333333333332",
    computedAt: new Date("2026-05-01T00:00:00.000Z"),
    isStale: false,
    goal: input.goal,
    workoutEnvironment: input.workoutEnvironment,
    sensitivities: input.sensitivities,
    computation,
  };

  it("physically excludes all protected paid keys from FreeResultDto", () => {
    const freeDto = toFreeResultDto(ctx) as unknown as Record<string, unknown>;

    expect(freeDto.tier).toBe("FREE");
    expect(freeDto.locked).toBe(true);

    const protectedKeys = [
      "recommendedKcal",
      "tdeeKcal",
      "dailyDeltaKcal",
      "macros",
      "targetDate",
      "estimatedWeeks",
      "forecastCurve",
      "exercisePlan",
      "nutrition",
      "timeline",
      "subscription",
    ];

    const summaryObj = freeDto.summary as Record<string, unknown>;
    for (const key of protectedKeys) {
      expect(key in freeDto).toBe(false);
      expect(key in summaryObj).toBe(false);
    }

    // Ensure raw computation values (like forecastCurve array or exercisePlan days) are not leaked
    expect(freeDto).not.toHaveProperty("nutrition");
    expect(freeDto).not.toHaveProperty("timeline");
    expect(freeDto).not.toHaveProperty("exercisePlan");
  });

  it("includes full nutrition, timeline, forecastCurve, and exercisePlan in FullResultDto", () => {
    const fullDto = toFullResultDto(ctx, {
      id: "11111111-1111-4111-8111-333333333331",
      planCode: "monthly_4w",
      status: "ACTIVE",
      startedAt: "2026-05-01T00:00:00.000Z",
      expiresAt: "2026-05-29T00:00:00.000Z",
    });

    expect(fullDto.tier).toBe("PAID");
    expect(fullDto.locked).toBe(false);
    expect(fullDto.nutrition.recommendedKcal).toBe(computation.recommendedKcal);
    expect(fullDto.nutrition.tdeeKcal).toBe(computation.tdeeKcal);
    expect(fullDto.nutrition.macros).toEqual(computation.macros);
    expect(fullDto.timeline.estimatedWeeks).toBe(computation.estimatedWeeks);
    expect(fullDto.timeline.forecastCurve.length).toBeGreaterThan(0);
    expect(fullDto.exercisePlan.days).toHaveLength(7);
  });
});
