"use client";

import * as React from "react";
import { Collapsible as CollapsiblePrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { ChevronRightIcon } from "../lib/icons.tsx";
import { StatusGlyph, statusLabel, type ActivityStatus } from "../lib/status.tsx";
import { formatDuration } from "../lib/time.ts";
import { Elapsed } from "./elapsed.tsx";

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
}

/** One line per tool call; expands to show input and output. */
export function ToolCall({ name, target, status, startedAt, duration, input, output, className, ...props }: ToolCallProps) {
  const expandable = input != null || output != null;
  const row = (
    <>
      <StatusGlyph status={status} />
      <span className="font-mono text-code text-foreground">{name}</span>
      {target != null ? <span className="min-w-0 truncate font-mono text-code text-muted-foreground">{target}</span> : null}
      <span className="ml-auto flex shrink-0 items-center gap-2 font-mono text-overline text-muted-foreground tabular-nums">
        {status === "running" && startedAt !== undefined ? <Elapsed since={startedAt} /> : null}
        {status !== "running" && duration !== undefined ? <span>{formatDuration(duration)}</span> : null}
        {expandable ? (
          <ChevronRightIcon className="size-3.5 transition-transform motion-press group-data-[state=open]/tool:rotate-90 rtl:rotate-180" />
        ) : null}
      </span>
    </>
  );
  const rowClasses = cn(
    "flex w-full min-w-0 items-center gap-2 rounded-sm px-2 py-1.5 text-left",
    status === "error" && "text-destructive",
  );
  return (
    <CollapsiblePrimitive.Root
      data-slot="tool-call"
      data-status={status}
      className={cn("group/tool animate-stream", className)}
      {...props}
    >
      {expandable ? (
        <CollapsiblePrimitive.Trigger
          aria-label={`${name}${typeof target === "string" ? ` ${target}` : ""}, ${statusLabel[status]}`}
          className={cn(
            rowClasses,
            "transition-colors motion-hover hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring",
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
          className="ml-[1.375rem] grid gap-2 border-l border-border py-2 pl-3 data-[state=open]:animate-enter-content"
        >
          {input != null ? (
            <div>
              <div className="font-mono text-overline uppercase text-muted-foreground">Input</div>
              <div className="overflow-x-auto font-mono text-code whitespace-pre-wrap">{input}</div>
            </div>
          ) : null}
          {output != null ? (
            <div>
              <div className="font-mono text-overline uppercase text-muted-foreground">{status === "error" ? "Error" : "Output"}</div>
              <div className={cn("max-h-64 overflow-auto font-mono text-code whitespace-pre-wrap", status === "error" && "text-destructive")}>{output}</div>
            </div>
          ) : null}
        </CollapsiblePrimitive.Content>
      ) : null}
    </CollapsiblePrimitive.Root>
  );
}
