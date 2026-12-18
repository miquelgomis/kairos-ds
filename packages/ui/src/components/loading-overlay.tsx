"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";

export interface LoadingOverlayProps extends React.ComponentProps<"div"> {
  /** While true the content is covered, inert and aria-busy. */
  loading: boolean;
  /** What is happening, shown and spoken once: "Refreshing orders". Default "Loading". */
  label?: string;
  /** Known progress 0–1; otherwise (or NaN) a moving bar. */
  progress?: number;
  /** ms before the overlay appears, so quick work doesn't flash. Default 150. */
  delay?: number;
}

/**
 * Covers a region (a card, a form, a table) while it is busy: a quiet veil,
 * a moving bar with a label, interaction blocked and the region marked busy.
 */
export function LoadingOverlay({ loading, label = "Loading", progress, delay = 150, className, children, ...props }: LoadingOverlayProps) {
  const [visible, setVisible] = React.useState(false);
  // Each wait starts hidden again, so short waits never flash the veil.
  if (!loading && visible) setVisible(false);
  React.useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => {
      setVisible(true);
      announce(label);
    }, delay);
    return () => clearTimeout(timer);
  }, [loading, delay, label]);

  // NaN or Infinity is no known progress: the moving bar, without a false aria-valuenow.
  // inert sends the focused element's focus to <body>: remember it while loading and give it back after.
  const content = React.useRef<HTMLDivElement>(null);
  const focused = React.useRef<HTMLElement | null>(null);
  React.useLayoutEffect(() => {
    const active = typeof document === "undefined" ? null : document.activeElement;
    if (loading) {
      if (active instanceof HTMLElement && content.current?.contains(active)) focused.current = active;
      return;
    }
    const back = focused.current;
    focused.current = null;
    if (back?.isConnected && (active === null || active === document.body) && content.current?.contains(back)) back.focus({ preventScroll: true });
  }, [loading]);

  const determinate = typeof progress === "number" && Number.isFinite(progress);
  return (
    <div data-slot="loading-overlay" data-state={loading ? "loading" : "idle"} aria-busy={loading || undefined} className={cn("relative", className)} {...props}>
      <div ref={content} data-slot="loading-overlay-content" inert={loading || undefined} className="contents">
        {children}
      </div>
      {loading && visible ? (
        <div
          data-slot="loading-overlay-veil"
          className="absolute inset-0 z-10 grid place-items-center rounded-[inherit] bg-background/70 animate-fade-in"
        >
          <div className="grid w-40 max-w-[70%] justify-items-center gap-2 text-center">
            <div
              role="progressbar"
              aria-label={label}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={determinate ? Math.round(Math.max(0, Math.min(1, progress)) * 100) : undefined}
              className="relative h-1 w-full overflow-hidden rounded-full bg-foreground/15"
            >
              {determinate ? (
                <div className="h-full origin-left rounded-full bg-foreground transition-[scale] motion-layout rtl:origin-right" style={{ scale: `${Math.max(0, Math.min(1, progress))} 1` }} />
              ) : (
                <div className="absolute inset-y-0 left-0 w-1/3 rounded-full bg-foreground animate-progress" />
              )}
            </div>
            <span className="text-caption font-medium text-foreground">{label}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
