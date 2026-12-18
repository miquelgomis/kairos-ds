"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { CalendarIcon } from "../lib/icons.tsx";
import { sanitizeUrl } from "../lib/url.ts";
import {
  formatSpan,
  icsDataUrl,
  isActiveMaintenance,
  maintenanceToIcs,
  toMs,
  type IcsOptions,
  type Maintenance,
  type MaintenanceStatus,
  type StatusComponent,
  type StatusPageLabelsInput,
} from "../lib/status-page.ts";
import { useStatusPageLabels } from "./status-page-provider.tsx";
import { markdownExcerpt } from "./incident-card.tsx";
import { useLocale } from "./locale-provider.tsx";
import { RelativeTime, useHydrationSafeTimeZone, useNow } from "./relative-time.tsx";
import { ComponentStatusGlyph } from "./status-legend.tsx";

/** The live status of a window: a scheduled one whose start has passed is in progress. */
export function maintenancePhase(m: Pick<Maintenance, "status" | "scheduledFor" | "scheduledUntil">, now: number | null): MaintenanceStatus {
  // Without the clock (a server render), the declared status is all there is.
  if (m.status === "completed" || now === null) return m.status;
  if (isActiveMaintenance(m, now)) return "in_progress";
  if (m.status === "scheduled" && now >= toMs(m.scheduledUntil)) return "completed";
  return m.status;
}

export interface MaintenanceNoticeProps extends React.ComponentProps<"article"> {
  maintenance: Maintenance;
  components?: readonly Pick<StatusComponent, "id" | "name">[];
  /** Options for the .ics file, or false to hide "Add to calendar". */
  calendar?: IcsOptions | false;
  /** Freeze "now" (tests, static renders). */
  now?: number;
  headingLevel?: 2 | 3 | 4;
  labels?: StatusPageLabelsInput;
  locale?: string;
}

/**
 * A maintenance window: when it runs in the viewer's time (UTC on hover),
 * how long, a countdown before it starts or the time elapsed while it runs,
 * what it touches, and an "Add to calendar" file built in the browser.
 */
export function MaintenanceNotice({
  maintenance: m,
  components = [],
  calendar = {},
  now: nowProp,
  headingLevel = 3,
  labels: labelsProp,
  locale: localeProp,
  className,
  children,
  ...props
}: MaintenanceNoticeProps) {
  const { locale } = useLocale(localeProp);
  const timeZone = useHydrationSafeTimeZone();
  const labels = useStatusPageLabels(labelsProp);
  // Null until hydrated: the server render reads no clock (Next.js cannot prerender one that does).
  const now = useNow(m.status !== "completed", 30_000, nowProp);
  const phase = maintenancePhase(m, now);
  const start = toMs(m.scheduledFor);
  const end = toMs(m.scheduledUntil);
  // An unparseable or inverted window (ends before it starts) is shown as no window at all:
  // no times, no countdown, no calendar file, rather than a RangeError or "3:00 – 2:00 AM".
  const validWindow = Number.isFinite(start) && Number.isFinite(end) && end >= start;
  // javascript:, data:, vbscript: and other schemes are dropped from the title link and the calendar file.
  const href = sanitizeUrl(m.href) ?? undefined;
  const names = React.useMemo(() => new Map(components.map((c) => [c.id, c.name])), [components]);
  const Heading = `h${headingLevel}` as "h3";

  const fmt = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short", timeZone });
  const utc = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC", hourCycle: "h23" });
  const windowText = validWindow ? fmt.formatRange(start, end) : "";
  const windowUtc = validWindow ? `${utc.formatRange(start, end)} UTC` : "";

  // The clock only stamps DTSTAMP: the first reading after hydration is kept, so the link is
  // rebuilt once when the clock becomes known, not on every tick.
  const [stamp, setStamp] = React.useState(now);
  if (stamp === null && now !== null) setStamp(now);
  const ics = React.useMemo(
    () => (calendar === false || !validWindow ? null : icsDataUrl(maintenanceToIcs({ ...m, href }, { extraDescription: m.affected.map((a) => names.get(a.componentId) ?? a.componentId).join(", ") || undefined, now: stamp ?? start, ...calendar }))),
    [m, href, validWindow, calendar, names, stamp, start],
  );

  return (
    <article
      data-slot="maintenance-notice"
      data-status={phase}
      className={cn(
        "grid min-w-0 gap-3 rounded-2xl border bg-card p-5 text-card-foreground",
        phase === "in_progress" ? "border-2 border-info" : "border-border",
        className,
      )}
      {...props}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <Heading data-slot="maintenance-notice-title" className="flex min-w-0 items-start gap-2 font-display text-heading-4 text-balance">
          <ComponentStatusGlyph status="maintenance" className="mt-1" />
          {href ? (
            <a href={href} className="rounded-xs underline decoration-border decoration-2 underline-offset-4 hover:decoration-primary focus-ring">
              {m.title}
            </a>
          ) : (
            m.title
          )}
        </Heading>
        <span
          data-slot="maintenance-notice-status"
          className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full border border-border px-2 text-caption font-semibold"
        >
          <PhaseMark phase={phase} />
          {labels.maintenance[phase]}
        </span>
      </div>

      {validWindow ? (
        <p data-slot="maintenance-notice-window" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-body-sm">
          <time dateTime={new Date(start).toISOString()} title={windowUtc} className="tabular-nums" suppressHydrationWarning>
            {windowText}
          </time>
          <span className="text-caption text-muted-foreground">{labels.duration(formatSpan(end - start, locale))}</span>
        </p>
      ) : null}

      {phase !== "completed" && validWindow ? (
        <p data-slot="maintenance-notice-countdown" className="text-caption font-semibold text-foreground" aria-live="off" suppressHydrationWarning>
          {phase === "scheduled" ? (
            <>
              {labels.startsIn} <RelativeTime date={start} locale={locale} />
            </>
          ) : now === null ? null : (
            labels.elapsed(formatSpan(now - start, locale))
          )}
        </p>
      ) : null}

      {m.body ? <p className="max-w-[65ch] text-body-sm text-pretty text-muted-foreground">{markdownExcerpt(m.body, 280)}</p> : null}

      {m.affected.length ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-caption text-muted-foreground">{labels.affects}</span>
          <ul className="flex flex-wrap gap-1.5">
            {m.affected.map((a) => (
              <li key={a.componentId} className="inline-flex h-7 items-center rounded-full border border-border bg-background px-2.5 text-caption font-semibold">
                {names.get(a.componentId) ?? a.componentId}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {ics && phase !== "completed" ? (
        <a
          href={ics}
          download={`${m.id}.ics`}
          // DTSTAMP is "now", the start of the window until the clock is known after hydration: any instant is valid there.
          suppressHydrationWarning
          data-slot="maintenance-notice-calendar"
          className="inline-flex h-8 w-fit items-center gap-2 rounded-full border border-input px-3.5 text-body-sm font-semibold pressable hover:border-foreground hover:bg-accent focus-ring [&_svg]:size-4"
        >
          <CalendarIcon />
          {labels.addToCalendar}
        </a>
      ) : null}
      {children}
    </article>
  );
}

function PhaseMark({ phase }: { phase: MaintenanceStatus }) {
  if (phase === "in_progress") return <ComponentStatusGlyph status="maintenance" className="size-3.5" />;
  if (phase === "completed") return <ComponentStatusGlyph status="operational" className="size-3.5" />;
  return (
    <svg viewBox="0 0 16 16" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.5} strokeDasharray="1.6 2.3" aria-hidden="true" className="size-3.5 text-muted-foreground">
      <circle cx="8" cy="8" r="6.25" />
    </svg>
  );
}
