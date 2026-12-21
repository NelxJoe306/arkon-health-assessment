"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, CreditCard, Loader2, ShieldCheck, Sparkles, X } from "lucide-react";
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
  initialPlanCode?: PlanCode;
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
  if (method === "wechat") return <WechatPayIcon className="h-7 w-7 shrink-0" />;
  if (method === "alipay") return <AlipayIcon className="h-7 w-7 shrink-0" />;
  return <CreditCardIcon className="h-7 w-7 shrink-0" />;
}

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function detectCardBrand(
  digits: string,
): { label: string; style: string } | null {
  if (!digits) return null;
  if (digits.startsWith("4")) {
    return { label: "Visa", style: "bg-[#E6F6FF] text-[#0052CC]" };
  }
  if (/^(5[1-5]|2[2-7])/.test(digits)) {
    return { label: "Mastercard", style: "bg-[#FFF4E5] text-[#B8630B]" };
  }
  if (digits.startsWith("62")) {
    return { label: "银联 UnionPay", style: "bg-[#E7F7EE] text-[#01753A]" };
  }
  return { label: "银行卡", style: "bg-[#F2ECE8] text-[#65615E]" };
}

function MockQrCode({ accentColor }: { accentColor: string }) {
  // Deterministic decorative QR matrix for demo checkout (zero external requests)
  const cells = [
    [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [6, 0], [8, 0], [10, 0], [11, 0], [12, 0], [13, 0], [14, 0],
    [0, 1], [4, 1], [7, 1], [10, 1], [14, 1],
    [0, 2], [2, 2], [4, 2], [6, 2], [8, 2], [10, 2], [12, 2], [14, 2],
    [0, 3], [4, 3], [7, 3], [9, 3], [10, 3], [14, 3],
    [0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [6, 4], [8, 4], [10, 4], [11, 4], [12, 4], [13, 4], [14, 4],
    [2, 6], [4, 6], [6, 6], [9, 6], [11, 6], [13, 6],
    [0, 7], [1, 7], [3, 7], [5, 7], [10, 7], [12, 7], [14, 7],
    [1, 8], [4, 8], [9, 8], [11, 8], [13, 8],
    [0, 9], [2, 9], [5, 9], [7, 9], [10, 9], [14, 9],
    [0, 10], [1, 10], [2, 10], [3, 10], [4, 10], [6, 10], [8, 10], [11, 10], [13, 10],
    [0, 11], [4, 11], [7, 11], [9, 11], [12, 11], [14, 11],
    [0, 12], [2, 12], [4, 12], [6, 12], [10, 12], [11, 12], [13, 12],
    [0, 13], [4, 13], [8, 13], [10, 13], [14, 13],
    [0, 14], [1, 14], [2, 14], [3, 14], [4, 14], [6, 14], [9, 14], [11, 14], [12, 14], [14, 14],
  ];

  return (
    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-[18px] border border-[#E8DFD9] bg-white p-2.5 hs-card-shadow">
      <svg
        viewBox="0 0 150 150"
        className="h-full w-full"
        role="img"
        aria-label="模拟收银台二维码"
      >
        {cells.map(([cx, cy], idx) => (
          <rect
            key={idx}
            x={cx * 10}
            y={cy * 10}
            width={8.6}
            height={8.6}
            rx={2}
            fill="#2D2C2B"
          />
        ))}
        {/* Center brand badge */}
        <rect
          x={56}
          y={56}
          width={38}
          height={38}
          rx={10}
          fill="#FFFFFF"
        />
        <rect
          x={60}
          y={60}
          width={30}
          height={30}
          rx={8}
          fill={accentColor}
        />
        <circle cx={75} cy={75} r={6} fill="#FFFFFF" />
      </svg>
    </div>
  );
}

export function PaymentDrawer({
  open,
  sessionId,
  initialPlanCode = "monthly_4w",
  onClose,
  onSuccess,
}: PaymentDrawerProps) {
  const [selectedPlan, setSelectedPlan] = useState<PlanCode>(initialPlanCode);

  useEffect(() => {
    if (open) {
      setSelectedPlan(initialPlanCode);
    }
  }, [open, initialPlanCode]);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("wechat");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [attemptKey, setAttemptKey] = useState<string>(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `pay-${Date.now()}`,
  );

  // Client-only mock checkout inputs (never transmitted to backend)
  const [cardNumber, setCardNumber] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvc, setCardCvc] = useState("");
  const [alipayAccount, setAlipayAccount] = useState("");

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
  const amountYuan = (activePlan.amountCents / 100).toFixed(0);
  const cardDigits = cardNumber.replace(/\D/g, "");
  const cardBrand = detectCardBrand(cardDigits);

  function handleFillDemoCard() {
    setCardNumber("4242 4242 4242 4242");
    setCardHolder("DEMO USER");
    setCardExpiry("12/28");
    setCardCvc("424");
    setErrorMessage(null);
  }

  function validateClientCheckoutForm(): string | null {
    if (selectedMethod !== "credit_card") {
      return null;
    }
    if (cardDigits.length !== 16) {
      return "请输入完整的 16 位模拟卡号（可点击「一键填入测试卡号」）。";
    }
    if (!cardHolder.trim()) {
      return "请输入持卡人姓名（如 DEMO USER）。";
    }
    const expiryMatch = /^(\d{2})\/(\d{2})$/.exec(cardExpiry.trim());
    if (!expiryMatch) {
      return "请按 MM/YY 格式填写有效期（如 12/28）。";
    }
    const month = Number(expiryMatch[1]);
    if (month < 1 || month > 12) {
      return "有效期月份需在 01 至 12 之间。";
    }
    if (!/^\d{3,4}$/.test(cardCvc.trim())) {
      return "请输入 3–4 位模拟安全码（CVC）。";
    }
    return null;
  }

  async function handleConfirmPay() {
    if (submitting) return;
    setErrorMessage(null);

    const clientError = validateClientCheckoutForm();
    if (clientError) {
      setErrorMessage(clientError);
      return;
    }

    setSubmitting(true);
    try {
      // Strictly send only contract fields; never transmit cardNumber/CVC/alipayAccount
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
            className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-[32px] bg-[#F9F4F2] p-6 hs-card-shadow-lg sm:rounded-[32px] sm:p-7"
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
                  演示环境调用{" "}
                  <code className="rounded bg-[#F2ECE8] px-1.5 py-0.5 text-xs">
                    POST /pay
                  </code>{" "}
                  模拟授权，不会产生任何真实扣款。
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
            <div className="mt-5">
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
                      <div className="mt-2.5 text-xl font-bold text-[#2D2C2B] tabular-nums">
                        ¥{(plan.amountCents / 100).toFixed(0)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3-Channel Payment Method Selection */}
            <div className="mt-5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#8E8883]">
                2. 选择模拟支付方式
              </div>
              <div
                className="mt-2.5 grid grid-cols-3 gap-2"
                role="radiogroup"
                aria-label="支付方式"
              >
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
                      className={`relative flex flex-col items-center gap-2 rounded-[20px] border p-3 text-center transition-all ${
                        isSelected
                          ? `${accent.ring} ${accent.bg}`
                          : "border-[#E8DFD9] bg-white hover:border-[#D3C6BE]"
                      }`}
                    >
                      {renderMethodIcon(method)}
                      <span className="text-xs font-bold text-[#2D2C2B]">
                        {meta.label}
                      </span>
                      {isSelected && (
                        <span
                          className={`absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full text-white ${accent.checkBg}`}
                        >
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Channel-Specific Checkout Panel */}
            <div className="mt-4">
              <AnimatePresence mode="wait">
                {selectedMethod === "wechat" && (
                  <motion.div
                    key="wechat-panel"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="rounded-[24px] border border-[#07C160]/30 bg-white p-4 hs-card-shadow sm:p-5"
                  >
                    <div className="flex flex-col items-center gap-4 sm:flex-row">
                      <MockQrCode accentColor="#07C160" />
                      <div className="flex-1 text-center sm:text-left">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E7F7EE] px-2.5 py-0.5 text-[11px] font-bold text-[#01753A]">
                          微信支付模拟收银台
                        </div>
                        <div className="mt-2 flex items-baseline justify-center gap-2 sm:justify-start">
                          <span className="text-xs font-medium text-[#8E8883]">
                            商户：Arkon Health
                          </span>
                        </div>
                        <div className="mt-1 text-2xl font-bold text-[#2D2C2B] tabular-nums">
                          ¥{amountYuan}
                          <span className="ml-1.5 text-xs font-medium text-[#8E8883]">
                            / {activePlan.name}
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#65615E]">
                          模拟收银台：扫码或点击下方按钮完成模拟授权（演示环境无真实扣费）。
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}

                {selectedMethod === "alipay" && (
                  <motion.div
                    key="alipay-panel"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="rounded-[24px] border border-[#1677FF]/30 bg-white p-4 hs-card-shadow sm:p-5"
                  >
                    <div className="flex flex-col items-center gap-4 sm:flex-row">
                      <MockQrCode accentColor="#1677FF" />
                      <div className="flex-1 text-center sm:text-left">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F6FF] px-2.5 py-0.5 text-[11px] font-bold text-[#0052CC]">
                          支付宝模拟收银台
                        </div>
                        <div className="mt-1.5 text-xs font-medium text-[#8E8883]">
                          账单摘要：Arkon Health · {activePlan.name}
                        </div>
                        <div className="mt-1 text-2xl font-bold text-[#2D2C2B] tabular-nums">
                          ¥{amountYuan}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#65615E]">
                          模拟收银台：扫码或点击下方按钮完成模拟付款。
                        </p>
                      </div>
                    </div>

                    <label className="mt-4 block">
                      <span className="text-xs font-semibold text-[#65615E]">
                        支付宝账号 / 邮箱（选填，仅前端演示展示）
                      </span>
                      <input
                        type="text"
                        placeholder="demo@alipay.com"
                        value={alipayAccount}
                        disabled={submitting}
                        onChange={(e) => setAlipayAccount(e.target.value)}
                        className="mt-1.5 w-full rounded-[14px] border border-[#E8DFD9] bg-[#F9F4F2] px-3.5 py-2.5 text-sm font-medium text-[#2D2C2B] placeholder:text-[#8E8883] focus:border-[#1677FF] focus:bg-white focus:outline-none"
                      />
                    </label>
                  </motion.div>
                )}

                {selectedMethod === "credit_card" && (
                  <motion.div
                    key="card-panel"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="rounded-[24px] border border-[#E8DFD9] bg-white p-4 hs-card-shadow sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2D2C2B]">
                        <CreditCard className="h-4 w-4 text-[#FF7E1D]" />
                        模拟银行卡信息
                      </span>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleFillDemoCard}
                        className="inline-flex items-center gap-1 rounded-full bg-[#FFF7D6] px-3 py-1 text-[11px] font-bold text-[#9A5B00] transition-colors hover:bg-[#FFCE00]/45"
                      >
                        <Sparkles className="h-3 w-3 text-[#FF7E1D]" />
                        一键填入测试卡号
                      </button>
                    </div>

                    <div className="mt-3.5 space-y-3">
                      {/* Card Number */}
                      <label className="block">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#65615E]">
                            卡号（16 位数字）
                          </span>
                          {cardBrand && (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${cardBrand.style}`}
                            >
                              {cardBrand.label}
                            </span>
                          )}
                        </div>
                        <input
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          placeholder="4242 4242 4242 4242"
                          value={cardNumber}
                          disabled={submitting}
                          onChange={(e) =>
                            setCardNumber(formatCardNumber(e.target.value))
                          }
                          className="mt-1.5 w-full rounded-[14px] border border-[#E8DFD9] bg-[#F9F4F2] px-3.5 py-2.5 text-sm font-semibold tracking-wider text-[#2D2C2B] tabular-nums placeholder:text-[#8E8883] focus:border-[#2D2C2B] focus:bg-white focus:outline-none"
                        />
                      </label>

                      {/* Cardholder Name */}
                      <label className="block">
                        <span className="text-xs font-semibold text-[#65615E]">
                          持卡人姓名
                        </span>
                        <input
                          type="text"
                          autoComplete="off"
                          placeholder="DEMO USER"
                          value={cardHolder}
                          disabled={submitting}
                          onChange={(e) => setCardHolder(e.target.value)}
                          className="mt-1.5 w-full rounded-[14px] border border-[#E8DFD9] bg-[#F9F4F2] px-3.5 py-2.5 text-sm font-medium text-[#2D2C2B] placeholder:text-[#8E8883] focus:border-[#2D2C2B] focus:bg-white focus:outline-none"
                        />
                      </label>

                      {/* Expiry & CVC */}
                      <div className="grid grid-cols-2 gap-3">
                        <label className="block">
                          <span className="text-xs font-semibold text-[#65615E]">
                            有效期（MM/YY）
                          </span>
                          <input
                            type="text"
                            inputMode="numeric"
                            autoComplete="off"
                            placeholder="12/28"
                            value={cardExpiry}
                            disabled={submitting}
                            onChange={(e) =>
                              setCardExpiry(formatExpiry(e.target.value))
                            }
                            className="mt-1.5 w-full rounded-[14px] border border-[#E8DFD9] bg-[#F9F4F2] px-3.5 py-2.5 text-sm font-semibold text-[#2D2C2B] tabular-nums placeholder:text-[#8E8883] focus:border-[#2D2C2B] focus:bg-white focus:outline-none"
                          />
                        </label>
                        <label className="block">
                          <span className="text-xs font-semibold text-[#65615E]">
                            安全码（CVC）
                          </span>
                          <input
                            type="text"
                            inputMode="numeric"
                            autoComplete="off"
                            maxLength={4}
                            placeholder="424"
                            value={cardCvc}
                            disabled={submitting}
                            onChange={(e) =>
                              setCardCvc(
                                e.target.value.replace(/\D/g, "").slice(0, 4),
                              )
                            }
                            className="mt-1.5 w-full rounded-[14px] border border-[#E8DFD9] bg-[#F9F4F2] px-3.5 py-2.5 text-sm font-semibold text-[#2D2C2B] tabular-nums placeholder:text-[#8E8883] focus:border-[#2D2C2B] focus:bg-white focus:outline-none"
                          />
                        </label>
                      </div>
                    </div>

                    <p className="mt-3 rounded-[12px] bg-[#FFF4E5] px-3 py-2 text-[11px] font-medium text-[#8A4A07]">
                      演示环境，请勿输入真实银行卡信息；卡号与安全码仅在浏览器本地校验，绝不发送给后端。
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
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
            <div className="mt-5 space-y-2.5">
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
                    使用{activeMethod.label}模拟支付 ¥{amountYuan}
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
