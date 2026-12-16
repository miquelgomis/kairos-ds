"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatPercent } from "../lib/format.ts";
import { chartTones, type ChartTone } from "../lib/chart-core.tsx";
import { useLocale } from "./locale-provider.tsx";

export interface ProgressRingProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** Current amount. */
  value: number;
  /** Amount that fills the ring. Default 100. */
  max?: number;
  /** What it measures, read first: "Profile complete", "Storage used". */
  label: string;
  /** "sm" 32px, "md" 48px (default), "lg" 80px, or a number of px. */
  size?: "sm" | "md" | "lg" | number;
  /** Ring thickness in px. Default: scales with size. */
  thickness?: number;
  /** Token tone of the arc. Default "pine". */
  tone?: ChartTone;
  /** Print the share (or `children`) in the middle. Default true from "md". */
  showValue?: boolean;
  /** Replaces the printed share, e.g. "3/5". */
  children?: React.ReactNode;
  /** Spoken value. Default: the share, e.g. "72%". */
  valueText?: string;
  /** "progressbar" for work moving to completion (default), "meter" for a level within a range. */
  role?: "progressbar" | "meter";
}

const px = { sm: 32, md: 48, lg: 80 } as const;

/**
 * One value as a ring: setup progress, a quota, a score. Pure SVG; the arc
 * draws itself once and stands still under reduced motion.
 */
export function ProgressRing({
  value: valueProp,
  max: maxProp = 100,
  label,
  size = "md",
  thickness,
  tone = "pine",
  showValue,
  children,
  valueText,
  role = "progressbar",
  className,
  style,
  ...props
}: ProgressRingProps) {
  const { locale } = useLocale();
  const d = typeof size === "number" ? size : px[size];
  const stroke = thickness ?? Math.max(3, Math.round(d / 9));
  const r = (d - stroke) / 2;
  // Like Progress: a max that isn't a positive number is 100; the value is a number within 0…max.
  const max = Number.isFinite(maxProp) && maxProp > 0 ? maxProp : 100;
  const value = Number.isFinite(valueProp) ? Math.min(Math.max(valueProp, 0), max) : 0;
  const ratio = value / max;
  const share = formatPercent(ratio, locale, { maximumFractionDigits: 0 });
  const printed = showValue ?? d >= 48;
  return (
    <div
      data-slot="progress-ring"
      data-state={ratio >= 1 ? "complete" : "progress"}
      role={role}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={valueText ?? share}
      className={cn("relative inline-grid shrink-0 place-items-center", className)}
      style={{ width: d, height: d, ...style }}
      {...props}
    >
      <svg viewBox={`0 0 ${d} ${d}`} width={d} height={d} aria-hidden="true" className="-rotate-90">
        <circle cx={d / 2} cy={d / 2} r={r} fill="none" stroke="color-mix(in oklab, var(--color-foreground) 15%, var(--chart-surface, var(--color-card)))" strokeWidth={stroke} />
        {ratio > 0 ? (
          <circle
            data-slot="progress-ring-indicator"
            cx={d / 2}
            cy={d / 2}
            r={r}
            fill="none"
            stroke={chartTones[tone]}
            strokeWidth={stroke}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={`${ratio} 1`}
            className="transition-[stroke-dasharray] motion-layout"
          />
        ) : null}
      </svg>
      {printed ? (
        <span
          data-slot="progress-ring-value"
          aria-hidden="true"
          className={cn("absolute font-mono tabular-nums text-foreground", d >= 72 ? "font-display text-heading-4 font-bold" : "text-caption")}
        >
          {children ?? share}
        </span>
      ) : null}
    </div>
  );
}
