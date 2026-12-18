"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatDate, formatDateRange, formatNumber, formatTime, isValidDate } from "../lib/format.ts";
import { CheckIcon, ChevronDownIcon, ClockIcon, InfoIcon, OctagonAlertIcon, TriangleAlertIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { useLocale } from "./locale-provider.tsx";
import { RelativeTime, useHydratedNow, useHydrationSafeTimeZone } from "./relative-time.tsx";

/* -------------------------------------------------------------------------------------------------
 * Data model (provider-neutral)
 * -----------------------------------------------------------------------------------------------*/

export type TrackerStageStatus = "done" | "current" | "upcoming" | "skipped";

export interface TrackerStage {
  /** "ordered", "packed", "in_review"… any string. */
  id: string;
  /** Localized, caller-owned. */
  label: React.ReactNode;
  /** Omit to derive it from the tracker's `current`. */
  status?: TrackerStageStatus;
  /** When it happened (done) or is expected (upcoming). */
  at?: Date;
  /** "Packed at the Madrid warehouse". */
  detail?: React.ReactNode;
  /** Replaces the check or dot in the marker. Any icon element. */
  icon?: React.ReactNode;
}

export type TrackerExceptionKind =
  | "delayed"
  | "failed_attempt"
  | "address_issue"
  | "held_customs"
  | "returned"
  | "lost"
  | "cancelled"
  | "action_needed"
  | "rejected"
  | "on_hold";

export interface TrackerAction {
  label: React.ReactNode;
  onSelect?: () => void;
  href?: string;
}

export interface TrackerException {
  kind: TrackerExceptionKind;
  /** Headline. Default: the kind in words ("Delivery attempt failed"). */
  title?: React.ReactNode;
  /** The plain cause: "The courier couldn't get in. Next attempt tomorrow." */
  message?: React.ReactNode;
  at?: Date;
  /** The one thing the person can do about it. */
  action?: TrackerAction;
}

export interface TrackerEvent {
  id?: string;
  at: Date;
  text: React.ReactNode;
  location?: React.ReactNode;
  source?: "carrier" | "store" | "you" | (string & {});
}

export interface TrackerEta {
  from: Date;
  /** End of the window. */
  to?: Date;
  /** Say honestly how sure it is. Default "estimated". */
  confidence?: "estimated" | "confirmed";
  /** When the estimate was last recalculated: shown as "Updated 3 min ago". */
  updatedAt?: Date;
  /** Show minutes left ("8 min") instead of a clock time: food delivery, rides. */
  countdown?: boolean;
}

export interface ProcessTrackerLabels {
  done: string;
  current: string;
  upcoming: string;
  skipped: string;
  expected: string;
  estimated: string;
  confirmed: string;
  updated: string;
  eta: string;
  anyMomentNow: string;
  /** The second argument formats a number in the locale. */
  minutes: (n: number, fmt: (n: number) => string) => string;
  /** The second argument formats a number in the locale. */
  showAll: (n: number, fmt: (n: number) => string) => string;
  showFewer: string;
  history: string;
  stages: string;
  today: string;
  tomorrow: string;
  exception: Record<TrackerExceptionKind, string>;
}

export const defaultTrackerLabels: ProcessTrackerLabels = {
  done: "Done",
  current: "In progress",
  upcoming: "Upcoming",
  skipped: "Skipped",
  expected: "Expected",
  estimated: "Estimated",
  confirmed: "Confirmed",
  updated: "Updated",
  eta: "Arriving",
  anyMomentNow: "Any moment now",
  minutes: (n, f) => `${f(n)} min`,
  showAll: (n, f) => `Show all ${f(n)} updates`,
  showFewer: "Show fewer updates",
  history: "Updates",
  stages: "Progress",
  today: "today",
  tomorrow: "tomorrow",
  exception: {
    delayed: "Running late",
    failed_attempt: "Delivery attempt failed",
    address_issue: "There's a problem with the address",
    held_customs: "Held at customs",
    returned: "Being returned to the sender",
    lost: "We can't find this parcel",
    cancelled: "Cancelled",
    action_needed: "We need something from you",
    rejected: "Not approved",
    on_hold: "On hold",
  },
};

/* -------------------------------------------------------------------------------------------------
 * Presets: plain arrays the caller localizes and passes as `stages`.
 * -----------------------------------------------------------------------------------------------*/

export const parcelStages: TrackerStage[] = [
  { id: "ordered", label: "Ordered" },
  { id: "packed", label: "Packed" },
  { id: "shipped", label: "Shipped" },
  { id: "out_for_delivery", label: "Out for delivery" },
  { id: "delivered", label: "Delivered" },
];

export const foodStages: TrackerStage[] = [
  { id: "accepted", label: "Order accepted" },
  { id: "preparing", label: "Preparing" },
  { id: "picking_up", label: "Rider picking up" },
  { id: "on_the_way", label: "On the way" },
  { id: "delivered", label: "Delivered" },
];

/** KYC, visa, loan or any application that someone reviews. */
export const reviewStages: TrackerStage[] = [
  { id: "submitted", label: "Submitted" },
  { id: "in_review", label: "In review" },
  { id: "decision", label: "Decision" },
  { id: "approved", label: "Approved" },
];

export const repairStages: TrackerStage[] = [
  { id: "received", label: "Received" },
  { id: "diagnosing", label: "Diagnosing" },
  { id: "waiting_part", label: "Waiting for a part" },
  { id: "repairing", label: "Repairing" },
  { id: "ready", label: "Ready for pickup" },
];

export const returnStages: TrackerStage[] = [
  { id: "requested", label: "Return requested" },
  { id: "label_created", label: "Label created" },
  { id: "in_transit", label: "In transit" },
  { id: "received", label: "Received" },
  { id: "refunded", label: "Refunded" },
];

/* -------------------------------------------------------------------------------------------------
 * Context
 * -----------------------------------------------------------------------------------------------*/

export type ProcessTrackerVariant = "compact" | "card" | "page";

interface ResolvedStage extends TrackerStage {
  status: TrackerStageStatus;
  index: number;
}

interface TrackerContextValue {
  prefix: string;
  stages: ResolvedStage[];
  currentIndex: number;
  complete: boolean;
  exception?: TrackerException;
  eta?: TrackerEta;
  events: TrackerEvent[];
  live: boolean;
  variant: ProcessTrackerVariant;
  locale: string;
  timeZone?: string;
  labels: ProcessTrackerLabels;
  headline: React.ReactNode;
  now: number | null;
}

const TrackerContext = React.createContext<TrackerContextValue | null>(null);

export function useProcessTracker(): TrackerContextValue {
  const ctx = React.useContext(TrackerContext);
  if (!ctx) throw new Error("ProcessTracker parts must be used inside <ProcessTracker> or <OrderTracker>.");
  return ctx;
}

/** Ticks after mount only, so server and client render the same text. */
export function useTrackerClock(intervalMs = 30_000, enabled = true): number | null {
  const hydratedNow = useHydratedNow();
  const [tickNow, setNow] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, enabled]);
  return hydratedNow === null ? null : Math.max(hydratedNow, tickNow ?? hydratedNow);
}

function resolveStages(stages: readonly TrackerStage[], current?: string): ResolvedStage[] {
  const currentAt = current === undefined ? -1 : stages.findIndex((s) => s.id === current);
  return stages.map((s, index) => ({
    ...s,
    index,
    status: s.status ?? (currentAt < 0 ? "upcoming" : index < currentAt ? "done" : index === currentAt ? "current" : "upcoming"),
  }));
}

function lastIndexOf(stages: readonly ResolvedStage[], status: TrackerStageStatus): number {
  for (let i = stages.length - 1; i >= 0; i--) if (stages[i]!.status === status) return i;
  return -1;
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** "today", "tomorrow" or "Thursday", so a window reads like a person would say it. */
function dayWord(date: Date, locale: string, now: number | null, labels: ProcessTrackerLabels, timeZone?: string): string {
  if (now !== null) {
    const today = new Date(now);
    if (sameDay(date, today)) return labels.today;
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (sameDay(date, tomorrow)) return labels.tomorrow;
  }
  return formatDate(date, locale, { weekday: "long", day: "numeric", month: "short", timeZone });
}

/** "today, 14:00 – 16:00", "Thursday 12 Dec", "8 min". Exported for order lists and emails. */
export function formatEta(
  eta: TrackerEta,
  locale: string,
  options: { now?: number | null; labels?: Partial<ProcessTrackerLabels>; timeZone?: string } = {},
): string {
  const labels = { ...defaultTrackerLabels, ...options.labels };
  const now = options.now ?? null;
  if (eta.countdown) {
    if (now === null) return formatTime(eta.from, locale, { hour: "numeric", minute: "2-digit", timeZone: options.timeZone });
    const minutes = Math.ceil((eta.from.valueOf() - now) / 60_000);
    return minutes <= 0 ? labels.anyMomentNow : labels.minutes(minutes, (n) => formatNumber(n, locale));
  }
  const hasTime = eta.from.getHours() !== 0 || eta.from.getMinutes() !== 0;
  const day = dayWord(eta.from, locale, now, labels, options.timeZone);
  if (!hasTime) {
    if (eta.to && !sameDay(eta.from, eta.to)) {
      return formatDateRange(eta.from, eta.to, locale, { weekday: "short", day: "numeric", month: "short", timeZone: options.timeZone }).replace(/\s/g, " ");
    }
    return day;
  }
  const time = { hour: "numeric", minute: "2-digit", timeZone: options.timeZone } as const;
  if (eta.to && !sameDay(eta.from, eta.to)) {
    // A window across midnight: say both days, never two full dates.
    return `${day}, ${formatTime(eta.from, locale, time)} – ${dayWord(eta.to, locale, now, labels, options.timeZone)}, ${formatTime(eta.to, locale, time)}`;
  }
  const window = eta.to ? new Intl.DateTimeFormat(locale, time).formatRange(eta.from, eta.to) : formatTime(eta.from, locale, time);
  return `${day}, ${window}`;
}

/* -------------------------------------------------------------------------------------------------
 * Root
 * -----------------------------------------------------------------------------------------------*/

export interface ProcessTrackerProps extends Omit<React.ComponentProps<"section">, "title"> {
  stages: readonly TrackerStage[];
  /** Id of the stage in progress. Earlier stages read as done. Ignored for stages that set their own status. */
  current?: string;
  /** Every stage finished: the final one is the human moment and takes the accent. */
  complete?: boolean;
  exception?: TrackerException;
  eta?: TrackerEta;
  /** Event log, any order; the history sorts newest first. */
  events?: readonly TrackerEvent[];
  /**
   * The tracker is following something in real time. The current marker
   * breathes (motion allowing) and stage or ETA changes are announced once,
   * politely. Position ticks are never announced.
   */
  live?: boolean;
  /** Which default layout to render when there are no children. Default "card". */
  variant?: ProcessTrackerVariant;
  /** The one sentence that matters: "Out for delivery · stop 5 of 6". Default: the current stage or exception. */
  headline?: React.ReactNode;
  /** Plain-text headline for announcements when `headline` is not a string. */
  headlineText?: string;
  locale?: string;
  labels?: Partial<ProcessTrackerLabels>;
  /** Used by OrderTracker to name its parts. */
  slotPrefix?: string;
}

/**
 * Where a multi-stage process stands: an application in review, a repair, a
 * return, a food order. Stages that happened, the live one, the ones to come,
 * exceptions in words and an honest ETA. Children compose the parts; without
 * children the variant picks a layout.
 */
export function ProcessTracker({
  stages: stagesProp,
  current,
  complete = false,
  exception,
  eta: etaProp,
  events = [],
  live = false,
  variant = "card",
  headline: headlineProp,
  headlineText,
  locale: localeProp,
  labels: labelsProp,
  slotPrefix = "process-tracker",
  className,
  children,
  ...props
}: ProcessTrackerProps) {
  const ctx = useLocale(localeProp);
  const timeZone = useHydrationSafeTimeZone();
  // An ETA whose start isn't a real date (Invalid Date) is no ETA: nothing is printed, never a RangeError.
  // An invalid or earlier end drops the window, an invalid updatedAt drops "Updated…".
  const eta = React.useMemo<TrackerEta | undefined>(() => {
    if (!etaProp || !isValidDate(etaProp.from)) return undefined;
    const to = etaProp.to && isValidDate(etaProp.to) && etaProp.to.valueOf() >= etaProp.from.valueOf() ? etaProp.to : undefined;
    const updatedAt = etaProp.updatedAt && isValidDate(etaProp.updatedAt) ? etaProp.updatedAt : undefined;
    return to === etaProp.to && updatedAt === etaProp.updatedAt ? etaProp : { ...etaProp, to, updatedAt };
  }, [etaProp]);
  const labels = React.useMemo(
    () => ({ ...defaultTrackerLabels, ...labelsProp, exception: { ...defaultTrackerLabels.exception, ...labelsProp?.exception } }),
    [labelsProp],
  );
  const stages = React.useMemo(() => {
    const resolved = resolveStages(stagesProp, current);
    return complete ? resolved.map((s) => ({ ...s, status: s.status === "skipped" ? s.status : ("done" as const) })) : resolved;
  }, [stagesProp, current, complete]);
  const currentIndex = stages.findIndex((s) => s.status === "current");
  const lastDone = lastIndexOf(stages, "done");
  const isComplete = complete || (currentIndex < 0 && lastDone === stages.length - 1);
  const now = useTrackerClock(eta?.countdown ? 15_000 : 60_000);

  const finalStage = stages[stages.length - 1];
  const headline =
    headlineProp ??
    (exception
      ? (exception.title ?? labels.exception[exception.kind])
      : isComplete
        ? finalStage?.label
        : // No current stage (an unknown or missing `current`) and nothing done: no headline, never the first stage as if it were the status.
          (stages[currentIndex]?.label ?? stages[lastDone]?.label));

  // Live mode: speak only when the stage, the exception or the ETA changes.
  const spoken =
    headlineText ?? (typeof headline === "string" ? headline : typeof stages[currentIndex]?.label === "string" ? (stages[currentIndex]!.label as string) : "");
  const etaKey = eta ? `${eta.from.valueOf()}-${eta.to?.valueOf() ?? ""}-${eta.confidence ?? ""}` : "";
  const stageKey = `${stages[currentIndex]?.id ?? (isComplete ? "complete" : "")}|${exception?.kind ?? ""}`;
  const previous = React.useRef<{ stage: string; eta: string } | null>(null);
  React.useEffect(() => {
    const prev = previous.current;
    previous.current = { stage: stageKey, eta: etaKey };
    if (!live || !prev) return;
    if (prev.stage !== stageKey) {
      announce([spoken, eta && !eta.countdown ? `${labels.eta} ${formatEta(eta, ctx.locale, { now: Date.now(), labels, timeZone: ctx.timeZone })}` : ""].filter(Boolean).join(". "));
    } else if (prev.eta !== etaKey && eta) {
      announce(`${labels.eta} ${formatEta(eta, ctx.locale, { now: Date.now(), labels, timeZone: ctx.timeZone })}`);
    }
  }, [stageKey, etaKey, live, spoken, eta, labels, ctx.locale, ctx.timeZone]);

  const value: TrackerContextValue = {
    prefix: slotPrefix,
    stages,
    currentIndex,
    complete: isComplete,
    exception,
    eta,
    events: [...events],
    live,
    variant,
    locale: ctx.locale,
    timeZone,
    labels,
    headline,
    now,
  };

  const status = exception ? "exception" : isComplete ? "complete" : "active";
  return (
    <TrackerContext value={value}>
      <section
        data-slot={slotPrefix}
        data-variant={variant}
        data-status={status}
        data-live={live || undefined}
        className={cn(
          "@container min-w-0 text-foreground",
          variant === "card" && "rounded-2xl border border-border bg-card p-5 text-card-foreground",
          variant === "page" && "flex flex-col gap-6",
          className,
        )}
        {...props}
      >
        {children ?? <TrackerDefaultLayout />}
      </section>
    </TrackerContext>
  );
}

function TrackerDefaultLayout() {
  const { variant, exception, events } = useProcessTracker();
  if (variant === "compact") return <ProcessTrackerCompact />;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <ProcessTrackerStatus />
        <ProcessTrackerEta />
      </div>
      {exception ? <ProcessTrackerException /> : null}
      <ProcessTrackerStages />
      {variant === "page" && events.length ? <ProcessTrackerHistory /> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Status and ETA
 * -----------------------------------------------------------------------------------------------*/

export interface ProcessTrackerStatusProps extends React.ComponentProps<"h2"> {
  /** Heading level. Default "h2". */
  as?: "h2" | "h3" | "h4" | "p";
}

/** The headline sentence in words, in the biggest type of the tracker. */
export function ProcessTrackerStatus({ as: Comp = "h2", className, children, ...props }: ProcessTrackerStatusProps) {
  const { prefix, headline, variant, complete, exception } = useProcessTracker();
  const content = children ?? headline;
  // Nothing to say (no current stage yet): no empty heading.
  if (content === undefined || content === null || content === "") return null;
  return (
    <Comp
      data-slot={`${prefix}-status`}
      data-state={exception ? "exception" : complete ? "complete" : "active"}
      className={cn(
        "font-display text-balance",
        variant === "page" ? "text-heading-2" : "text-heading-3",
        className,
      )}
      {...props}
    >
      {content}
    </Comp>
  );
}

export interface ProcessTrackerEtaProps extends React.ComponentProps<"p"> {
  /** Override the leading word ("Arriving", "Ready", "Decision by"). */
  label?: React.ReactNode;
}

/** The arrival window or date, marked "Estimated" or "Confirmed", with when it was last updated. */
export function ProcessTrackerEta({ label, className, ...props }: ProcessTrackerEtaProps) {
  const { prefix, eta, locale, labels, now, complete, timeZone } = useProcessTracker();
  if (!eta || complete) return null;
  const confidence = eta.confidence ?? "estimated";
  return (
    <p
      data-slot={`${prefix}-eta`}
      data-confidence={confidence}
      className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-body-sm text-muted-foreground", className)}
      {...props}
    >
      <span className="inline-flex items-center gap-1.5 text-foreground">
        <ClockIcon className="size-4 text-muted-foreground" />
        <span>
          {label ?? labels.eta}{" "}
          <time dateTime={eta.from.toISOString()} className="font-semibold tabular-nums" suppressHydrationWarning>
            {formatEta(eta, locale, { now, labels, timeZone })}
          </time>
        </span>
      </span>
      <span
        data-slot={`${prefix}-eta-confidence`}
        className={cn(
          "inline-flex h-5 items-center rounded-full px-2 text-caption font-semibold",
          confidence === "confirmed" ? "bg-foreground text-background" : "border border-dashed border-foreground/40 text-foreground",
        )}
      >
        {confidence === "confirmed" ? labels.confirmed : labels.estimated}
      </span>
      {eta.updatedAt ? (
        <span className="text-caption">
          {labels.updated} <RelativeTime date={eta.updatedAt} />
        </span>
      ) : null}
    </p>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Stages
 * -----------------------------------------------------------------------------------------------*/

function exceptionSeverity(kind: TrackerExceptionKind): "warning" | "danger" | "action" {
  if (kind === "lost" || kind === "cancelled" || kind === "rejected" || kind === "returned") return "danger";
  if (kind === "action_needed" || kind === "address_issue") return "action";
  return "warning";
}

function ExceptionGlyph({ kind, className }: { kind: TrackerExceptionKind; className?: string }) {
  const severity = exceptionSeverity(kind);
  if (severity === "danger") return <OctagonAlertIcon className={className} />;
  if (kind === "delayed" || kind === "on_hold" || kind === "held_customs") return <ClockIcon className={className} />;
  if (severity === "action") return <InfoIcon className={className} />;
  return <TriangleAlertIcon className={className} />;
}

export interface ProcessTrackerStagesProps extends React.ComponentProps<"ol"> {
  /** Force an orientation. Default "auto": vertical in narrow containers, horizontal from 36rem. */
  orientation?: "auto" | "vertical" | "horizontal";
}

/**
 * The stages as an ordered list. Done stages show when they happened, the
 * current one carries aria-current="step", upcoming ones their expected
 * date. An exception paints the current connector with a hazard pattern and
 * puts its icon in the marker, so it never relies on colour alone.
 */
export function ProcessTrackerStages({ orientation = "auto", className, ...props }: ProcessTrackerStagesProps) {
  const { prefix, stages, exception, live, complete, locale, labels, timeZone } = useProcessTracker();
  const h = orientation === "horizontal";
  const auto = orientation === "auto";
  const severity = exception ? exceptionSeverity(exception.kind) : null;
  const when = (d: Date) => formatDate(d, locale, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone });
  const whenDay = (d: Date) => formatDate(d, locale, { weekday: "short", day: "numeric", month: "short", timeZone });
  // The stage the exception sits on: the current one, or the one after the last done.
  const troubleIndex = exception ? Math.max(stages.findIndex((s) => s.status === "current"), lastIndexOf(stages, "done") + 1) : -1;

  return (
    <ol
      data-slot={`${prefix}-stages`}
      data-orientation={orientation}
      aria-label={labels.stages}
      className={cn("flex flex-col", h && "flex-row", auto && "@xl:flex-row", className)}
      {...props}
    >
      {stages.map((stage, i) => {
        const last = i === stages.length - 1;
        const trouble = i === troubleIndex;
        const isFinal = last && complete && stage.status === "done";
        const next = stages[i + 1];
        const connectorDone = stage.status === "done" && (next?.status === "done" || next?.status === "current" || next?.status === "skipped");
        const stateText =
          stage.status === "done"
            ? [labels.done, stage.at ? when(stage.at) : ""].filter(Boolean).join(", ")
            : stage.status === "current"
              ? trouble && exception
                ? (typeof exception.title === "string" ? exception.title : labels.exception[exception.kind])
                : labels.current
              : stage.status === "skipped"
                ? labels.skipped
                : [labels.upcoming, stage.at ? `${labels.expected.toLowerCase()} ${whenDay(stage.at)}` : ""].filter(Boolean).join(", ");
        return (
          <li
            key={stage.id}
            data-slot={`${prefix}-stage`}
            data-status={stage.status}
            data-exception={trouble || undefined}
            aria-current={stage.status === "current" ? "step" : undefined}
            className={cn("group/stage relative flex min-w-0 gap-3", h && "flex-1 flex-col gap-2", auto && "@xl:flex-1 @xl:flex-col @xl:gap-2")}
          >
            <div aria-hidden="true" className={cn("flex flex-col items-center", h && "w-full flex-row", auto && "@xl:w-full @xl:flex-row")}>
              <span
                data-slot={`${prefix}-marker`}
                className={cn(
                  "relative grid size-6 shrink-0 place-content-center rounded-full [&_svg]:size-3.5 [&_[data-icon]]:size-3.5",
                  stage.status === "done" && "bg-foreground text-background",
                  isFinal && "bg-highlight text-highlight-foreground animate-snap-in",
                  stage.status === "current" && "border-2 border-foreground bg-card text-foreground",
                  stage.status === "upcoming" && "border-2 border-dashed border-foreground/30 bg-card",
                  stage.status === "skipped" && "border-2 border-foreground/25 bg-card text-muted-foreground",
                  trouble && severity === "danger" && "border-0 bg-destructive text-destructive-foreground",
                  trouble && severity !== "danger" && "border-0 bg-warning text-warning-foreground",
                )}
              >
                {trouble && exception ? (
                  <ExceptionGlyph kind={exception.kind} />
                ) : stage.status === "done" ? (
                  (stage.icon ?? <CheckIcon strokeWidth={2.25} />)
                ) : stage.status === "current" ? (
                  <>
                    {stage.icon ?? <span className="size-2 rounded-full bg-foreground" />}
                    {live ? <span className="absolute -inset-1 rounded-full border-2 border-foreground/40 motion-safe:animate-ping" /> : null}
                  </>
                ) : (
                  stage.icon
                )}
              </span>
              {!last ? (
                <span
                  data-slot={`${prefix}-connector`}
                  data-state={connectorDone ? "done" : "todo"}
                  className={cn(
                    "my-1 min-h-4 w-0.5 flex-1 rounded-full",
                    h && "mx-1.5 my-0 h-0.5 min-h-0 w-auto",
                    auto && "@xl:mx-1.5 @xl:my-0 @xl:h-0.5 @xl:min-h-0 @xl:w-auto",
                    connectorDone ? "bg-foreground" : "bg-foreground/15",
                    // Hazard stripes after the stage in trouble: shape, not only colour.
                    trouble && "bg-[repeating-linear-gradient(135deg,var(--color-warning)_0_4px,transparent_4px_8px)]",
                    trouble && severity === "danger" && "bg-[repeating-linear-gradient(135deg,var(--color-destructive)_0_4px,transparent_4px_8px)]",
                  )}
                />
              ) : null}
            </div>
            <div className={cn("min-w-0 pb-5", h && "pe-3 pb-0", auto && "@xl:pe-3 @xl:pb-0", last && "pb-0")}>
              <p
                className={cn(
                  "text-label",
                  stage.status === "upcoming" && "font-medium text-muted-foreground",
                  stage.status === "skipped" && "text-muted-foreground line-through",
                )}
              >
                {stage.label}
              </p>
              <p className="text-caption text-muted-foreground tabular-nums">
                <span className="sr-only">{stateText}</span>
                <span aria-hidden="true" suppressHydrationWarning>
                  {stage.status === "done" && stage.at
                    ? when(stage.at)
                    : stage.status === "upcoming" && stage.at
                      ? `${labels.expected} ${whenDay(stage.at)}`
                      : stage.status === "skipped"
                        ? labels.skipped
                        : null}
                </span>
              </p>
              {stage.detail ? <div className="mt-0.5 text-caption text-muted-foreground">{stage.detail}</div> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Compact: one row for order lists and reservation cards
 * -----------------------------------------------------------------------------------------------*/

export type ProcessTrackerBarProps = React.ComponentProps<"div">;

/** A thin bar with one segment per stage. Decorative: the status text says the same. */
export function ProcessTrackerBar({ className, ...props }: ProcessTrackerBarProps) {
  const { prefix, stages, exception, complete } = useProcessTracker();
  const severity = exception ? exceptionSeverity(exception.kind) : null;
  return (
    <div data-slot={`${prefix}-bar`} aria-hidden="true" className={cn("flex h-1.5 w-full gap-1", className)} {...props}>
      {stages.map((s, i) => {
        const last = i === stages.length - 1;
        return (
          <span
            key={s.id}
            data-status={s.status}
            className={cn(
              "h-full flex-1 rounded-full",
              s.status === "done" ? (last && complete ? "bg-highlight" : "bg-foreground") : "bg-foreground/15",
              s.status === "current" && (severity === "danger" ? "bg-destructive" : severity ? "bg-warning" : "bg-foreground/60"),
            )}
          />
        );
      })}
    </div>
  );
}

export interface ProcessTrackerCompactProps extends React.ComponentProps<"div"> {
  /** Opens the full view. Renders the row as a link. */
  href?: string;
  /** Opens the full view. Renders the row as a button. */
  onOpen?: () => void;
}

/** Status line, segmented bar and ETA in one row. Fits a list row or a reservation card. */
export function ProcessTrackerCompact({ href, onOpen, className, children, ...props }: ProcessTrackerCompactProps) {
  const { prefix, headline, eta, locale, labels, now, complete, exception, timeZone } = useProcessTracker();
  const body = (
    <>
      <span className="flex min-w-0 items-baseline justify-between gap-3">
        <span className="flex min-w-0 items-center gap-1.5 truncate text-label">
          {exception ? <ExceptionGlyph kind={exception.kind} className="size-4 shrink-0" /> : null}
          <span className="truncate">{headline}</span>
        </span>
        {eta && !complete ? (
          <span className="shrink-0 text-caption text-muted-foreground tabular-nums" suppressHydrationWarning>
            {formatEta(eta, locale, { now, labels, timeZone })}
          </span>
        ) : null}
      </span>
      <ProcessTrackerBar />
      {children}
    </>
  );
  const classes = cn(
    "flex w-full min-w-0 flex-col gap-2 text-start",
    (href || onOpen) && "-m-2 rounded-lg p-2 transition-colors motion-hover hover:bg-accent focus-ring",
    className,
  );
  if (href) {
    return (
      <a data-slot={`${prefix}-compact`} href={href} className={classes} {...(props as React.ComponentProps<"a">)}>
        {body}
      </a>
    );
  }
  if (onOpen) {
    return (
      <button type="button" data-slot={`${prefix}-compact`} onClick={onOpen} className={classes} {...(props as React.ComponentProps<"button">)}>
        {body}
      </button>
    );
  }
  return (
    <div data-slot={`${prefix}-compact`} className={classes} {...props}>
      {body}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Exception
 * -----------------------------------------------------------------------------------------------*/

export interface ProcessTrackerExceptionProps extends React.ComponentProps<"div"> {
  /** Extra content under the message, e.g. a new ETA. */
  children?: React.ReactNode;
}

/** The problem, its cause and the one action, above the stages. */
export function ProcessTrackerException({ className, children, ...props }: ProcessTrackerExceptionProps) {
  const { prefix, exception, labels, locale, timeZone } = useProcessTracker();
  if (!exception) return null;
  const severity = exceptionSeverity(exception.kind);
  const action = exception.action;
  return (
    <div
      data-slot={`${prefix}-exception`}
      data-kind={exception.kind}
      data-severity={severity}
      className={cn(
        "grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-xl border p-4",
        severity === "danger" ? "border-destructive/50 bg-destructive/8" : "border-warning/70 bg-warning/12",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "grid size-7 place-content-center rounded-full [&_svg]:size-4",
          severity === "danger" ? "bg-destructive text-destructive-foreground" : "bg-warning text-warning-foreground",
        )}
      >
        <ExceptionGlyph kind={exception.kind} />
      </span>
      <div className="min-w-0 self-center">
        <p className="text-label">{exception.title ?? labels.exception[exception.kind]}</p>
        {exception.message ? <div className="mt-0.5 text-body-sm text-pretty text-muted-foreground">{exception.message}</div> : null}
        {exception.at ? (
          <p className="mt-0.5 text-caption text-muted-foreground tabular-nums">
            <time dateTime={exception.at.toISOString()}>{formatDate(exception.at, locale, { weekday: "short", hour: "numeric", minute: "2-digit", timeZone })}</time>
          </p>
        ) : null}
        {children}
        {action ? (
          <div className="mt-3">
            {action.href ? (
              <Button asChild size="sm" variant={severity === "action" ? "primary" : "outline"}>
                <a href={action.href} onClick={action.onSelect}>
                  {action.label}
                </a>
              </Button>
            ) : (
              <Button size="sm" variant={severity === "action" ? "primary" : "outline"} onClick={action.onSelect}>
                {action.label}
              </Button>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * History
 * -----------------------------------------------------------------------------------------------*/

export interface ProcessTrackerHistoryProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** How many events show before "Show all". Default 3. */
  initialCount?: number;
  /** Section title. Default labels.history. */
  title?: React.ReactNode;
}

/** The full event log, newest first, grouped by day, collapsed to the latest few. */
export function ProcessTrackerHistory({ initialCount = 3, title, className, ...props }: ProcessTrackerHistoryProps) {
  const { prefix, events, locale, labels, timeZone } = useProcessTracker();
  const [expanded, setExpanded] = React.useState(false);
  const listId = React.useId();
  const sorted = React.useMemo(() => [...events].sort((a, b) => b.at.valueOf() - a.at.valueOf()), [events]);
  const shown = expanded ? sorted : sorted.slice(0, initialCount);
  const groups: { key: string; day: Date; items: TrackerEvent[] }[] = [];
  for (const e of shown) {
    const key = `${e.at.getFullYear()}-${e.at.getMonth()}-${e.at.getDate()}`;
    const g = groups[groups.length - 1];
    if (g && g.key === key) g.items.push(e);
    else groups.push({ key, day: e.at, items: [e] });
  }
  if (!sorted.length) return null;
  return (
    <section data-slot={`${prefix}-history`} className={cn("flex flex-col gap-3", className)} {...props}>
      <h3 className="font-display text-heading-4">{title ?? labels.history}</h3>
      <div id={listId} className="flex flex-col gap-4">
        {groups.map((g) => (
          <div key={g.key} className="flex flex-col gap-2">
            <p className="text-caption font-semibold text-muted-foreground">{formatDate(g.day, locale, { weekday: "long", day: "numeric", month: "long", timeZone })}</p>
            <ol className="flex flex-col">
              {g.items.map((e, i) => (
                <li
                  key={e.id ?? `${e.at.valueOf()}-${i}`}
                  data-slot={`${prefix}-event`}
                  data-source={e.source}
                  className="relative grid grid-cols-[3.5rem_1fr] gap-3 border-s-2 border-foreground/15 py-1.5 ps-3 first:border-foreground"
                >
                  <time dateTime={e.at.toISOString()} className="text-body-sm text-muted-foreground tabular-nums">
                    {formatTime(e.at, locale, { hour: "numeric", minute: "2-digit", timeZone })}
                  </time>
                  <div className="min-w-0">
                    <div className="text-body-sm text-pretty">{e.text}</div>
                    {e.location ? <div className="text-caption text-muted-foreground">{e.location}</div> : null}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      {sorted.length > initialCount ? (
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? labels.showFewer : labels.showAll(sorted.length, (n) => formatNumber(n, locale))}
          <ChevronDownIcon className={cn("transition-transform motion-hover", expanded && "rotate-180")} />
        </Button>
      ) : null}
    </section>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Actions
 * -----------------------------------------------------------------------------------------------*/

/** Change delivery, contact, report a problem, start a return: a row of buttons. */
export function ProcessTrackerActions({ className, ...props }: React.ComponentProps<"div">) {
  const { prefix } = useProcessTracker();
  return <div data-slot={`${prefix}-actions`} className={cn("flex flex-wrap gap-2", className)} {...props} />;
}
