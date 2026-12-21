"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, ShieldCheck, X } from "lucide-react";
import { useEffect, useState } from "react";
import {
  AlipayIcon,
  CreditCardIcon,
  WechatPayIcon,
} from "@/components/HeadspaceArtwork";
import {
  PAYMENT_METHOD_CATALOG,
  PLAN_CATALOG,
} from "@/lib/domain/plans";
import type { PayResponseDto } from "@/lib/services/payment-service";
import {
  PAYMENT_METHODS,
  PLAN_CODES,
  type PaymentMethod,
  type PlanCode,
} from "@/lib/validation/schemas";

interface PaymentDrawerProps {
  open: boolean;
  sessionId: string;
  onClose: () => void;
  onSuccess: (response: PayResponseDto) => void;
}

const METHOD_ACCENTS: Record<
  PaymentMethod,
  { ring: string; bg: string; checkBg: string }
> = {
  wechat: {
    ring: "border-[#07C160] ring-2 ring-[#07C160]/20",
    bg: "bg-[#E7F7EE]/60",
    checkBg: "bg-[#07C160]",
  },
  alipay: {
    ring: "border-[#1677FF] ring-2 ring-[#1677FF]/20",
    bg: "bg-[#E6F6FF]/60",
    checkBg: "bg-[#1677FF]",
  },
  credit_card: {
    ring: "border-[#2D2C2B] ring-2 ring-[#2D2C2B]/15",
    bg: "bg-[#F2ECE8]/70",
    checkBg: "bg-[#2D2C2B]",
  },
};

function renderMethodIcon(method: PaymentMethod) {
  if (method === "wechat") return <WechatPayIcon className="h-8 w-8 shrink-0" />;
  if (method === "alipay") return <AlipayIcon className="h-8 w-8 shrink-0" />;
  return <CreditCardIcon className="h-8 w-8 shrink-0" />;
}

export function PaymentDrawer({
  open,
  sessionId,
  onClose,
  onSuccess,
}: PaymentDrawerProps) {
  const [selectedPlan, setSelectedPlan] = useState<PlanCode>("monthly_4w");
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("wechat");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [attemptKey, setAttemptKey] = useState<string>(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `pay-${Date.now()}`,
  );

  // Reset attempt idempotency key when user changes plan/method or reopens drawer
  useEffect(() => {
    if (open) {
      setErrorMessage(null);
      setAttemptKey(
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `pay-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      );
    }
  }, [open, selectedPlan, selectedMethod]);

  const activePlan = PLAN_CATALOG[selectedPlan];
  const activeMethod = PAYMENT_METHOD_CATALOG[selectedMethod];

  async function handleConfirmPay() {
    if (submitting) return;
    setSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          planCode: selectedPlan,
          paymentMethod: selectedMethod,
          idempotencyKey: attemptKey,
        }),
      });

      const body = await res.json();
      if (!res.ok) {
        setErrorMessage(
          body?.error?.message ?? "模拟支付未能完成，请稍后重试。",
        );
        return;
      }

      onSuccess(body as PayResponseDto);
    } catch {
      setErrorMessage("网络连接异常，请检查网络后重试。");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-drawer-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !submitting && onClose()}
            className="fixed inset-0 bg-[#2D2C2B]/45 backdrop-blur-xs"
          />

          {/* Drawer / Modal Panel */}
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 32, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[32px] bg-[#F9F4F2] p-6 hs-card-shadow-lg sm:rounded-[32px] sm:p-7"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF7D6] px-3 py-1 text-xs font-semibold text-[#9A5B00]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#FF7E1D]" />
                  透明订阅 · 随时可取消
                </span>
                <h2
                  id="payment-drawer-title"
                  className="mt-2 text-2xl font-bold tracking-[-0.02em] text-[#2D2C2B]"
                >
                  解锁你的完整健康方案
                </h2>
                <p className="mt-1 text-sm text-[#65615E]">
                  演示环境调用 <code className="rounded bg-[#F2ECE8] px-1.5 py-0.5 text-xs">POST /pay</code> 模拟授权，不会产生任何真实扣款。
                </p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                aria-label="关闭支付抽屉"
                className="rounded-full bg-white p-2 text-[#65615E] transition-colors hover:bg-[#F2ECE8] hover:text-[#2D2C2B] disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Plan Selection */}
            <div className="mt-6">
              <div className="text-xs font-bold uppercase tracking-wider text-[#8E8883]">
                1. 选择计划周期
              </div>
              <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
                {PLAN_CODES.map((code) => {
                  const plan = PLAN_CATALOG[code];
                  const isSelected = selectedPlan === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      disabled={submitting}
                      onClick={() => setSelectedPlan(code)}
                      className={`relative flex flex-col justify-between rounded-[20px] border p-3.5 text-left transition-all ${
                        isSelected
                          ? "border-[#FF7E1D] bg-white ring-2 ring-[#FF7E1D]/25 hs-card-shadow"
                          : "border-[#E8DFD9] bg-white/80 hover:border-[#D3C6BE] hover:bg-white"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-semibold text-[#65615E]">
                            {plan.durationDays} 天
                          </span>
                          {plan.badge && (
                            <span className="rounded-full bg-[#FFF7D6] px-2 py-0.5 text-[10px] font-bold text-[#9A5B00]">
                              {plan.badge}
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 text-sm font-bold text-[#2D2C2B]">
                          {plan.name}
                        </div>
                      </div>
                      <div className="mt-3 text-xl font-bold text-[#2D2C2B] tabular-nums">
                        ¥{(plan.amountCents / 100).toFixed(0)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3-Channel Payment Method Selection */}
            <div className="mt-6">
              <div className="text-xs font-bold uppercase tracking-wider text-[#8E8883]">
                2. 选择模拟支付方式
              </div>
              <div className="mt-2.5 space-y-2.5" role="radiogroup" aria-label="支付方式">
                {PAYMENT_METHODS.map((method) => {
                  const meta = PAYMENT_METHOD_CATALOG[method];
                  const isSelected = selectedMethod === method;
                  const accent = METHOD_ACCENTS[method];
                  return (
                    <button
                      key={method}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={submitting}
                      onClick={() => setSelectedMethod(method)}
                      className={`flex w-full items-center justify-between gap-3 rounded-[20px] border p-4 text-left transition-all ${
                        isSelected
                          ? `${accent.ring} ${accent.bg}`
                          : "border-[#E8DFD9] bg-white hover:border-[#D3C6BE]"
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        {renderMethodIcon(method)}
                        <div>
                          <div className="text-sm font-bold text-[#2D2C2B]">
                            {meta.label}
                          </div>
                          <div className="text-xs text-[#65615E]">
                            {meta.description}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          isSelected
                            ? `${accent.checkBg} border-transparent text-white`
                            : "border-[#D3C6BE] bg-white"
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mt-4 rounded-[16px] border border-[#D9534F]/30 bg-[#FFF0F0] px-4 py-3 text-sm font-medium text-[#B83B37]"
              >
                {errorMessage}
              </div>
            )}

            {/* Confirm CTA */}
            <div className="mt-6 space-y-3">
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmPay}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0061EF] px-6 py-4 text-base font-semibold text-white transition-all hover:bg-[#0052CC] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-65"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    正在模拟授权解锁...
                  </>
                ) : (
                  <span className="tabular-nums">
                    使用{activeMethod.label}模拟支付 ¥
                    {(activePlan.amountCents / 100).toFixed(0)}
                  </span>
                )}
              </button>
              <p className="text-center text-xs text-[#8E8883]">
                支付幂等保护已开启 · 重复点击不会叠加订阅时长
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
