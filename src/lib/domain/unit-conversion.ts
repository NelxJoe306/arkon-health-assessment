export interface FeetInches {
  feet: number;
  inches: number;
}

export interface GentleBmiInsight {
  label: string;
  tone: string;
  note: string;
  percent: number;
}

export function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function cmToFeetInches(cm: number): FeetInches {
  if (!Number.isFinite(cm) || cm <= 0) {
    return { feet: 0, inches: 0 };
  }
  const totalInches = cm / 2.54;
  let feet = Math.floor(totalInches / 12);
  let inches = round1(totalInches - feet * 12);
  if (inches >= 12) {
    feet += Math.floor(inches / 12);
    inches = round1(inches % 12);
  }
  return { feet, inches };
}

export function feetInchesToCm(feet: number, inches: number): number {
  if (!Number.isFinite(feet) || !Number.isFinite(inches)) {
    return Number.NaN;
  }
  return round1((feet * 12 + inches) * 2.54);
}

export function kgToLbs(kg: number): number {
  if (!Number.isFinite(kg)) {
    return Number.NaN;
  }
  return round1(kg / 0.45359237);
}

export function lbsToKg(lbs: number): number {
  if (!Number.isFinite(lbs)) {
    return Number.NaN;
  }
  return round1(lbs * 0.45359237);
}

export function getGentleBmiInsight(bmi: number | null): GentleBmiInsight {
  if (bmi === null || !Number.isFinite(bmi) || bmi <= 0) {
    return {
      label: "输入身高与体重后实时预览",
      tone: "bg-[#F2ECE8] text-[#65615E]",
      note: "我们仅用 BMI 作为温和的基线参考，不会给出焦虑评判。",
      percent: 50,
    };
  }
  const percent = Math.max(5, Math.min(95, ((bmi - 15) / 22) * 100));
  if (bmi < 18.5) {
    return {
      label: "偏轻区间",
      tone: "bg-[#E6F6FF] text-[#0066A6]",
      note: "当前体重偏轻，建议优先关注营养均衡与力量储备，循序渐进提升体能。",
      percent,
    };
  }
  if (bmi < 25) {
    return {
      label: "健康区间",
      tone: "bg-[#E7F7EE] text-[#01753A]",
      note: "很棒的身体基础！接下来只需温和调整日常节奏与饮食结构。",
      percent,
    };
  }
  if (bmi < 30) {
    return {
      label: "温和调整区间",
      tone: "bg-[#FFF7D6] text-[#9A5B00]",
      note: "我们可以通过每周不超过 0.75 kg 的安全速率稳步减脂，轻松无压力。",
      percent,
    };
  }
  return {
    label: "护关节优先区间",
    tone: "bg-[#FFF4E5] text-[#B8630B]",
    note: "我们将优先为你匹配低冲击、护关节的运动节奏与可持续热量方案。",
    percent,
  };
}
