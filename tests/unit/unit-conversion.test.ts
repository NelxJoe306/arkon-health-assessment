import { describe, expect, it } from "vitest";
import {
  cmToFeetInches,
  feetInchesToCm,
  getGentleBmiInsight,
  kgToLbs,
  lbsToKg,
  round1,
} from "@/lib/domain/unit-conversion";

describe("unit-conversion utilities", () => {
  describe("cmToFeetInches & feetInchesToCm", () => {
    it("carries over to the next foot when rounded inches reaches 12 (e.g., 152.3cm / 182.8cm)", () => {
      // 152.3 / 2.54 = 59.9606 in -> 4 ft 11.96 in -> rounds to 4 ft 12.0 in -> carries to 5 ft 0 in
      expect(cmToFeetInches(152.3)).toEqual({ feet: 5, inches: 0 });
      // 182.8 / 2.54 = 71.9685 in -> 5 ft 11.97 in -> rounds to 5 ft 12.0 in -> carries to 6 ft 0 in
      expect(cmToFeetInches(182.8)).toEqual({ feet: 6, inches: 0 });
    });

    it("converts typical heights accurately and handles non-positive or non-finite inputs", () => {
      expect(cmToFeetInches(175.3)).toEqual({ feet: 5, inches: 9 });
      expect(cmToFeetInches(0)).toEqual({ feet: 0, inches: 0 });
      expect(cmToFeetInches(-10)).toEqual({ feet: 0, inches: 0 });
      expect(cmToFeetInches(Number.NaN)).toEqual({ feet: 0, inches: 0 });
      expect(cmToFeetInches(Number.POSITIVE_INFINITY)).toEqual({
        feet: 0,
        inches: 0,
      });

      expect(feetInchesToCm(5, 9)).toBe(175.3);
      expect(feetInchesToCm(6, 0)).toBe(182.9);
      expect(Number.isNaN(feetInchesToCm(Number.NaN, 5))).toBe(true);
    });
  });

  describe("kgToLbs & lbsToKg", () => {
    it("converts between kg and lbs with 1-decimal rounding and guards non-finite inputs", () => {
      expect(kgToLbs(80)).toBe(176.4);
      expect(lbsToKg(176.4)).toBe(80);
      expect(kgToLbs(58)).toBe(127.9);
      expect(lbsToKg(127.9)).toBe(58);
      expect(round1(12.34)).toBe(12.3);
      expect(round1(12.35)).toBe(12.4);
      expect(Number.isNaN(kgToLbs(Number.POSITIVE_INFINITY))).toBe(true);
      expect(Number.isNaN(lbsToKg(Number.NaN))).toBe(true);
    });
  });

  describe("getGentleBmiInsight boundaries", () => {
    it("classifies exact BMI thresholds (18.5, 25, 30) and null/invalid values", () => {
      expect(getGentleBmiInsight(null).label).toContain("实时预览");
      expect(getGentleBmiInsight(0).label).toContain("实时预览");
      expect(getGentleBmiInsight(Number.NaN).label).toContain("实时预览");

      expect(getGentleBmiInsight(18.4).label).toBe("偏轻区间");
      expect(getGentleBmiInsight(18.5).label).toBe("健康区间");
      expect(getGentleBmiInsight(24.9).label).toBe("健康区间");
      expect(getGentleBmiInsight(25.0).label).toBe("温和调整区间");
      expect(getGentleBmiInsight(29.9).label).toBe("温和调整区间");
      expect(getGentleBmiInsight(30.0).label).toBe("护关节优先区间");

      // Percent is clamped within [5, 95]
      expect(getGentleBmiInsight(10).percent).toBe(5);
      expect(getGentleBmiInsight(50).percent).toBe(95);
    });
  });
});
