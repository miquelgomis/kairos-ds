"use client";

import * as React from "react";
import { Collapsible as CollapsiblePrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { ChevronRightIcon } from "../lib/icons.tsx";
import { formatDuration } from "../lib/time.ts";
import { Elapsed } from "./elapsed.tsx";

export interface ThinkingProps extends React.ComponentProps<typeof CollapsiblePrimitive.Root> {
  /** True while the model is still reasoning. */
  active: boolean;
  startedAt?: Date | number;
  /** ms spent reasoning, once done. */
  duration?: number;
  /** Label while active. Default "Thinking". */
  label?: string;
}

/**
 * The model's reasoning, collapsed by default. While active, the label
 * shimmers; once done it reads "Thought for 12 s" and keeps the trace.
 */
export function Thinking({ active, startedAt, duration, label = "Thinking", className, children, ...props }: ThinkingProps) {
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
          "inline-flex w-fit items-center gap-1.5 rounded-sm text-body-sm text-muted-foreground",
          "transition-colors motion-hover hover:text-foreground",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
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
          <span>{duration !== undefined ? `Thought for ${formatDuration(duration)}` : "Thought"}</span>
        )}
        <ChevronRightIcon className="size-3.5 transition-transform motion-press group-data-[state=open]/thinking:rotate-90 rtl:rotate-180" />
      </CollapsiblePrimitive.Trigger>
      <CollapsiblePrimitive.Content
        data-slot="thinking-content"
        className="border-l border-border pl-3 text-body-sm text-muted-foreground data-[state=open]:animate-enter-content"
      >
        {children}
      </CollapsiblePrimitive.Content>
    </CollapsiblePrimitive.Root>
  );
}
