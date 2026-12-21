"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  DemoGateModal,
  hasCompletedAssessment,
} from "@/components/DemoGateModal";
import { SunOrbLogo } from "@/components/HeadspaceArtwork";

export const PAID_DEMO_SESSION_ID = "11111111-1111-4111-8111-111111111111";
export const FREE_DEMO_SESSION_ID = "22222222-2222-4222-8222-222222222222";
/** Sticky offset matching Navbar height (py-4 + h-9 logo ≈ 68px) */
export const NAVBAR_STICKY_TOP_CLASS = "top-[68px]";

interface NavbarProps {
  activePath?: "home" | "assess" | "result";
}

export function Navbar({ activePath = "home" }: NavbarProps) {
  const router = useRouter();
  const [gateOpen, setGateOpen] = useState(false);

  function handleDemoNavigate(href: string) {
    if (!hasCompletedAssessment()) {
      setGateOpen(true);
      return;
    }
    router.push(href);
  }

  return (
    <>
      <header className="sticky top-0 z-30 bg-[#F9F4F2]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="group flex items-center gap-3 focus:outline-none"
          >
            <SunOrbLogo className="h-9 w-9 transition-transform duration-300 group-hover:scale-105" />
            <span className="text-lg font-extrabold tracking-tight text-[#2D2C2B]">
              Arkon Health
            </span>
          </Link>

          <nav className="hidden items-center gap-1.5 md:flex">
            <button
              type="button"
              onClick={() =>
                handleDemoNavigate(`/result/${FREE_DEMO_SESSION_ID}`)
              }
              className="rounded-full px-4 py-2 text-sm font-semibold text-[#65615E] transition-colors hover:bg-[#EFE7E2] hover:text-[#2D2C2B]"
            >
              免费示例
            </button>
            <button
              type="button"
              onClick={() =>
                handleDemoNavigate(`/result/${PAID_DEMO_SESSION_ID}`)
              }
              className="rounded-full px-4 py-2 text-sm font-semibold text-[#65615E] transition-colors hover:bg-[#EFE7E2] hover:text-[#2D2C2B]"
            >
              会员示例
            </button>
            {activePath !== "assess" && (
              <Link
                href="/assess"
                className="ml-2 rounded-full bg-[#0061EF] px-6 py-2.5 text-sm font-bold text-white transition-all hover:bg-[#0052CC] active:scale-[0.98]"
              >
                开始测评
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2 md:hidden">
            {activePath !== "assess" && (
              <Link
                href="/assess"
                className="rounded-full bg-[#0061EF] px-4 py-2 text-xs font-bold text-white transition-all hover:bg-[#0052CC]"
              >
                开始测评
              </Link>
            )}
          </div>
        </div>
      </header>

      <DemoGateModal open={gateOpen} onClose={() => setGateOpen(false)} />
    </>
  );
}
