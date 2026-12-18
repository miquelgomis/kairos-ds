"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatDateTime } from "../lib/format.ts";
import { sanitizeUrl } from "../lib/url.ts";
import {
  formatSpan,
  formatUtc,
  impactToStatus,
  isActiveIncident,
  toMs,
  type DateInput,
  type Incident,
  type IncidentImpact,
  type StatusComponent,
  type StatusPageLabelsInput,
} from "../lib/status-page.ts";
import { useStatusPageLabels } from "./status-page-provider.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydrationSafeTimeZone, useNow } from "./relative-time.tsx";
import { ComponentStatusGlyph, IncidentStageGlyph, statusBorderClasses } from "./status-legend.tsx";

// Moved to relative-time with the other hydration-safe clocks; still exported from here for imports that predate the move.
export { useNow } from "./relative-time.tsx";

/** Markdown to a plain one-paragraph excerpt. */
export function markdownExcerpt(md: string, max = 220): string {
  const text = md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*_~>#]+/g, "")
    .replace(/^\s*[-+]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** A local date and time with the UTC equivalent in the title. */
export function StatusTime({ date, locale: localeProp, options, className, ...props }: { date: DateInput; locale?: string; options?: Intl.DateTimeFormatOptions } & Omit<React.ComponentProps<"time">, "dateTime">) {
  const { locale } = useLocale(localeProp);
  const timeZone = useHydrationSafeTimeZone();
  const ms = toMs(date);
  // An unparseable date shows nothing rather than throwing a RangeError.
  if (!Number.isFinite(ms)) return null;
  return (
    <time
      data-slot="status-time"
      dateTime={new Date(ms).toISOString()}
      title={formatUtc(ms, locale)}
      className={cn("tabular-nums", className)}
      suppressHydrationWarning
      {...props}
    >
      {formatDateTime(ms, locale, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short", timeZone, ...options })}
    </time>
  );
}

export interface ImpactBadgeProps extends React.ComponentProps<"span"> {
  impact: IncidentImpact;
  labels?: StatusPageLabelsInput;
}

/** The impact as glyph + word in an outline pill. Colour stays on the glyph. */
export function ImpactBadge({ impact, labels: labelsProp, className, ...props }: ImpactBadgeProps) {
  const labels = useStatusPageLabels(labelsProp);
  return (
    <span
      data-slot="impact-badge"
      data-impact={impact}
      className={cn("inline-flex h-6 w-fit shrink-0 items-center gap-1 rounded-full border border-border px-2 text-caption font-semibold whitespace-nowrap", className)}
      {...props}
    >
      <ComponentStatusGlyph status={impactToStatus(impact)} className="size-3.5" />
      {labels.impact[impact]}
    </span>
  );
}

export interface IncidentCardProps extends React.ComponentProps<"article"> {
  incident: Incident;
  /** "prominent" sits under the banner while the incident is open; "compact" lives in history lists. Default "prominent". */
  variant?: "prominent" | "compact";
  /** Where the title links. Default: incident.href. */
  href?: string;
  /** Components, to print names for the affected ids. */
  components?: readonly Pick<StatusComponent, "id" | "name">[];
  /** Freeze "now" (tests, static renders). */
  now?: number;
  headingLevel?: 2 | 3 | 4;
  labels?: StatusPageLabelsInput;
  locale?: string;
}

/**
 * One incident at a glance: title, impact, the stage it is in, the latest
 * update, how long it has run (or took) and what it affects.
 */
export function IncidentCard({
  incident,
  variant = "prominent",
  href: hrefProp,
  components = [],
  now: nowProp,
  headingLevel = 3,
  labels: labelsProp,
  locale: localeProp,
  className,
  children,
  ...props
}: IncidentCardProps) {
  const { locale } = useLocale(localeProp);
  const labels = useStatusPageLabels(labelsProp);
  const active = isActiveIncident(incident);
  const now = useNow(active, 60_000, nowProp);
  // javascript:, data:, vbscript: and other schemes are dropped: the title shows without a link.
  const href = sanitizeUrl(hrefProp ?? incident.href);
  const latest = [...incident.updates].sort((a, b) => toMs(b.at) - toMs(a.at))[0];
  const stage = latest?.status === "update" ? incident.status : (latest?.status ?? incident.status);
  const start = toMs(incident.startedAt);
  // "Ongoing for 2 h" needs the clock: blank until hydrated, so the server render reads none.
  // An unparseable start or end gives no span rather than "NaN min".
  const end = toMs(incident.resolvedAt ?? latest?.at ?? start);
  const spanText = !Number.isFinite(start)
    ? ""
    : active
      ? now === null
        ? ""
        : labels.ongoingFor(formatSpan(now - start, locale))
      : Number.isFinite(end)
        ? labels.resolvedAfter(formatSpan(end - start, locale))
        : "";
  const names = new Map(components.map((c) => [c.id, c.name]));
  const Heading = `h${headingLevel}` as "h3";
  const impactStatus = impactToStatus(incident.impact);
  const compact = variant === "compact";

  return (
    <article
      data-slot="incident-card"
      data-variant={variant}
      data-status={incident.status}
      data-impact={incident.impact}
      className={cn(
        "relative grid min-w-0 gap-3",
        compact ? "py-3" : cn("rounded-2xl border-2 bg-card p-5 text-card-foreground", active ? statusBorderClasses[impactStatus] : "border border-border"),
        href && !compact && "transition-[translate,box-shadow] motion-hover hover:-translate-y-0.5 hover:shadow-md has-[a:active]:translate-y-0",
        className,
      )}
      {...props}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <Heading data-slot="incident-card-title" className={cn("min-w-0 text-balance", compact ? "text-body font-semibold" : "font-display text-heading-4")}>
          {href ? (
            <a
              href={href}
              className={cn(
                "rounded-xs focus-ring",
                compact ? "underline decoration-border decoration-2 underline-offset-4 hover:decoration-primary" : "after:absolute after:inset-0 after:rounded-2xl after:content-['']",
              )}
            >
              {incident.title}
            </a>
          ) : (
            incident.title
          )}
        </Heading>
        <ImpactBadge impact={incident.impact} labels={labelsProp} />
      </div>

      <p data-slot="incident-card-meta" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-muted-foreground">
        <span data-slot="incident-card-stage" data-stage={stage} className="inline-flex items-center gap-1.5 font-semibold text-foreground">
          <IncidentStageGlyph stage={stage} />
          {labels.stage[stage]}
        </span>
        <span suppressHydrationWarning>{spanText}</span>
        <StatusTime date={incident.startedAt} locale={locale} />
      </p>

      {latest && !compact ? (
        <p data-slot="incident-card-excerpt" className="max-w-[65ch] text-body-sm text-pretty text-muted-foreground">
          <span className="sr-only">{labels.latestUpdate}: </span>
          {markdownExcerpt(latest.body)}
        </p>
      ) : null}

      {incident.affected.length ? (
        <div data-slot="incident-card-affected" className="flex flex-wrap items-center gap-1.5">
          <span className="text-caption text-muted-foreground">{labels.affects}</span>
          <ul className="flex flex-wrap gap-1.5">
            {incident.affected.map((a) => (
              <li
                key={a.componentId}
                data-status={a.status}
                className="inline-flex h-7 items-center gap-1.5 rounded-full border border-border bg-background px-2.5 text-caption font-semibold"
              >
                <ComponentStatusGlyph status={a.status} label={labels.status[a.status]} className="size-3.5" />
                {names.get(a.componentId) ?? a.componentId}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {children}
    </article>
  );
}
