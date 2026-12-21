import type { PaymentMethod, PlanCode } from "@/lib/validation/schemas";

export interface PlanDefinition {
  code: PlanCode;
  name: string;
  durationDays: number;
  amountCents: number;
  currency: "CNY";
  badge?: string;
}

export const PLAN_CATALOG: Record<PlanCode, PlanDefinition> = {
  trial_1w: {
    code: "trial_1w",
    name: "7天轻享体验",
    durationDays: 7,
    amountCents: 1900,
    currency: "CNY",
  },
  monthly_4w: {
    code: "monthly_4w",
    name: "4周标准蜕变计划",
    durationDays: 28,
    amountCents: 4900,
    currency: "CNY",
    badge: "最受欢迎",
  },
  quarterly_12w: {
    code: "quarterly_12w",
    name: "12周深度定制计划",
    durationDays: 84,
    amountCents: 11900,
    currency: "CNY",
    badge: "性价比最高",
  },
};

export interface PaymentMethodMeta {
  code: PaymentMethod;
  label: string;
  description: string;
}

export const PAYMENT_METHOD_CATALOG: Record<PaymentMethod, PaymentMethodMeta> = {
  wechat: {
    code: "wechat",
    label: "微信支付",
    description: "推荐使用，一键模拟授权解锁",
  },
  alipay: {
    code: "alipay",
    label: "支付宝",
    description: "快速安全模拟支付通道",
  },
  credit_card: {
    code: "credit_card",
    label: "通用信用卡",
    description: "支持 Visa / Mastercard / 银联模拟支付",
  },
};
