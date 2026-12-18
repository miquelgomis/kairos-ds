"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatDate } from "../lib/format.ts";
import { sanitizeUrl } from "../lib/url.ts";
import {
  daysWithIncidents,
  formatMinutes,
  formatUptime,
  lastDays,
  toDayRange,
  parseDay,
  statusSeverity,
  uptimeRatio,
  type ComponentStatus,
  type DailyUptime,
  type Incident,
  type StatusPageLabelsInput,
} from "../lib/status-page.ts";
import { useStatusPageLabels } from "./status-page-provider.tsx";
import { useLocale } from "./locale-provider.tsx";
import { ComponentStatusGlyph, statusBarClasses } from "./status-legend.tsx";

/**
 * A day as the bar can state it: a ratio that is not a number (NaN, Infinity)
 * is no data, and one outside 0–1 is held to it, so the bar never claims
 * "NaN%" or "150.00%" uptime.
 */
function honestDay(d: DailyUptime): DailyUptime {
  const r = d.uptimeRatio;
  if (r == null) return d;
  if (typeof r !== "number" || !Number.isFinite(r)) return { ...d, uptimeRatio: null };
  return r < 0 || r > 1 ? { ...d, uptimeRatio: Math.min(1, Math.max(0, r)) } : d;
}

export type UptimeIncidentRef = Pick<Incident, "id" | "title"> & Partial<Pick<Incident, "href" | "impact">>;

export interface UptimeBarProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** One entry per day, oldest first. Missing days count as no data. */
  days: readonly DailyUptime[];
  /** Days to show. Default 90. */
  range?: number;
  /** Days to show on a narrow container. Default 30. */
  narrowRange?: number;
  /** Container width (px) under which `narrowRange` applies. Default 520. */
  narrowBelow?: number;
  /** Last day of the strip. Default: the last day in `days`. */
  end?: Date;
  /** The component's name, for the accessible label: "API uptime, last 90 days". */
  name?: string;
  /** Decimals of the percentage. Default 2. Truncated, never rounded up. */
  precision?: number;
  /** Print the uptime percentage under the strip. Default true. */
  showUptime?: boolean;
  /** Print "90 days ago … Today" under the strip. Default true. */
  showAxis?: boolean;
  /** Incidents referenced by `incidentIds`, so the day card can link them. */
  incidents?: readonly UptimeIncidentRef[];
  /** Render an incident link. Default: an <a href> when the incident has one. */
  renderIncident?: (incident: UptimeIncidentRef) => React.ReactNode;
  /** Called when a day is clicked or opened with Enter. */
  onDaySelect?: (day: DailyUptime) => void;
  labels?: StatusPageLabelsInput;
  /** Default: the nearest LocaleProvider. */
  locale?: string;
}

/**
 * A strip of one bar per day (90 by default, 30 on a phone with a "Show 90
 * days" option). Each bar takes the worst state of its day; no data is a
 * short stub. Hover, focus or tap a day for its card: the date, the minutes
 * per state, the uptime and the incidents behind it.
 */
export function UptimeBar({
  days,
  range: rangeProp = 90,
  narrowRange: narrowRangeProp = 30,
  narrowBelow = 520,
  end,
  name,
  precision = 2,
  showUptime = true,
  showAxis = true,
  incidents = [],
  renderIncident,
  onDaySelect,
  labels: labelsProp,
  locale: localeProp,
  className,
  ...props
}: UptimeBarProps) {
  const { locale } = useLocale(localeProp);
  const labels = useStatusPageLabels(labelsProp);
  // A range of days that can't be (NaN, 0, negative, Infinity) falls back to the default: no "NaN days ago" or "last 0 days".
  const range = toDayRange(rangeProp, 90);
  const narrowRange = toDayRange(narrowRangeProp, 30);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const stripRef = React.useRef<HTMLDivElement>(null);
  const cardRef = React.useRef<HTMLDivElement>(null);
  const baseId = React.useId();

  const [narrow, setNarrow] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  React.useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const w = root.getBoundingClientRect().width;
      if (w > 0) setNarrow(w < narrowBelow);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    return () => ro.disconnect();
  }, [narrowBelow]);

  const count = narrow && !expanded ? Math.min(narrowRange, range) : range;
  const all = React.useMemo(() => lastDays(days.map(honestDay), range, end), [days, range, end]);
  const visible = all.slice(all.length - count);
  const ratio = uptimeRatio(visible);
  const troubled = daysWithIncidents(visible).length;
  const byId = React.useMemo(() => new Map(incidents.map((i) => [i.id, i])), [incidents]);

  const [active, setActive] = React.useState(visible.length - 1);
  const [open, setOpen] = React.useState<number | null>(null);
  const [pinned, setPinned] = React.useState(false);
  // A different number of days (range, narrow screens) keeps the cursor in range and closes the detail.
  const [shownDays, setShownDays] = React.useState(visible.length);
  if (visible.length !== shownDays) {
    setShownDays(visible.length);
    setActive((a) => Math.min(Math.max(0, a), visible.length - 1));
    setOpen(null);
    setPinned(false);
  }

  const dayLabel = (d: DailyUptime) => formatDate(parseDay(d.date), locale, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  const describe = (d: DailyUptime) => {
    if (d.uptimeRatio == null) return `${dayLabel(d)}: ${labels.noData}`;
    const parts = breakdownOf(d)
      .map(([s, m]) => (m ? `${labels.status[s]} ${formatMinutes(m, locale)}` : labels.status[s]))
      .join(", ");
    const state = d.worstStatus === "operational" && !parts ? labels.noDowntime : parts;
    return `${dayLabel(d)}: ${state}, ${formatUptime(d.uptimeRatio, locale, precision)} ${labels.uptime}`;
  };

  const focusDay = (i: number) => {
    const next = Math.min(Math.max(0, i), visible.length - 1);
    setActive(next);
    setOpen(next);
    stripRef.current?.querySelectorAll<HTMLButtonElement>("[data-slot=uptime-bar-day]")[next]?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const fwd = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    if (e.key === fwd) focusDay(active + 1);
    else if (e.key === back) focusDay(active - 1);
    else if (e.key === "Home") focusDay(0);
    else if (e.key === "End") focusDay(visible.length - 1);
    else if (e.key === "PageUp") focusDay(active - 7);
    else if (e.key === "PageDown") focusDay(active + 7);
    else if (e.key === "Escape" && open !== null) {
      setOpen(null);
      setPinned(false);
    } else return;
    e.preventDefault();
  };

  // Place the card under the open day, kept inside the strip. Never with translate.
  const [left, setLeft] = React.useState(0);
  React.useLayoutEffect(() => {
    if (open === null) return;
    const root = rootRef.current;
    const bar = stripRef.current?.querySelectorAll<HTMLElement>("[data-slot=uptime-bar-day]")[open];
    const card = cardRef.current;
    if (!root || !bar || !card) return;
    const rw = root.clientWidth;
    const cw = card.offsetWidth;
    const center = bar.offsetLeft + bar.offsetWidth / 2;
    setLeft(Math.max(0, Math.min(center - cw / 2, rw - cw)));
  }, [open, count]);

  const openDay = open !== null ? visible[open] : undefined;
  const summary = ratio == null ? labels.noData : `${labels.uptimeOver(formatUptime(ratio, locale, precision), count)}, ${labels.daysWithIncidents(troubled)}`;

  return (
    <div
      ref={rootRef}
      data-slot="uptime-bar"
      data-range={count}
      className={cn("relative grid min-w-0 gap-2", className)}
      onPointerLeave={() => {
        if (!pinned && !rootRef.current?.contains(document.activeElement)) setOpen(null);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setOpen(null);
          setPinned(false);
        }
      }}
      {...props}
    >
      <div
        ref={stripRef}
        role="group"
        data-slot="uptime-bar-days"
        aria-label={labels.uptimeStrip(name, count)}
        aria-describedby={`${baseId}-summary`}
        onKeyDown={onKeyDown}
        className="flex h-8 items-stretch gap-px sm:gap-0.5"
      >
        {visible.map((d, i) => {
          const status: ComponentStatus = d.uptimeRatio == null ? "unknown" : d.worstStatus;
          const isOpen = open === i;
          return (
            <button
              key={d.date}
              type="button"
              data-slot="uptime-bar-day"
              data-status={status}
              data-date={d.date}
              data-state={isOpen ? "open" : "closed"}
              tabIndex={i === active ? 0 : -1}
              aria-label={describe(d)}
              aria-expanded={isOpen && pinned ? true : undefined}
              aria-controls={isOpen ? `${baseId}-card` : undefined}
              onPointerEnter={() => {
                if (!pinned) setOpen(i);
              }}
              onFocus={() => {
                setActive(i);
                if (!pinned || open !== i) setOpen(i);
              }}
              onClick={() => {
                setActive(i);
                if (pinned && open === i) {
                  setPinned(false);
                } else {
                  setOpen(i);
                  setPinned(true);
                  onDaySelect?.(d);
                }
              }}
              className={cn(
                "group/day flex min-w-0 flex-1 items-end rounded-xs outline-none",
                "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "block w-full rounded-full transition-[opacity,scale] motion-hover",
                  statusBarClasses[status],
                  status === "unknown" ? "h-2.5" : "h-full",
                  "group-hover/day:opacity-75 group-data-[state=open]/day:opacity-100 group-data-[state=open]/day:outline-2 group-data-[state=open]/day:outline-offset-1 group-data-[state=open]/day:outline-foreground",
                )}
              />
            </button>
          );
        })}
      </div>

      {showAxis || showUptime ? (
        <div data-slot="uptime-bar-axis" className="flex items-baseline justify-between gap-3 text-caption text-muted-foreground">
          {showAxis ? <span>{labels.daysAgo(count)}</span> : <span />}
          {showUptime && ratio != null ? (
            <span data-slot="uptime-bar-percent" className="text-foreground tabular-nums">
              {formatUptime(ratio, locale, precision)} <span className="text-muted-foreground">{labels.uptime}</span>
            </span>
          ) : null}
          {showAxis ? <span>{labels.today}</span> : <span />}
        </div>
      ) : null}

      {narrow && range > narrowRange ? (
        <button
          type="button"
          data-slot="uptime-bar-range"
          onClick={() => setExpanded((v) => !v)}
          aria-pressed={expanded}
          className="justify-self-start rounded-xs text-caption font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4 focus-ring"
        >
          {labels.showDays(expanded ? narrowRange : range)}
        </button>
      ) : null}

      <p id={`${baseId}-summary`} data-slot="uptime-bar-summary" className="sr-only">
        {summary}
      </p>

      {openDay ? (
        <div
          ref={cardRef}
          id={`${baseId}-card`}
          role="group"
          aria-label={dayLabel(openDay)}
          data-slot="uptime-bar-card"
          data-pinned={pinned || undefined}
          style={{ left, top: "2.75rem" }}
          className="absolute z-20 grid w-64 max-w-full gap-2 rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-md animate-enter-popover [--kairos-from-y:-1]"
        >
          <DayCard
            day={openDay}
            title={dayLabel(openDay)}
            precision={precision}
            locale={locale}
            labels={labels}
            incidents={(openDay.incidentIds ?? []).map((id) => byId.get(id) ?? { id, title: id })}
            renderIncident={renderIncident}
          />
        </div>
      ) : null}
    </div>
  );
}

function breakdownOf(d: DailyUptime): [ComponentStatus, number][] {
  if (d.breakdown) {
    return (Object.entries(d.breakdown) as [ComponentStatus, number][])
      .filter(([s, m]) => s !== "operational" && Number.isFinite(m) && m > 0)
      .sort((a, b) => statusSeverity[b[0]] - statusSeverity[a[0]]);
  }
  // Minutes that can't be (NaN, Infinity, negative) name the state without a duration: no "-5 min".
  const minutes = d.downtimeMinutes;
  if (d.worstStatus !== "operational" && d.worstStatus !== "unknown") return [[d.worstStatus, typeof minutes === "number" && Number.isFinite(minutes) && minutes > 0 ? minutes : 0]];
  return [];
}

function DayCard({
  day,
  title,
  precision,
  locale,
  labels,
  incidents,
  renderIncident,
}: {
  day: DailyUptime;
  title: string;
  precision: number;
  locale: string;
  labels: ReturnType<typeof useStatusPageLabels>;
  incidents: UptimeIncidentRef[];
  renderIncident?: (incident: UptimeIncidentRef) => React.ReactNode;
}) {
  const rows = breakdownOf(day);
  return (
    <>
      <div className="flex items-baseline justify-between gap-3">
        <p data-slot="uptime-bar-card-date" className="text-label">
          {title}
        </p>
        {day.uptimeRatio != null ? (
          <span className="text-caption text-muted-foreground tabular-nums">{formatUptime(day.uptimeRatio, locale, precision)}</span>
        ) : null}
      </div>
      {day.uptimeRatio == null ? (
        <p className="flex items-center gap-1.5 text-body-sm text-muted-foreground">
          <ComponentStatusGlyph status="unknown" />
          {labels.noData}
        </p>
      ) : rows.length === 0 ? (
        <p className="flex items-center gap-1.5 text-body-sm">
          <ComponentStatusGlyph status="operational" />
          {labels.noDowntime}
        </p>
      ) : (
        <ul data-slot="uptime-bar-card-breakdown" className="grid gap-1">
          {rows.map(([s, m]) => (
            <li key={s} className="flex items-center gap-1.5 text-body-sm">
              <ComponentStatusGlyph status={s} />
              <span className="flex-1">{labels.status[s]}</span>
              {m ? <span className="font-mono text-caption text-muted-foreground tabular-nums">{formatMinutes(m, locale)}</span> : null}
            </li>
          ))}
        </ul>
      )}
      {incidents.length ? (
        <div className="grid gap-1 border-t border-border pt-2">
          <p className="text-caption text-muted-foreground">{labels.relatedIncidents}</p>
          <ul className="grid gap-1">
            {incidents.map((inc) => (
              <li key={inc.id} className="text-body-sm">
                {renderIncident ? (
                  renderIncident(inc)
                ) : sanitizeUrl(inc.href) ? (
                  <a href={sanitizeUrl(inc.href) ?? undefined} className="rounded-xs underline decoration-border decoration-2 underline-offset-4 hover:decoration-primary focus-ring">
                    {inc.title}
                  </a>
                ) : (
                  inc.title
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );
}
