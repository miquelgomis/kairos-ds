"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { CloseIcon, ReloadIcon } from "../lib/icons.tsx";
import { StatusGlyph, statusLabel, statusTone, type ActivityStatus } from "../lib/status.tsx";
import { formatDuration } from "../lib/time.ts";
import { Elapsed } from "./elapsed.tsx";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";

type Fmt = (n: number) => string;

/** Every string of TaskQueue and its items. */
export interface TaskQueueLabels {
  title: string;
  /** Words of the automatic summary per status: "2 running · 1 queued". */
  summary: Record<ActivityStatus, string>;
  /** One part of the summary. `fmt` formats a number in the locale. */
  summaryPart: (count: number, word: string, fmt: Fmt) => string;
  nothingQueued: string;
  /** Spoken status of a row and its announcements. Default statusLabel. */
  status: Record<ActivityStatus, string>;
  /** Name of a task whose title is not a string and has no `name`. */
  task: string;
  announce: (task: string, status: string) => string;
  cancel: (task: string) => string;
  retry: (task: string) => string;
  progress: (task: string) => string;
  percent: (percent: number, fmt: Fmt) => string;
  /** Finished run time. Default formatDuration. */
  duration: (ms: number) => string;
}

export const defaultTaskQueueLabels: TaskQueueLabels = {
  title: "Background tasks",
  summary: { waiting: "need you", running: "running", pending: "queued", error: "failed", success: "done", cancelled: "cancelled" },
  summaryPart: (n, word, f) => `${f(n)} ${word}`,
  nothingQueued: "Nothing queued",
  status: statusLabel,
  task: "task",
  announce: (task, status) => `${task}: ${status}`,
  cancel: (task) => `Cancel ${task}`,
  retry: (task) => `Retry ${task}`,
  progress: (task) => `${task} progress`,
  percent: (p, f) => `${f(p)}%`,
  duration: formatDuration,
};

/** Labels with nested records merged, so a partial `summary` or `status` keeps the other defaults. */
export type TaskQueueLabelsInput = Partial<Omit<TaskQueueLabels, "summary" | "status">> & {
  summary?: Partial<TaskQueueLabels["summary"]>;
  status?: Partial<TaskQueueLabels["status"]>;
};

const TaskQueueLabelsContext = React.createContext<TaskQueueLabels>(defaultTaskQueueLabels);

const summaryOrder: ActivityStatus[] = ["waiting", "running", "pending", "error", "success", "cancelled"];

export interface TaskQueueProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** Heading. Default "Background tasks". */
  title?: React.ReactNode;
  /** Replace the automatic "2 running · 1 queued" summary. */
  summary?: React.ReactNode;
  /** Every string of the queue and its items, for translation. Defaults in defaultTaskQueueLabels. */
  labels?: TaskQueueLabelsInput;
}

/**
 * Work the agent is doing out of sight. Each task shows its state, progress
 * or elapsed time, and the one control that makes sense for that state.
 */
export function TaskQueue({ title: titleProp, summary, labels: labelsProp, className, children, ...props }: TaskQueueProps) {
  const labels = React.useMemo(() => {
    const d = defaultTaskQueueLabels;
    return { ...d, ...labelsProp, summary: { ...d.summary, ...labelsProp?.summary }, status: { ...d.status, ...labelsProp?.status } };
  }, [labelsProp]);
  const title = titleProp ?? labels.title;
  const { locale } = useLocale();
  const fmt: Fmt = (n) => formatNumber(n, locale);
  const id = React.useId();
  const statuses: ActivityStatus[] = [];
  React.Children.forEach(children, (child) => {
    if (React.isValidElement<{ status?: ActivityStatus }>(child) && child.props.status) statuses.push(child.props.status);
  });
  const auto = summaryOrder
    .filter((s) => statuses.includes(s))
    .map((s) => labels.summaryPart(statuses.filter((x) => x === s).length, labels.summary[s], fmt))
    .join(" · ");
  return (
    <TaskQueueLabelsContext value={labels}>
    <section data-slot="task-queue" aria-labelledby={`${id}-title`} className={cn("grid gap-2", className)} {...props}>
      <header data-slot="task-queue-header" className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <h3 id={`${id}-title`} className="font-display text-heading-4">{title}</h3>
        <p className="ml-auto text-caption whitespace-nowrap tabular-nums text-muted-foreground">{summary ?? (auto || labels.nothingQueued)}</p>
      </header>
      <ul data-slot="task-queue-list" className="grid gap-1">
        {children}
      </ul>
    </section>
    </TaskQueueLabelsContext>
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
  const t = React.useContext(TaskQueueLabelsContext);
  const { locale } = useLocale();
  const label = name ?? (typeof title === "string" ? title : t.task);
  const wording = React.useRef(t);
  // Read by effects and callbacks; updated after render, never during it.
  React.useLayoutEffect(() => {
    wording.current = t;
  });
  const previous = React.useRef(status);
  React.useEffect(() => {
    if (previous.current !== status && (status === "success" || status === "error" || status === "waiting")) {
      announce(wording.current.announce(label, wording.current.status[status]));
    }
    previous.current = status;
  }, [status, label]);

  const active = status === "running" || status === "pending";
  // NaN progress is unknown progress: elapsed time instead of "NaN%".
  const pct = progress === undefined || Number.isNaN(progress) ? undefined : Math.round(Math.min(Math.max(progress, 0), 1) * 100);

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
          <span className="sr-only">{t.status[status]}</span>
        </span>
      ) : (
        <StatusGlyph status={status} label={t.status[status]} />
      )}
      <div className="grid min-w-0 gap-0.5">
        <span className={cn("truncate text-body-sm font-medium", (status === "cancelled" || status === "pending") && "font-normal text-muted-foreground")}>{title}</span>
        {detail != null ? (
          <span className={cn("truncate text-caption text-muted-foreground", status === "error" && "text-destructive")}>{detail}</span>
        ) : null}
      </div>
      <div className="flex items-center gap-1 font-mono text-caption tabular-nums text-muted-foreground">
        {status === "running" && pct !== undefined ? <span className="mr-1 text-foreground">{t.percent(pct, (n) => formatNumber(n, locale))}</span> : null}
        {status === "running" && pct === undefined && startedAt !== undefined ? <Elapsed since={startedAt} className="mr-1" /> : null}
        {!active && status !== "waiting" && duration !== undefined && Number.isFinite(duration) ? <span className="mr-1">{t.duration(duration)}</span> : null}
        {active && onCancel ? (
          <button type="button" data-slot="task-queue-cancel" aria-label={t.cancel(label)} onClick={onCancel} className={iconButton}>
            <CloseIcon aria-hidden="true" />
          </button>
        ) : null}
        {(status === "error" || status === "cancelled") && onRetry ? (
          <button type="button" data-slot="task-queue-retry" aria-label={t.retry(label)} onClick={onRetry} className={iconButton}>
            <ReloadIcon aria-hidden="true" />
          </button>
        ) : null}
      </div>
      {status === "running" && pct !== undefined ? (
        <div
          role="progressbar"
          aria-label={t.progress(label)}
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
