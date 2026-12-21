"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  ShieldCheck,
  Sparkles,
  Unlock,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  DemoGateModal,
  hasCompletedAssessment,
} from "@/components/DemoGateModal";
import {
  FatToFitStickmanHero,
  WorkoutCardArt,
} from "@/components/HeadspaceArtwork";
import {
  FREE_DEMO_SESSION_ID,
  PAID_DEMO_SESSION_ID,
} from "@/components/Navbar";

const TODAY_WORKOUTS = [
  {
    id: "morning",
    variant: "morning" as const,
    cardBg: "bg-[#FFF3C4]",
    tag: "晨间唤醒",
    tagBg: "bg-white/90 text-[#9A5B00]",
    duration: "12 分钟",
    title: "温和脊柱拉伸与呼吸",
    desc: "零器械、低心率，用舒展动作轻柔唤醒久坐的身体。",
  },
  {
    id: "knee",
    variant: "knee" as const,
    cardBg: "bg-[#E4F6EC]",
    tag: "护膝零冲击",
    tagBg: "bg-white/90 text-[#01753A]",
    duration: "15 分钟",
    title: "臀桥激活与靠墙静蹲",
    desc: "自动避开跑跳与深蹲冲击，安心燃脂同时保护膝盖。",
  },
  {
    id: "neck",
    variant: "neck" as const,
    cardBg: "bg-[#F2ECFA]",
    tag: "肩颈舒缓",
    tagBg: "bg-white/90 text-[#6B3A91]",
    duration: "10 分钟",
    title: "胸椎打开与肩胛放松",
    desc: "释放低头办公带来的肩颈紧绷感，找回轻松体态。",
  },
];

export function HomeShowcase() {
  const router = useRouter();
  const [previewTier, setPreviewTier] = useState<"FREE" | "PAID">("FREE");
  const [gateOpen, setGateOpen] = useState(false);

  function handleDemoNavigate(href: string) {
    if (!hasCompletedAssessment()) {
      setGateOpen(true);
      return;
    }
    router.push(href);
  }

  return (
    <main className="mx-auto max-w-6xl px-4 pb-28 pt-4 sm:px-6 sm:pt-8">
      {/* Headspace-Style Warm Editorial Hero Banner */}
      <section className="relative overflow-hidden rounded-[36px] bg-[#FFE7D1] px-6 py-10 sm:px-12 sm:py-14 lg:py-16">
        {/* Organic decorative sunshine & sky blobs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#FFCE00]/45"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-[#FF7E1D]/18"
        />

        <div className="relative z-10 grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/90 px-4 py-1.5 text-xs font-bold text-[#2D2C2B] hs-card-shadow">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#FF7E1D]" />
              4 步 · 30 秒定制你的健康计划
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.1] tracking-[-0.03em] text-[#2D2C2B] sm:text-5xl lg:text-[56px]">
              轻松可持续，
              <span className="text-[#FF7E1D]">定制适合你的</span>
              饮食与运动方案
            </h1>

            <p className="max-w-lg text-base leading-relaxed text-[#4F4A46] sm:text-lg">
              填完 4 个简单问题，立刻拿到每日热量目标、每周变化趋势和护关节 7
              天跟练安排。
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <motion.div
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 360, damping: 24 }}
              >
                <Link
                  href="/assess"
                  className="inline-flex items-center gap-2 rounded-full bg-[#0061EF] px-8 py-4 text-base font-bold text-white shadow-md transition-colors hover:bg-[#0052CC]"
                >
                  开始 4 步健康测评
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </motion.div>

              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 360, damping: 24 }}
                onClick={() =>
                  handleDemoNavigate(`/result/${PAID_DEMO_SESSION_ID}`)
                }
                className="inline-flex items-center gap-2 rounded-full bg-[#2D2C2B] px-7 py-4 text-sm font-bold text-white transition-colors hover:bg-[#42403E]"
              >
                看看报告示例
              </motion.button>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-semibold text-[#4F4A46]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#01A652]" />
                拒绝极端节食
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-[#FF7E1D]" />
                自动匹配护关节动作
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-[#0061EF]" />
                进度自动保留
              </span>
            </div>
          </div>

          <div className="flex justify-center lg:col-span-6">
            <div className="relative w-full max-w-[460px] rounded-[32px] bg-white p-4 hs-card-shadow-lg sm:p-5">
              <FatToFitStickmanHero className="w-full" />
              <div className="mt-4 grid grid-cols-3 gap-2 text-center sm:gap-2.5">
                <div className="min-w-0 rounded-[20px] bg-[#FFF3C4] px-2 py-3 sm:px-3">
                  <div className="text-[11px] font-semibold text-[#7A4915] sm:text-xs">
                    只需
                  </div>
                  <div className="mt-0.5 text-base font-extrabold text-[#2D2C2B] tabular-nums sm:text-lg">
                    4 步
                  </div>
                </div>
                <div className="min-w-0 rounded-[20px] bg-[#E4F6EC] px-2 py-3 sm:px-3">
                  <div className="text-[11px] font-semibold text-[#01753A] sm:text-xs">
                    温和节奏
                  </div>
                  <div className="mt-0.5 text-base font-extrabold text-[#01753A] tabular-nums sm:text-lg">
                    ≤0.75 kg/周
                  </div>
                </div>
                <div className="min-w-0 rounded-[20px] bg-[#E3F3FF] px-2 py-3 sm:px-3">
                  <div className="text-[11px] font-semibold text-[#0052CC] sm:text-xs">
                    护关节方案
                  </div>
                  <div className="mt-0.5 text-sm font-extrabold text-[#2D2C2B] sm:text-lg">
                    7 天跟练
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Value-First Section 1: Headspace Saturated Mood-Color Workout Cards */}
      <section className="mt-20">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#FF7E1D]">
              计划预览
            </p>
            <h2 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#2D2C2B] sm:text-4xl">
              护关节轻跟练示例
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#65615E]">
            膝盖、腰背或肩颈敏感？系统会自动替换成温和的低冲击动作。
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {TODAY_WORKOUTS.map((card) => (
            <motion.div
              key={card.id}
              whileHover={{ y: -5 }}
              transition={{ type: "spring", stiffness: 320, damping: 26 }}
              className={`flex flex-col justify-between rounded-[32px] p-7 hs-card-shadow ${card.cardBg}`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="rounded-[22px] bg-white/75 p-1.5">
                    <WorkoutCardArt variant={card.variant} />
                  </div>
                  <span
                    className={`rounded-full px-3.5 py-1 text-xs font-bold ${card.tagBg}`}
                  >
                    {card.tag}
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-extrabold tracking-tight text-[#2D2C2B]">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4F4A46]">
                  {card.desc}
                </p>
              </div>
              <div className="mt-6 flex items-center justify-between pt-4 text-xs font-bold text-[#4F4A46]">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-[#FF7E1D]" />
                  {card.duration}
                </span>
                <Link
                  href="/assess"
                  className="inline-flex items-center gap-1 rounded-full bg-[#2D2C2B] px-4 py-1.5 text-white transition-colors hover:bg-[#444240]"
                >
                  去定制 →
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Value-First Section 2: Transparent Free vs Paid Preview */}
      <section className="mt-20">
        <div className="rounded-[36px] bg-white p-6 hs-card-shadow-lg sm:p-11">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#0061EF]">
                报告内容一览
              </p>
              <h2 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#2D2C2B] sm:text-4xl">
                免费版与完整版都能看到什么？
              </h2>
            </div>

            <div className="inline-flex rounded-full bg-[#F2ECE8] p-1.5">
              {(["FREE", "PAID"] as const).map((tier) => {
                const active = previewTier === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setPreviewTier(tier)}
                    className={`relative rounded-full px-5 py-2.5 text-sm font-bold transition-colors ${
                      active
                        ? "text-[#2D2C2B]"
                        : "text-[#65615E] hover:text-[#2D2C2B]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="home-preview-tab"
                        transition={{
                          type: "spring",
                          stiffness: 360,
                          damping: 30,
                        }}
                        className="absolute inset-0 rounded-full bg-white hs-card-shadow"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                      {tier === "FREE" ? (
                        <>
                          <Lock className="h-3.5 w-3.5 text-[#8E8883]" />
                          免费基础版
                        </>
                      ) : (
                        <>
                          <Unlock className="h-3.5 w-3.5 text-[#01A652]" />
                          会员完整版
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={previewTier}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.24, ease: "easeOut" }}
              className="mt-9 grid gap-6 lg:grid-cols-12"
            >
              {/* Left metrics summary in warm cream block */}
              <div className="rounded-[28px] bg-[#F9F4F2] p-6 lg:col-span-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#65615E]">
                    示例档案 · 30岁 居家轻运动
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      previewTier === "PAID"
                        ? "bg-[#E4F6EC] text-[#01753A]"
                        : "bg-[#FFF3C4] text-[#9A5B00]"
                    }`}
                  >
                    {previewTier === "PAID" ? "完整版" : "基础版"}
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-[22px] bg-[#E3F3FF] p-4">
                    <div className="text-xs font-semibold text-[#0052CC]">
                      当前 BMI
                    </div>
                    <div className="mt-1 text-2xl font-extrabold text-[#2D2C2B] tabular-nums">
                      24.2
                    </div>
                    <div className="mt-0.5 text-xs font-bold text-[#01753A]">
                      健康区间
                    </div>
                  </div>
                  <div className="rounded-[22px] bg-[#F2ECFA] p-4">
                    <div className="text-xs font-semibold text-[#6B3A91]">
                      基础代谢
                    </div>
                    <div className="mt-1 text-2xl font-extrabold text-[#2D2C2B] tabular-nums">
                      1,568
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-[#65615E]">
                      千卡 / 天
                    </div>
                  </div>
                </div>

                <div className="mt-5 space-y-2.5 text-sm font-medium text-[#4F4A46]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#01A652]" />
                    <span>BMI 区间解读与温和建议</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#01A652]" />
                    <span>安全目标体重校核</span>
                  </div>
                </div>

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() =>
                      handleDemoNavigate(
                        previewTier === "PAID"
                          ? `/result/${PAID_DEMO_SESSION_ID}`
                          : `/result/${FREE_DEMO_SESSION_ID}`,
                      )
                    }
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3.5 text-sm font-bold text-[#2D2C2B] hs-card-shadow transition-colors hover:bg-[#EFE7E2]"
                  >
                    查看{previewTier === "PAID" ? "完整版" : "基础版"}示例
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Right tier-specific content */}
              <div className="flex flex-col justify-between rounded-[28px] bg-[#FFFDF9] p-6 lg:col-span-7">
                {previewTier === "FREE" ? (
                  <div className="space-y-4">
                    <h3 className="text-2xl font-extrabold tracking-tight text-[#2D2C2B]">
                      免费即可拿到健康基线评估
                    </h3>
                    <p className="text-sm leading-relaxed text-[#65615E]">
                      完成 4
                      步测评后免费查看基础指标与安全目标；以下深度定制内容可随时解锁：
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {[
                        { text: "每日推荐热量与饮食缺口", bg: "bg-[#FFF3C4]/80" },
                        { text: "蛋白质 / 碳水 / 脂肪配比", bg: "bg-[#E3F3FF]/80" },
                        { text: "每周体重变化趋势与达标日", bg: "bg-[#E4F6EC]/80" },
                        { text: "7 天护关节替换动作安排", bg: "bg-[#F2ECFA]/80" },
                      ].map((item) => (
                        <div
                          key={item.text}
                          className={`flex items-center gap-2.5 rounded-[18px] px-4 py-3.5 text-sm font-bold text-[#2D2C2B] ${item.bg}`}
                        >
                          <Lock className="h-4 w-4 shrink-0 text-[#65615E]" />
                          {item.text}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E4F6EC] px-3.5 py-1 text-xs font-bold text-[#01753A]">
                        <Unlock className="h-3.5 w-3.5" />
                        解锁后立即可看
                      </span>
                      <span className="text-xs font-bold text-[#8E8883] tabular-nums">
                        预计 10 周温和达标
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="min-w-0 rounded-[22px] bg-[#FFF3C4] p-4 text-center sm:text-left">
                        <div className="text-xs font-bold text-[#9A5B00]">
                          每日推荐摄入
                        </div>
                        <div className="mt-1 text-2xl font-extrabold text-[#2D2C2B] tabular-nums">
                          1,780
                        </div>
                        <div className="text-xs font-medium text-[#65615E]">
                          千卡 / 天
                        </div>
                      </div>
                      <div className="min-w-0 rounded-[22px] bg-[#E3F3FF] p-4 text-center sm:text-left">
                        <div className="text-xs font-bold text-[#0052CC]">
                          蛋白质目标
                        </div>
                        <div className="mt-1 text-2xl font-extrabold text-[#2D2C2B] tabular-nums">
                          134 g
                        </div>
                        <div className="text-xs font-medium text-[#65615E]">
                          占比 30%
                        </div>
                      </div>
                      <div className="min-w-0 rounded-[22px] bg-[#E4F6EC] p-4 text-center sm:text-left">
                        <div className="text-xs font-bold text-[#01753A]">
                          护关节替换
                        </div>
                        <div className="mt-1 text-2xl font-extrabold text-[#2D2C2B]">
                          已启用
                        </div>
                        <div className="text-xs font-medium text-[#65615E]">
                          7 天完整日程
                        </div>
                      </div>
                    </div>

                    <div className="rounded-[20px] bg-[#F9F4F2] p-4 text-sm font-medium text-[#65615E]">
                      支持微信支付、支付宝与信用卡演示解锁，不会产生真实扣款。
                    </div>
                  </div>
                )}

                <div className="mt-7 flex flex-wrap items-center justify-between gap-3 pt-4">
                  <span className="text-xs font-semibold text-[#8E8883]">
                    30 秒生成你的专属报告
                  </span>
                  <motion.div
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ type: "spring", stiffness: 360, damping: 24 }}
                  >
                    <Link
                      href="/assess"
                      className="inline-flex items-center gap-2 rounded-full bg-[#0061EF] px-7 py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#0052CC]"
                    >
                      立即开始测评
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      <DemoGateModal open={gateOpen} onClose={() => setGateOpen(false)} />
    </main>
  );
}
