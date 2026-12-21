import { z } from "zod";

export const STEP_KEYS = [
  "profile",
  "body_metrics",
  "activity_safety",
  "confirm",
] as const;
export type StepKey = (typeof STEP_KEYS)[number];

export const REQUIRED_CORE_STEPS = [
  "profile",
  "body_metrics",
  "activity_safety",
] as const;
export type CoreStepKey = (typeof REQUIRED_CORE_STEPS)[number];

export const GENDERS = ["male", "female", "non_binary"] as const;
export type Gender = (typeof GENDERS)[number];

export const GOALS = ["lose_weight", "maintain", "gain_muscle"] as const;
export type Goal = (typeof GOALS)[number];

export const UNIT_SYSTEMS = ["metric", "imperial"] as const;
export type UnitSystem = (typeof UNIT_SYSTEMS)[number];

export const ACTIVITY_FREQUENCIES = [
  "sedentary",
  "light_1_2",
  "moderate_3_4",
  "active_5_plus",
] as const;
export type ActivityFrequency = (typeof ACTIVITY_FREQUENCIES)[number];

export const WORKOUT_ENVIRONMENTS = ["home", "gym", "outdoor"] as const;
export type WorkoutEnvironment = (typeof WORKOUT_ENVIRONMENTS)[number];

export const SENSITIVITIES = ["knee", "lower_back", "shoulder_neck"] as const;
export type Sensitivity = (typeof SENSITIVITIES)[number];

export const PLAN_CODES = [
  "trial_1w",
  "monthly_4w",
  "quarterly_12w",
] as const;
export type PlanCode = (typeof PLAN_CODES)[number];

export const PAYMENT_METHODS = ["wechat", "alipay", "credit_card"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const uuidSchema = z.string().uuid();
export const stepKeySchema = z.enum(STEP_KEYS);

const finiteNumber = z.number().finite();

export const profileStepSchema = z
  .object({
    gender: z.enum(GENDERS),
    goal: z.enum(GOALS),
  })
  .strict();

export type ProfileStepPayload = z.infer<typeof profileStepSchema>;

const metricBodyMetricsSchema = z
  .object({
    unitSystem: z.literal("metric"),
    age: finiteNumber.int().min(16).max(90),
    heightCm: finiteNumber.min(120).max(230),
    weightKg: finiteNumber.min(30).max(250),
    targetWeightKg: finiteNumber.min(30).max(250),
  })
  .strict();

const imperialBodyMetricsSchema = z
  .object({
    unitSystem: z.literal("imperial"),
    age: finiteNumber.int().min(16).max(90),
    heightFeet: finiteNumber.int().min(3).max(7),
    heightInches: finiteNumber.min(0).max(11.99),
    weightLbs: finiteNumber.min(66).max(551.2),
    targetWeightLbs: finiteNumber.min(66).max(551.2),
  })
  .strict();

const bodyMetricsUnionSchema = z
  .discriminatedUnion("unitSystem", [
    metricBodyMetricsSchema,
    imperialBodyMetricsSchema,
  ])
  .superRefine((data, ctx) => {
    if (data.unitSystem !== "imperial") return;
    const heightCm = (data.heightFeet * 12 + data.heightInches) * 2.54;
    const weightKg = data.weightLbs * 0.45359237;
    const targetWeightKg = data.targetWeightLbs * 0.45359237;

    if (heightCm < 120 || heightCm > 230) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["heightFeet"],
        message: "Converted height must be between 120 cm and 230 cm",
      });
    }
    if (weightKg < 30 || weightKg > 250) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["weightLbs"],
        message: "Converted weight must be between 30 kg and 250 kg",
      });
    }
    if (targetWeightKg < 30 || targetWeightKg > 250) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetWeightLbs"],
        message: "Converted target weight must be between 30 kg and 250 kg",
      });
    }
  });

export const bodyMetricsInputSchema = z.preprocess((raw) => {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>;
    if (obj.unitSystem === undefined) {
      return { ...obj, unitSystem: "metric" };
    }
  }
  return raw;
}, bodyMetricsUnionSchema);

export type BodyMetricsInput = z.infer<typeof bodyMetricsInputSchema>;

export interface NormalizedBodyMetrics {
  unitSystem: UnitSystem;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function normalizeBodyMetrics(
  input: BodyMetricsInput,
): NormalizedBodyMetrics {
  if (input.unitSystem === "metric") {
    return {
      unitSystem: "metric",
      age: input.age,
      heightCm: round1(input.heightCm),
      weightKg: round1(input.weightKg),
      targetWeightKg: round1(input.targetWeightKg),
    };
  }

  return {
    unitSystem: "imperial",
    age: input.age,
    heightCm: round1((input.heightFeet * 12 + input.heightInches) * 2.54),
    weightKg: round1(input.weightLbs * 0.45359237),
    targetWeightKg: round1(input.targetWeightLbs * 0.45359237),
  };
}

export const storedBodyMetricsSchema = z
  .object({
    unitSystem: z.enum(UNIT_SYSTEMS),
    age: finiteNumber.int().min(16).max(90),
    heightCm: finiteNumber.min(120).max(230),
    weightKg: finiteNumber.min(30).max(250),
    targetWeightKg: finiteNumber.min(30).max(250),
  })
  .strict();

export const activitySafetyStepSchema = z
  .object({
    activityFrequency: z.enum(ACTIVITY_FREQUENCIES),
    workoutEnvironment: z.enum(WORKOUT_ENVIRONMENTS),
    sensitivities: z
      .array(z.enum(SENSITIVITIES))
      .max(3)
      .default([])
      .transform((arr) => Array.from(new Set(arr)).sort() as Sensitivity[]),
  })
  .strict();

export type ActivitySafetyStepPayload = z.infer<
  typeof activitySafetyStepSchema
>;

export const confirmStepSchema = z
  .object({
    email: z
      .union([z.string().trim().email().max(255), z.literal("")])
      .optional()
      .transform((val) => (val === "" ? undefined : val)),
    acceptedTerms: z.boolean().optional(),
  })
  .strict();

export type ConfirmStepPayload = z.infer<typeof confirmStepSchema>;

export const patchStepRequestSchema = z
  .object({
    payload: z.unknown(),
    expectedVersion: finiteNumber.int().min(0).optional(),
    clientSeq: finiteNumber.int().min(0).optional(),
  })
  .strict();

export type PatchStepRequest = z.infer<typeof patchStepRequestSchema>;

export function parseAndNormalizeStepPayload(
  stepKey: StepKey,
  rawPayload: unknown,
):
  | { success: true; data: Record<string, unknown> }
  | { success: false; error: z.ZodError } {
  switch (stepKey) {
    case "profile": {
      const parsed = profileStepSchema.safeParse(rawPayload);
      return parsed.success
        ? { success: true, data: parsed.data }
        : { success: false, error: parsed.error };
    }
    case "body_metrics": {
      const parsed = bodyMetricsInputSchema.safeParse(rawPayload);
      return parsed.success
        ? {
            success: true,
            data: normalizeBodyMetrics(parsed.data) as unknown as Record<
              string,
              unknown
            >,
          }
        : { success: false, error: parsed.error };
    }
    case "activity_safety": {
      const parsed = activitySafetyStepSchema.safeParse(rawPayload);
      return parsed.success
        ? { success: true, data: parsed.data }
        : { success: false, error: parsed.error };
    }
    case "confirm": {
      const parsed = confirmStepSchema.safeParse(rawPayload);
      return parsed.success
        ? { success: true, data: parsed.data }
        : { success: false, error: parsed.error };
    }
  }
}

export interface CrossStepValidationResult {
  valid: boolean;
  code?: string;
  message?: string;
}

export function validateCrossStepConsistency(
  profile: ProfileStepPayload,
  bodyMetrics: NormalizedBodyMetrics,
): CrossStepValidationResult {
  if (
    profile.goal === "lose_weight" &&
    bodyMetrics.targetWeightKg >= bodyMetrics.weightKg
  ) {
    return {
      valid: false,
      code: "INVALID_TARGET_WEIGHT_FOR_GOAL",
      message:
        "For a weight-loss goal, target weight must be lower than current weight.",
    };
  }

  if (
    profile.goal === "gain_muscle" &&
    bodyMetrics.targetWeightKg < bodyMetrics.weightKg
  ) {
    return {
      valid: false,
      code: "INVALID_TARGET_WEIGHT_FOR_GOAL",
      message:
        "For a muscle-gain goal, target weight cannot be lower than current weight.",
    };
  }

  if (
    profile.goal === "maintain" &&
    Math.abs(bodyMetrics.targetWeightKg - bodyMetrics.weightKg) > 2
  ) {
    return {
      valid: false,
      code: "INVALID_TARGET_WEIGHT_FOR_GOAL",
      message:
        "For a maintenance goal, target weight must be within 2 kg of current weight.",
    };
  }

  return { valid: true };
}

export const payRequestSchema = z
  .object({
    sessionId: uuidSchema,
    planCode: z.enum(PLAN_CODES).default("monthly_4w"),
    paymentMethod: z.enum(PAYMENT_METHODS).default("credit_card"),
    idempotencyKey: z.string().trim().min(1).max(128).optional(),
  })
  .strict();

export type PayRequest = z.infer<typeof payRequestSchema>;
