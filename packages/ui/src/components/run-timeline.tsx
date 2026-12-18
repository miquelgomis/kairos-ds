"use client";

import * as React from "react";
import { isRtl, logicalKey } from "../lib/direction.ts";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { StatusGlyph, statusLabel, type ActivityStatus } from "../lib/status.tsx";
import { describeDuration, formatDuration, formatTimecode } from "../lib/time.ts";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";

export type RunEventKind = "message" | "thinking" | "tool" | "approval" | "error" | "checkpoint";

export interface RunEvent {
  id: string;
  kind: RunEventKind;
  /** What happened, in a few words: "read_file", "Asked to apply 3 changes". */
  label: string;
  /** The one argument a person needs, e.g. a path. Shown in mono after the label. */
  target?: string;
  /** Start, in ms from the start of the run. */
  at: number;
  /** Length in ms. Omit for instant events, or while the event is still running. */
  duration?: number;
  /** Defaults to "success" for finished events and "running" for open ones. */
  status?: ActivityStatus;
  /** Shown under the row when the playhead is on this event. */
  detail?: React.ReactNode;
}

/** Every string of RunTimeline. */
export interface RunTimelineLabels {
  title: string;
  /** Filter chips, and the kind read after each row (lower-cased). */
  kinds: Record<RunEventKind, string>;
  /** Names of the three scrubber lanes. */
  lanes: { agent: string; tools: string; you: string };
  /** Status read after each row. Default statusLabel. */
  status: Record<ActivityStatus, string>;
  needsYou: (event: string) => string;
  stepFailed: (event: string) => string;
  /** The second argument formats a number in the locale. */
  eventCount: (count: number, fmt: (n: number) => string) => string;
  /** Visible durations ("2m 14s"). Default formatDuration. */
  duration: (ms: number) => string;
  /** Spoken durations. Default describeDuration. */
  spokenDuration: (ms: number) => string;
  /** Screen-reader tail of a row: ", took 2 minutes". */
  took: (spokenDuration: string) => string;
  live: string;
  showEvents: string;
  playhead: string;
  followLive: string;
  events: string;
  noMatch: string;
}

export const defaultRunTimelineLabels: RunTimelineLabels = {
  title: "Run",
  kinds: { message: "Messages", thinking: "Thinking", tool: "Tools", approval: "Decisions", error: "Errors", checkpoint: "Checkpoints" },
  lanes: { agent: "Agent", tools: "Tools", you: "You" },
  status: statusLabel,
  needsYou: (label) => `Run needs you: ${label}`,
  stepFailed: (label) => `Run step failed: ${label}`,
  eventCount: (n, f) => `${f(n)} ${n === 1 ? "event" : "events"}`,
  duration: formatDuration,
  spokenDuration: describeDuration,
  took: (d) => `, took ${d}`,
  live: "Live",
  showEvents: "Show events",
  playhead: "Playhead",
  followLive: "Follow live",
  events: "Events",
  noMatch: "No events match the filter.",
};

/** Labels with nested records merged, so a partial `kinds` or `lanes` keeps the other defaults. */
export type RunTimelineLabelsInput = Partial<Omit<RunTimelineLabels, "kinds" | "lanes" | "status">> & {
  kinds?: Partial<RunTimelineLabels["kinds"]>;
  lanes?: Partial<RunTimelineLabels["lanes"]>;
  status?: Partial<RunTimelineLabels["status"]>;
};

const kindOrder: RunEventKind[] = ["message", "thinking", "tool", "approval", "error", "checkpoint"];

/** Lanes of the scrubber: the agent's voice, its hands, and the person. */
const lanes: { name: keyof RunTimelineLabels["lanes"]; kinds: RunEventKind[] }[] = [
  { name: "agent", kinds: ["message", "thinking"] },
  { name: "tools", kinds: ["tool"] },
  { name: "you", kinds: ["approval"] },
];

function statusOf(event: RunEvent): ActivityStatus {
  if (event.status) return event.status;
  if (event.kind === "error") return "error";
  return event.duration === undefined && event.kind !== "checkpoint" && event.kind !== "message" ? "running" : "success";
}

function barTone(event: RunEvent, status: ActivityStatus) {
  if (status === "waiting") return "bg-primary";
  if (event.kind === "error" || status === "error") return "bg-destructive";
  if (event.kind === "tool") return "bg-ai/70";
  if (event.kind === "approval") return "bg-foreground/60";
  return "bg-foreground/25";
}

export interface RunTimelineProps extends Omit<React.ComponentProps<"section">, "onChange" | "title"> {
  events: readonly RunEvent[];
  /** Length of the run so far, in ms. Sets the scale of every bar. */
  duration: number;
  /** The run is still going: the playhead follows the end until the person scrubs. */
  live?: boolean;
  /** Controlled playhead, in ms. */
  position?: number;
  defaultPosition?: number;
  onPositionChange?: (position: number) => void;
  /** Heading. Default "Run". */
  title?: React.ReactNode;
  /** Detail for the event under the playhead. Defaults to `event.detail`. */
  renderDetail?: (event: RunEvent) => React.ReactNode;
  /** Every string, for translation. Defaults in defaultRunTimelineLabels. */
  labels?: RunTimelineLabelsInput;
}

/**
 * A whole agent run laid out in time. A scrubbable track shows every event
 * on three lanes (agent, tools, you); the list below reads like a log, with
 * timecodes and bars proportional to how long each step took.
 */
export function RunTimeline({
  events,
  duration,
  live = false,
  position: positionProp,
  defaultPosition,
  onPositionChange,
  title: titleProp,
  renderDetail,
  labels: labelsProp,
  className,
  ...props
}: RunTimelineProps) {
  const d = defaultRunTimelineLabels;
  const t: RunTimelineLabels = {
    ...d,
    ...labelsProp,
    kinds: { ...d.kinds, ...labelsProp?.kinds },
    lanes: { ...d.lanes, ...labelsProp?.lanes },
    status: { ...d.status, ...labelsProp?.status },
  };
  const title = titleProp ?? t.title;
  const { locale } = useLocale();
  const fmt = (n: number) => formatNumber(n, locale);
  const wording = React.useRef(t);
  // Read by effects and callbacks; updated after render, never during it.
  React.useLayoutEffect(() => {
    wording.current = t;
  });
  const id = React.useId();
  // A run length that is not a number would spread NaN through the slider and every timecode.
  const total = Number.isFinite(duration) ? Math.max(duration, 1) : 1;
  const [uncontrolled, setUncontrolled] = React.useState(defaultPosition ?? (live ? total : 0));
  const [following, setFollowing] = React.useState(live && positionProp === undefined && defaultPosition === undefined);
  const [hidden, setHidden] = React.useState<ReadonlySet<RunEventKind>>(() => new Set());
  const trackRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLOListElement>(null);
  const dragging = React.useRef(false);

  // Once following, stay on the end, including after a live run finishes.
  const raw = positionProp ?? (following ? total : uncontrolled);
  const position = Number.isNaN(raw) ? 0 : Math.min(Math.max(raw, 0), total);

  // An event without a real start (NaN, Infinity) has no place in time: it is left out.
  const sorted = React.useMemo(() => events.filter((e) => Number.isFinite(e.at)).sort((a, b) => a.at - b.at), [events]);
  const visible = sorted.filter((e) => !hidden.has(e.kind));
  const present = kindOrder.filter((k) => sorted.some((e) => e.kind === k));

  let current: RunEvent | undefined;
  for (const e of visible) if (e.at <= position) current = e;

  const seek = React.useCallback(
    (next: number, opts: { scroll?: boolean; exact?: boolean } = {}) => {
      if (Number.isNaN(next)) return;
      // Whole milliseconds, except an event's own start: rounding 100.4 down would land before the event.
      const clamped = Math.min(Math.max(opts.exact ? next : Math.round(next), 0), total);
      setFollowing(live && clamped >= total);
      setUncontrolled(clamped);
      onPositionChange?.(clamped);
      if (opts.scroll) {
        requestAnimationFrame(() => {
          listRef.current?.querySelector<HTMLElement>("[aria-current=true]")?.scrollIntoView?.({ block: "nearest" });
        });
      }
    },
    [live, total, onPositionChange],
  );

  // Speak only what needs a person: a new decision or a new failure.
  const seen = React.useRef<Set<string> | null>(null);
  React.useEffect(() => {
    if (!seen.current) {
      seen.current = new Set(events.map((e) => e.id));
      return;
    }
    for (const e of events) {
      if (seen.current.has(e.id)) continue;
      seen.current.add(e.id);
      if (!live) continue;
      const status = statusOf(e);
      if (status === "waiting") announce(wording.current.needsYou(e.label));
      else if (status === "error") announce(wording.current.stepFailed(e.label));
    }
  }, [events, live]);

  const fromPointer = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return position;
    // Events sit at inset-inline-start, so in RTL time runs from the right edge.
    const offset = isRtl(trackRef.current) ? rect.right - clientX : clientX - rect.left;
    return (offset / rect.width) * total;
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const starts = visible.map((e) => e.at);
    let next: number | undefined;
    let exact = false;
    switch (logicalKey(event)) {
      case "ArrowRight":
      case "ArrowUp":
        next = event.shiftKey ? position + 1000 : starts.find((s) => s > position) ?? total;
        exact = !event.shiftKey;
        break;
      case "ArrowLeft":
      case "ArrowDown":
        next = event.shiftKey ? position - 1000 : [...starts].reverse().find((s) => s < position) ?? 0;
        exact = !event.shiftKey;
        break;
      case "PageUp":
        next = position + total / 10;
        break;
      case "PageDown":
        next = position - total / 10;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = total;
        break;
    }
    if (next === undefined) return;
    event.preventDefault();
    seek(next, { scroll: true, exact });
  };

  const pct = (ms: number) => `${(Math.min(Math.max(ms, 0), total) / total) * 100}%`;
  const lengthOf = (e: RunEvent) => (e.duration !== undefined && Number.isFinite(e.duration) ? e.duration : undefined);
  const width = (e: RunEvent) => {
    const length = lengthOf(e);
    const end = length !== undefined ? e.at + length : statusOf(e) === "running" || statusOf(e) === "waiting" ? total : e.at;
    return `max(2px, ${((Math.min(end, total) - e.at) / total) * 100}%)`;
  };

  const counts = (kind: RunEventKind) => sorted.filter((e) => e.kind === kind).length;
  const titleId = `${id}-title`;

  return (
    <section
      data-slot="run-timeline"
      data-live={live || undefined}
      data-following={(following && positionProp === undefined) || undefined}
      aria-labelledby={titleId}
      className={cn("grid gap-4", className)}
      {...props}
    >
      <header data-slot="run-timeline-header" className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <h3 id={titleId} className="font-display text-heading-4">{title}</h3>
        <p className="flex items-center gap-2 text-caption tabular-nums text-muted-foreground">
          <span>
            {t.eventCount(sorted.length, fmt)} · <span className="font-mono">{t.duration(total)}</span>
          </span>
          {live ? (
            <span data-slot="run-timeline-live" className="inline-flex items-center gap-1.5 font-semibold text-ai">
              <span aria-hidden="true" className="size-2 rounded-full bg-ai" />
              {t.live}
            </span>
          ) : null}
        </p>
        {present.length > 1 ? (
          <div data-slot="run-timeline-filter" role="group" aria-label={t.showEvents} className="flex w-full flex-wrap gap-1.5 sm:ml-auto sm:w-auto">
            {present.map((kind) => {
              const on = !hidden.has(kind);
              return (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={on}
                  data-state={on ? "on" : "off"}
                  onClick={() =>
                    setHidden((prev) => {
                      const next = new Set(prev);
                      if (next.has(kind)) next.delete(kind);
                      else next.add(kind);
                      return next;
                    })
                  }
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-body-sm pressable focus-ring",
                    // every kind starts shown, so "on" stays quiet; hiding one is the visible change
                    on
                      ? "border-input bg-raised font-medium text-foreground hover:border-foreground"
                      : "border-dashed border-input text-muted-foreground line-through hover:border-foreground hover:text-foreground",
                  )}
                >
                  {t.kinds[kind]}
                  <span className="tabular-nums text-muted-foreground no-underline">{fmt(counts(kind))}</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </header>

      <div data-slot="run-timeline-scrubber" className="grid grid-cols-[3rem_1fr] gap-x-2">
        <div aria-hidden="true" className="grid grid-rows-3 text-caption font-medium text-muted-foreground">
          {lanes.map((lane) => (
            <span key={lane.name} className="flex h-6 items-center">
              {t.lanes[lane.name]}
            </span>
          ))}
        </div>
        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-label={t.playhead}
          aria-valuemin={0}
          aria-valuemax={Math.round(total)}
          aria-valuenow={Math.round(position)}
          aria-valuetext={`${formatTimecode(position)}${current ? `, ${current.label}${current.target ? ` ${current.target}` : ""}` : ""}`}
          data-slot="run-timeline-track"
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            dragging.current = true;
            event.currentTarget.setPointerCapture?.(event.pointerId);
            seek(fromPointer(event.clientX), { scroll: true });
          }}
          onPointerMove={(event) => {
            if (dragging.current) seek(fromPointer(event.clientX), { scroll: true });
          }}
          onPointerUp={() => {
            dragging.current = false;
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
          onKeyDown={onKeyDown}
          className={cn(
            "relative grid cursor-ew-resize touch-none grid-rows-3 rounded-lg select-none focus-ring",
          )}
        >
          {lanes.map((lane) => (
            // each lane is a visible track; marks sit on it
            <div
              key={lane.name}
              className="relative h-6 before:absolute before:inset-x-0 before:top-1/2 before:h-1.5 before:-translate-y-1/2 before:rounded-full before:bg-foreground/15 before:content-['']"
            >
              {sorted
                .filter((e) => lane.kinds.includes(e.kind))
                .map((e) => {
                  const status = statusOf(e);
                  return (
                    <span
                      key={e.id}
                      data-slot="run-timeline-mark"
                      data-kind={e.kind}
                      data-status={status}
                      className={cn(
                        "absolute top-1/2 h-2.5 -translate-y-1/2 rounded-full transition-opacity motion-hover",
                        barTone(e, status),
                        hidden.has(e.kind) && "opacity-15",
                        e.at > position && !hidden.has(e.kind) && "opacity-40",
                      )}
                      style={{ insetInlineStart: pct(e.at), width: width(e) }}
                    />
                  );
                })}
            </div>
          ))}
          {/* Errors and checkpoints cut across every lane. */}
          {sorted
            .filter((e) => e.kind === "error" || e.kind === "checkpoint")
            .map((e) => (
              <span
                key={e.id}
                data-slot="run-timeline-mark"
                data-kind={e.kind}
                className={cn(
                  "absolute inset-y-0.5 w-0.5 -ml-px rounded-full",
                  e.kind === "error" ? "bg-destructive" : "bg-foreground/50",
                  hidden.has(e.kind) && "opacity-15",
                )}
                style={{ insetInlineStart: pct(e.at) }}
              />
            ))}
          <span
            data-slot="run-timeline-playhead"
            aria-hidden="true"
            className="pointer-events-none absolute -inset-y-1.5 w-0.5 -ml-px rounded-full bg-foreground transition-[inset-inline-start] motion-stream"
            style={{ insetInlineStart: pct(position) }}
          >
            <span className="absolute -top-1 -left-[5px] size-3 rounded-full border-2 border-background bg-foreground" />
          </span>
        </div>
        <div aria-hidden="true" className="col-start-2 mt-2 flex justify-between font-mono text-caption tabular-nums text-muted-foreground">
          <span>{formatTimecode(0)}</span>
          <span className="text-foreground">{formatTimecode(position)}</span>
          <span>{formatTimecode(total)}</span>
        </div>
      </div>

      {live && !following && positionProp === undefined ? (
        <button
          type="button"
          data-slot="run-timeline-follow"
          onClick={() => seek(total)}
          className="-mt-1 inline-flex h-8 w-fit items-center gap-2 rounded-full border border-input px-3 text-label text-foreground pressable hover:border-foreground hover:bg-accent focus-ring"
        >
          <span aria-hidden="true" className="size-2 rounded-full bg-ai" />
          {t.followLive}
        </button>
      ) : null}

      <ol
        ref={listRef}
        data-slot="run-timeline-list"
        aria-label={t.events}
        className="grid max-h-96 gap-0.5 overflow-y-auto"
      >
        {visible.length === 0 ? (
          <li className="py-6 text-center text-body-sm text-muted-foreground">{t.noMatch}</li>
        ) : null}
        {visible.map((e) => {
          const status = statusOf(e);
          const isCurrent = e === current;
          const state = isCurrent ? "current" : e.at > position ? "future" : "past";
          const detail = isCurrent ? renderDetail?.(e) ?? e.detail : undefined;
          const length = lengthOf(e);
          return (
            <li key={e.id} data-slot="run-timeline-event" data-kind={e.kind} data-status={status} data-state={state} className={cn("rounded-lg", isCurrent && "bg-foreground/10")}>
              <button
                type="button"
                aria-current={isCurrent || undefined}
                onClick={() => seek(e.at, { exact: true })}
                className={cn(
                  "relative grid w-full grid-cols-[4.75rem_1rem_minmax(0,1fr)_3.5rem] items-center gap-x-2.5 rounded-lg px-2.5 py-2 text-start sm:grid-cols-[5.5rem_1rem_minmax(0,1fr)_8rem_4.5rem] sm:gap-x-3",
                  "transition-[background-color] motion-hover hover:bg-accent focus-ring",
                )}
              >
                <span className="font-mono text-caption tabular-nums text-muted-foreground">{formatTimecode(e.at)}</span>
                {/* Events still ahead are dimmed in the glyph and the bar only; their text keeps AA contrast. */}
                <StatusGlyph status={status} label="" className={cn(state === "future" && "opacity-50")} />
                <span
                  className={cn(
                    "relative min-w-0 truncate text-body-sm",
                    state === "future" && "text-muted-foreground",
                    status === "error" && "text-destructive",
                    status === "waiting" && "font-medium",
                  )}
                >
                  <span className={cn(e.kind === "tool" && "font-mono text-code")}>{e.label}</span>
                  {e.target ? <span className="ms-2 font-mono text-code text-muted-foreground">{e.target}</span> : null}
                  <span className="sr-only">
                    , {t.kinds[e.kind].toLocaleLowerCase(locale)}, {t.status[status]}
                    {length !== undefined ? t.took(t.spokenDuration(length)) : ""}
                  </span>
                </span>
                <span aria-hidden="true" data-slot="run-timeline-bar" className={cn("relative hidden h-1.5 rounded-full bg-foreground/15 sm:block", state === "future" && "opacity-50")}>
                  <span className={cn("absolute inset-y-0 rounded-full", barTone(e, status))} style={{ insetInlineStart: pct(e.at), width: width(e) }} />
                </span>
                <span aria-hidden="true" className="text-end font-mono text-caption tabular-nums text-muted-foreground">
                  {length !== undefined ? t.duration(length) : status === "running" || status === "waiting" ? t.duration(total - e.at) : ""}
                </span>
              </button>
              {detail != null ? (
                <div data-slot="run-timeline-detail" className="animate-enter-content px-3 pt-1 pb-3 text-body-sm sm:ps-[calc(5.5rem+1rem+1.5rem+0.625rem)]">
                  {detail}
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
