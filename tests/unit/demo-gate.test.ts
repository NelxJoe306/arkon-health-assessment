import { afterEach, describe, expect, it, vi } from "vitest";
import {
  COMPLETED_ASSESSMENT_KEY,
  hasCompletedAssessment,
  markAssessmentCompleted,
} from "@/components/DemoGateModal";

describe("DemoGateModal completion helpers", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns false and does not throw in SSR environment (window is undefined)", () => {
    vi.stubGlobal("window", undefined);
    expect(hasCompletedAssessment()).toBe(false);
    expect(() => markAssessmentCompleted()).not.toThrow();
  });

  it("reads and writes completion state via window.localStorage", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, val: string) => {
          store.set(key, val);
        },
      },
    });

    // Initially incomplete
    expect(hasCompletedAssessment()).toBe(false);

    // Non-"1" value is treated as incomplete
    store.set(COMPLETED_ASSESSMENT_KEY, "0");
    expect(hasCompletedAssessment()).toBe(false);

    // Marking completed sets key to "1"
    markAssessmentCompleted();
    expect(store.get(COMPLETED_ASSESSMENT_KEY)).toBe("1");
    expect(hasCompletedAssessment()).toBe(true);
  });

  it("gracefully handles localStorage security/quota errors without throwing", () => {
    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => {
          throw new Error("SecurityError: storage disabled");
        },
        setItem: () => {
          throw new Error("QuotaExceededError");
        },
      },
    });

    expect(hasCompletedAssessment()).toBe(false);
    expect(() => markAssessmentCompleted()).not.toThrow();
  });
});
