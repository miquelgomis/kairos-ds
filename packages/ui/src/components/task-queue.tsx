"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { CloseIcon, ReloadIcon } from "../lib/icons.tsx";
import { StatusGlyph, statusLabel, statusTone, type ActivityStatus } from "../lib/status.tsx";
import { formatDuration } from "../lib/time.ts";
import { Elapsed } from "./elapsed.tsx";

const summaryOrder: ActivityStatus[] = ["waiting", "running", "pending", "error", "success", "cancelled"];
const summaryWord: Record<ActivityStatus, string> = {
  waiting: "need you",
  running: "running",
  pending: "queued",
  error: "failed",
  success: "done",
  cancelled: "cancelled",
};

export interface TaskQueueProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** Heading. Default "Background tasks". */
  title?: React.ReactNode;
  /** Replace the automatic "2 running · 1 queued" summary. */
  summary?: React.ReactNode;
}

/**
 * Work the agent is doing out of sight. Each task shows its state, progress
 * or elapsed time, and the one control that makes sense for that state.
 */
export function TaskQueue({ title = "Background tasks", summary, className, children, ...props }: TaskQueueProps) {
  const id = React.useId();
  const statuses: ActivityStatus[] = [];
  React.Children.forEach(children, (child) => {
    if (React.isValidElement<{ status?: ActivityStatus }>(child) && child.props.status) statuses.push(child.props.status);
  });
  const auto = summaryOrder
    .filter((s) => statuses.includes(s))
    .map((s) => `${statuses.filter((x) => x === s).length} ${summaryWord[s]}`)
    .join(" · ");
  return (
    <section data-slot="task-queue" aria-labelledby={`${id}-title`} className={cn("grid gap-2", className)} {...props}>
      <header data-slot="task-queue-header" className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <h3 id={`${id}-title`} className="font-display text-heading-4">{title}</h3>
        <p className="ml-auto text-caption whitespace-nowrap tabular-nums text-muted-foreground">{summary ?? (auto || "Nothing queued")}</p>
      </header>
      <ul data-slot="task-queue-list" className="grid gap-1">
        {children}
      </ul>
    </section>
  );
}

export interface TaskQueueItemProps extends Omit<React.ComponentProps<"li">, "title"> {
  status: ActivityStatus;
  title: React.ReactNode;
  /** One line of context: the current step, a count, a target. */
  detail?: React.ReactNode;
  /** Replaces the status glyph with your own icon (any source). The status is still spoken. */
  icon?: React.ReactNode;
  /** 0–1 when the task knows how far it is. Omit to show elapsed time instead. */
  progress?: number;
  startedAt?: Date | number;
  /** ms, once finished. */
  duration?: number;
  /** Shown while pending or running. */
  onCancel?: () => void;
  /** Shown once failed or cancelled. */
  onRetry?: () => void;
  /** Plain-text name used in button labels and announcements. Defaults to `title` when it is a string. */
  name?: string;
}

const iconButton =
  "inline-grid size-8 place-content-center rounded-full text-muted-foreground pressable hover:bg-accent hover:text-foreground focus-ring [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5";

export function TaskQueueItem({
  status,
  title,
  detail,
  icon,
  progress,
  startedAt,
  duration,
  onCancel,
  onRetry,
  name,
  className,
  ...props
}: TaskQueueItemProps) {
  const label = name ?? (typeof title === "string" ? title : "task");
  const previous = React.useRef(status);
  React.useEffect(() => {
    if (previous.current !== status && (status === "success" || status === "error" || status === "waiting")) {
      announce(`${label}: ${statusLabel[status]}`);
    }
    previous.current = status;
  }, [status, label]);

  const active = status === "running" || status === "pending";
  const pct = progress === undefined ? undefined : Math.round(Math.min(Math.max(progress, 0), 1) * 100);

  return (
    <li
      data-slot="task-queue-item"
      data-status={status}
      className={cn(
        "grid grid-cols-[1rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-xl border border-transparent py-2.5 pr-1.5 pl-3 transition-colors motion-hover",
        status === "running" && "bg-ai-muted",
        // the one row that needs a person: the decision frame
        status === "waiting" && "border-2 border-moment-border bg-moment-muted animate-snap-in",
        className,
      )}
      {...props}
    >
      {icon ? (
        <span
          data-slot="task-queue-icon"
          className={cn(
            "inline-grid size-4 place-content-center",
            "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_img]:size-4",
            statusTone[status],
          )}
        >
          <span aria-hidden="true" className="contents">{icon}</span>
          <span className="sr-only">{statusLabel[status]}</span>
        </span>
      ) : (
        <StatusGlyph status={status} />
      )}
      <div className="grid min-w-0 gap-0.5">
        <span className={cn("truncate text-body-sm font-medium", (status === "cancelled" || status === "pending") && "font-normal text-muted-foreground")}>{title}</span>
        {detail != null ? (
          <span className={cn("truncate text-caption text-muted-foreground", status === "error" && "text-destructive")}>{detail}</span>
        ) : null}
      </div>
      <div className="flex items-center gap-1 font-mono text-caption tabular-nums text-muted-foreground">
        {status === "running" && pct !== undefined ? <span className="mr-1 text-foreground">{pct}%</span> : null}
        {status === "running" && pct === undefined && startedAt !== undefined ? <Elapsed since={startedAt} className="mr-1" /> : null}
        {!active && status !== "waiting" && duration !== undefined ? <span className="mr-1">{formatDuration(duration)}</span> : null}
        {active && onCancel ? (
          <button type="button" data-slot="task-queue-cancel" aria-label={`Cancel ${label}`} onClick={onCancel} className={iconButton}>
            <CloseIcon aria-hidden="true" />
          </button>
        ) : null}
        {(status === "error" || status === "cancelled") && onRetry ? (
          <button type="button" data-slot="task-queue-retry" aria-label={`Retry ${label}`} onClick={onRetry} className={iconButton}>
            <ReloadIcon aria-hidden="true" />
          </button>
        ) : null}
      </div>
      {status === "running" && pct !== undefined ? (
        <div
          role="progressbar"
          aria-label={`${label} progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          data-slot="task-queue-progress"
          className="col-start-2 col-end-4 mr-1.5 h-1.5 overflow-hidden rounded-full bg-foreground/15"
        >
          <div className="h-full origin-left rounded-full bg-ai transition-[scale] motion-layout rtl:origin-right" style={{ scale: `${pct / 100} 1` }} />
        </div>
      ) : null}
    </li>
  );
}
