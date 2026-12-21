"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  CalendarCheck2,
  CheckCircle2,
  Dumbbell,
  Flame,
  Loader2,
  Lock,
  RefreshCw,
  Shield,
  Sparkles,
  Unlock,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ForecastChart } from "@/components/ForecastChart";
import { CalmCelebrationArt } from "@/components/HeadspaceArtwork";
import { PaymentDrawer } from "@/components/PaymentDrawer";
import type { BmiCategory } from "@/lib/domain/health-engine";
import { PAYMENT_METHOD_CATALOG, PLAN_CATALOG } from "@/lib/domain/plans";
import type { AssessmentResultDto } from "@/lib/domain/result-dto";
import type { PayResponseDto } from "@/lib/services/payment-service";
import type {
  Goal,
  Sensitivity,
  WorkoutEnvironment,
} from "@/lib/validation/schemas";

const BMI_LABELS: Record<BmiCategory, { label: string; tone: string }> = {
  underweight: { label: "偏轻区间", tone: "bg-[#E6F6FF] text-[#0066A6]" },
  normal: { label: "健康区间", tone: "bg-[#E7F7EE] text-[#01753A]" },
  overweight: { label: "偏重区间", tone: "bg-[#FFF7D6] text-[#9A5B00]" },
  obese: { label: "高负荷区间", tone: "bg-[#FFF4E5] text-[#B8630B]" },
};

const GOAL_LABELS: Record<Goal, string> = {
  lose_weight: "温和减脂",
  maintain: "维持状态",
  gain_muscle: "稳步增肌",
};

const ENV_LABELS: Record<WorkoutEnvironment, string> = {
  home: "居家训练",
  gym: "健身房训练",
  outdoor: "户外活动",
};

const SENSITIVITY_LABELS: Record<Sensitivity, string> = {
  knee: "膝关节保护",
  lower_back: "腰背保护",
  shoulder_neck: "肩颈保护",
};

const INTENSITY_LABELS: Record<
  "low" | "moderate" | "active_recovery",
  { label: string; style: string }
> = {
  low: { label: "轻度有氧", style: "bg-[#E6F6FF] text-[#0066A6]" },
  moderate: { label: "中等强度", style: "bg-[#FFF7D6] text-[#9A5B00]" },
  active_recovery: { label: "主动恢复", style: "bg-[#F4EEFA] text-[#6B3A91]" },
};

interface ResultDashboardProps {
  sessionId: string;
}

export function ResultDashboard({ sessionId }: ResultDashboardProps) {
  const [result, setResult] = useState<AssessmentResultDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [recomputing, setRecomputing] = useState(false);
  const [unlockToast, setUnlockToast] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<number>(1);

  const fetchResult = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/sessions/${sessionId}/result`, {
        cache: "no-store",
      });
      const body = await res.json();
      if (!res.ok) {
        setError(
          body?.error?.message ?? "暂未找到该测评结果，请先完成 4 步测评。",
        );
        setResult(null);
        return;
      }
      setResult(body as AssessmentResultDto);
    } catch {
      setError("加载结果失败，请检查网络连接后重试。");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    void fetchResult();
  }, [fetchResult]);

  async function handleRecompute() {
    if (recomputing) return;
    setRecomputing(true);
    try {
      const res = await fetch(`/api/v1/sessions/${sessionId}/submit`, {
        method: "POST",
      });
      if (res.ok) {
        await fetchResult();
      } else {
        const body = await res.json();
        setError(body?.error?.message ?? "重新计算失败，请返回测评核对信息。");
      }
    } finally {
      setRecomputing(false);
    }
  }

  async function handlePaymentSuccess(payResponse: PayResponseDto) {
    setDrawerOpen(false);
    const methodLabel =
      PAYMENT_METHOD_CATALOG[payResponse.paymentMethod]?.label ?? "模拟支付";
    setUnlockToast(
      payResponse.idempotentReplay
        ? `已识别您的有效会员权益（${methodLabel}），正在加载完整方案`
        : `${methodLabel}模拟解锁成功，正在为你展开完整健康方案`,
    );
    await fetchResult();
    setTimeout(() => setUnlockToast(null), 5000);
  }

  if (loading) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-5xl flex-col items-center justify-center px-4 py-16">
        <Loader2 className="h-9 w-9 animate-spin text-[#FF7E1D]" />
        <p className="mt-4 text-sm font-medium text-[#65615E]">
          正在从服务端拉取你的健康评估结果...
        </p>
      </main>
    );
  }

  if (error || !result) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-[28px] border border-[#E8DFD9] bg-white p-8 text-center hs-card-shadow">
          <AlertCircle className="mx-auto h-10 w-10 text-[#E58A2B]" />
          <h1 className="mt-4 text-2xl font-bold text-[#2D2C2B]">
            暂时无法展示该报告
          </h1>
          <p className="mt-2 text-sm text-[#65615E]">{error}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={`/assess?sessionId=${sessionId}`}
              className="rounded-full bg-[#0061EF] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0052CC]"
            >
              前往继续测评
            </Link>
            <Link
              href="/"
              className="rounded-full border border-[#E8DFD9] bg-white px-6 py-3 text-sm font-semibold text-[#2D2C2B] hover:bg-[#F2ECE8]"
            >
              返回首页
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const bmiMeta = BMI_LABELS[result.summary.bmiCategory];
  const isPaid = result.tier === "PAID";

  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-8 sm:px-6">
      {/* Top breadcrumb & actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/assess?sessionId=${sessionId}`}
          className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-medium text-[#65615E] transition-colors hover:bg-[#F2ECE8] hover:text-[#2D2C2B] hs-card-shadow"
        >
          <ArrowLeft className="h-4 w-4" />
          修改测评数据
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {isPaid && (
            <Link
              href="/assess?fresh=1"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DFD9] bg-white px-4 py-1.5 text-xs font-semibold text-[#2D2C2B] transition-colors hover:bg-[#F2ECE8] hs-card-shadow"
            >
              开启全新免费测评
            </Link>
          )}
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              isPaid
                ? "bg-[#E7F7EE] text-[#01753A]"
                : "bg-[#FFF7D6] text-[#9A5B00]"
            }`}
          >
            {isPaid ? (
              <>
                <Unlock className="h-3.5 w-3.5" />
                会员完整版 ·{" "}
                {PLAN_CATALOG[result.subscription.planCode]?.name ?? "已激活"}
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5" />
                免费基础概览
              </>
            )}
          </span>
        </div>
      </div>

      {/* Unlock success toast */}
      <AnimatePresence>
        {unlockToast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="mt-5 flex items-center gap-3 rounded-[20px] border border-[#01A652]/30 bg-[#E7F7EE] px-5 py-3.5 text-sm font-semibold text-[#01753A]"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>{unlockToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stale snapshot notice */}
      {result.isStale && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-[#E58A2B]/35 bg-[#FFF4E5] px-5 py-4">
          <div className="flex items-start gap-3">
            <RefreshCw className="mt-0.5 h-5 w-5 shrink-0 text-[#E58A2B]" />
            <div>
              <div className="text-sm font-bold text-[#8A4A07]">
                你已修改了测评数据，当前报告为旧版快照
              </div>
              <p className="mt-0.5 text-xs text-[#9A5B00]">
                点击右侧按钮即可按最新填写的身体指标重新计算，不影响已有订阅状态。
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={recomputing}
            onClick={handleRecompute}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FF7E1D] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#E86B0D] disabled:opacity-60"
          >
            {recomputing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            重新计算最新方案
          </button>
        </div>
      )}

      {/* Gentle CAUTION advisory (never blocks, warm amber style) */}
      {result.safetyStatus === "CAUTION" && result.safetyNotes.length > 0 && (
        <div className="mt-5 rounded-[22px] border border-[#E58A2B]/35 bg-[#FFF4E5] p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#8A4A07]">
            <Shield className="h-4 w-4 text-[#E58A2B]" />
            温和安全提示（已自动为你启用保护机制）
          </div>
          <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-[#7A4915]">
            {result.safetyNotes.map((note, idx) => (
              <li key={idx}>• {note}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Hero Summary Card */}
      <section className="mt-6 rounded-[32px] border border-[#E8DFD9] bg-white p-6 hs-card-shadow-lg sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <CalmCelebrationArt className="h-16 w-16 shrink-0" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#F2ECE8] px-3 py-1 text-xs font-semibold text-[#65615E]">
                  {GOAL_LABELS[result.summary.goal]}
                </span>
                <span className="rounded-full bg-[#F2ECE8] px-3 py-1 text-xs font-semibold text-[#65615E]">
                  {ENV_LABELS[result.summary.workoutEnvironment]}
                </span>
                {result.summary.sensitivities.map((s) => (
                  <span
                    key={s}
                    className="rounded-full bg-[#F4EEFA] px-3 py-1 text-xs font-semibold text-[#6B3A91]"
                  >
                    {SENSITIVITY_LABELS[s]}
                  </span>
                ))}
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-[-0.02em] text-[#2D2C2B] sm:text-3xl">
                你的专属健康基线已生成
              </h1>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <div className="text-xs text-[#8E8883]">算法版本</div>
            <div className="text-sm font-semibold text-[#65615E] tabular-nums">
              {result.algorithmVersion}
            </div>
          </div>
        </div>

        {/* 4 Core Summary Metrics */}
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[22px] bg-[#F9F4F2] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#8E8883]">当前 BMI</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${bmiMeta.tone}`}
              >
                {bmiMeta.label}
              </span>
            </div>
            <div className="mt-2 text-3xl font-bold text-[#2D2C2B] tabular-nums">
              {result.summary.bmi.toFixed(1)}
            </div>
            <div className="mt-1 text-xs text-[#8E8883] tabular-nums">
              目标对应 BMI {result.summary.targetBmi.toFixed(1)}
            </div>
          </div>

          <div className="rounded-[22px] bg-[#F9F4F2] p-5">
            <div className="text-xs font-semibold text-[#8E8883]">当前体重</div>
            <div className="mt-2 text-3xl font-bold text-[#2D2C2B] tabular-nums">
              {result.summary.currentWeightKg.toFixed(1)}{" "}
              <span className="text-base font-medium text-[#8E8883]">kg</span>
            </div>
            <div className="mt-1 text-xs text-[#8E8883]">已归一化为公制基线</div>
          </div>

          <div className="rounded-[22px] bg-[#F9F4F2] p-5">
            <div className="text-xs font-semibold text-[#8E8883]">
              安全规划目标体重
            </div>
            <div className="mt-2 text-3xl font-bold text-[#FF7E1D] tabular-nums">
              {result.summary.effectiveTargetWeightKg.toFixed(1)}{" "}
              <span className="text-base font-medium text-[#8E8883]">kg</span>
            </div>
            <div className="mt-1 text-xs text-[#8E8883] tabular-nums">
              {result.summary.effectiveTargetWeightKg !==
              result.summary.targetWeightKg
                ? `已从 ${result.summary.targetWeightKg.toFixed(1)} kg 安全钳位`
                : "处于健康 BMI 安全范围"}
            </div>
          </div>

          <div className="rounded-[22px] bg-[#F9F4F2] p-5">
            <div className="text-xs font-semibold text-[#8E8883]">
              基础代谢 BMR
            </div>
            <div className="mt-2 text-3xl font-bold text-[#2D2C2B] tabular-nums">
              {result.summary.bmrKcal.toLocaleString()}
            </div>
            <div className="mt-1 text-xs text-[#8E8883]">
              kcal / 天（Mifflin-St Jeor）
            </div>
          </div>
        </div>

        {/* Non-caution helpful notes (e.g. joint adaptation note on NORMAL status) */}
        {result.safetyStatus === "NORMAL" && result.safetyNotes.length > 0 && (
          <div className="mt-5 rounded-[18px] bg-[#E7F7EE]/70 px-4 py-3 text-sm text-[#01753A]">
            {result.safetyNotes.map((note, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>{note}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Tier-specific Body */}
      {result.tier === "FREE" ? (
        <section className="mt-8 space-y-6">
          <div className="rounded-[32px] border border-[#E8DFD9] bg-white p-6 hs-card-shadow-lg sm:p-8">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7D6] px-3.5 py-1 text-xs font-semibold text-[#9A5B00]">
                  <Lock className="h-3.5 w-3.5 text-[#FF7E1D]" />
                  完整定制模块待解锁
                </span>
                <h2 className="mt-3 text-2xl font-bold tracking-[-0.02em] text-[#2D2C2B]">
                  {result.lockedPreview.headline}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#65615E]">
                  {result.lockedPreview.subheadline}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#0061EF] px-8 py-4 text-base font-semibold text-white transition-all hover:bg-[#0052CC] active:scale-[0.98]"
              >
                立即解锁完整方案
              </button>
            </div>

            <div className="mt-7 grid gap-4 md:grid-cols-3">
              {[
                {
                  title: "每日精准热量与宏量配比",
                  desc: "包含 TDEE、每日推荐摄入、热量差额与蛋白质 / 碳水 / 脂肪克数拆解。",
                  bg: "bg-[#FFF7D6]/60",
                },
                {
                  title: "逐周体重收敛预测曲线",
                  desc: "基于安全周速率封顶算法，给出每一周的温和预估体重与预计达标日期。",
                  bg: "bg-[#E6F6FF]/60",
                },
                {
                  title: "7 天护关节替换训练周计划",
                  desc: "按你的训练场景与关节敏感部位，定制低冲击替代动作与组数指导。",
                  bg: "bg-[#F4EEFA]/70",
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className={`rounded-[22px] border border-[#E8DFD9]/80 p-5 ${card.bg}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#2D2C2B]">
                      {card.title}
                    </span>
                    <Lock className="h-4 w-4 text-[#8E8883]" />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#65615E]">
                    {card.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="mt-8 space-y-6"
        >
          {/* Nutrition & Macros Card */}
          <div className="rounded-[28px] border border-[#E8DFD9] bg-white p-6 hs-card-shadow sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FFF7D6] text-[#FF7E1D]">
                  <Flame className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-xl font-bold text-[#2D2C2B]">
                    每日能量与三大营养素目标
                  </h2>
                  <p className="text-xs text-[#8E8883] tabular-nums">
                    安全热量下限 {result.nutrition.calorieFloorKcal} kcal/天 ·
                    预计每周变化 {result.nutrition.weeklyRateKg.toFixed(2)} kg
                  </p>
                </div>
              </div>

              <div className="rounded-full bg-[#E7F7EE] px-4 py-1.5 text-xs font-semibold text-[#01753A] tabular-nums">
                会员有效至 {result.subscription.expiresAt.slice(0, 10)}
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-[20px] bg-[#FFF7D6] p-5">
                <div className="text-xs font-semibold text-[#9A5B00]">
                  每日推荐摄入
                </div>
                <div className="mt-1.5 text-3xl font-bold text-[#2D2C2B] tabular-nums">
                  {result.nutrition.recommendedKcal.toLocaleString()}
                </div>
                <div className="mt-0.5 text-xs text-[#65615E]">kcal / 天</div>
              </div>

              <div className="rounded-[20px] bg-[#F9F4F2] p-5">
                <div className="text-xs font-semibold text-[#8E8883]">
                  每日总消耗 TDEE
                </div>
                <div className="mt-1.5 text-3xl font-bold text-[#2D2C2B] tabular-nums">
                  {result.nutrition.tdeeKcal.toLocaleString()}
                </div>
                <div className="mt-0.5 text-xs text-[#65615E]">kcal / 天</div>
              </div>

              <div className="rounded-[20px] bg-[#F9F4F2] p-5">
                <div className="text-xs font-semibold text-[#8E8883]">
                  每日温和差额
                </div>
                <div className="mt-1.5 text-3xl font-bold text-[#0061EF] tabular-nums">
                  {result.nutrition.dailyDeltaKcal > 0
                    ? `+${result.nutrition.dailyDeltaKcal}`
                    : result.nutrition.dailyDeltaKcal}
                </div>
                <div className="mt-0.5 text-xs text-[#65615E]">kcal / 天</div>
              </div>
            </div>

            {/* Macros bars */}
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                {
                  name: "蛋白质 Protein",
                  grams: result.nutrition.macros.proteinG,
                  kcal: result.nutrition.macros.proteinG * 4,
                  color: "bg-[#FF7E1D]",
                  bg: "bg-[#FFF4E5]",
                },
                {
                  name: "碳水化合物 Carbs",
                  grams: result.nutrition.macros.carbsG,
                  kcal: result.nutrition.macros.carbsG * 4,
                  color: "bg-[#00A4FF]",
                  bg: "bg-[#E6F6FF]",
                },
                {
                  name: "优质脂肪 Fat",
                  grams: result.nutrition.macros.fatG,
                  kcal: result.nutrition.macros.fatG * 9,
                  color: "bg-[#01A652]",
                  bg: "bg-[#E7F7EE]",
                },
              ].map((m) => {
                const pct = Math.min(
                  100,
                  Math.round((m.kcal / Math.max(1, result.nutrition.recommendedKcal)) * 100),
                );
                return (
                  <div key={m.name} className="rounded-[18px] border border-[#E8DFD9] p-4">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs font-semibold text-[#65615E]">
                        {m.name}
                      </span>
                      <span className="text-xs font-semibold text-[#8E8883] tabular-nums">
                        {pct}%
                      </span>
                    </div>
                    <div className="mt-1 text-2xl font-bold text-[#2D2C2B] tabular-nums">
                      {m.grams} g
                    </div>
                    <div className={`mt-2.5 h-2 w-full overflow-hidden rounded-full ${m.bg}`}>
                      <div
                        className={`h-full rounded-full ${m.color}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Weekly Forecast SVG Chart */}
          <ForecastChart
            points={result.timeline.forecastCurve}
            targetDate={result.timeline.targetDate}
            estimatedWeeks={result.timeline.estimatedWeeks}
          />

          {/* 7-Day Joint-Friendly Workout Plan */}
          <div className="rounded-[28px] border border-[#E8DFD9] bg-white p-6 hs-card-shadow sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E7F7EE] text-[#01A652]">
                  <Dumbbell className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-xl font-bold text-[#2D2C2B]">
                    7 天护关节专属训练日程
                  </h2>
                  <p className="text-xs text-[#8E8883]">
                    场景：{ENV_LABELS[result.exercisePlan.environment]} · 每周建议{" "}
                    <span className="tabular-nums">
                      {result.exercisePlan.sessionsPerWeek}
                    </span>{" "}
                    次主训练
                  </p>
                </div>
              </div>

              {result.exercisePlan.jointProtectionActive && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4EEFA] px-3.5 py-1.5 text-xs font-semibold text-[#6B3A91]">
                  <Shield className="h-3.5 w-3.5" />
                  已启用护关节替换（
                  {result.exercisePlan.adaptedFor
                    .map((s) => SENSITIVITY_LABELS[s])
                    .join(" / ")}
                  ）
                </span>
              )}
            </div>

            {/* Day selector pills */}
            <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
              {result.exercisePlan.days.map((d) => {
                const active = d.day === selectedDay;
                return (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => setSelectedDay(d.day)}
                    className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-all tabular-nums ${
                      active
                        ? "bg-[#2D2C2B] text-white"
                        : "bg-[#F2ECE8] text-[#65615E] hover:bg-[#E8DFD9]"
                    }`}
                  >
                    第 {d.day} 天
                  </button>
                );
              })}
            </div>

            {/* Selected day detail */}
            {result.exercisePlan.days
              .filter((d) => d.day === selectedDay)
              .map((dayPlan) => {
                const intensity = INTENSITY_LABELS[dayPlan.intensity];
                return (
                  <div
                    key={dayPlan.day}
                    className="mt-5 rounded-[22px] bg-[#F9F4F2] p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-bold text-[#2D2C2B]">
                            Day {dayPlan.day} · {dayPlan.title}
                          </h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${intensity.style}`}
                          >
                            {intensity.label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#65615E] tabular-nums">
                          训练重点：{dayPlan.focus} · 约 {dayPlan.durationMin} 分钟
                        </p>
                      </div>
                      <CalendarCheck2 className="h-5 w-5 text-[#FF7E1D]" />
                    </div>

                    <div className="mt-4 space-y-3">
                      {dayPlan.exercises.map((ex, idx) => (
                        <div
                          key={idx}
                          className="rounded-[18px] bg-white p-4 hs-card-shadow"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="text-sm font-bold text-[#2D2C2B]">
                              {ex.name}
                            </span>
                            <span className="rounded-full bg-[#F2ECE8] px-3 py-1 text-xs font-semibold text-[#65615E] tabular-nums">
                              {ex.setsReps}
                            </span>
                          </div>
                          {ex.replacedFrom && (
                            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#F4EEFA] px-2.5 py-0.5 text-[11px] font-semibold text-[#6B3A91]">
                              已温柔替换原动作：{ex.replacedFrom}
                            </div>
                          )}
                          {ex.jointFriendlyNote && (
                            <p className="mt-1.5 text-xs leading-relaxed text-[#65615E]">
                              {ex.jointFriendlyNote}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
          </div>
        </motion.section>
      )}

      {/* 3-Channel Payment Drawer */}
      <PaymentDrawer
        open={drawerOpen}
        sessionId={sessionId}
        onClose={() => setDrawerOpen(false)}
        onSuccess={handlePaymentSuccess}
      />
    </main>
  );
}
