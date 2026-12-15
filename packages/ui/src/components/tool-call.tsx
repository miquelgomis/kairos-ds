"use client";

import * as React from "react";
import { Collapsible as CollapsiblePrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { ChevronRightIcon } from "../lib/icons.tsx";
import { StatusGlyph, statusLabel, type ActivityStatus } from "../lib/status.tsx";
import { formatDuration } from "../lib/time.ts";
import { Elapsed } from "./elapsed.tsx";

export interface ToolCallLabels {
  input: string;
  output: string;
  error: string;
  /** Spoken status after the row. Default statusLabel. */
  status: Record<ActivityStatus, string>;
  /** Finished run time. Default formatDuration. */
  duration: (ms: number) => string;
}

export const defaultToolCallLabels: ToolCallLabels = {
  input: "Input",
  output: "Output",
  error: "Error",
  status: statusLabel,
  duration: formatDuration,
};

export interface ToolCallProps extends Omit<React.ComponentProps<typeof CollapsiblePrimitive.Root>, "children"> {
  /** Tool name as the agent called it, e.g. "read_file". */
  name: string;
  /** The one argument a person needs to understand the call, e.g. the path. */
  target?: React.ReactNode;
  status: ActivityStatus;
  startedAt?: Date | number;
  /** Duration in ms once finished. */
  duration?: number;
  /** Full input, shown when expanded. */
  input?: React.ReactNode;
  /** Result or error, shown when expanded. */
  output?: React.ReactNode;
  /** Every string, for translation. Defaults in defaultToolCallLabels. */
  labels?: Partial<Omit<ToolCallLabels, "status">> & { status?: Partial<ToolCallLabels["status"]> };
}

/** One line per tool call; expands to show input and output. */
export function ToolCall({ name, target, status, startedAt, duration, input, output, labels: labelsProp, className, ...props }: ToolCallProps) {
  const t = { ...defaultToolCallLabels, ...labelsProp, status: { ...defaultToolCallLabels.status, ...labelsProp?.status } };
  const expandable = input != null || output != null;
  const row = (
    <>
      {/* The status is spoken last, so the row's accessible name is its visible text first (WCAG 2.5.3):
          "read_file src/auth.ts 0.4 s, Done". The spaces keep words apart in the computed name. */}
      <StatusGlyph status={status} label="" />
      <span className="font-mono text-code text-foreground">{name}</span>
      {target != null ? (
        <>
          {" "}
          <span className="min-w-0 truncate font-mono text-code text-muted-foreground">{target}</span>
        </>
      ) : null}{" "}
      <span className="ml-auto flex shrink-0 items-center gap-2 font-mono text-caption text-muted-foreground tabular-nums">
        {status === "running" && startedAt !== undefined ? <Elapsed since={startedAt} /> : null}
        {status !== "running" && duration !== undefined ? <span>{t.duration(duration)}</span> : null}
        {expandable ? (
          <ChevronRightIcon className="size-3.5 transition-[rotate] motion-release group-data-[state=open]/tool:rotate-90 rtl:rotate-180" />
        ) : null}
      </span>
      <span className="sr-only">, {t.status[status]}</span>
    </>
  );
  const rowClasses = cn(
    "relative flex w-full min-w-0 items-center gap-2.5 overflow-hidden rounded-lg px-3 py-2 text-left",
    status === "error" && "text-destructive",
    status === "running" && "bg-ai-muted",
  );
  return (
    <CollapsiblePrimitive.Root
      data-slot="tool-call"
      data-status={status}
      className={cn("group/tool min-w-0 animate-stream", className)}
      {...props}
    >
      {expandable ? (
        <CollapsiblePrimitive.Trigger
          className={cn(
            rowClasses,
            "transition-colors motion-hover hover:bg-accent focus-ring data-[state=open]:bg-accent",
          )}
        >
          {row}
        </CollapsiblePrimitive.Trigger>
      ) : (
        <div className={rowClasses}>{row}</div>
      )}
      {expandable ? (
        <CollapsiblePrimitive.Content
          data-slot="tool-call-content"
          className="grid gap-3 px-3 pt-1 pb-3 data-[state=open]:animate-enter-content"
        >
          {input != null ? (
            <div>
              <div className="text-caption font-semibold text-muted-foreground">{t.input}</div>
              <div className="mt-1.5 overflow-x-auto rounded-lg bg-ink px-3 py-2.5 font-mono text-code whitespace-pre-wrap text-ink-foreground">{input}</div>
            </div>
          ) : null}
          {output != null ? (
            <div>
              <div className="text-caption font-semibold text-muted-foreground">{status === "error" ? t.error : t.output}</div>
              <div className={cn("mt-1.5 max-h-64 overflow-auto rounded-lg bg-ink px-3 py-2.5 font-mono text-code whitespace-pre-wrap text-ink-foreground", status === "error" && "text-destructive bg-destructive/10")}>{output}</div>
            </div>
          ) : null}
        </CollapsiblePrimitive.Content>
      ) : null}
    </CollapsiblePrimitive.Root>
  );
}
