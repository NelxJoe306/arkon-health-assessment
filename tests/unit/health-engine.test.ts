import { describe, expect, it } from "vitest";
import {
  ALGORITHM_VERSION,
  classifyBmi,
  computeHealthAssessment,
  computeInputHash,
  type CanonicalAssessmentInput,
} from "@/lib/domain/health-engine";

const FIXED_DATE = new Date("2026-05-01T00:00:00.000Z");

function makeInput(
  overrides: Partial<CanonicalAssessmentInput> = {},
): CanonicalAssessmentInput {
  return {
    gender: "male",
    goal: "lose_weight",
    age: 30,
    heightCm: 175,
    weightKg: 80,
    targetWeightKg: 72,
    activityFrequency: "moderate_3_4",
    workoutEnvironment: "gym",
    sensitivities: [],
    ...overrides,
  };
}

describe("health-engine", () => {
  describe("BMI classification boundaries", () => {
    it("classifies underweight, normal, overweight, and obese accurately at boundaries", () => {
      expect(classifyBmi(18.4)).toBe("underweight");
      expect(classifyBmi(18.5)).toBe("normal");
      expect(classifyBmi(24.9)).toBe("normal");
      expect(classifyBmi(25.0)).toBe("overweight");
      expect(classifyBmi(29.9)).toBe("overweight");
      expect(classifyBmi(30.0)).toBe("obese");
    });

    it("marks CAUTION (never BLOCKED_MEDICAL) when current BMI < 18.5 or >= 35", () => {
      const underweight = computeHealthAssessment(
        makeInput({
          gender: "female",
          goal: "gain_muscle",
          heightCm: 170,
          weightKg: 50, // BMI 17.3
          targetWeightKg: 56,
        }),
        FIXED_DATE,
      );
      expect(underweight.bmi).toBe(17.3);
      expect(underweight.bmiCategory).toBe("underweight");
      expect(underweight.safetyStatus).toBe("CAUTION");
      expect(underweight.safetyNotes.length).toBeGreaterThan(0);

      const highBmi = computeHealthAssessment(
        makeInput({
          heightCm: 170,
          weightKg: 105, // BMI 36.3
          targetWeightKg: 85,
        }),
        FIXED_DATE,
      );
      expect(highBmi.bmi).toBe(36.3);
      expect(highBmi.bmiCategory).toBe("obese");
      expect(highBmi.safetyStatus).toBe("CAUTION");
      expect(highBmi.safetyNotes.length).toBeGreaterThan(0);
    });
  });

  describe("Mifflin-St Jeor BMR across all three genders", () => {
    it("applies +5 for male, -161 for female, and -78 for non_binary", () => {
      // Base: 10*70 + 6.25*170 - 5*30 = 700 + 1062.5 - 150 = 1612.5
      const base = {
        age: 30,
        heightCm: 170,
        weightKg: 70,
        targetWeightKg: 70,
        goal: "maintain" as const,
        activityFrequency: "sedentary" as const,
      };

      const male = computeHealthAssessment(
        makeInput({ ...base, gender: "male" }),
        FIXED_DATE,
      );
      const female = computeHealthAssessment(
        makeInput({ ...base, gender: "female" }),
        FIXED_DATE,
      );
      const nonBinary = computeHealthAssessment(
        makeInput({ ...base, gender: "non_binary" }),
        FIXED_DATE,
      );

      expect(male.bmrKcal).toBe(Math.round(1612.5 + 5)); // 1618
      expect(female.bmrKcal).toBe(Math.round(1612.5 - 161)); // 1452
      expect(nonBinary.bmrKcal).toBe(Math.round(1612.5 - 78)); // 1535
      expect(male.bmrKcal).toBeGreaterThan(nonBinary.bmrKcal);
      expect(nonBinary.bmrKcal).toBeGreaterThan(female.bmrKcal);
    });
  });

  describe("Calorie safety floors & weekly rate caps", () => {
    it("clamps recommendedKcal to gender-specific floor (1200/1350/1500) and flags CAUTION", () => {
      const smallFemale = computeHealthAssessment(
        makeInput({
          gender: "female",
          goal: "lose_weight",
          age: 55,
          heightCm: 152,
          weightKg: 54,
          targetWeightKg: 46,
          activityFrequency: "sedentary",
        }),
        FIXED_DATE,
      );
      expect(smallFemale.calorieFloorKcal).toBe(1200);
      expect(smallFemale.recommendedKcal).toBeGreaterThanOrEqual(1200);
      expect(smallFemale.safetyStatus).toBe("CAUTION");

      const smallMale = computeHealthAssessment(
        makeInput({
          gender: "male",
          goal: "lose_weight",
          age: 65,
          heightCm: 162,
          weightKg: 62,
          targetWeightKg: 54,
          activityFrequency: "sedentary",
        }),
        FIXED_DATE,
      );
      expect(smallMale.calorieFloorKcal).toBe(1500);
      expect(smallMale.recommendedKcal).toBeGreaterThanOrEqual(1500);
      expect(smallMale.safetyStatus).toBe("CAUTION");

      const smallNonBinary = computeHealthAssessment(
        makeInput({
          gender: "non_binary",
          goal: "lose_weight",
          age: 60,
          heightCm: 158,
          weightKg: 58,
          targetWeightKg: 50,
          activityFrequency: "sedentary",
        }),
        FIXED_DATE,
      );
      expect(smallNonBinary.calorieFloorKcal).toBe(1350);
      expect(smallNonBinary.recommendedKcal).toBeGreaterThanOrEqual(1350);
      expect(smallNonBinary.safetyStatus).toBe("CAUTION");
    });

    it("caps weekly weight loss at <= 0.75 kg/week and gain at <= 0.40 kg/week", () => {
      const aggressiveLoss = computeHealthAssessment(
        makeInput({
          gender: "male",
          goal: "lose_weight",
          age: 25,
          heightCm: 185,
          weightKg: 120,
          targetWeightKg: 75,
          activityFrequency: "active_5_plus",
        }),
        FIXED_DATE,
      );
      expect(aggressiveLoss.weeklyRateKg).toBeLessThanOrEqual(0.75);
      expect(aggressiveLoss.weeklyRateKg).toBeGreaterThan(0);

      const aggressiveGain = computeHealthAssessment(
        makeInput({
          gender: "male",
          goal: "gain_muscle",
          age: 24,
          heightCm: 180,
          weightKg: 65,
          targetWeightKg: 85,
          activityFrequency: "moderate_3_4",
        }),
        FIXED_DATE,
      );
      expect(aggressiveGain.weeklyRateKg).toBeLessThanOrEqual(0.4);
      expect(aggressiveGain.weeklyRateKg).toBeGreaterThan(0);
    });
  });

  describe("Target BMI < 18.5 clamping", () => {
    it("flags CAUTION and clamps effectiveTargetWeightKg to BMI >= 18.5 for lose_weight", () => {
      const res = computeHealthAssessment(
        makeInput({
          gender: "female",
          goal: "lose_weight",
          age: 26,
          heightCm: 170,
          weightKg: 60, // BMI 20.8
          targetWeightKg: 48, // BMI 16.6 < 18.5
          activityFrequency: "moderate_3_4",
        }),
        FIXED_DATE,
      );

      expect(res.safetyStatus).toBe("CAUTION");
      expect(res.targetBmi).toBeLessThan(18.5);
      // minHealthyWeightKg = ceil(18.5 * 1.7^2 * 10) / 10 = ceil(534.65)/10 = 53.5
      expect(res.effectiveTargetWeightKg).toBe(53.5);
      expect(res.effectiveTargetWeightKg).toBeGreaterThan(res.targetWeightKg);
      expect(res.safetyNotes.some((n) => n.includes("18.5"))).toBe(true);
    });
  });

  describe("Joint-friendly weekly exercise plan", () => {
    it("replaces high-impact exercises for knee, lower_back, and shoulder_neck sensitivities", () => {
      const res = computeHealthAssessment(
        makeInput({
          workoutEnvironment: "home",
          sensitivities: ["knee", "lower_back", "shoulder_neck"],
        }),
        FIXED_DATE,
      );

      expect(res.exercisePlan.jointProtectionActive).toBe(true);
      expect(res.exercisePlan.adaptedFor).toEqual([
        "knee",
        "lower_back",
        "shoulder_neck",
      ]);
      expect(res.exercisePlan.days).toHaveLength(7);

      const allExercises = res.exercisePlan.days.flatMap((d) => d.exercises);
      const replaced = allExercises.filter((e) => e.replacedFrom);
      expect(replaced.length).toBeGreaterThanOrEqual(4);
      expect(
        allExercises.some((e) => e.jointFriendlyNote?.includes("膝关节保护")),
      ).toBe(true);
      expect(
        allExercises.some((e) => e.jointFriendlyNote?.includes("腰背保护")),
      ).toBe(true);
      expect(
        allExercises.some((e) => e.jointFriendlyNote?.includes("肩颈保护")),
      ).toBe(true);
    });

    it("keeps jointProtectionActive false when no sensitivities are selected", () => {
      const res = computeHealthAssessment(
        makeInput({ sensitivities: [] }),
        FIXED_DATE,
      );
      expect(res.exercisePlan.jointProtectionActive).toBe(false);
      expect(res.exercisePlan.adaptedFor).toEqual([]);
      expect(res.exercisePlan.days).toHaveLength(7);
    });
  });

  describe("Forecast curve convergence & determinism", () => {
    it("produces a monotonically decreasing curve converging to effectiveTargetWeightKg for lose_weight", () => {
      const res = computeHealthAssessment(
        makeInput({
          goal: "lose_weight",
          weightKg: 82,
          targetWeightKg: 74,
        }),
        FIXED_DATE,
      );

      expect(res.algorithmVersion).toBe(ALGORITHM_VERSION);
      expect(res.estimatedWeeks).toBeGreaterThan(0);
      expect(res.forecastCurve[0]).toEqual({
        week: 0,
        date: "2026-05-01",
        projectedWeightKg: 82,
      });

      for (let i = 1; i < res.forecastCurve.length; i++) {
        expect(res.forecastCurve[i].projectedWeightKg).toBeLessThanOrEqual(
          res.forecastCurve[i - 1].projectedWeightKg,
        );
      }

      const last = res.forecastCurve[res.forecastCurve.length - 1];
      expect(last.projectedWeightKg).toBe(res.effectiveTargetWeightKg);
      expect(last.date).toBe(res.targetDate);
    });

    it("produces a monotonically increasing curve for gain_muscle and flat curve for maintain", () => {
      const gain = computeHealthAssessment(
        makeInput({
          goal: "gain_muscle",
          weightKg: 65,
          targetWeightKg: 70,
        }),
        FIXED_DATE,
      );
      for (let i = 1; i < gain.forecastCurve.length; i++) {
        expect(gain.forecastCurve[i].projectedWeightKg).toBeGreaterThanOrEqual(
          gain.forecastCurve[i - 1].projectedWeightKg,
        );
      }
      expect(
        gain.forecastCurve[gain.forecastCurve.length - 1].projectedWeightKg,
      ).toBe(70);

      const maintain = computeHealthAssessment(
        makeInput({
          goal: "maintain",
          weightKg: 70,
          targetWeightKg: 70,
        }),
        FIXED_DATE,
      );
      expect(maintain.estimatedWeeks).toBe(0);
      expect(maintain.forecastCurve).toHaveLength(5); // week 0..4
      expect(
        maintain.forecastCurve.every((p) => p.projectedWeightKg === 70),
      ).toBe(true);
    });

    it("computes identical inputHash regardless of sensitivities ordering or duplicates", () => {
      const h1 = computeInputHash(
        makeInput({ sensitivities: ["shoulder_neck", "knee", "knee"] }),
      );
      const h2 = computeInputHash(
        makeInput({ sensitivities: ["knee", "shoulder_neck"] }),
      );
      expect(h1).toBe(h2);
      expect(h1).toMatch(/^[a-f0-9]{64}$/);
    });

    it("handles extreme valid boundaries (age 16/90, height 120/230, weight 30/250) without NaN", () => {
      const minEdge = computeHealthAssessment(
        makeInput({
          gender: "female",
          goal: "maintain",
          age: 16,
          heightCm: 120,
          weightKg: 30,
          targetWeightKg: 30,
          activityFrequency: "sedentary",
        }),
        FIXED_DATE,
      );
      const maxEdge = computeHealthAssessment(
        makeInput({
          gender: "male",
          goal: "lose_weight",
          age: 90,
          heightCm: 230,
          weightKg: 250,
          targetWeightKg: 120,
          activityFrequency: "active_5_plus",
        }),
        FIXED_DATE,
      );

      for (const res of [minEdge, maxEdge]) {
        expect(Number.isFinite(res.bmi)).toBe(true);
        expect(Number.isFinite(res.bmrKcal)).toBe(true);
        expect(Number.isFinite(res.tdeeKcal)).toBe(true);
        expect(Number.isFinite(res.recommendedKcal)).toBe(true);
        expect(res.macros.proteinG).toBeGreaterThanOrEqual(0);
        expect(res.macros.carbsG).toBeGreaterThanOrEqual(0);
        expect(res.macros.fatG).toBeGreaterThanOrEqual(0);
        expect(["NORMAL", "CAUTION"]).toContain(res.safetyStatus);
      }
    });
  });
});
