import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { MotionProvider } from "@/components/MotionProvider";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Arkon Health — 温和科学的个性化健康评估与护关节训练计划",
  description:
    "告别冗长漏斗，60 秒完成 4 步健康测评，获取科学热量目标、逐周体重趋势预测与护关节定制训练方案。",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" className={plusJakartaSans.variable}>
      <body className="min-h-screen bg-[#F9F4F2] text-[#2D2C2B] antialiased selection:bg-[#FFCE00]/40 selection:text-[#2D2C2B]">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
