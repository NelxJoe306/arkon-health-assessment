"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import type { ForecastPoint } from "@/lib/domain/health-engine";

interface ForecastChartProps {
  points: ForecastPoint[];
  targetDate: string;
  estimatedWeeks: number;
}

export function ForecastChart({
  points,
  targetDate,
  estimatedWeeks,
}: ForecastChartProps) {
  const [activeIndex, setActiveIndex] = useState<number>(
    Math.max(0, points.length - 1),
  );

  if (points.length === 0) {
    return null;
  }

  const weights = points.map((p) => p.projectedWeightKg);
  const rawMin = Math.min(...weights);
  const rawMax = Math.max(...weights);
  const paddingRange = Math.max(1.2, (rawMax - rawMin) * 0.22);
  const minW = Math.floor((rawMin - paddingRange) * 10) / 10;
  const maxW = Math.ceil((rawMax + paddingRange) * 10) / 10;
  const spanW = Math.max(1, maxW - minW);

  const width = 640;
  const height = 240;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 38;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? padLeft + innerW / 2
        : padLeft + (idx / (points.length - 1)) * innerW;
    const y = padTop + ((maxW - pt.projectedWeightKg) / spanW) * innerH;
    return { x, y, pt };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(
    padTop + innerH
  ).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`;

  const yTicks = [maxW, (maxW + minW) / 2, minW];
  const activeCoord = coords[Math.min(activeIndex, coords.length - 1)];

  // Choose up to 5 evenly spaced x-axis labels
  const xTickIndices = new Set<number>([0, points.length - 1]);
  if (points.length > 3) {
    xTickIndices.add(Math.floor((points.length - 1) / 2));
  }
  if (points.length > 6) {
    xTickIndices.add(Math.floor((points.length - 1) / 4));
    xTickIndices.add(Math.floor(((points.length - 1) * 3) / 4));
  }

  return (
    <div className="rounded-[24px] border border-[#E8DFD9] bg-white p-5 hs-card-shadow sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-[#2D2C2B]">逐周体重趋势预测</h3>
          <p className="mt-0.5 text-xs text-[#8E8883]">
            点击或悬停节点查看每周预估体重（按安全速率平滑收敛）
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="rounded-full bg-[#FFF7D6] px-3.5 py-1.5 text-xs font-semibold text-[#9A5B00] tabular-nums">
            {estimatedWeeks > 0 ? `预计 ${estimatedWeeks} 周` : "平稳维持期"}
          </div>
          <div className="rounded-full bg-[#E7F7EE] px-3.5 py-1.5 text-xs font-semibold text-[#01753A] tabular-nums">
            目标日期 {targetDate}
          </div>
        </div>
      </div>

      {/* Selected point readout */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[18px] bg-[#F9F4F2] px-4 py-3 text-sm">
        <span className="font-medium text-[#65615E] tabular-nums">
          第 {activeCoord.pt.week} 周 · {activeCoord.pt.date}
        </span>
        <span className="text-base font-bold text-[#FF7E1D] tabular-nums">
          {activeCoord.pt.projectedWeightKg.toFixed(1)} kg
        </span>
      </div>

      <div className="mt-4 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[320px] select-none"
          role="img"
          aria-label="逐周体重趋势预测折线图"
        >
          <defs>
            <linearGradient id="hsForecastFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FF7E1D" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#FF7E1D" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal grid lines */}
          {yTicks.map((val, idx) => {
            const y = padTop + ((maxW - val) / spanW) * innerH;
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E8DFD9"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#8E8883] text-[11px] tabular-nums"
                >
                  {val.toFixed(1)}
                </text>
              </g>
            );
          })}

          {/* Area under curve */}
          <motion.path
            d={areaPath}
            fill="url(#hsForecastFill)"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          />

          {/* Animated curve line */}
          <motion.path
            d={linePath}
            fill="none"
            stroke="#FF7E1D"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.75, ease: "easeOut" }}
          />

          {/* Interactive points */}
          {coords.map((c, idx) => {
            const isSelected = idx === activeIndex;
            const isEndpoint = idx === 0 || idx === coords.length - 1;
            return (
              <g
                key={c.pt.week}
                className="cursor-pointer"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
              >
                <circle cx={c.x} cy={c.y} r={14} fill="transparent" />
                {(isSelected || isEndpoint) && (
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={isSelected ? 6.5 : 4.5}
                    fill={isSelected ? "#FF7E1D" : "#FFFFFF"}
                    stroke="#FF7E1D"
                    strokeWidth={isSelected ? 3 : 2.5}
                  />
                )}
              </g>
            );
          })}

          {/* X-axis labels */}
          {Array.from(xTickIndices)
            .sort((a, b) => a - b)
            .map((idx) => {
              const c = coords[idx];
              if (!c) return null;
              return (
                <text
                  key={idx}
                  x={c.x}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-[#8E8883] text-[11px] tabular-nums"
                >
                  W{c.pt.week}
                </text>
              );
            })}
        </svg>
      </div>
    </div>
  );
}
