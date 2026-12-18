"use client";

import * as React from "react";
import { Collapsible as CollapsiblePrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { ChevronRightIcon } from "../lib/icons.tsx";
import { describeDuration, formatDuration, formatTimecode } from "../lib/time.ts";
import { Elapsed } from "./elapsed.tsx";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";

/** Every string of Reasoning and ReasoningStep. */
export interface ReasoningLabels {
  reasoning: string;
  /** "Reasoned for {duration}": the visible duration comes styled, the spoken one as text. */
  reasonedFor: (duration: React.ReactNode) => React.ReactNode;
  /** Visible duration. Default formatDuration. */
  duration: (ms: number) => string;
  /** Spoken duration. Default describeDuration. */
  spokenDuration: (ms: number) => string;
  /** The second argument formats a number in the locale. */
  steps: (count: number, fmt: (n: number) => string) => string;
  discarded: string;
  /** Name of a step's timecode: "at 2 seconds". */
  at: (spokenDuration: string) => string;
}

export const defaultReasoningLabels: ReasoningLabels = {
  reasoning: "Reasoning",
  reasonedFor: (d) => <>Reasoned for {d}</>,
  duration: formatDuration,
  spokenDuration: describeDuration,
  steps: (n, f) => `${f(n)} ${n === 1 ? "step" : "steps"}`,
  discarded: " (discarded)",
  at: (d) => `at ${d}`,
};

const ReasoningContext = React.createContext<{ active: boolean; labels: ReasoningLabels }>({ active: false, labels: defaultReasoningLabels });

export interface ReasoningProps extends Omit<React.ComponentProps<typeof CollapsiblePrimitive.Root>, "title"> {
  /** ms the reasoning took. Shown once done. */
  duration?: number;
  /** True while steps are still being added. Use Thinking for free-form, in-progress prose. */
  active?: boolean;
  /** When an active reasoning started, for the live timer. */
  startedAt?: Date | number;
  /** The conclusion in one line, shown next to the trigger while collapsed. */
  conclusion?: React.ReactNode;
  /** Every string, for translation. Steps inherit them. Defaults in defaultReasoningLabels. */
  labels?: Partial<ReasoningLabels>;
}

/**
 * The structure of a finished line of reasoning: numbered steps, each
 * stamped with when it happened, under a one-line summary of how long it
 * took. Where Thinking shows the model's prose while it thinks, Reasoning
 * is the audit trail afterwards.
 */
export function Reasoning({ duration, active = false, startedAt, conclusion, labels: labelsProp, className, children, ...props }: ReasoningProps) {
  const steps = React.Children.toArray(children).filter(React.isValidElement).length;
  const labels = React.useMemo(() => ({ ...defaultReasoningLabels, ...labelsProp }), [labelsProp]);
  const ctx = React.useMemo(() => ({ active, labels }), [active, labels]);
  const { locale } = useLocale();
  // A NaN or infinite duration has nothing true to say: show "Reasoning" instead.
  const shownDuration = duration !== undefined && Number.isFinite(duration) ? duration : undefined;
  return (
    <ReasoningContext value={ctx}>
      <CollapsiblePrimitive.Root
        data-slot="reasoning"
        data-active={active || undefined}
        className={cn("group/reasoning grid gap-2", className)}
        {...props}
      >
        <CollapsiblePrimitive.Trigger
          data-slot="reasoning-trigger"
          aria-busy={active || undefined}
          className={cn(
            "inline-flex w-fit max-w-full min-w-0 items-center gap-2 rounded-xs text-left text-body-sm text-muted-foreground",
            "transition-colors motion-hover hover:text-foreground focus-ring",
          )}
        >
          <ChevronRightIcon aria-hidden="true" className="size-3.5 shrink-0 transition-transform motion-release group-data-[state=open]/reasoning:rotate-90 rtl:rotate-180" />
          <span className="shrink-0">
            {active ? (
              <>
                {labels.reasoning}
                {startedAt !== undefined ? (
                  <>
                    {" "}
                    · <Elapsed since={startedAt} className="text-inherit" />
                  </>
                ) : null}
              </>
            ) : shownDuration !== undefined ? (
              <>
                {labels.reasonedFor(
                  <>
                    <span aria-hidden="true">{labels.duration(shownDuration)}</span>
                    <span className="sr-only">{labels.spokenDuration(shownDuration)}</span>
                  </>,
                )}
              </>
            ) : (
              labels.reasoning
            )}
          </span>
          <span className="shrink-0 tabular-nums">
            · {labels.steps(steps, (n) => formatNumber(n, locale))}
          </span>
          {conclusion && !active ? (
            <span className="min-w-0 truncate text-foreground group-data-[state=open]/reasoning:hidden">
              <span aria-hidden="true">— </span>
              {conclusion}
            </span>
          ) : null}
        </CollapsiblePrimitive.Trigger>
        <CollapsiblePrimitive.Content data-slot="reasoning-content" className="data-[state=open]:animate-enter-content">
          <ol className="grid [counter-reset:reasoning]">{children}</ol>
        </CollapsiblePrimitive.Content>
      </CollapsiblePrimitive.Root>
    </ReasoningContext>
  );
}

export interface ReasoningStepProps extends Omit<React.ComponentProps<"li">, "title"> {
  title: React.ReactNode;
  /** ms from the start of the reasoning, shown as a timecode. */
  at?: number;
  /** Marks a step whose conclusion was later dropped. */
  discarded?: boolean;
}

/** One move in the reasoning: what was considered, and what followed. */
export function ReasoningStep({ title, at, discarded = false, className, children, ...props }: ReasoningStepProps) {
  const { active, labels } = React.useContext(ReasoningContext);
  return (
    <li
      data-slot="reasoning-step"
      data-discarded={discarded || undefined}
      className={cn(
        "group/step relative grid grid-cols-[1.75rem_1fr_auto] gap-x-2 pb-3 last:pb-0",
        // a visible rail joins the step numbers
        "before:absolute before:top-8 before:bottom-1 before:start-[calc(0.875rem-1px)] before:w-0.5 before:rounded-full before:bg-foreground/15 last:before:hidden",
        active && "last:[&>[data-slot=reasoning-step-index]]:border-ai-border last:[&>[data-slot=reasoning-step-index]]:bg-ai-muted last:[&>[data-slot=reasoning-step-index]]:text-ai",
        className,
      )}
      {...props}
    >
      <span
        data-slot="reasoning-step-index"
        aria-hidden="true"
        className="grid size-7 place-content-center rounded-full border border-border bg-card text-caption font-semibold text-muted-foreground tabular-nums [counter-increment:reasoning] before:content-[counter(reasoning)]"
      />
      <div className={cn("grid gap-0.5 pt-1", discarded && "text-muted-foreground")}>
        <div data-slot="reasoning-step-title" className={cn("text-body-sm font-medium text-foreground", discarded && "font-normal text-muted-foreground line-through decoration-foreground/40")}>
          {title}
          {discarded ? <span className="sr-only">{labels.discarded}</span> : null}
        </div>
        {children ? <div data-slot="reasoning-step-body" className="text-body-sm text-muted-foreground [&>*+*]:mt-2">{children}</div> : null}
      </div>
      {at !== undefined && Number.isFinite(at) ? (
        <time
          dateTime={`PT${(at / 1000).toFixed(1)}S`}
          aria-label={labels.at(labels.spokenDuration(at))}
          className="pt-1 font-mono text-caption text-muted-foreground tabular-nums"
        >
          {formatTimecode(at)}
        </time>
      ) : null}
    </li>
  );
}
