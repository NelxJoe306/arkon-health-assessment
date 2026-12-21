"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { SunOrbLogo } from "@/components/HeadspaceArtwork";

export const COMPLETED_ASSESSMENT_KEY = "arkon_has_completed_assessment";

export function hasCompletedAssessment(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(COMPLETED_ASSESSMENT_KEY) === "1";
  } catch {
    return false;
  }
}

export function markAssessmentCompleted(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(COMPLETED_ASSESSMENT_KEY, "1");
  } catch {
    // Ignore storage errors
  }
}

interface DemoGateModalProps {
  open: boolean;
  onClose: () => void;
}

export function DemoGateModal({ open, onClose }: DemoGateModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-gate-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#2D2C2B]/45 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: "spring", stiffness: 340, damping: 28 }}
            className="relative z-10 w-full max-w-sm rounded-[28px] bg-white p-6 text-center hs-card-shadow-lg sm:p-7"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF7D6]">
              <SunOrbLogo className="h-10 w-10" />
            </div>

            <h2
              id="demo-gate-title"
              className="mt-4 text-xl font-bold tracking-[-0.02em] text-[#2D2C2B]"
            >
              先测一测你自己的吧
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-[#65615E]">
              你还没有生成自己的健康测评，先花 30 秒完成 4
              步测评，看看属于你的真实结果吧。
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row-reverse sm:justify-center">
              <Link
                href="/assess"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0061EF] px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-[#0052CC] active:scale-[0.98]"
              >
                前往测评
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-[#E8DFD9] bg-white px-6 py-3 text-sm font-semibold text-[#65615E] transition-colors hover:bg-[#F2ECE8] hover:text-[#2D2C2B]"
              >
                退出
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
