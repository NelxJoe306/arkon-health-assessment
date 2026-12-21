"use client";

import { motion, useReducedMotion } from "framer-motion";

export function FatToFitStickmanHero({
  className = "w-full",
}: {
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className={`select-none ${className}`}>
      <div className="relative overflow-hidden rounded-[28px] bg-[#FFCE00] p-2.5 sm:p-3">
        <svg
          viewBox="0 0 420 348"
          fill="none"
          role="img"
          aria-label="三行并列展示从 FAT 到坚持锻炼再到 FIT 的友善火柴人蜕变海报"
          className="h-auto w-full"
        >
          <defs>
            <linearGradient id="fatFitPosterBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFD62E" />
              <stop offset="100%" stopColor="#FFBE00" />
            </linearGradient>
          </defs>

          {/* Warm Headspace yellow poster canvas */}
          <rect width="420" height="348" rx="22" fill="url(#fatFitPosterBg)" />
          <circle cx="376" cy="40" r="68" fill="#FFE885" fillOpacity="0.45" />
          <circle cx="44" cy="312" r="76" fill="#FF7E1D" fillOpacity="0.14" />

          {/* Subtle horizontal dividers between the 3 poster rows */}
          <line
            x1="36"
            y1="116"
            x2="384"
            y2="116"
            stroke="#2D2C2B"
            strokeOpacity="0.09"
            strokeWidth="1.5"
            strokeDasharray="4 6"
          />
          <line
            x1="36"
            y1="232"
            x2="384"
            y2="232"
            stroke="#2D2C2B"
            strokeOpacity="0.09"
            strokeWidth="1.5"
            strokeDasharray="4 6"
          />

          {/* ==================== ROW 1: FAT (A-shape, gentle breathing) ==================== */}
          <motion.g
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 24,
              delay: 0,
            }}
          >
            {/* Left F */}
            <text
              x="44"
              y="96"
              fill="#2D2C2B"
              fontSize="84"
              fontWeight="900"
              letterSpacing="-3"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              F
            </text>
            {/* Right T */}
            <text
              x="316"
              y="96"
              fill="#2D2C2B"
              fontSize="84"
              fontWeight="900"
              letterSpacing="-3"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              T
            </text>

            {/* Ground shadow */}
            <ellipse
              cx="210"
              cy="102"
              rx="34"
              ry="4"
              fill="#2D2C2B"
              fillOpacity="0.14"
            />

            {/* Friendly round A-shape stickman */}
            <motion.g
              animate={
                prefersReducedMotion
                  ? undefined
                  : { y: [0, -1.8, 0] }
              }
              transition={{
                duration: 2.6,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              {/* Wide A-stance legs */}
              <path
                d="M198 76 Q191 88 186 99"
                stroke="#2D2C2B"
                strokeWidth="7.5"
                strokeLinecap="round"
              />
              <path
                d="M222 76 Q229 88 234 99"
                stroke="#2D2C2B"
                strokeWidth="7.5"
                strokeLinecap="round"
              />
              {/* Round cute torso forming the middle of 'A' */}
              <ellipse cx="210" cy="61" rx="23" ry="22" fill="#2D2C2B" />
              {/* Hands on hips */}
              <path
                d="M192 50 Q174 59 185 71"
                stroke="#2D2C2B"
                strokeWidth="6.5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M228 50 Q246 59 235 71"
                stroke="#2D2C2B"
                strokeWidth="6.5"
                strokeLinecap="round"
                fill="none"
              />
              {/* Head + orange sweatband + warm smile */}
              <circle cx="210" cy="28" r="14.5" fill="#2D2C2B" />
              <path
                d="M197 23 C202 19.5 218 19.5 223 23"
                stroke="#FF7E1D"
                strokeWidth="3.8"
                strokeLinecap="round"
              />
              <circle cx="205.5" cy="28.5" r="1.6" fill="#FFFDF9" />
              <circle cx="214.5" cy="28.5" r="1.6" fill="#FFFDF9" />
              <path
                d="M206.5 33 C208.5 35.2 211.5 35.2 213.5 33"
                stroke="#FFFDF9"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </motion.g>
          </motion.g>

          {/* ==================== ROW 2: TRAINING (Trimming + Dumbbell Press) ==================== */}
          <motion.g
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 24,
              delay: 0.12,
            }}
          >
            {/* Left F */}
            <text
              x="44"
              y="212"
              fill="#2D2C2B"
              fontSize="84"
              fontWeight="900"
              letterSpacing="-3"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              F
            </text>
            {/* Right T */}
            <text
              x="316"
              y="212"
              fill="#2D2C2B"
              fontSize="84"
              fontWeight="900"
              letterSpacing="-3"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              T
            </text>

            {/* Ground shadow */}
            <ellipse
              cx="210"
              cy="218"
              rx="28"
              ry="4"
              fill="#2D2C2B"
              fillOpacity="0.14"
            />

            {/* Trimmer exercising stickman */}
            <motion.g
              animate={
                prefersReducedMotion
                  ? undefined
                  : { y: [0, -2.5, 0] }
              }
              transition={{
                duration: 1.1,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              {/* Medium stance legs */}
              <path
                d="M203 192 Q199 204 196 215"
                stroke="#2D2C2B"
                strokeWidth="7.5"
                strokeLinecap="round"
              />
              <path
                d="M217 192 Q221 204 224 215"
                stroke="#2D2C2B"
                strokeWidth="7.5"
                strokeLinecap="round"
              />
              {/* Trimmer torso */}
              <ellipse cx="210" cy="176" rx="14.5" ry="21" fill="#2D2C2B" />
              <line
                x1="196"
                y1="163"
                x2="224"
                y2="163"
                stroke="#2D2C2B"
                strokeWidth="8"
                strokeLinecap="round"
              />

              {/* Lifting arms + mini dumbbells moving gently up & down */}
              <motion.g
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { y: [0, -5, 0] }
                }
                transition={{
                  duration: 1.1,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                <path
                  d="M196 164 Q179 166 177 151"
                  stroke="#2D2C2B"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M224 164 Q241 166 243 151"
                  stroke="#2D2C2B"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  fill="none"
                />
                {/* Left dumbbell */}
                <line
                  x1="168"
                  y1="149"
                  x2="186"
                  y2="149"
                  stroke="#FF7E1D"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <rect x="165" y="144" width="4.5" height="10" rx="2" fill="#2D2C2B" />
                <rect x="184.5" y="144" width="4.5" height="10" rx="2" fill="#2D2C2B" />
                {/* Right dumbbell */}
                <line
                  x1="234"
                  y1="149"
                  x2="252"
                  y2="149"
                  stroke="#FF7E1D"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
                <rect x="231" y="144" width="4.5" height="10" rx="2" fill="#2D2C2B" />
                <rect x="250.5" y="144" width="4.5" height="10" rx="2" fill="#2D2C2B" />
              </motion.g>

              {/* Head + orange sweatband + joyful smile */}
              <circle cx="210" cy="143" r="14.5" fill="#2D2C2B" />
              <path
                d="M197 138 C202 134.5 218 134.5 223 138"
                stroke="#FF7E1D"
                strokeWidth="3.8"
                strokeLinecap="round"
              />
              <circle cx="205.5" cy="143.5" r="1.6" fill="#FFFDF9" />
              <circle cx="214.5" cy="143.5" r="1.6" fill="#FFFDF9" />
              <path
                d="M206 148 C208 150.8 212 150.8 214 148"
                stroke="#FFFDF9"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </motion.g>

            {/* Subtle twinkling energy sparks */}
            <motion.g
              animate={
                prefersReducedMotion
                  ? undefined
                  : { opacity: [0.35, 1, 0.35], scale: [0.85, 1.15, 0.85] }
              }
              transition={{
                duration: 1.4,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              style={{ transformOrigin: "210px 145px" }}
            >
              <circle cx="157" cy="134" r="3.5" fill="#FF7E1D" />
              <circle cx="264" cy="133" r="3.5" fill="#FFFFFF" />
              <circle cx="258" cy="176" r="2.8" fill="#FF7E1D" />
            </motion.g>
          </motion.g>

          {/* ==================== ROW 3: FIT (Straight Athletic I-shape) ==================== */}
          <motion.g
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 24,
              delay: 0.24,
            }}
          >
            {/* Left F */}
            <text
              x="44"
              y="328"
              fill="#2D2C2B"
              fontSize="84"
              fontWeight="900"
              letterSpacing="-3"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              F
            </text>
            {/* Right T */}
            <text
              x="316"
              y="328"
              fill="#2D2C2B"
              fontSize="84"
              fontWeight="900"
              letterSpacing="-3"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              T
            </text>

            {/* Ground shadow */}
            <ellipse
              cx="210"
              cy="334"
              rx="20"
              ry="3.8"
              fill="#2D2C2B"
              fillOpacity="0.14"
            />

            {/* Athletic straight I-shape stickman */}
            <motion.g
              animate={
                prefersReducedMotion
                  ? undefined
                  : { y: [0, -3, 0] }
              }
              transition={{
                duration: 2.0,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              {/* Straight close-together I-stance legs */}
              <line
                x1="206"
                y1="306"
                x2="205.5"
                y2="331"
                stroke="#2D2C2B"
                strokeWidth="7.2"
                strokeLinecap="round"
              />
              <line
                x1="214"
                y1="306"
                x2="214.5"
                y2="331"
                stroke="#2D2C2B"
                strokeWidth="7.2"
                strokeLinecap="round"
              />
              {/* Athletic slim V-tapered I-torso */}
              <path
                d="M197 278 C197 274 223 274 223 278 L218 307 C217 310 203 310 202 307 Z"
                fill="#2D2C2B"
              />
              {/* Confident raised arms */}
              <path
                d="M198 280 Q186 271 189 257"
                stroke="#2D2C2B"
                strokeWidth="6.2"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M222 280 Q234 271 231 257"
                stroke="#2D2C2B"
                strokeWidth="6.2"
                strokeLinecap="round"
                fill="none"
              />
              {/* Head + orange sweatband + big confident smile */}
              <circle cx="210" cy="259" r="14.5" fill="#2D2C2B" />
              <path
                d="M197 254 C202 250.5 218 250.5 223 254"
                stroke="#FF7E1D"
                strokeWidth="3.8"
                strokeLinecap="round"
              />
              <circle cx="205.5" cy="259.5" r="1.6" fill="#FFFDF9" />
              <circle cx="214.5" cy="259.5" r="1.6" fill="#FFFDF9" />
              <path
                d="M205.5 264 C208 267.5 212 267.5 214.5 264"
                stroke="#FFFDF9"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </motion.g>

            {/* Confident celebration dots */}
            <circle cx="176" cy="248" r="3.5" fill="#01A652" />
            <circle cx="244" cy="248" r="3.5" fill="#FF7E1D" />
            <circle cx="210" cy="238" r="3" fill="#FFFFFF" />
          </motion.g>
        </svg>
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
