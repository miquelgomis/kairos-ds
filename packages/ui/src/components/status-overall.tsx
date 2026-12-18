"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatDateTime } from "../lib/format.ts";
import { ArrowRightIcon, ReloadIcon } from "../lib/icons.tsx";
import { sanitizeUrl } from "../lib/url.ts";
import {
  formatUtc,
  impactToStatus,
  isActiveIncident,
  overallStatus,
  statusSeverity,
  toMs,
  type ComponentStatus,
  type DateInput,
  type Incident,
  type Maintenance,
  type StatusListItem,
  type StatusPageLabelsInput,
} from "../lib/status-page.ts";
import { useStatusPageLabels } from "./status-page-provider.tsx";
import { useLocale } from "./locale-provider.tsx";
import { RelativeTime, useHydratedNow, useHydrationSafeTimeZone } from "./relative-time.tsx";
import { ComponentStatusGlyph, statusBorderClasses } from "./status-legend.tsx";

export interface StatusOverallProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** The state to show. Default: worked out from components, incidents and maintenances. */
  status?: ComponentStatus;
  components?: readonly StatusListItem[];
  incidents?: readonly Incident[];
  maintenances?: readonly Maintenance[];
  /** When the data was last fetched. */
  updatedAt?: DateInput;
  /** Replace the sentence ("All systems operational"). */
  title?: React.ReactNode;
  /** A line under the title. */
  description?: React.ReactNode;
  /** Where "View incident" goes for the worst open incident. Default: the incident's href. */
  incidentHref?: (incident: Incident) => string | undefined;
  /** Re-fetch every n ms. Requires onRefresh. */
  refreshInterval?: number;
  onRefresh?: () => void | Promise<void>;
  /** The heading level of the title. Default 2. */
  headingLevel?: 1 | 2 | 3;
  labels?: StatusPageLabelsInput;
  locale?: string;
}

/**
 * The banner a status page leads with: the worst current state in one
 * sentence, its glyph, when the data was fetched and, while an incident is
 * open, a link straight to it. Changes are announced politely.
 */
export function StatusOverall({
  status: statusProp,
  components,
  incidents = [],
  maintenances,
  updatedAt,
  title,
  description,
  incidentHref,
  refreshInterval,
  onRefresh,
  headingLevel = 2,
  labels: labelsProp,
  locale: localeProp,
  className,
  children,
  ...props
}: StatusOverallProps) {
  const { locale } = useLocale(localeProp);
  const timeZone = useHydrationSafeTimeZone();
  const labels = useStatusPageLabels(labelsProp);
  // The clock only decides whether scheduled maintenance has started. Read after hydration, so the
  // server render reads none (Next.js cannot prerender one that does); until then the declared status counts.
  const now = useHydratedNow();
  const status = statusProp ?? overallStatus({ components, incidents, maintenances, now });
  const text = title ?? labels.overall[status];
  const titleId = React.useId();
  const Heading = `h${headingLevel}` as "h2";

  const open = incidents
    .filter(isActiveIncident)
    .sort((a, b) => statusSeverity[impactToStatus(b.impact)] - statusSeverity[impactToStatus(a.impact)] || toMs(b.startedAt) - toMs(a.startedAt))[0];
  // javascript:, data:, vbscript: and other schemes are dropped: no link is shown.
  const href = open ? sanitizeUrl(incidentHref ? incidentHref(open) : open.href) : null;
  // An unparseable updatedAt shows no "Last updated" line rather than throwing.
  const updatedMs = updatedAt != null ? toMs(updatedAt) : Number.NaN;

  // Speak changes, not the first render: a page that loads broken is read, not shouted.
  const previous = React.useRef(status);
  React.useEffect(() => {
    if (previous.current !== status) announce(typeof text === "string" ? text : labels.overall[status]);
    previous.current = status;
  }, [status, text, labels]);

  const [busy, setBusy] = React.useState(false);
  // A rejected onRefresh is caught and said once (role="alert"); the interval stops until a manual refresh works,
  // instead of failing again, unheard, every few seconds.
  const [failed, setFailed] = React.useState(false);
  const running = React.useRef(false);
  const refresh = React.useCallback(async () => {
    if (!onRefresh || running.current) return;
    running.current = true;
    setBusy(true);
    try {
      await onRefresh();
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, [onRefresh]);
  React.useEffect(() => {
    if (!refreshInterval || !onRefresh || failed) return;
    const id = setInterval(() => void refresh(), refreshInterval);
    return () => clearInterval(id);
  }, [refreshInterval, onRefresh, refresh, failed]);

  return (
    <section
      data-slot="status-overall"
      data-status={status}
      aria-labelledby={titleId}
      aria-busy={busy || undefined}
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border-2 bg-card p-5 text-card-foreground sm:flex-nowrap sm:p-6",
        statusBorderClasses[status],
        status === "operational" && "border",
        className,
      )}
      {...props}
    >
      <ComponentStatusGlyph status={status} data-slot="status-overall-glyph" className="size-9 animate-snap-in sm:size-10" key={status} />
      <div className="grid min-w-0 flex-1 gap-1">
        <Heading id={titleId} data-slot="status-overall-title" className="font-display text-heading-3 text-balance">
          {text}
        </Heading>
        {description ? <p data-slot="status-overall-description" className="text-body-sm text-pretty text-muted-foreground">{description}</p> : null}
        {Number.isFinite(updatedMs) ? (
          <p data-slot="status-overall-updated" className="flex flex-wrap items-center gap-x-1 text-caption text-muted-foreground">
            {labels.lastUpdated}{" "}
            <RelativeTime
              date={updatedMs}
              locale={locale}
              title={`${formatDateTime(updatedMs, locale, { dateStyle: "medium", timeStyle: "short", timeZone })} · ${formatUtc(updatedMs, locale)}`}
            />
            {onRefresh ? (
              <button
                type="button"
                data-slot="status-overall-refresh"
                onClick={() => void refresh()}
                aria-label={labels.refresh}
                aria-busy={busy || undefined}
                className="ms-1 grid size-7 place-content-center rounded-full text-muted-foreground pressable hover:bg-accent hover:text-foreground focus-ring disabled:opacity-50"
                disabled={busy}
              >
                <ReloadIcon className="size-3.5" />
              </button>
            ) : null}
          </p>
        ) : null}
        {failed ? (
          <p role="alert" data-slot="status-overall-refresh-error" className="flex flex-wrap items-center gap-x-1 text-caption text-destructive">
            {labels.refreshFailed}
            {!Number.isFinite(updatedMs) ? (
              <button
                type="button"
                data-slot="status-overall-refresh"
                onClick={() => void refresh()}
                aria-busy={busy || undefined}
                disabled={busy}
                className="ms-1 rounded-xs text-foreground underline underline-offset-4 focus-ring disabled:opacity-50"
              >
                {labels.refresh}
              </button>
            ) : null}
          </p>
        ) : null}
      </div>
      {open && href ? (
        <a
          href={href}
          data-slot="status-overall-link"
          className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-input px-4 text-label pressable hover:border-foreground hover:bg-accent focus-ring [&_svg]:size-4"
        >
          {labels.viewIncident}
          <ArrowRightIcon className="rtl:rotate-180" />
        </a>
      ) : null}
      {children}
    </section>
  );
}
