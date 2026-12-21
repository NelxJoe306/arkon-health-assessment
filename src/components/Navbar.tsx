import Link from "next/link";
import { SunOrbLogo } from "@/components/HeadspaceArtwork";

export const PAID_DEMO_SESSION_ID = "11111111-1111-4111-8111-111111111111";
export const FREE_DEMO_SESSION_ID = "22222222-2222-4222-8222-222222222222";

interface NavbarProps {
  activePath?: "home" | "assess" | "result";
}

export function Navbar({ activePath = "home" }: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E8DFD9]/80 bg-[#F9F4F2]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link
          href="/"
          className="group flex items-center gap-2.5 focus:outline-none"
        >
          <SunOrbLogo className="h-9 w-9 transition-transform duration-300 group-hover:scale-105" />
          <div className="flex flex-col">
            <span className="text-base font-bold tracking-tight text-[#2D2C2B]">
              Arkon Health
            </span>
            <span className="text-[11px] font-medium text-[#8E8883]">
              温和科学的个人健康计划
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-2 md:flex">
          <Link
            href={`/result/${FREE_DEMO_SESSION_ID}`}
            className="rounded-full px-4 py-2 text-sm font-medium text-[#65615E] transition-colors hover:bg-[#F2ECE8] hover:text-[#2D2C2B]"
          >
            免费报告示例
          </Link>
          <Link
            href={`/result/${PAID_DEMO_SESSION_ID}`}
            className="rounded-full px-4 py-2 text-sm font-medium text-[#65615E] transition-colors hover:bg-[#F2ECE8] hover:text-[#2D2C2B]"
          >
            会员完整示例
          </Link>
          {activePath !== "assess" && (
            <Link
              href="/assess"
              className="ml-1 rounded-full bg-[#0061EF] px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#0052CC] active:scale-[0.98]"
            >
              开始 4 步测评
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          {activePath !== "assess" && (
            <Link
              href="/assess"
              className="rounded-full bg-[#0061EF] px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-[#0052CC]"
            >
              开始测评
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
