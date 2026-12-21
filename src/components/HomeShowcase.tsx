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
import { useState } from "react";
import {
  HeroWellnessIllustration,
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
    tag: "晨间唤醒",
    tagBg: "bg-[#FFF7D6] text-[#9A5B00]",
    duration: "12 分钟",
    title: "温和脊柱流动与腹式呼吸",
    desc: "零器械、低心率，用轻柔伸展唤醒身体，适合久坐上班族。",
  },
  {
    id: "knee",
    variant: "knee" as const,
    tag: "护膝零冲击",
    tagBg: "bg-[#E7F7EE] text-[#01753A]",
    duration: "15 分钟",
    title: "臀桥激活与靠墙静蹲循环",
    desc: "自动避开跑跳与深蹲剪切力，温和燃脂的同时保护膝关节。",
  },
  {
    id: "neck",
    variant: "neck" as const,
    tag: "肩颈舒缓",
    tagBg: "bg-[#F4EEFA] text-[#6B3A91]",
    duration: "10 分钟",
    title: "胸椎打开与墙面肩胛滑动",
    desc: "释放电脑办公带来的上斜方肌紧张，改善含胸圆肩姿态。",
  },
];

export function HomeShowcase() {
  const [previewTier, setPreviewTier] = useState<"FREE" | "PAID">("FREE");

  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6 sm:pt-12">
      {/* Hero Section */}
      <section className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E8DFD9] bg-white px-4 py-1.5 text-xs font-semibold text-[#65615E] hs-card-shadow">
            <span className="inline-block h-2 w-2 rounded-full bg-[#FF7E1D]" />
            告别 43 屏冗长问卷 · 4 步 60 秒温和定制
          </div>

          <h1 className="text-4xl font-bold leading-[1.15] tracking-[-0.025em] text-[#2D2C2B] sm:text-5xl">
            用轻松、可持续的节奏，
            <span className="text-[#FF7E1D]">找到适合你的</span>
            健康计划
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-[#65615E] sm:text-lg">
            不制造身材焦虑，不设极端节食。先看看应用里为你准备了什么，再用 4
            个简单步骤生成基于 Mifflin-St Jeor
            公式的每日营养目标、逐周趋势预测与护关节跟练计划。
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/assess"
              className="inline-flex items-center gap-2 rounded-full bg-[#0061EF] px-7 py-3.5 text-base font-semibold text-white transition-all hover:bg-[#0052CC] active:scale-[0.98]"
            >
              开始 60 秒健康测评
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href={`/result/${PAID_DEMO_SESSION_ID}`}
              className="inline-flex items-center gap-2 rounded-full border border-[#E8DFD9] bg-white px-6 py-3.5 text-sm font-semibold text-[#2D2C2B] transition-colors hover:bg-[#F2ECE8]"
            >
              直接看会员完整样板
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-[#65615E]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#01A652]" />
              安全热量下限保护
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[#FF7E1D]" />
              自动替换关节敏感动作
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-[#00A4FF]" />
              随时中断，自动恢复进度
            </span>
          </div>
        </div>

        <div className="flex justify-center lg:col-span-6">
          <div className="relative w-full max-w-[460px] rounded-[32px] bg-white p-4 hs-card-shadow-lg sm:p-5">
            <HeroWellnessIllustration className="w-full" />
            <div className="mt-4 grid grid-cols-3 gap-2 text-center sm:gap-2.5">
              <div className="min-w-0 rounded-[18px] bg-[#F9F4F2] px-2 py-2.5 sm:px-3">
                <div className="text-[11px] font-medium text-[#8E8883] sm:text-xs">
                  测评步骤
                </div>
                <div className="mt-0.5 text-base font-bold text-[#2D2C2B] tabular-nums sm:text-lg">
                  4 步
                </div>
              </div>
              <div className="min-w-0 rounded-[18px] bg-[#F9F4F2] px-2 py-2.5 sm:px-3">
                <div className="text-[11px] font-medium text-[#8E8883] sm:text-xs">
                  安全减重上限
                </div>
                <div className="mt-0.5 text-base font-bold text-[#01A652] tabular-nums sm:text-lg">
                  0.75 kg/周
                </div>
              </div>
              <div className="min-w-0 rounded-[18px] bg-[#F9F4F2] px-2 py-2.5 sm:px-3">
                <div className="text-[11px] font-medium text-[#8E8883] sm:text-xs">
                  模拟渠道
                </div>
                <div className="mt-0.5 text-sm font-bold text-[#2D2C2B] sm:text-lg">
                  微信/支付宝/卡
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Value-First Section 1: Today's Joint-Friendly Workouts */}
      <section className="mt-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#FF7E1D]">
              应用生态预览 · 价值先行
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-[-0.02em] text-[#2D2C2B] sm:text-3xl">
              今日护关节轻跟练
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#65615E]">
            无论你是否有膝盖、腰背或肩颈敏感，系统都会自动为你匹配零冲击替代动作。
          </p>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {TODAY_WORKOUTS.map((card) => (
            <motion.div
              key={card.id}
              whileHover={{ y: -4 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              className="flex flex-col justify-between rounded-[24px] border border-[#E8DFD9] bg-white p-6 hs-card-shadow"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <WorkoutCardArt variant={card.variant} />
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${card.tagBg}`}
                  >
                    {card.tag}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-[#2D2C2B]">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#65615E]">
                  {card.desc}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-[#F2ECE8] pt-4 text-xs font-semibold text-[#8E8883]">
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-[#FF7E1D]" />
                  {card.duration}
                </span>
                <Link
                  href="/assess"
                  className="text-[#0061EF] transition-colors hover:text-[#0052CC]"
                >
                  为我定制 →
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Value-First Section 2: Transparent Free vs Paid Preview */}
      <section className="mt-20">
        <div className="rounded-[32px] border border-[#E8DFD9] bg-white p-6 hs-card-shadow-lg sm:p-10">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#00A4FF]">
                透明权益对比 · 零套路
              </p>
              <h2 className="mt-1.5 text-2xl font-bold tracking-[-0.02em] text-[#2D2C2B] sm:text-3xl">
                先看报告长什么样，再决定是否开始
              </h2>
            </div>

            {/* Segmented Control with layoutId */}
            <div className="inline-flex rounded-full bg-[#F2ECE8] p-1.5">
              {(["FREE", "PAID"] as const).map((tier) => {
                const active = previewTier === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setPreviewTier(tier)}
                    className={`relative rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
                      active ? "text-[#2D2C2B]" : "text-[#65615E] hover:text-[#2D2C2B]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="home-preview-tab"
                        transition={{ type: "spring", stiffness: 360, damping: 30 }}
                        className="absolute inset-0 rounded-full bg-white hs-card-shadow"
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                      {tier === "FREE" ? (
                        <>
                          <Lock className="h-3.5 w-3.5 text-[#8E8883]" />
                          免费基础概览
                        </>
                      ) : (
                        <>
                          <Unlock className="h-3.5 w-3.5 text-[#01A652]" />
                          会员完整报告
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
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
              className="mt-8 grid gap-6 lg:grid-cols-12"
            >
              {/* Left metrics summary */}
              <div className="rounded-[24px] bg-[#F9F4F2] p-6 lg:col-span-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#8E8883]">
                    示例档案 · 30岁 居家轻运动
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      previewTier === "PAID"
                        ? "bg-[#E7F7EE] text-[#01753A]"
                        : "bg-[#FFF7D6] text-[#9A5B00]"
                    }`}
                  >
                    {previewTier === "PAID" ? "已解锁完整版" : "免费基础版"}
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-[18px] bg-white p-4">
                    <div className="text-xs text-[#8E8883]">当前 BMI</div>
                    <div className="mt-1 text-2xl font-bold text-[#2D2C2B] tabular-nums">
                      24.2
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-[#01A652]">
                      健康区间
                    </div>
                  </div>
                  <div className="rounded-[18px] bg-white p-4">
                    <div className="text-xs text-[#8E8883]">基础代谢 BMR</div>
                    <div className="mt-1 text-2xl font-bold text-[#2D2C2B] tabular-nums">
                      1,568
                    </div>
                    <div className="mt-0.5 text-xs text-[#8E8883]">kcal / 天</div>
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-sm text-[#65615E]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#01A652]" />
                    <span>实时 BMI 区间解读与温和健康提示</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#01A652]" />
                    <span>安全目标体重校核（永不极端节食）</span>
                  </div>
                </div>

                <div className="mt-6">
                  <Link
                    href={
                      previewTier === "PAID"
                        ? `/result/${PAID_DEMO_SESSION_ID}`
                        : `/result/${FREE_DEMO_SESSION_ID}`
                    }
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#E8DFD9] bg-white px-5 py-3 text-sm font-semibold text-[#2D2C2B] transition-colors hover:bg-[#F2ECE8]"
                  >
                    打开真实
                    {previewTier === "PAID" ? "会员完整" : "免费基础"}
                    演示页
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              {/* Right tier-specific content */}
              <div className="flex flex-col justify-between rounded-[24px] border border-[#E8DFD9] bg-white p-6 lg:col-span-7">
                {previewTier === "FREE" ? (
                  <div className="space-y-4">
                    <div className="inline-flex items-center gap-2 rounded-full bg-[#F2ECE8] px-3.5 py-1 text-xs font-semibold text-[#65615E]">
                      <Lock className="h-3.5 w-3.5" />
                      以下深度模块在会员版中由服务端权威下发
                    </div>
                    <h3 className="text-xl font-bold text-[#2D2C2B]">
                      免费版即可完成测评与安全基线评估
                    </h3>
                    <p className="text-sm leading-relaxed text-[#65615E]">
                      为了保障数据边界与隐私安全，未订阅时服务端仅返回脱敏后的基础摘要，不包含每日热量缺口、宏量营养素配比、逐周预测曲线与完整
                      7 天动作清单。
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {[
                        "每日推荐热量与 TDEE 缺口",
                        "蛋白质 / 碳水 / 脂肪克数配比",
                        "逐周体重收敛曲线与预计达标日",
                        "7 天护关节替换动作训练表",
                      ].map((item) => (
                        <div
                          key={item}
                          className="flex items-center gap-2.5 rounded-[16px] bg-[#F9F4F2] px-4 py-3 text-sm font-medium text-[#65615E]"
                        >
                          <Lock className="h-4 w-4 shrink-0 text-[#8E8883]" />
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E7F7EE] px-3.5 py-1 text-xs font-semibold text-[#01753A]">
                        <Unlock className="h-3.5 w-3.5" />
                        会员解锁完整数据视图
                      </span>
                      <span className="text-xs font-semibold text-[#8E8883] tabular-nums">
                        预计 10 周温和达标
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="min-w-0 rounded-[18px] bg-[#FFF7D6] p-4 text-center sm:text-left">
                        <div className="text-xs font-medium text-[#9A5B00]">
                          每日推荐摄入
                        </div>
                        <div className="mt-1 text-2xl font-bold text-[#2D2C2B] tabular-nums">
                          1,780
                        </div>
                        <div className="text-xs text-[#65615E]">kcal / 天</div>
                      </div>
                      <div className="min-w-0 rounded-[18px] bg-[#E6F6FF] p-4 text-center sm:text-left">
                        <div className="text-xs font-medium text-[#0066A6]">
                          蛋白质目标
                        </div>
                        <div className="mt-1 text-2xl font-bold text-[#2D2C2B] tabular-nums">
                          134 g
                        </div>
                        <div className="text-xs text-[#65615E]">占比 30%</div>
                      </div>
                      <div className="min-w-0 rounded-[18px] bg-[#E7F7EE] p-4 text-center sm:text-left">
                        <div className="text-xs font-medium text-[#01753A]">
                          护关节替换
                        </div>
                        <div className="mt-1 text-2xl font-bold text-[#2D2C2B]">
                          已启用
                        </div>
                        <div className="text-xs text-[#65615E]">7 天完整日程</div>
                      </div>
                    </div>

                    <div className="rounded-[18px] bg-[#F9F4F2] p-4 text-sm text-[#65615E]">
                      支持 <strong className="text-[#2D2C2B]">微信支付</strong>、
                      <strong className="text-[#2D2C2B]">支付宝</strong> 与{" "}
                      <strong className="text-[#2D2C2B]">通用信用卡</strong>
                      模拟解锁（演示环境不产生真实扣款，无假倒计时）。
                    </div>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#F2ECE8] pt-5">
                  <span className="text-xs text-[#8E8883]">
                    准备好获取你的专属方案了吗？
                  </span>
                  <Link
                    href="/assess"
                    className="inline-flex items-center gap-2 rounded-full bg-[#0061EF] px-6 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#0052CC]"
                  >
                    立即开始 4 步测评
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>
    </main>
  );
}
