"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatDate, getWeekdayNames } from "../lib/format.ts";
import { ChevronLeftIcon, ChevronRightIcon } from "../lib/icons.tsx";
import {
  formatMinutes,
  formatUptime,
  impactToStatus,
  incidentImpacts,
  parseDay,
  toMs,
  type ComponentStatus,
  type DailyUptime,
  type Incident,
  type IncidentImpact,
  type StatusComponent,
  type StatusPageLabelsInput,
} from "../lib/status-page.ts";
import { useStatusPageLabels } from "./status-page-provider.tsx";
import { IncidentCard } from "./incident-card.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydratedNow, useHydrationSafeTimeZone } from "./relative-time.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.tsx";
import { ComponentStatusGlyph, statusBarClasses } from "./status-legend.tsx";

/** "2026-12" for a month. */
export type MonthKey = string;

function monthOf(date: Date): MonthKey {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}
function shiftMonth(key: MonthKey, by: number): MonthKey {
  const [y, m] = key.split("-").map(Number);
  return monthOf(new Date(y!, m! - 1 + by, 1));
}
/** "diciembre de 2026" → "Diciembre de 2026": month names start lower case in many languages. */
function sentenceCase(text: string, locale: string): string {
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}
/** The calendar day of an instant in a time zone (the viewer's by default): "2026-12-14". */
export function zonedDayKey(ms: number, timeZone?: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);
}

/** "2026-03-30" moved by `days` calendar days ("2026-03-29" for -1), whatever the zone. */
function shiftDayKey(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d! + days)).toISOString().slice(0, 10);
}

export interface IncidentHistoryProps extends Omit<React.ComponentProps<"section">, "children"> {
  incidents: readonly Incident[];
  /**
   * "month": the archive, one month per page with a pager and filters.
   * "days": the last `days` days, each with its incidents or "No incidents reported" (the home page's past incidents).
   * Default "month".
   */
  mode?: "month" | "days";
  /** Shown month, "2026-12" (controlled). */
  month?: MonthKey;
  defaultMonth?: MonthKey;
  onMonthChange?: (month: MonthKey) => void;
  /** Oldest month the pager reaches. */
  minMonth?: MonthKey;
  /** Newest month the pager reaches. Default the current month. */
  maxMonth?: MonthKey;
  /** Days in "days" mode. Default 7. */
  days?: number;
  /** Freeze "today" (tests, static renders). */
  now?: number;
  /** Components for names and the component filter. */
  components?: readonly Pick<StatusComponent, "id" | "name">[];
  /** Show the component and impact filters (month mode). Default true. */
  filters?: boolean;
  /** Incidents shown before "Show all" in a month. Default 6. */
  pageSize?: number;
  /** Heading level of the month or day titles. Default 2. */
  headingLevel?: 2 | 3;
  labels?: StatusPageLabelsInput;
  locale?: string;
}

/**
 * The incident archive: a month per page (Dec 2026, Nov 2026…) with a pager,
 * filters by component and impact, incidents under their day, and "Show
 * all" for long months. In "days" mode it lists the last week day by day,
 * saying so when a day was quiet.
 */
export function IncidentHistory({
  incidents,
  mode = "month",
  month: monthProp,
  defaultMonth,
  onMonthChange,
  minMonth,
  maxMonth,
  days = 7,
  now: nowProp,
  components = [],
  filters = true,
  pageSize = 6,
  headingLevel = 2,
  labels: labelsProp,
  locale: localeProp,
  className,
  ...props
}: IncidentHistoryProps) {
  const { locale } = useLocale(localeProp);
  const timeZone = useHydrationSafeTimeZone();
  const labels = useStatusPageLabels(labelsProp);
  // Today is read after hydration: the server render reads no clock (Next.js cannot prerender one
  // that does) and its day may not be the reader's. Until then the current month is unknown.
  const today = useHydratedNow({ fixed: nowProp });
  const current = today === null ? null : monthOf(new Date(today));
  const [inner, setInner] = React.useState<MonthKey | null>(defaultMonth ?? maxMonth ?? null);
  const month = monthProp ?? inner ?? current;
  const setMonth = (m: MonthKey) => {
    if (monthProp === undefined) setInner(m);
    onMonthChange?.(m);
    setExpanded(false);
  };
  const [component, setComponent] = React.useState("all");
  const [impact, setImpact] = React.useState<"all" | IncidentImpact>("all");
  const [expanded, setExpanded] = React.useState(false);
  const H = `h${headingLevel}` as "h2";
  const titleId = React.useId();
  const Sub = `h${headingLevel + 1}` as "h3";

  // An incident whose start isn't a real date has no day to file it under: it's left out instead of throwing.
  const filtered = incidents.filter(
    (i) => Number.isFinite(toMs(i.startedAt)) && (component === "all" || i.affected.some((a) => a.componentId === component)) && (impact === "all" || i.impact === impact),
  );
  const byDay = new Map<string, Incident[]>();
  for (const i of [...filtered].sort((a, b) => toMs(b.startedAt) - toMs(a.startedAt))) {
    const key = zonedDayKey(toMs(i.startedAt), timeZone);
    byDay.set(key, [...(byDay.get(key) ?? []), i]);
  }
  const dayTitle = (key: string) => formatDate(parseDay(key), locale, { month: "short", day: "numeric", year: "numeric" });

  const dayBlock = (key: string, list: readonly Incident[]) => (
    <li key={key} data-slot="incident-history-day" data-date={key} className="grid gap-1 border-b border-border py-4 first:pt-0 last:border-b-0">
      <Sub className="text-label">{dayTitle(key)}</Sub>
      {list.length ? (
        <div className="grid divide-y divide-border">
          {list.map((i) => (
            <IncidentCard key={i.id} incident={i} variant="compact" components={components} headingLevel={(headingLevel + 2) as 4} labels={labelsProp} locale={locale} now={nowProp} />
          ))}
        </div>
      ) : (
        <p className="text-body-sm text-muted-foreground">{labels.noIncidents}</p>
      )}
    </li>
  );

  if (mode === "days") {
    // Step back by calendar days from today's key, not by 24 hours: across a DST change that skips or repeats a day.
    const todayKey = today === null ? null : zonedDayKey(today, timeZone);
    const keys = todayKey === null ? [] : Array.from({ length: days }, (_, i) => shiftDayKey(todayKey, -i));
    return (
      <section data-slot="incident-history" data-mode="days" className={cn("grid", className)} {...props}>
        <ol className="grid">{keys.map((k) => dayBlock(k, byDay.get(k) ?? []))}</ol>
      </section>
    );
  }

  // The month to show is today's and today is not known yet: an empty frame until hydration.
  if (month === null) return <section data-slot="incident-history" data-mode="month" data-pending="" aria-busy="true" className={cn("grid min-h-40", className)} {...props} />;

  const monthDays = [...byDay.entries()].filter(([k]) => k.startsWith(month));
  const count = monthDays.reduce((n, [, l]) => n + l.length, 0);
  let budget = expanded ? Infinity : pageSize;
  const shown = monthDays
    .map(([k, l]) => {
      const take = l.slice(0, Math.max(0, budget));
      budget -= take.length;
      return [k, take] as const;
    })
    .filter(([, l]) => l.length);
  const [y, m] = month.split("-").map(Number);
  const monthTitle = sentenceCase(formatDate(new Date(y!, m! - 1, 1), locale, { month: "long", year: "numeric" }), locale);
  const canPrev = !minMonth || month > minMonth;
  const canNext = month < (maxMonth ?? current ?? month);

  return (
    <section data-slot="incident-history" data-mode="month" aria-labelledby={titleId} className={cn("grid gap-4", className)} {...props}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <H id={titleId} data-slot="incident-history-month" className="font-display text-heading-3" aria-live="polite">
          {monthTitle}
        </H>
        <div data-slot="incident-history-pager" className="flex items-center gap-1">
          <PagerButton label={labels.previousMonth} disabled={!canPrev} onClick={() => setMonth(shiftMonth(month, -1))}>
            <ChevronLeftIcon className="rtl:rotate-180" />
          </PagerButton>
          <PagerButton label={labels.nextMonth} disabled={!canNext} onClick={() => setMonth(shiftMonth(month, 1))}>
            <ChevronRightIcon className="rtl:rotate-180" />
          </PagerButton>
        </div>
      </div>

      {filters ? (
        <div data-slot="incident-history-filters" className="grid gap-2 sm:flex">
          {components.length ? (
            <Select value={component} onValueChange={setComponent}>
              <SelectTrigger aria-label={labels.allComponents} className="sm:w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{labels.allComponents}</SelectItem>
                {components.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
          <Select value={impact} onValueChange={(v) => setImpact(v as typeof impact)}>
            <SelectTrigger aria-label={labels.allImpacts} className="sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{labels.allImpacts}</SelectItem>
              {incidentImpacts.map((i) => (
                <SelectItem key={i} value={i}>
                  <span className="inline-flex items-center gap-2">
                    <ComponentStatusGlyph status={impactToStatus(i)} />
                    {labels.impact[i]}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      {shown.length ? (
        <ol data-slot="incident-history-list" className="grid">
          {shown.map(([k, l]) => dayBlock(k, l))}
        </ol>
      ) : (
        <p data-slot="incident-history-empty" className="rounded-2xl border-2 border-dashed border-border p-6 text-center text-body-sm text-muted-foreground">
          {labels.noIncidentsMonth}
        </p>
      )}

      {!expanded && count > pageSize ? (
        <button
          type="button"
          data-slot="incident-history-more"
          onClick={() => setExpanded(true)}
          className="inline-flex h-9 w-fit items-center rounded-full border border-input px-4 text-body-sm font-semibold pressable hover:border-foreground hover:bg-accent focus-ring"
        >
          {labels.showAll(count)}
        </button>
      ) : null}
    </section>
  );
}

function PagerButton({ label, children, ...props }: { label: string } & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={label}
      className="grid size-9 place-content-center rounded-full border border-input pressable hover:border-foreground hover:bg-accent focus-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4"
      {...props}
    >
      {children}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* UptimeCalendar                                                             */
/* -------------------------------------------------------------------------- */

export interface UptimeCalendarProps extends Omit<React.ComponentProps<"table">, "children"> {
  /** Daily data; days outside `month` are ignored. */
  days: readonly DailyUptime[];
  /** "2026-12". */
  month: MonthKey;
  /** Decimals of the percentages. Default 2. */
  precision?: number;
  labels?: StatusPageLabelsInput;
  locale?: string;
}

/**
 * One month of uptime as a calendar (GitHub's /uptime view): a square per
 * day in the tone of its worst state, the month's uptime in the caption and
 * every day's state in words for screen readers and on hover.
 */
export function UptimeCalendar({ days, month, precision = 2, labels: labelsProp, locale: localeProp, className, ...props }: UptimeCalendarProps) {
  const ctx = useLocale(localeProp);
  const labels = useStatusPageLabels(labelsProp);
  const [y, m] = month.split("-").map(Number);
  const first = new Date(y!, m! - 1, 1);
  const length = new Date(y!, m!, 0).getDate();
  const lead = (first.getDay() - ctx.weekStartsOn + 7) % 7;
  const byDay = new Map(days.map((d) => [d.date, d]));
  const inMonth = Array.from({ length }, (_, i) => byDay.get(`${month}-${String(i + 1).padStart(2, "0")}`));
  const known = inMonth.filter((d): d is DailyUptime => d?.uptimeRatio != null);
  const ratio = known.length ? known.reduce((s, d) => s + (d.uptimeRatio as number), 0) / known.length : null;
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
  const weekdays = getWeekdayNames(ctx.locale, "narrow", ctx.weekStartsOn);
  const weekdaysLong = getWeekdayNames(ctx.locale, "long", ctx.weekStartsOn);
  const title = sentenceCase(formatDate(first, ctx.locale, { month: "long", year: "numeric" }), ctx.locale);

  return (
    <table data-slot="uptime-calendar" className={cn("w-full max-w-72 table-fixed border-separate border-spacing-1", className)} {...props}>
      <caption className="pb-2 text-start">
        <span className="block text-label">{title}</span>
        <span className="text-caption text-muted-foreground tabular-nums">{ratio != null ? `${formatUptime(ratio, ctx.locale, precision)} ${labels.uptime}` : labels.noData}</span>
      </caption>
      <thead>
        <tr>
          {weekdays.map((d, i) => (
            <th key={i} scope="col" abbr={weekdaysLong[i]} className="pb-1 text-caption font-medium text-muted-foreground">
              {d}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week, w) => (
          <tr key={w}>
            {week.map((day, i) => {
              if (day == null) return <td key={i} />;
              const d = inMonth[day - 1];
              const status: ComponentStatus = d?.uptimeRatio == null ? "unknown" : d.worstStatus;
              const words =
                d?.uptimeRatio == null
                  ? labels.noData
                  : `${status === "operational" ? labels.noDowntime : `${labels.status[status]}${d.downtimeMinutes ? ` ${formatMinutes(d.downtimeMinutes, ctx.locale)}` : ""}`}, ${formatUptime(d.uptimeRatio, ctx.locale, precision)}`;
              const dateText = formatDate(new Date(y!, m! - 1, day), ctx.locale, { month: "short", day: "numeric" });
              return (
                <td key={i} data-slot="uptime-calendar-day" data-status={status} title={`${dateText}: ${words}`} className="p-0">
                  <span aria-hidden="true" className={cn("block aspect-square w-full rounded-sm", statusBarClasses[status], status === "unknown" && "bg-foreground/10")} />
                  <span className="sr-only">{`${dateText}: ${words}`}</span>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
