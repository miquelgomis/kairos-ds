"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import { iconHostLg } from "./icon.tsx";

export type ResultStatus = "success" | "error" | "warning" | "info" | "neutral";

const ResultContext = React.createContext<{ status: ResultStatus; size: "page" | "panel" }>({ status: "neutral", size: "panel" });

export const resultVariants = cva("grid w-full justify-items-center text-center", {
  variants: {
    size: {
      // a whole page: "Order placed", "Email verified"
      page: "mx-auto max-w-lg gap-4 px-4 py-12 sm:py-16",
      // inside a card, a dialog or a side panel
      panel: "gap-3 p-6",
    },
  },
  defaultVariants: { size: "panel" },
});

export interface ResultProps extends React.ComponentProps<"section">, VariantProps<typeof resultVariants> {
  status?: ResultStatus;
  /** Announce the outcome when it appears (role=status, or alert for errors). Default false. */
  live?: boolean;
  asChild?: boolean;
}

/** The outcome of a flow: success, error, warning or info, with a title, a line of detail and the next actions. */
export function Result({ status = "neutral", size, live = false, asChild = false, className, ...props }: ResultProps) {
  const Comp = asChild ? Slot : "section";
  const role = live ? (status === "error" ? "alert" : "status") : undefined;
  return (
    <ResultContext.Provider value={{ status, size: size ?? "panel" }}>
      <Comp data-slot="result" data-status={status} data-size={size ?? "panel"} role={role} className={cn(resultVariants({ size }), className)} {...props} />
    </ResultContext.Provider>
  );
}

const iconTone: Record<ResultStatus, string> = {
  success: "bg-success text-success-foreground",
  error: "bg-destructive text-destructive-foreground",
  warning: "bg-warning text-warning-foreground",
  info: "bg-info text-info-foreground",
  neutral: "bg-foreground/10 text-foreground",
};

function DefaultGlyph({ status }: { status: ResultStatus }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (status) {
    case "success":
      return <path d="M6 12.5l4 4 8-9" {...common} className="animate-draw-stroke [stroke-dasharray:1] [stroke-dashoffset:0]" pathLength={1} />;
    case "error":
      return <path d="M7.5 7.5l9 9M16.5 7.5l-9 9" {...common} className="animate-draw-stroke [stroke-dasharray:1] [stroke-dashoffset:0]" pathLength={1} />;
    case "warning":
      return <path d="M12 6.5v7M12 17.25h.01" {...common} />;
    case "info":
      return <path d="M12 10.5v7M12 6.75h.01" {...common} />;
    default:
      return <path d="M7 12h10" {...common} />;
  }
}

/** The status mark. Pass children to use your own icon (any source); otherwise a drawn check, cross or sign. */
export function ResultIcon({ className, children, ...props }: React.ComponentProps<"div">) {
  const { status, size } = React.useContext(ResultContext);
  return (
    <div
      data-slot="result-icon"
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-full animate-snap-in",
        size === "page" ? "size-16 [&_svg:not([class*='size-'])]:size-8 [&_[data-icon]:not([class*='size-'])]:size-8" : "size-12",
        iconHostLg,
        iconTone[status],
        className,
      )}
      {...props}
    >
      {children ?? (
        <svg viewBox="0 0 24 24" className={size === "page" ? "size-8" : "size-6"}>
          <DefaultGlyph status={status} />
        </svg>
      )}
    </div>
  );
}

export function ResultTitle({ className, asChild = false, ...props }: React.ComponentProps<"h2"> & { asChild?: boolean }) {
  const { size } = React.useContext(ResultContext);
  const Comp = asChild ? Slot : "h2";
  return (
    <Comp
      data-slot="result-title"
      className={cn("font-display text-balance", size === "page" ? "text-heading-2" : "text-heading-3", className)}
      {...props}
    />
  );
}

export function ResultDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="result-description" className={cn("max-w-prose text-body text-pretty text-muted-foreground", className)} {...props} />;
}

/** Details under the message: an order summary, an error code, a reference. Left-aligned inside the centred result. */
export function ResultContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="result-content" className={cn("w-full rounded-xl border border-border bg-card p-4 text-start text-body-sm", className)} {...props} />;
}

/** The next steps: one primary action at most. Stacks full width on phones. */
export function ResultActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="result-actions"
      className={cn("mt-2 flex w-full flex-col-reverse gap-2 sm:flex-row sm:flex-wrap-reverse sm:justify-center [&>*]:w-full sm:[&>*]:w-auto", className)}
      {...props}
    />
  );
}
