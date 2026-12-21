import crypto from "node:crypto";
import type {
  ActivityFrequency,
  Gender,
  Goal,
  Sensitivity,
  WorkoutEnvironment,
} from "@/lib/validation/schemas";

export const ALGORITHM_VERSION = "2026.04.v1";

export type SafetyStatus = "NORMAL" | "CAUTION";

export type BmiCategory = "underweight" | "normal" | "overweight" | "obese";

export interface CanonicalAssessmentInput {
  gender: Gender;
  goal: Goal;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  activityFrequency: ActivityFrequency;
  workoutEnvironment: WorkoutEnvironment;
  sensitivities: Sensitivity[];
}

export interface MacrosBreakdown {
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface ForecastPoint {
  week: number;
  date: string;
  projectedWeightKg: number;
}

export interface ExerciseItem {
  name: string;
  setsReps: string;
  jointFriendlyNote?: string;
  replacedFrom?: string;
}

export interface WorkoutDayPlan {
  day: number;
  title: string;
  focus: string;
  durationMin: number;
  intensity: "low" | "moderate" | "active_recovery";
  exercises: ExerciseItem[];
}

export interface WeeklyExercisePlan {
  environment: WorkoutEnvironment;
  sessionsPerWeek: number;
  jointProtectionActive: boolean;
  adaptedFor: Sensitivity[];
  days: WorkoutDayPlan[];
}

export interface FullAssessmentComputation {
  algorithmVersion: string;
  inputHash: string;
  safetyStatus: SafetyStatus;
  safetyNotes: string[];
  bmi: number;
  bmiCategory: BmiCategory;
  targetBmi: number;
  currentWeightKg: number;
  targetWeightKg: number;
  effectiveTargetWeightKg: number;
  bmrKcal: number;
  tdeeKcal: number;
  recommendedKcal: number;
  dailyDeltaKcal: number;
  calorieFloorKcal: number;
  weeklyRateKg: number;
  macros: MacrosBreakdown;
  estimatedWeeks: number;
  targetDate: string;
  forecastCurve: ForecastPoint[];
  exercisePlan: WeeklyExercisePlan;
}

const ACTIVITY_MULTIPLIERS: Record<ActivityFrequency, number> = {
  sedentary: 1.2,
  light_1_2: 1.375,
  moderate_3_4: 1.55,
  active_5_plus: 1.725,
};

const CALORIE_FLOORS: Record<Gender, number> = {
  female: 1200,
  male: 1500,
  non_binary: 1350,
};

const MAX_WEEKLY_LOSS_KG = 0.75;
const MAX_WEEKLY_GAIN_KG = 0.4;
const KCAL_PER_KG = 7700;

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

function addDaysIso(baseDate: Date, days: number): string {
  const d = new Date(
    Date.UTC(
      baseDate.getUTCFullYear(),
      baseDate.getUTCMonth(),
      baseDate.getUTCDate() + days,
    ),
  );
  return d.toISOString().slice(0, 10);
}

export function classifyBmi(bmi: number): BmiCategory {
  if (bmi < 18.5) return "underweight";
  if (bmi < 25) return "normal";
  if (bmi < 30) return "overweight";
  return "obese";
}

export function computeInputHash(input: CanonicalAssessmentInput): string {
  const canonical = {
    algorithmVersion: ALGORITHM_VERSION,
    gender: input.gender,
    goal: input.goal,
    age: input.age,
    heightCm: round1(input.heightCm),
    weightKg: round1(input.weightKg),
    targetWeightKg: round1(input.targetWeightKg),
    activityFrequency: input.activityFrequency,
    workoutEnvironment: input.workoutEnvironment,
    sensitivities: [...new Set(input.sensitivities)].sort(),
  };

  return crypto
    .createHash("sha256")
    .update(JSON.stringify(canonical))
    .digest("hex");
}

function buildWeeklyExercisePlan(
  input: CanonicalAssessmentInput,
): WeeklyExercisePlan {
  const sensitivities = [...new Set(input.sensitivities)].sort() as Sensitivity[];
  const hasKnee = sensitivities.includes("knee");
  const hasLowerBack = sensitivities.includes("lower_back");
  const hasShoulderNeck = sensitivities.includes("shoulder_neck");

  const lowerBodyPrimary: ExerciseItem = hasKnee
    ? {
        name: "臀桥 + 靠墙静蹲（浅角度）",
        setsReps: "3 组 × 12 次 / 30 秒",
        replacedFrom: "徒手深蹲与箭步蹲",
        jointFriendlyNote: "膝关节保护：减少膝前剪切力，优先激活臀大肌与腘绳肌。",
      }
    : input.workoutEnvironment === "gym"
      ? {
          name: "高脚杯深蹲 + 腿举",
          setsReps: "4 组 × 10–12 次",
        }
      : {
          name: "徒手深蹲 + 交替后撤箭步蹲",
          setsReps: "3 组 × 12 次",
        };

  const posteriorChain: ExerciseItem = hasLowerBack
    ? {
        name: "鸟狗式（Bird-Dog）+ 死虫式核心稳定",
        setsReps: "3 组 × 每侧 10 次",
        replacedFrom: "传统硬拉与仰卧起坐",
        jointFriendlyNote: "腰背保护：保持脊柱中立位，避免腰椎过度屈伸受压。",
      }
    : input.workoutEnvironment === "gym"
      ? {
          name: "罗马尼亚哑铃硬拉 + 平板支撑",
          setsReps: "3 组 × 10 次 / 45 秒",
        }
      : {
          name: "单腿臀桥 + 平板支撑",
          setsReps: "3 组 × 12 次 / 45 秒",
        };

  const upperBodyPush: ExerciseItem = hasShoulderNeck
    ? {
        name: "上斜墙面俯卧撑 + 弹力带面拉（Face Pull）",
        setsReps: "3 组 × 12–15 次",
        replacedFrom: "过头推举与窄距双杠臂屈伸",
        jointFriendlyNote: "肩颈保护：避免肩峰撞击区间，强化肩袖与下斜方肌。",
      }
    : input.workoutEnvironment === "gym"
      ? {
          name: "哑铃平板卧推 + 坐姿划船",
          setsReps: "4 组 × 10 次",
        }
      : {
          name: "标准/跪姿俯卧撑 + 弹力带划船",
          setsReps: "3 组 × 12 次",
        };

  const cardioExercise: ExerciseItem = hasKnee
    ? {
        name:
          input.workoutEnvironment === "gym"
            ? "低阻力固定单车 / 椭圆机"
            : "平地快走或上肢节拍有氧",
        setsReps: "25–30 分钟（心率维持在最大心率 60–70%）",
        replacedFrom: "开合跳与高强度跑跳 HIIT",
        jointFriendlyNote: "膝关节保护：零冲击有氧，兼顾脂肪代谢与关节舒适度。",
      }
    : input.workoutEnvironment === "outdoor"
      ? {
          name: "户外慢跑 / 坡度健步走",
          setsReps: "30 分钟（轻松交谈配速）",
        }
      : input.workoutEnvironment === "gym"
        ? {
            name: "坡度跑步机快走 / 划船机",
            setsReps: "25–30 分钟",
          }
        : {
            name: "低冲击全身燃脂间歇（快步走 + 踏步摆臂）",
            setsReps: "25 分钟",
          };

  const sessionsPerWeek =
    input.activityFrequency === "sedentary"
      ? 3
      : input.activityFrequency === "light_1_2"
        ? 3
        : input.activityFrequency === "moderate_3_4"
          ? 4
          : 5;

  const days: WorkoutDayPlan[] = [
    {
      day: 1,
      title: "下肢激活与核心稳定",
      focus: "下肢 + 核心",
      durationMin: 30,
      intensity: "moderate",
      exercises: [lowerBodyPrimary, posteriorChain],
    },
    {
      day: 2,
      title: "舒适节奏有氧恢复",
      focus: "心肺代谢",
      durationMin: 25,
      intensity: "low",
      exercises: [cardioExercise],
    },
    {
      day: 3,
      title: "上肢姿态与背部力量",
      focus: "上肢 + 姿态",
      durationMin: 30,
      intensity: "moderate",
      exercises: [
        upperBodyPush,
        {
          name: "肩胛骨墙面滑动 + 胸椎温和伸展",
          setsReps: "2 组 × 12 次",
        },
      ],
    },
    {
      day: 4,
      title: "主动伸展与呼吸放松",
      focus: "恢复日",
      durationMin: 15,
      intensity: "active_recovery",
      exercises: [
        {
          name: "全身温和拉伸 + 4-7-8 腹式呼吸",
          setsReps: "15 分钟",
        },
      ],
    },
    {
      day: 5,
      title: "全身协同功能训练",
      focus: "全身循环",
      durationMin: 35,
      intensity: "moderate",
      exercises: [lowerBodyPrimary, upperBodyPush, posteriorChain],
    },
    {
      day: 6,
      title: sessionsPerWeek >= 4 ? "周末轻有氧与柔韧" : "自由活动日",
      focus: sessionsPerWeek >= 4 ? "耐力 + 舒缓" : "日常步行",
      durationMin: sessionsPerWeek >= 4 ? 30 : 20,
      intensity: "low",
      exercises: [
        sessionsPerWeek >= 4
          ? cardioExercise
          : {
              name: "轻松散步 6,000–8,000 步",
              setsReps: "全天累计",
            },
      ],
    },
    {
      day: 7,
      title: "完全休息与睡眠修复",
      focus: "休整恢复",
      durationMin: 10,
      intensity: "active_recovery",
      exercises: [
        {
          name: "睡前温和冥想与轻柔肩颈放松",
          setsReps: "10 分钟",
        },
      ],
    },
  ];

  return {
    environment: input.workoutEnvironment,
    sessionsPerWeek,
    jointProtectionActive: sensitivities.length > 0,
    adaptedFor: sensitivities,
    days,
  };
}

export function computeHealthAssessment(
  input: CanonicalAssessmentInput,
  referenceDate: Date = new Date(),
): FullAssessmentComputation {
  const heightM = input.heightCm / 100;
  const bmi = round1(input.weightKg / (heightM * heightM));
  const targetBmi = round1(input.targetWeightKg / (heightM * heightM));
  const bmiCategory = classifyBmi(bmi);

  // Mifflin-St Jeor BMR
  const genderOffset =
    input.gender === "male" ? 5 : input.gender === "female" ? -161 : -78;
  const bmrKcal = Math.round(
    10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age + genderOffset,
  );
  const tdeeKcal = Math.round(
    bmrKcal * ACTIVITY_MULTIPLIERS[input.activityFrequency],
  );
  const calorieFloorKcal = CALORIE_FLOORS[input.gender];

  let safetyStatus: SafetyStatus = "NORMAL";
  const safetyNotes: string[] = [];

  // Gentle advisory for high/low current BMI (never blocks calculation)
  if (bmi < 18.5) {
    safetyStatus = "CAUTION";
    safetyNotes.push(
      "您当前的 BMI 处于偏轻区间（< 18.5），建议优先保证均衡营养与力量储备，如有需要可咨询营养师。",
    );
  } else if (bmi >= 35) {
    safetyStatus = "CAUTION";
    safetyNotes.push(
      "您的 BMI 相对偏高，本方案已优先控制减重节奏并推荐低冲击动作，建议结合体检指标循序渐进。",
    );
  }

  // Target BMI < 18.5 safety clamping (never blocks calculation)
  let effectiveTargetWeightKg = round1(input.targetWeightKg);
  const minHealthyWeightKg = Math.ceil(18.5 * heightM * heightM * 10) / 10;

  if (targetBmi < 18.5) {
    safetyStatus = "CAUTION";
    if (input.goal === "lose_weight") {
      effectiveTargetWeightKg = round1(
        Math.min(input.weightKg, minHealthyWeightKg),
      );
      safetyNotes.push(
        `您输入的目标体重对应 BMI 低于 18.5，出于健康保护，已将规划目标安全钳位至 ${effectiveTargetWeightKg} kg（BMI ≥ 18.5）。`,
      );
    } else {
      safetyNotes.push(
        "目标体重对应 BMI 仍低于 18.5，建议分阶段稳步提升体重至健康区间。",
      );
    }
  }

  let recommendedKcal = tdeeKcal;
  let dailyDeltaKcal = 0;
  let weeklyRateKg = 0;

  if (input.goal === "lose_weight") {
    const weightToLose = Math.max(
      0,
      round1(input.weightKg - effectiveTargetWeightKg),
    );
    if (weightToLose === 0) {
      recommendedKcal = Math.max(calorieFloorKcal, tdeeKcal);
      dailyDeltaKcal = recommendedKcal - tdeeKcal;
      weeklyRateKg = 0;
    } else {
      const desiredWeeklyLoss = Math.min(
        MAX_WEEKLY_LOSS_KG,
        Math.max(0.35, round2(weightToLose / 12)),
      );
      const desiredDailyDeficit = Math.round(
        (desiredWeeklyLoss * KCAL_PER_KG) / 7,
      );
      const rawRecommended = tdeeKcal - desiredDailyDeficit;

      if (rawRecommended < calorieFloorKcal) {
        recommendedKcal = calorieFloorKcal;
        safetyStatus = "CAUTION";
        safetyNotes.push(
          `为保障基础代谢与日常精力，每日推荐摄入已安全钳位至下限 ${calorieFloorKcal} kcal/天。`,
        );
      } else {
        recommendedKcal = rawRecommended;
      }

      dailyDeltaKcal = recommendedKcal - tdeeKcal;
      const effectiveDeficit = Math.max(0, tdeeKcal - recommendedKcal);
      weeklyRateKg =
        effectiveDeficit > 0
          ? round2(
              Math.min(
                MAX_WEEKLY_LOSS_KG,
                (effectiveDeficit * 7) / KCAL_PER_KG,
              ),
            )
          : 0;
    }
  } else if (input.goal === "gain_muscle") {
    const weightToGain = Math.max(
      0,
      round1(effectiveTargetWeightKg - input.weightKg),
    );
    const desiredWeeklyGain = Math.min(
      MAX_WEEKLY_GAIN_KG,
      Math.max(0.2, round2(weightToGain / 16)),
    );
    const surplusKcal = Math.round((desiredWeeklyGain * KCAL_PER_KG) / 7);
    recommendedKcal = Math.max(calorieFloorKcal, tdeeKcal + surplusKcal);
    dailyDeltaKcal = recommendedKcal - tdeeKcal;
    weeklyRateKg = round2(
      Math.min(MAX_WEEKLY_GAIN_KG, (Math.max(0, dailyDeltaKcal) * 7) / KCAL_PER_KG),
    );
  } else {
    recommendedKcal = Math.max(calorieFloorKcal, tdeeKcal);
    dailyDeltaKcal = recommendedKcal - tdeeKcal;
    weeklyRateKg = 0;
  }

  // Joint sensitivity gentle note
  if (input.sensitivities.length > 0) {
    safetyNotes.push(
      "已根据您的关节敏感部位自动替换高冲击动作，运动中如感不适请立即降低幅度或停止。",
    );
  }

  // Macros split
  const proteinRatio = input.goal === "maintain" ? 0.25 : 0.3;
  const fatRatio = 0.25;
  const proteinG = Math.round((recommendedKcal * proteinRatio) / 4);
  const fatG = Math.round((recommendedKcal * fatRatio) / 9);
  const carbsG = Math.max(
    0,
    Math.round((recommendedKcal - proteinG * 4 - fatG * 9) / 4),
  );

  // Timeline & Forecast Curve
  const weightDiff = Math.abs(effectiveTargetWeightKg - input.weightKg);
  const estimatedWeeks =
    input.goal === "maintain" || weightDiff < 0.1 || weeklyRateKg <= 0
      ? 0
      : Math.max(1, Math.min(52, Math.ceil(weightDiff / weeklyRateKg)));

  const targetDate = addDaysIso(referenceDate, estimatedWeeks * 7);

  const forecastCurve: ForecastPoint[] = [];
  const curveWeeks = estimatedWeeks > 0 ? estimatedWeeks : 4;
  const direction =
    effectiveTargetWeightKg < input.weightKg
      ? -1
      : effectiveTargetWeightKg > input.weightKg
        ? 1
        : 0;

  for (let week = 0; week <= curveWeeks; week++) {
    let projected = input.weightKg;
    if (estimatedWeeks > 0 && direction !== 0) {
      const delta = direction * weeklyRateKg * week;
      const rawProjected = input.weightKg + delta;
      projected =
        direction < 0
          ? Math.max(effectiveTargetWeightKg, rawProjected)
          : Math.min(effectiveTargetWeightKg, rawProjected);
    }
    forecastCurve.push({
      week,
      date: addDaysIso(referenceDate, week * 7),
      projectedWeightKg: round1(projected),
    });
  }

  const exercisePlan = buildWeeklyExercisePlan(input);

  return {
    algorithmVersion: ALGORITHM_VERSION,
    inputHash: computeInputHash(input),
    safetyStatus,
    safetyNotes,
    bmi,
    bmiCategory,
    targetBmi,
    currentWeightKg: round1(input.weightKg),
    targetWeightKg: round1(input.targetWeightKg),
    effectiveTargetWeightKg,
    bmrKcal,
    tdeeKcal,
    recommendedKcal,
    dailyDeltaKcal,
    calorieFloorKcal,
    weeklyRateKg,
    macros: {
      proteinG,
      carbsG,
      fatG,
    },
    estimatedWeeks,
    targetDate,
    forecastCurve,
    exercisePlan,
  };
}
