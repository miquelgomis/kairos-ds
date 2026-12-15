import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatDate, formatNumber } from "../lib/format.ts";
import { Slot } from "../lib/slot.tsx";
import { iconHostSm } from "./icon.tsx";

export interface TimelineProps extends React.ComponentProps<"ol"> {
  /**
   * Where TimelineTime sits. "start" (default): a column of timecodes left
   * of the rail. "inline": no time column; put TimelineTime inside
   * TimelineContent ("3 hours ago" under the sentence), as an activity feed does.
   */
  timePosition?: "start" | "inline";
}

/**
 * A chronicle of things that already happened, each pinned to a time:
 * deploys, edits, approvals, comments, orders. Unlike StepList (a plan that
 * is still moving), a timeline is a record: its items do not change state.
 * With timePosition="inline", TimelineGroup and TimelineShowMore it is an
 * activity feed.
 */
export function Timeline({ className, timePosition = "start", ...props }: TimelineProps) {
  return (
    <ol
      data-slot="timeline"
      data-time={timePosition}
      className={cn(
        "grid [--timeline-marker:0.75rem] [--timeline-time:4.5rem] data-[time=inline]:[--timeline-marker:1.5rem]",
        className,
      )}
      {...props}
    />
  );
}

export interface TimelineItemProps extends React.ComponentProps<"li"> {
  /**
   * Who or what caused the event. "human" is the pink dot: a person decided
   * here. "agent" is the solid ai-green disc. "danger" marks a failure. Default "event".
   */
  tone?: "event" | "agent" | "human" | "danger";
}

export function TimelineItem({ tone = "event", className, ...props }: TimelineItemProps) {
  return (
    <li
      data-slot="timeline-item"
      data-tone={tone}
      className={cn(
        "group/timeline relative grid grid-cols-[var(--timeline-time)_var(--timeline-marker)_minmax(0,1fr)] gap-x-3 pb-5 last:pb-0",
        "in-data-[time=inline]:grid-cols-[var(--timeline-marker)_minmax(0,1fr)]",
        // the rail, behind the marker column
        "before:absolute before:top-5 before:bottom-1 before:start-[calc(var(--timeline-time)+0.75rem+var(--timeline-marker)/2)] before:-ms-px before:w-0.5 before:rounded-full before:bg-foreground/15 last:before:hidden",
        "in-data-[time=inline]:before:start-[calc(var(--timeline-marker)/2)] in-data-[time=inline]:before:top-7",
        className,
      )}
      {...props}
    />
  );
}

export interface TimelineTimeProps extends React.ComponentProps<"time"> {
  /** Render your own element, e.g. <RelativeTime date={…} />, with the timeline's time styles. */
  asChild?: boolean;
}

/**
 * The timestamp. In the start column it is in the machine voice ("14:02",
 * "T+00:38.0", "Dec 3"); inline it is a caption under the content ("3 hours
 * ago"). Set dateTime for the exact value, or use asChild with RelativeTime.
 */
export function TimelineTime({ className, asChild = false, ...props }: TimelineTimeProps) {
  const Comp = asChild ? Slot : "time";
  return (
    <Comp
      data-slot="timeline-time"
      className={cn(
        "pt-0.5 text-end font-mono text-caption tabular-nums text-muted-foreground",
        "in-data-[time=inline]:pt-0 in-data-[time=inline]:text-start in-data-[time=inline]:font-sans",
        className,
      )}
      {...(props as React.HTMLAttributes<HTMLElement>)}
    />
  );
}

/**
 * The tick on the rail. Shape changes with tone, so colour is never the only
 * signal. Put an icon inside (any source) and the marker grows into a 24px
 * disc; put an <img> (an avatar) and it fills the disc.
 */
export function TimelineMarker({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="timeline-marker"
      aria-hidden="true"
      className={cn(
        // event: a hollow ring; agent: a solid ai disc; human: the solid pink dot; danger: a ring with a core
        "relative z-10 mt-1 grid size-3.5 place-content-center justify-self-center rounded-full border-2 border-foreground/60 bg-background text-foreground",
        "group-data-[tone=agent]/timeline:border-ai group-data-[tone=agent]/timeline:bg-ai group-data-[tone=agent]/timeline:text-ai-foreground",
        "group-data-[tone=human]/timeline:border-primary group-data-[tone=human]/timeline:bg-primary group-data-[tone=human]/timeline:text-primary-foreground",
        "group-data-[tone=danger]/timeline:border-destructive group-data-[tone=danger]/timeline:text-destructive",
        "group-data-[tone=danger]/timeline:not-has-[svg,[data-icon],img]:after:absolute group-data-[tone=danger]/timeline:not-has-[svg,[data-icon],img]:after:inset-[2px] group-data-[tone=danger]/timeline:not-has-[svg,[data-icon],img]:after:rounded-full group-data-[tone=danger]/timeline:not-has-[svg,[data-icon],img]:after:bg-destructive",
        // with an icon: a 24px disc
        "has-[svg,[data-icon],img]:-mt-0.5 has-[svg,[data-icon],img]:size-6 has-[svg,[data-icon],img]:border",
        "has-[img]:overflow-hidden has-[img]:border-border",
        "in-data-[time=inline]:mt-1 in-data-[time=inline]:has-[svg,[data-icon],img]:mt-0",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-3.5 [&_img]:size-full [&_img]:rounded-full [&_img]:object-cover",
        "animate-snap-in",
        className,
      )}
      {...props}
    />
  );
}

export function TimelineContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="timeline-content" className={cn("grid min-w-0 gap-0.5", className)} {...props} />;
}

export function TimelineTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="timeline-title" className={cn("text-body-sm font-medium text-pretty text-foreground", className)} {...props} />;
}

export function TimelineDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="timeline-description" className={cn("text-body-sm text-pretty text-muted-foreground", className)} {...props} />;
}

/** Who acted, inside a TimelineTitle sentence: "<Actor>Ana</Actor> commented on <Object>Order #1042</Object>". */
export function TimelineActor({ className, asChild = false, ...props }: React.ComponentProps<"span"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "span";
  return <Comp data-slot="timeline-actor" className={cn("font-semibold text-foreground", className)} {...props} />;
}

/** What it happened to: usually a link (asChild with your router's Link, or href on the default <a>). */
export function TimelineObject({ className, asChild = false, ...props }: React.ComponentProps<"a"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "a";
  return (
    <Comp
      data-slot="timeline-object"
      className={cn(
        "rounded-xs font-medium text-foreground underline decoration-foreground/30 decoration-1 underline-offset-4 transition-[text-decoration-color] motion-hover hover:decoration-foreground focus-ring",
        className,
      )}
      {...(props as React.HTMLAttributes<HTMLElement>)}
    />
  );
}

export interface TimelineGroupProps extends Omit<React.ComponentProps<"li">, "title"> {
  /** The group's name: "Today", "Yesterday", "Mon, Dec 7". */
  label: React.ReactNode;
  /** Heading level of the label. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}

/**
 * A run of items under a heading (a day, a week). Renders a list item that
 * holds a nested Timeline, so the rail restarts under each heading. Put
 * TimelineItems inside as children.
 */
export function TimelineGroup({ label, headingLevel = 3, className, children, ...props }: TimelineGroupProps) {
  const id = React.useId();
  const Heading = `h${headingLevel}` as const;
  return (
    <li data-slot="timeline-group" aria-labelledby={`${id}-label`} className={cn("grid gap-3 pb-6 last:pb-0", className)} {...props}>
      <Heading id={`${id}-label`} data-slot="timeline-group-label" className="text-label text-muted-foreground">
        {label}
      </Heading>
      <ol data-slot="timeline-group-items" className="grid">
        {children}
      </ol>
    </li>
  );
}

export interface TimelineShowMoreLabels {
  /** Without a count. */
  showMore: string;
  /** With a count: "Show 12 more". `fmt` formats a number in `locale`. */
  showCount: (count: number, fmt: (n: number) => string) => string;
}

export const defaultTimelineShowMoreLabels: TimelineShowMoreLabels = {
  showMore: "Show more",
  showCount: (n, f) => `Show ${f(n)} more`,
};

export interface TimelineShowMoreProps extends React.ComponentProps<"button"> {
  /** How many items are hidden; printed as "Show 12 more" when children are not given. */
  count?: number;
  /** Every string, for translation. Children still win. Defaults in defaultTimelineShowMoreLabels. */
  labels?: Partial<TimelineShowMoreLabels>;
  /** Locale of the count. This part has no hooks, so it does not read LocaleProvider. */
  locale?: string;
}

/** A quiet button after the list that reveals older or folded items. Move focus to the first revealed item yourself. */
export function TimelineShowMore({ count, labels: labelsProp, locale, className, children, type = "button", ...props }: TimelineShowMoreProps) {
  const t = { ...defaultTimelineShowMoreLabels, ...labelsProp };
  const fmt = (n: number) => (locale ? formatNumber(n, locale) : String(n));
  return (
    <button
      type={type}
      data-slot="timeline-show-more"
      className={cn(
        "inline-flex h-8 items-center gap-1.5 justify-self-start rounded-full px-3 text-body-sm font-medium text-foreground",
        "hover:bg-accent hover:text-accent-foreground pressable focus-ring disabled:pointer-events-none disabled:opacity-50",
        iconHostSm,
        className,
      )}
      {...props}
    >
      {children ?? (count !== undefined ? t.showCount(count, fmt) : t.showMore)}
    </button>
  );
}

/* ------------------------------------------------------------------------------------------------
 * Feed helpers: pure functions, safe on the server.
 * ----------------------------------------------------------------------------------------------*/

export interface TimelineDayGroup<T> {
  /** "2026-12-14", in the given time zone. Stable key. */
  key: string;
  /** "Today", "Yesterday", or a formatted date in the locale. */
  label: string;
  items: T[];
}

function dayKey(date: Date, timeZone?: string): string {
  // en-CA prints YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone }).format(date);
}

/**
 * Split events into days, newest first by input order (items keep the order
 * you pass). Labels are "Today" and "Yesterday" in the locale's words,
 * then a short date (with the year when it differs from now).
 */
export function groupByDay<T>(
  items: readonly T[],
  getDate: (item: T) => Date | number | string,
  options: { locale?: string; now?: Date | number; timeZone?: string } = {},
): TimelineDayGroup<T>[] {
  const { locale = "en", timeZone } = options;
  const now = new Date(options.now ?? Date.now());
  const today = dayKey(now, timeZone);
  const yesterday = dayKey(new Date(now.getTime() - 86_400_000), timeZone);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const capital = (text: string) => text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
  const groups = new Map<string, TimelineDayGroup<T>>();
  for (const item of items) {
    const date = new Date(getDate(item));
    const key = dayKey(date, timeZone);
    let group = groups.get(key);
    if (!group) {
      const sameYear = key.slice(0, 4) === today.slice(0, 4);
      const label =
        key === today
          ? capital(rtf.format(0, "day"))
          : key === yesterday
            ? capital(rtf.format(-1, "day"))
            : formatDate(date, locale, { weekday: "short", month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }), timeZone });
      group = { key, label, items: [] };
      groups.set(key, group);
    }
    group.items.push(item);
  }
  return [...groups.values()];
}

export interface FoldedRun<T> {
  kind: "folded";
  /** The type that was folded ("like", "view"). */
  type: string;
  /** Items hidden behind the summary line. */
  items: T[];
}

/**
 * Keep a feed readable when one kind of event floods it: show at most `max`
 * items of a type in a row, then fold the rest of that run into one entry
 * ("and 14 more likes"). Other types pass through untouched.
 */
export function foldByType<T>(items: readonly T[], getType: (item: T) => string, max: number | Record<string, number>): (T | FoldedRun<T>)[] {
  const limitFor = (type: string) => (typeof max === "number" ? max : (max[type] ?? Infinity));
  const out: (T | FoldedRun<T>)[] = [];
  let runType: string | null = null;
  let runCount = 0;
  let folded: FoldedRun<T> | null = null;
  for (const item of items) {
    const type = getType(item);
    if (type !== runType) {
      runType = type;
      runCount = 0;
      folded = null;
    }
    runCount++;
    if (runCount <= limitFor(type)) {
      out.push(item);
      continue;
    }
    if (!folded) {
      folded = { kind: "folded", type, items: [] };
      out.push(folded);
    }
    folded.items.push(item);
  }
  return out;
}

/** True for the summary entries foldByType inserts. */
export function isFoldedRun<T>(entry: T | FoldedRun<T>): entry is FoldedRun<T> {
  return typeof entry === "object" && entry !== null && (entry as FoldedRun<T>).kind === "folded" && Array.isArray((entry as FoldedRun<T>).items);
}
