import * as React from "react";
import { cn } from "../lib/cn.ts";

export type ConfidenceLevel = "low" | "medium" | "high";

export interface CalibratedValue {
  /** 0–1. Only pass a number that was measured against outcomes. */
  probability: number;
  /** How it was calibrated: "on 1,204 past answers". Required, so a number never appears without its basis. */
  basis: string;
}

export interface ConfidenceLabels {
  /** Words per level. The label prop still wins. */
  level: Record<ConfidenceLevel, string>;
  /** The calibrated probability, 0–100. This component has no hooks: format it here for your locale. */
  percent: (percent: number) => string;
  /** Between the percentage and its basis: "82% calibrated on 1,204 past answers". */
  calibrated: string;
}

export const defaultConfidenceLabels: ConfidenceLabels = {
  level: { low: "Low confidence", medium: "Medium confidence", high: "High confidence" },
  percent: (p) => `${p}%`,
  calibrated: "calibrated",
};
const filled: Record<ConfidenceLevel, number> = { low: 1, medium: 2, high: 3 };

export interface ConfidenceProps extends Omit<React.ComponentProps<"div">, "children"> {
  level: ConfidenceLevel;
  /** Why the agent is this sure, or not. Always give one for "low". */
  reason?: React.ReactNode;
  /** A calibrated probability with its basis. Without one, no number is shown. */
  calibrated?: CalibratedValue;
  /** "inline" sits in a sentence or a row; "block" explains itself. */
  variant?: "inline" | "block";
  /** Override "Low confidence" etc. */
  label?: React.ReactNode;
  /** Every string, for translation. Defaults in defaultConfidenceLabels. */
  labels?: Partial<Omit<ConfidenceLabels, "level">> & { level?: Partial<ConfidenceLabels["level"]> };
}

/**
 * How sure the agent is, said honestly: a level and a reason, and a number
 * only when that number was calibrated against real outcomes.
 */
export function Confidence({ level, reason, calibrated, variant = "inline", label, labels: labelsProp, className, ...props }: ConfidenceProps) {
  const t = { ...defaultConfidenceLabels, ...labelsProp, level: { ...defaultConfidenceLabels.level, ...labelsProp?.level } };
  const levelText = t.level;
  const meter = (
    <span aria-hidden="true" data-slot="confidence-meter" className="inline-flex h-3.5 shrink-0 items-end gap-0.5">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={cn(
            "w-1.5 rounded-full transition-colors motion-layout",
            i === 0 ? "h-1.5" : i === 1 ? "h-2.5" : "h-3.5",
            // warning is a fill, never text: low confidence shows in the bars and the frame
            i < filled[level] ? (level === "low" ? "bg-warning" : "bg-foreground") : "bg-foreground/25",
          )}
        />
      ))}
    </span>
  );
  // A probability that is not a number shows no number at all, never "NaN%".
  const pct = calibrated && Number.isFinite(calibrated.probability) ? Math.round(Math.min(Math.max(calibrated.probability, 0), 1) * 100) : undefined;

  if (variant === "inline") {
    return (
      <div data-slot="confidence" data-level={level} data-variant="inline" className={cn("inline-flex max-w-full items-center gap-1.5 text-caption", className)} {...props}>
        {meter}
        <span className="shrink-0 font-semibold">{label ?? levelText[level]}</span>
        {pct !== undefined ? <span className="shrink-0 font-mono tabular-nums text-muted-foreground">{t.percent(pct)}</span> : null}
        {reason ? <span data-slot="confidence-reason" title={typeof reason === "string" ? reason : undefined} className="min-w-0 truncate text-muted-foreground">· {reason}</span> : null}
      </div>
    );
  }

  return (
    <div
      data-slot="confidence"
      data-level={level}
      data-variant="block"
      className={cn("grid gap-1.5 rounded-xl border bg-card px-4 py-3", level === "low" ? "border-2 border-warning" : "border-border", className)}
      {...props}
    >
      <div className="flex items-center gap-2">
        {meter}
        <span className="text-label">{label ?? levelText[level]}</span>
      </div>
      {reason ? <p data-slot="confidence-reason" className="max-w-prose text-body-sm text-pretty text-muted-foreground">{reason}</p> : null}
      {calibrated && pct !== undefined ? (
        <p data-slot="confidence-calibration" className="text-caption text-muted-foreground">
          <span className="font-mono font-medium text-foreground tabular-nums">{t.percent(pct)}</span> {t.calibrated} {calibrated.basis}
        </p>
      ) : null}
    </div>
  );
}
