import * as React from "react";
import { cn } from "../lib/cn.ts";

export interface UsageMeterProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** What is measured: "Context", "Budget". */
  label: string;
  value: number;
  max: number;
  /** How to print values, e.g. tokens as "48k" or money as "$1.20". */
  format?: (n: number) => string;
  /** Fraction (0–1) from which the meter warns. Default 0.8. */
  warnAt?: number;
}

const compact = (n: number) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);

/** Consumption against a limit: context window, token budget, spend. */
export function UsageMeter({ label, value, max, format = compact, warnAt = 0.8, className, ...props }: UsageMeterProps) {
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const level = ratio >= 1 ? "full" : ratio >= warnAt ? "warn" : "ok";
  const id = React.useId();
  return (
    <div data-slot="usage-meter" data-level={level} className={cn("grid gap-1.5", className)} {...props}>
      <div className="flex items-baseline justify-between gap-3 font-mono text-overline">
        <span id={id} className="uppercase text-muted-foreground">{label}</span>
        <span className={cn("tabular-nums text-foreground", level === "full" && "text-destructive")}>
          {format(value)} <span className="text-muted-foreground">/ {format(max)}</span>
        </span>
      </div>
      <div
        role="meter"
        aria-labelledby={id}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.min(value, max)}
        aria-valuetext={`${format(value)} of ${format(max)}${level === "warn" ? ", nearly full" : level === "full" ? ", full" : ""}`}
        className="h-1 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn(
            "h-full origin-left rounded-full transition-[scale,background-color] motion-layout rtl:origin-right",
            level === "ok" && "bg-foreground/60",
            level === "warn" && "bg-warning",
            level === "full" && "bg-destructive",
          )}
          style={{ scale: `${ratio} 1` }}
        />
      </div>
    </div>
  );
}
