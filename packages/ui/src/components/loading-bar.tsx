"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";

export interface LoadingBarProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** True while the page or route is loading. */
  loading: boolean;
  /** Known progress 0–1. Leave out (or pass NaN) and the bar trickles towards 90% until loading ends. */
  progress?: number;
  /** "fixed" pins it to the top of the viewport; "absolute" to the top of its positioned parent. Default "fixed". */
  position?: "fixed" | "absolute";
  /** "default" (foreground) or "ai" for agent work. Default "default". */
  tone?: "default" | "ai";
  /** ms before it appears, so fast navigations show nothing. Default 120. */
  delay?: number;
  /** Accessible name. Default "Loading page". */
  label?: string;
}

/**
 * A thin progress bar at the top of the page for route changes and slow
 * fetches. It trickles while it waits, finishes to the end, then fades.
 */
export function LoadingBar({ loading, progress: progressProp, position = "fixed", tone = "default", delay = 120, label = "Loading page", className, ...props }: LoadingBarProps) {
  // NaN or Infinity (done / total with a total of 0) is no known progress: the bar trickles, without a false aria-valuenow.
  const progress = typeof progressProp === "number" && Number.isFinite(progressProp) ? progressProp : undefined;
  const [value, setValue] = React.useState(0);
  const [phase, setPhase] = React.useState<"idle" | "running" | "done">("idle");

  // When loading stops while the bar runs, it jumps to the end in the same render.
  const [wasLoading, setWasLoading] = React.useState(loading);
  if (loading !== wasLoading) {
    setWasLoading(loading);
    if (!loading && phase === "running") {
      setValue(1);
      setPhase("done");
    }
  }
  const finishing = !loading && phase === "done";

  React.useEffect(() => {
    if (loading) {
      const show = setTimeout(() => {
        setPhase("running");
        setValue((v) => (v > 0 && v < 1 ? v : 0.08));
      }, delay);
      return () => clearTimeout(show);
    }
    if (finishing) {
      const hide = setTimeout(() => {
        setPhase("idle");
        setValue(0);
      }, 450);
      return () => clearTimeout(hide);
    }
    return undefined;
  }, [loading, delay, finishing]);

  // Trickle: smaller steps the closer it gets, never past 90% on its own.
  React.useEffect(() => {
    if (phase !== "running" || progress !== undefined) return;
    const timer = setInterval(() => setValue((v) => Math.min(0.9, v + (0.9 - v) * 0.08 + 0.004)), 300);
    return () => clearInterval(timer);
  }, [phase, progress]);

  const shown = phase === "running" && progress !== undefined ? Math.max(0, Math.min(1, progress)) : value;
  if (phase === "idle") return null;
  return (
    <div
      data-slot="loading-bar"
      data-state={phase}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress !== undefined ? Math.round(shown * 100) : undefined}
      aria-busy={phase === "running"}
      className={cn(
        "pointer-events-none inset-x-0 top-0 z-toast h-[3px] overflow-hidden",
        position === "fixed" ? "fixed" : "absolute",
        "transition-opacity motion-release data-[state=done]:opacity-0 data-[state=done]:delay-200",
        className,
      )}
      {...props}
    >
      <div
        data-slot="loading-bar-fill"
        className={cn("h-full w-full origin-left rounded-e-full transition-[scale] motion-layout rtl:origin-right", tone === "ai" ? "bg-ai" : "bg-foreground")}
        style={{ scale: `${shown} 1` }}
      />
    </div>
  );
}
