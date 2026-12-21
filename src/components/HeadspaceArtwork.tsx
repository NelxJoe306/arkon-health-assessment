"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

const STICKMAN_STAGES = [
  { id: 0, label: "起步 · FAT", word: "FAT" },
  { id: 1, label: "坚持锻炼", word: "MOVE" },
  { id: 2, label: "精壮 · FIT", word: "FIT" },
] as const;

export function FatToFitStickmanHero({
  className = "w-full",
}: {
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [stage, setStage] = useState<number>(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion || paused) return;
    const timer = setInterval(() => {
      setStage((prev) => (prev + 1) % 3);
    }, 2400);
    return () => clearInterval(timer);
  }, [prefersReducedMotion, paused]);

  const spring = { type: "spring" as const, stiffness: 220, damping: 22 };

  // Stage-driven geometry:
  // Stage 0 (FAT / A-shape): round torso, hands on hips, wide A-stance legs
  // Stage 1 (TRAINING): trimmer torso, lifting mini dumbbells with energy sparks
  // Stage 2 (FIT / I-shape): athletic V-slim straight torso, straight I-stance legs, confident arms raised
  const torsoRx = stage === 0 ? 40 : stage === 1 ? 24 : 14;
  const torsoRy = stage === 0 ? 46 : stage === 1 ? 45 : 44;
  const shoulderWidth = stage === 0 ? 22 : stage === 1 ? 26 : 24;
  const leftLegPath =
    stage === 0
      ? "M204 208 Q192 246 184 278"
      : stage === 1
        ? "M209 208 Q202 244 198 278"
        : "M214 208 L213 278";
  const rightLegPath =
    stage === 0
      ? "M236 208 Q248 246 256 278"
      : stage === 1
        ? "M231 208 Q238 244 242 278"
        : "M226 208 L227 278";
  const leftArmPath =
    stage === 0
      ? "M196 148 Q164 168 182 192"
      : stage === 1
        ? "M196 144 Q168 148 164 122"
        : "M202 142 Q178 124 184 96";
  const rightArmPath =
    stage === 0
      ? "M244 148 Q276 168 258 192"
      : stage === 1
        ? "M244 144 Q272 148 276 122"
        : "M238 142 Q262 124 256 96";

  const showDumbbells = stage === 1 || stage === 2;
  const leftDumbbellPos = stage === 1 ? { x: 164, y: 120 } : { x: 184, y: 94 };
  const rightDumbbellPos = stage === 1 ? { x: 276, y: 120 } : { x: 256, y: 94 };

  return (
    <div className={`select-none ${className}`}>
      <div className="relative overflow-hidden rounded-[28px] bg-[#FFCE00] p-3 sm:p-4">
        {/* Soft warm sunshine arc accents */}
        <svg
          viewBox="0 0 440 330"
          fill="none"
          role="img"
          aria-label="从 FAT 到 FIT 的友善火柴人锻炼蜕变动画"
          className="h-auto w-full"
        >
          <defs>
            <linearGradient id="fatFitBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFD62E" />
              <stop offset="100%" stopColor="#FFBE00" />
            </linearGradient>
          </defs>
          <rect width="440" height="330" rx="24" fill="url(#fatFitBg)" />
          <circle cx="388" cy="48" r="76" fill="#FFE67A" fillOpacity="0.45" />
          <circle cx="52" cy="296" r="88" fill="#FF7E1D" fillOpacity="0.14" />

          {/* Subtle ground shadow */}
          <motion.ellipse
            cx={220}
            cy={284}
            animate={{ rx: stage === 0 ? 58 : stage === 1 ? 46 : 30 }}
            transition={spring}
            ry={7}
            fill="#2D2C2B"
            fillOpacity="0.16"
          />

          {/* Bold Poster Letter F (Left) */}
          <text
            x="38"
            y="246"
            fill="#2D2C2B"
            fontSize="168"
            fontWeight="900"
            letterSpacing="-6"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            F
          </text>

          {/* Bold Poster Letter T (Right) */}
          <text
            x="306"
            y="246"
            fill="#2D2C2B"
            fontSize="168"
            fontWeight="900"
            letterSpacing="-6"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            T
          </text>

          {/* Center Animated Friendly Stickman Character */}
          <motion.g
            animate={
              !prefersReducedMotion && stage === 1
                ? { y: [0, -7, 0] }
                : { y: 0 }
            }
            transition={
              stage === 1
                ? { duration: 0.75, repeat: Infinity, ease: "easeInOut" }
                : spring
            }
          >
            {/* Legs (A-stance -> active -> straight I-stance) */}
            <motion.path
              animate={{ d: leftLegPath }}
              transition={spring}
              stroke="#2D2C2B"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <motion.path
              animate={{ d: rightLegPath }}
              transition={spring}
              stroke="#2D2C2B"
              strokeWidth="12"
              strokeLinecap="round"
            />

            {/* Torso morphing smoothly from round A-body to trim I-body */}
            <motion.ellipse
              cx={220}
              cy={172}
              animate={{ rx: torsoRx, ry: torsoRy }}
              transition={spring}
              fill="#2D2C2B"
            />

            {/* Athletic shoulder bar hint in FIT / TRAINING stages */}
            <motion.line
              y1={142}
              y2={142}
              animate={{
                x1: 220 - shoulderWidth,
                x2: 220 + shoulderWidth,
              }}
              transition={spring}
              stroke="#2D2C2B"
              strokeWidth="14"
              strokeLinecap="round"
            />

            {/* Arms */}
            <motion.path
              animate={{ d: leftArmPath }}
              transition={spring}
              stroke="#2D2C2B"
              strokeWidth="11"
              strokeLinecap="round"
              fill="none"
            />
            <motion.path
              animate={{ d: rightArmPath }}
              transition={spring}
              stroke="#2D2C2B"
              strokeWidth="11"
              strokeLinecap="round"
              fill="none"
            />

            {/* Mini dumbbells during training & FIT celebration */}
            <motion.g
              animate={{
                opacity: showDumbbells ? 1 : 0,
                scale: showDumbbells ? 1 : 0.4,
              }}
              transition={spring}
            >
              <motion.g
                animate={{ x: leftDumbbellPos.x, y: leftDumbbellPos.y }}
                transition={spring}
              >
                <line
                  x1="-14"
                  y1="0"
                  x2="14"
                  y2="0"
                  stroke="#FF7E1D"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
                <rect x="-18" y="-8" width="7" height="16" rx="3" fill="#2D2C2B" />
                <rect x="11" y="-8" width="7" height="16" rx="3" fill="#2D2C2B" />
              </motion.g>
              <motion.g
                animate={{ x: rightDumbbellPos.x, y: rightDumbbellPos.y }}
                transition={spring}
              >
                <line
                  x1="-14"
                  y1="0"
                  x2="14"
                  y2="0"
                  stroke="#FF7E1D"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
                <rect x="-18" y="-8" width="7" height="16" rx="3" fill="#2D2C2B" />
                <rect x="11" y="-8" width="7" height="16" rx="3" fill="#2D2C2B" />
              </motion.g>
            </motion.g>

            {/* Friendly Headspace-style smiling head + orange sweatband */}
            <g>
              <circle cx="220" cy="96" r="28" fill="#2D2C2B" />
              {/* Vibrant orange headband */}
              <path
                d="M194 86C204 80 236 80 246 86"
                stroke="#FF7E1D"
                strokeWidth="7"
                strokeLinecap="round"
              />
              {/* Warm smiling face */}
              <circle cx="211" cy="97" r="2.8" fill="#FFFDF9" />
              <circle cx="229" cy="97" r="2.8" fill="#FFFDF9" />
              <path
                d={
                  stage === 2
                    ? "M211 106C215 112 225 112 229 106"
                    : "M213 106C216 110 224 110 227 106"
                }
                stroke="#FFFDF9"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </g>
          </motion.g>

          {/* Energy sparkles during TRAINING & FIT */}
          <motion.g
            animate={{
              opacity: stage >= 1 ? 1 : 0,
              scale: stage >= 1 ? 1 : 0.5,
            }}
            transition={spring}
          >
            <circle cx="164" cy="70" r="6" fill="#FF7E1D" />
            <circle cx="278" cy="68" r="5.5" fill="#FFFFFF" />
            <circle
              cx="220"
              cy="46"
              r="6.5"
              fill={stage === 2 ? "#01A652" : "#FF7E1D"}
            />
          </motion.g>

          {/* Top subtle stage word badge */}
          <g>
            <rect
              x="176"
              y="14"
              width="88"
              height="24"
              rx="12"
              fill="#2D2C2B"
              fillOpacity="0.1"
            />
            <text
              x="220"
              y="30"
              textAnchor="middle"
              fill="#2D2C2B"
              fontSize="11"
              fontWeight="800"
              letterSpacing="1.5"
            >
              {stage === 0 ? "F · A · T" : stage === 1 ? "动起来 !" : "F · I · T"}
            </text>
          </g>
        </svg>

        {/* 3 Interactive Stage Pills */}
        <div className="mt-2.5 flex items-center justify-center gap-1.5">
          {STICKMAN_STAGES.map((item) => {
            const active = stage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setStage(item.id);
                  setPaused(true);
                }}
                className={`relative rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? "text-white"
                    : "bg-white/60 text-[#2D2C2B] hover:bg-white/90"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="fat-fit-stage-pill"
                    transition={{ type: "spring", stiffness: 360, damping: 28 }}
                    className="absolute inset-0 rounded-full bg-[#2D2C2B]"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function SunOrbLogo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="20" cy="20" r="18" fill="#FF7E1D" />
      <circle cx="14.5" cy="17.5" r="2" fill="#2D2C2B" />
      <circle cx="25.5" cy="17.5" r="2" fill="#2D2C2B" />
      <path
        d="M15 23.5C16.5 26 23.5 26 25 23.5"
        stroke="#2D2C2B"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function HeroWellnessIllustration({
  className = "w-full max-w-[440px]",
}: {
  className?: string;
}) {
  return (
    <div className={`relative select-none ${className}`}>
      <svg
        viewBox="0 0 440 360"
        fill="none"
        role="img"
        aria-label="暖阳与呼吸球健康陪伴插画"
        className="h-auto w-full"
      >
        {/* Warm rounded backdrop */}
        <rect width="440" height="360" rx="32" fill="#FFF7D6" />
        {/* Soft horizon hills */}
        <path
          d="M0 266C85 236 168 242 246 270C318 296 382 288 440 258V328C440 345.673 425.673 360 408 360H32C14.3269 360 0 345.673 0 328V266Z"
          fill="#FFCE00"
          fillOpacity="0.45"
        />
        <path
          d="M0 295C110 272 225 280 325 304C372 315 410 314 440 305V328C440 345.673 425.673 360 408 360H32C14.3269 360 0 345.673 0 328V295Z"
          fill="#FF7E1D"
          fillOpacity="0.22"
        />

        {/* Floating calm sky cloud orb */}
        <motion.g
          animate={{ y: [0, -7, 0] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
        >
          <circle cx="94" cy="96" r="36" fill="#00A4FF" />
          <path
            d="M82 94C84 91 88 91 90 94"
            stroke="#2D2C2B"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M98 94C100 91 104 91 106 94"
            stroke="#2D2C2B"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M89 104C91.5 106.5 96.5 106.5 99 104"
            stroke="#2D2C2B"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </motion.g>

        {/* Center warm sun-orange orb character */}
        <motion.g
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 4.6, repeat: Infinity, ease: "easeInOut" }}
        >
          <circle cx="228" cy="176" r="82" fill="#FF7E1D" />
          <circle cx="204" cy="166" r="6" fill="#2D2C2B" />
          <circle cx="252" cy="166" r="6" fill="#2D2C2B" />
          <ellipse
            cx="192"
            cy="182"
            rx="9"
            ry="5"
            fill="#FFCE00"
            fillOpacity="0.7"
          />
          <ellipse
            cx="264"
            cy="182"
            rx="9"
            ry="5"
            fill="#FFCE00"
            fillOpacity="0.7"
          />
          <path
            d="M208 190C216 202 240 202 248 190"
            stroke="#2D2C2B"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </motion.g>

        {/* Sage wellness companion orb */}
        <motion.g
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
        >
          <rect x="314" y="196" width="84" height="84" rx="42" fill="#01A652" />
          <circle cx="343" cy="233" r="4" fill="#FFFFFF" />
          <circle cx="369" cy="233" r="4" fill="#FFFFFF" />
          <path
            d="M346 247C351 253 361 253 366 247"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </motion.g>

        {/* Lavender balance pebble */}
        <motion.g
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        >
          <rect x="52" y="210" width="76" height="54" rx="27" fill="#9E65C6" />
          <circle cx="78" cy="235" r="3.5" fill="#FFFFFF" />
          <circle cx="102" cy="235" r="3.5" fill="#FFFFFF" />
          <path
            d="M84 244C87.5 247 92.5 247 96 244"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </motion.g>

        {/* Subtle sparkle stars */}
        <circle cx="346" cy="88" r="7" fill="#FFCE00" />
        <circle cx="368" cy="112" r="4.5" fill="#FF7E1D" />
        <circle cx="132" cy="170" r="5" fill="#FFFFFF" />
      </svg>
    </div>
  );
}

export function WorkoutCardArt({
  variant,
}: {
  variant: "morning" | "knee" | "neck";
}) {
  if (variant === "morning") {
    return (
      <svg viewBox="0 0 120 88" fill="none" aria-hidden="true" className="h-20 w-28">
        <rect width="120" height="88" rx="20" fill="#FFF7D6" />
        <circle cx="60" cy="48" r="24" fill="#FF7E1D" />
        <path
          d="M60 12V20M28 48H20M100 48H92M37 25L31 19M83 25L89 19"
          stroke="#FFCE00"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="53" cy="46" r="2.6" fill="#2D2C2B" />
        <circle cx="67" cy="46" r="2.6" fill="#2D2C2B" />
        <path
          d="M54 54C57 57.5 63 57.5 66 54"
          stroke="#2D2C2B"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (variant === "knee") {
    return (
      <svg viewBox="0 0 120 88" fill="none" aria-hidden="true" className="h-20 w-28">
        <rect width="120" height="88" rx="20" fill="#E7F7EE" />
        <rect x="26" y="24" width="68" height="44" rx="22" fill="#01A652" />
        <circle cx="49" cy="44" r="3" fill="#FFFFFF" />
        <circle cx="71" cy="44" r="3" fill="#FFFFFF" />
        <path
          d="M53 53C57 57 63 57 67 53"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="94" cy="24" r="8" fill="#FFCE00" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 88" fill="none" aria-hidden="true" className="h-20 w-28">
      <rect width="120" height="88" rx="20" fill="#F4EEFA" />
      <circle cx="60" cy="46" r="24" fill="#9E65C6" />
      <path
        d="M50 43C52 40.5 55 40.5 57 43M63 43C65 40.5 68 40.5 70 43"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M54 53C57 56 63 56 66 53"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="30" cy="26" r="7" fill="#00A4FF" />
    </svg>
  );
}

export function CalmCelebrationArt({ className = "h-16 w-16" }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 72" fill="none" aria-hidden="true" className={className}>
      <circle cx="36" cy="36" r="32" fill="#FFF7D6" />
      <circle cx="36" cy="38" r="21" fill="#FF7E1D" />
      <circle cx="29" cy="35" r="2.6" fill="#2D2C2B" />
      <circle cx="43" cy="35" r="2.6" fill="#2D2C2B" />
      <path
        d="M30 43C33 46.5 39 46.5 42 43"
        stroke="#2D2C2B"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="16" cy="18" r="4" fill="#01A652" />
      <circle cx="57" cy="17" r="4.5" fill="#00A4FF" />
      <circle cx="58" cy="54" r="3.5" fill="#FFCE00" />
    </svg>
  );
}

export function WechatPayIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
      <rect width="28" height="28" rx="8" fill="#07C160" />
      <path
        d="M11.6 8.5C8.2 8.5 5.5 10.7 5.5 13.5C5.5 15 6.3 16.4 7.7 17.3L7.1 19.2L9.2 18.2C9.9 18.4 10.7 18.5 11.6 18.5C11.9 18.5 12.2 18.5 12.5 18.4C12.3 17.9 12.2 17.3 12.2 16.8C12.2 14.3 14.5 12.3 17.4 12.3C17.6 12.3 17.8 12.3 18 12.3C17.4 10.1 14.8 8.5 11.6 8.5Z"
        fill="#FFFFFF"
      />
      <path
        d="M17.5 13.2C14.9 13.2 12.8 14.9 12.8 17C12.8 19.1 14.9 20.8 17.5 20.8C18.2 20.8 18.9 20.7 19.5 20.5L21.2 21.4L20.7 19.8C21.7 19.1 22.3 18.1 22.3 17C22.3 14.9 20.2 13.2 17.5 13.2Z"
        fill="#FFFFFF"
        fillOpacity="0.92"
      />
    </svg>
  );
}

export function AlipayIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
      <rect width="28" height="28" rx="8" fill="#1677FF" />
      <path
        d="M14 7.5V10.5M9 10.5H19M10 13.5H18C17.4 15.8 15.8 17.8 13.5 19.2C11.7 20.2 9.4 20.5 8.5 19.2C7.8 18.2 8.7 16.7 10.8 16.5C13.2 16.3 16.6 17.8 20.5 19.6"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CreditCardIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" className={className}>
      <rect width="28" height="28" rx="8" fill="#2D2C2B" />
      <rect
        x="5.5"
        y="8.5"
        width="17"
        height="11"
        rx="2.5"
        stroke="#FFFFFF"
        strokeWidth="1.8"
      />
      <path d="M5.5 12.2H22.5" stroke="#FFCE00" strokeWidth="2.2" />
      <path
        d="M8.5 16.5H12.5"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
