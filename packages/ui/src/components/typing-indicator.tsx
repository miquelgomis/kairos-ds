"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { Elapsed } from "./elapsed.tsx";

const typingIndicatorVariants = cva("inline-flex w-fit items-center gap-2 text-body-sm text-muted-foreground", {
  variants: {
    variant: {
      /** A line of text under the last message. */
      text: "",
      /** Sits where the next reply will appear, shaped like an incoming message. */
      bubble: "rounded-2xl rounded-bl-md bg-raised px-4 py-2.5",
    },
  },
  defaultVariants: { variant: "text" },
});

export interface TypingIndicatorLabels {
  /** Default of the activity prop. */
  activity: string;
  /** The line before the ellipsis: "Kairos is writing". */
  line: (name: string, activity: string) => string;
}

export const defaultTypingIndicatorLabels: TypingIndicatorLabels = {
  activity: "writing",
  line: (name, activity) => `${name} is ${activity}`,
};

export interface TypingIndicatorProps extends Omit<React.ComponentProps<"div">, "children">, VariantProps<typeof typingIndicatorVariants> {
  /** Who is writing: "Kairos", "Nora from Support". */
  name?: string;
  /** Verb, default "writing". "searching", "looking this up"… say what it is doing. */
  activity?: string;
  /** When it started. Past a few seconds the wait is shown, so silence never reads as a hang. */
  startedAt?: Date | number;
  /** Speak the line once when it appears. Default false: most chats announce the reply instead. */
  announce?: boolean;
  /** Every string, for translation. The activity prop still wins. Defaults in defaultTypingIndicatorLabels. */
  labels?: Partial<TypingIndicatorLabels>;
}

/**
 * "Kairos is writing…": a calm line that says who is busy and for how
 * long. No bouncing dots by default; under data-intensity="expressive"
 * three dots breathe beside the text, and they stop under reduced motion.
 */
export function TypingIndicator({
  name = "Kairos",
  activity: activityProp,
  startedAt,
  announce = false,
  variant = "text",
  labels: labelsProp,
  className,
  ...props
}: TypingIndicatorProps) {
  const t = { ...defaultTypingIndicatorLabels, ...labelsProp };
  const activity = activityProp ?? t.activity;
  const [showTime, setShowTime] = React.useState(false);
  React.useEffect(() => {
    if (startedAt === undefined) return;
    const start = typeof startedAt === "number" ? startedAt : startedAt.getTime();
    const wait = Math.max(0, start + 3000 - Date.now());
    const id = window.setTimeout(() => setShowTime(true), wait);
    return () => window.clearTimeout(id);
  }, [startedAt]);

  return (
    <div
      data-slot="typing-indicator"
      data-variant={variant}
      role={announce ? "status" : undefined}
      className={cn(typingIndicatorVariants({ variant }), "animate-fade-in", className)}
      {...props}
    >
      <span aria-hidden="true" className="hidden items-center gap-0.5 in-data-[intensity=expressive]:inline-flex">
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-1 rounded-full bg-current animate-dot" style={{ animationDelay: `${i * 160}ms` }} />
        ))}
      </span>
      <span>
        {t.line(name, activity)}
        <span aria-hidden="true">…</span>
      </span>
      {showTime && startedAt !== undefined ? <Elapsed since={startedAt} className="animate-fade-in" /> : null}
    </div>
  );
}
