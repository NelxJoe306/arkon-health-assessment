import type {
  BmiCategory,
  ForecastPoint,
  FullAssessmentComputation,
  MacrosBreakdown,
  SafetyStatus,
  WeeklyExercisePlan,
} from "@/lib/domain/health-engine";
import type {
  Goal,
  PlanCode,
  Sensitivity,
  WorkoutEnvironment,
} from "@/lib/validation/schemas";

export interface ResultSummaryDto {
  bmi: number;
  bmiCategory: BmiCategory;
  targetBmi: number;
  currentWeightKg: number;
  targetWeightKg: number;
  effectiveTargetWeightKg: number;
  bmrKcal: number;
  goal: Goal;
  workoutEnvironment: WorkoutEnvironment;
  sensitivities: Sensitivity[];
}

export interface LockedPreviewDto {
  lockedFields: readonly [
    "recommendedKcal",
    "tdeeKcal",
    "dailyDeltaKcal",
    "macros",
    "targetDate",
    "estimatedWeeks",
    "forecastCurve",
    "exercisePlan",
  ];
  headline: string;
  subheadline: string;
}

export interface SubscriptionSummaryDto {
  id: string;
  planCode: PlanCode;
  status: "ACTIVE" | "EXPIRED" | "CANCELLED";
  startedAt: string;
  expiresAt: string;
}

export interface FreeResultDto {
  tier: "FREE";
  locked: true;
  sessionId: string;
  assessmentId: string;
  algorithmVersion: string;
  computedAt: string;
  isStale: boolean;
  safetyStatus: SafetyStatus;
  safetyNotes: string[];
  summary: ResultSummaryDto;
  lockedPreview: LockedPreviewDto;
}

export interface FullResultDto {
  tier: "PAID";
  locked: false;
  sessionId: string;
  assessmentId: string;
  algorithmVersion: string;
  computedAt: string;
  isStale: boolean;
  safetyStatus: SafetyStatus;
  safetyNotes: string[];
  summary: ResultSummaryDto;
  subscription: SubscriptionSummaryDto;
  nutrition: {
    bmrKcal: number;
    tdeeKcal: number;
    recommendedKcal: number;
    dailyDeltaKcal: number;
    calorieFloorKcal: number;
    weeklyRateKg: number;
    macros: MacrosBreakdown;
  };
  timeline: {
    estimatedWeeks: number;
    targetDate: string;
    forecastCurve: ForecastPoint[];
  };
  exercisePlan: WeeklyExercisePlan;
}

export type AssessmentResultDto = FreeResultDto | FullResultDto;

export interface ResultDtoBuildContext {
  sessionId: string;
  assessmentId: string;
  computedAt: Date;
  isStale: boolean;
  goal: Goal;
  workoutEnvironment: WorkoutEnvironment;
  sensitivities: Sensitivity[];
  computation: FullAssessmentComputation;
}

/**
 * Strict whitelist DTO builder for unpaid users.
 * Physically excludes recommendedKcal, tdeeKcal, dailyDeltaKcal, macros,
 * targetDate, estimatedWeeks, forecastCurve, and exercisePlan.
 */
export function toFreeResultDto(ctx: ResultDtoBuildContext): FreeResultDto {
  const { computation } = ctx;

  return {
    tier: "FREE",
    locked: true,
    sessionId: ctx.sessionId,
    assessmentId: ctx.assessmentId,
    algorithmVersion: computation.algorithmVersion,
    computedAt: ctx.computedAt.toISOString(),
    isStale: ctx.isStale,
    safetyStatus: computation.safetyStatus,
    safetyNotes: [...computation.safetyNotes],
    summary: {
      bmi: computation.bmi,
      bmiCategory: computation.bmiCategory,
      targetBmi: computation.targetBmi,
      currentWeightKg: computation.currentWeightKg,
      targetWeightKg: computation.targetWeightKg,
      effectiveTargetWeightKg: computation.effectiveTargetWeightKg,
      bmrKcal: computation.bmrKcal,
      goal: ctx.goal,
      workoutEnvironment: ctx.workoutEnvironment,
      sensitivities: [...ctx.sensitivities],
    },
    lockedPreview: {
      lockedFields: [
        "recommendedKcal",
        "tdeeKcal",
        "dailyDeltaKcal",
        "macros",
        "targetDate",
        "estimatedWeeks",
        "forecastCurve",
        "exercisePlan",
      ],
      headline: "解锁您的专属每日热量目标、逐周体重预测与护关节训练计划",
      subheadline:
        "支持微信支付、支付宝与信用卡模拟解锁，立即查看完整定制方案。",
    },
  };
}

/**
 * Full DTO builder for users with an authoritative ACTIVE subscription
 * (status === 'ACTIVE' && expires_at > NOW()).
 */
export function toFullResultDto(
  ctx: ResultDtoBuildContext,
  subscription: SubscriptionSummaryDto,
): FullResultDto {
  const { computation } = ctx;

  return {
    tier: "PAID",
    locked: false,
    sessionId: ctx.sessionId,
    assessmentId: ctx.assessmentId,
    algorithmVersion: computation.algorithmVersion,
    computedAt: ctx.computedAt.toISOString(),
    isStale: ctx.isStale,
    safetyStatus: computation.safetyStatus,
    safetyNotes: [...computation.safetyNotes],
    summary: {
      bmi: computation.bmi,
      bmiCategory: computation.bmiCategory,
      targetBmi: computation.targetBmi,
      currentWeightKg: computation.currentWeightKg,
      targetWeightKg: computation.targetWeightKg,
      effectiveTargetWeightKg: computation.effectiveTargetWeightKg,
      bmrKcal: computation.bmrKcal,
      goal: ctx.goal,
      workoutEnvironment: ctx.workoutEnvironment,
      sensitivities: [...ctx.sensitivities],
    },
    subscription,
    nutrition: {
      bmrKcal: computation.bmrKcal,
      tdeeKcal: computation.tdeeKcal,
      recommendedKcal: computation.recommendedKcal,
      dailyDeltaKcal: computation.dailyDeltaKcal,
      calorieFloorKcal: computation.calorieFloorKcal,
      weeklyRateKg: computation.weeklyRateKg,
      macros: {
        proteinG: computation.macros.proteinG,
        carbsG: computation.macros.carbsG,
        fatG: computation.macros.fatG,
      },
    },
    timeline: {
      estimatedWeeks: computation.estimatedWeeks,
      targetDate: computation.targetDate,
      forecastCurve: computation.forecastCurve.map((pt) => ({
        week: pt.week,
        date: pt.date,
        projectedWeightKg: pt.projectedWeightKg,
      })),
    },
    exercisePlan: computation.exercisePlan,
  };
}
