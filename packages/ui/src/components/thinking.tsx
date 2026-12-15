"use client";

import * as React from "react";
import { Collapsible as CollapsiblePrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { ChevronRightIcon } from "../lib/icons.tsx";
import { formatDuration } from "../lib/time.ts";
import { Elapsed } from "./elapsed.tsx";

export interface ThinkingLabels {
  /** Default of label, shown while active. */
  thinking: string;
  /** Once done: "Thought for 12 s". Default formats with formatDuration. */
  thoughtFor: (ms: number) => string;
  /** Once done without a duration. */
  thought: string;
}

export const defaultThinkingLabels: ThinkingLabels = {
  thinking: "Thinking",
  thoughtFor: (ms) => `Thought for ${formatDuration(ms)}`,
  thought: "Thought",
};

export interface ThinkingProps extends React.ComponentProps<typeof CollapsiblePrimitive.Root> {
  /** True while the model is still reasoning. */
  active: boolean;
  startedAt?: Date | number;
  /** ms spent reasoning, once done. */
  duration?: number;
  /** Label while active. Default "Thinking". */
  label?: string;
  /** Every string, for translation. Defaults in defaultThinkingLabels. */
  labels?: Partial<ThinkingLabels>;
}

/**
 * The model's reasoning, collapsed by default. While active, the label
 * shimmers; once done it reads "Thought for 12 s" and keeps the trace.
 */
export function Thinking({ active, startedAt, duration, label: labelProp, labels: labelsProp, className, children, ...props }: ThinkingProps) {
  const t = { ...defaultThinkingLabels, ...labelsProp };
  const label = labelProp ?? t.thinking;
  return (
    <CollapsiblePrimitive.Root
      data-slot="thinking"
      data-active={active || undefined}
      className={cn("group/thinking grid gap-2", className)}
      {...props}
    >
      <CollapsiblePrimitive.Trigger
        aria-busy={active || undefined}
        className={cn(
          "inline-flex w-fit items-center gap-1.5 rounded-full text-body-sm font-medium text-muted-foreground",
          "transition-colors motion-hover hover:text-foreground",
          "focus-ring",
        )}
      >
        {active ? (
          <span className="text-shimmer animate-shimmer">
            {label}
            {startedAt !== undefined ? (
              <>
                {" "}
                <Elapsed since={startedAt} className="text-inherit" />
              </>
            ) : null}
          </span>
        ) : (
          <span>{duration !== undefined ? t.thoughtFor(duration) : t.thought}</span>
        )}
        <ChevronRightIcon className="size-3.5 transition-[rotate] motion-release group-data-[state=open]/thinking:rotate-90 rtl:rotate-180" />
      </CollapsiblePrimitive.Trigger>
      <CollapsiblePrimitive.Content
        data-slot="thinking-content"
        className="rounded-xl border border-ai-border bg-ai-muted px-4 py-3 text-body-sm text-muted-foreground data-[state=open]:animate-enter-content"
      >
        {children}
      </CollapsiblePrimitive.Content>
    </CollapsiblePrimitive.Root>
  );
}
