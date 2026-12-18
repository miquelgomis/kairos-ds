"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { ArrowRightIcon } from "../lib/icons.tsx";
import { sanitizeUrl } from "../lib/url.ts";
import {
  formatSpan,
  impactToStatus,
  isActiveIncident,
  isActiveMaintenance,
  overallStatus,
  statusSeverity,
  toMs,
  type ComponentStatus,
  type Incident,
  type Maintenance,
  type StatusListItem,
  type StatusPageLabelsInput,
} from "../lib/status-page.ts";
import { useStatusPageLabels } from "./status-page-provider.tsx";
import { Banner, BannerAction, BannerDescription, BannerTitle } from "./banner.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useNow } from "./relative-time.tsx";
import { ComponentStatusGlyph } from "./status-legend.tsx";

const noopSubscribe = () => () => {};

const bannerVariant: Record<ComponentStatus, "neutral" | "info" | "warning" | "danger"> = {
  operational: "neutral",
  unknown: "neutral",
  maintenance: "info",
  degraded: "warning",
  partial_outage: "warning",
  major_outage: "danger",
};

export interface SystemStatusBannerProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** The state to report. Default: worked out from components, incidents and maintenances. */
  status?: ComponentStatus;
  components?: readonly StatusListItem[];
  incidents?: readonly Incident[];
  maintenances?: readonly Maintenance[];
  /** The headline. Default: the worst open incident's title, or the state ("Degraded performance"). */
  title?: React.ReactNode;
  /** A line after the headline ("Payments are slower than usual."). */
  description?: React.ReactNode;
  /** The public status page. */
  href?: string;
  /** Show upcoming maintenance this long before it starts, in ms. Default 24 h. */
  maintenanceLead?: number;
  /** Allow dismissing. It comes back when the status changes. Default true. */
  dismissible?: boolean;
  /** Remember the dismissal in localStorage under this key. */
  storageKey?: string;
  /** Freeze "now" (tests, static renders). */
  now?: number;
  labels?: StatusPageLabelsInput;
  locale?: string;
}

/**
 * The in-app side of the status page: a thin banner in the product while
 * something is degraded, down or under maintenance ("Payments are degraded ·
 * View status"), with a countdown before planned work. Dismissing hides it
 * until the status changes. Renders nothing when all is well.
 */
export function SystemStatusBanner({
  status: statusProp,
  components,
  incidents = [],
  maintenances = [],
  title,
  description,
  href: hrefProp,
  maintenanceLead = 24 * 3_600_000,
  dismissible = true,
  storageKey,
  now: nowProp,
  labels: labelsProp,
  locale: localeProp,
  className,
  ...props
}: SystemStatusBannerProps) {
  const { locale } = useLocale(localeProp);
  const labels = useStatusPageLabels(labelsProp);
  // javascript:, data:, vbscript: and other schemes are dropped: no link is shown.
  const href = sanitizeUrl(hrefProp);
  // Null until hydrated: the server render reads no clock, so it shows incidents and running
  // maintenance as declared, and the countdown to planned work appears once the clock is known.
  const now = useNow(true, 30_000, nowProp);
  const computed = statusProp ?? overallStatus({ components, incidents, maintenances, now });
  const upcoming = maintenances
    .filter((m) => now !== null && m.status === "scheduled" && toMs(m.scheduledFor) > now && toMs(m.scheduledFor) - now <= maintenanceLead)
    .sort((a, b) => toMs(a.scheduledFor) - toMs(b.scheduledFor))[0];
  const running = maintenances.find((m) => isActiveMaintenance(m, now));
  const worstIncident = incidents
    .filter(isActiveIncident)
    .sort((a, b) => statusSeverity[impactToStatus(b.impact)] - statusSeverity[impactToStatus(a.impact)])[0];

  const status: ComponentStatus = computed === "operational" && upcoming ? "maintenance" : computed;
  const signature = [status, worstIncident?.id, worstIncident?.status, running?.id, upcoming?.id].join("|");
  const [dismissed, setDismissed] = React.useState<string | null>(null);
  // The stored dismissal is read after hydration, and again when the key changes.
  const hydrated = React.useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [readFor, setReadFor] = React.useState<string | null>(null);
  if (hydrated && storageKey && storageKey !== readFor) {
    setReadFor(storageKey);
    try {
      setDismissed(window.localStorage.getItem(storageKey));
    } catch {
      // storage blocked: dismissal lasts for this view only
    }
  }

  const visible = status !== "operational" && status !== "unknown" && dismissed !== signature;
  const headline =
    title ??
    (worstIncident
      ? worstIncident.title
      : running
        ? `${labels.status.maintenance}: ${running.title}`
        : upcoming && computed === "operational"
          ? upcoming.title
          : labels.overall[status]);
  const detail =
    description ??
    (upcoming && now !== null && !running && computed === "operational"
      ? `${labels.startsIn} ${new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(Math.round((toMs(upcoming.scheduledFor) - now) / 3_600_000) || 1, "hour")} · ${labels.duration(formatSpan(toMs(upcoming.scheduledUntil) - toMs(upcoming.scheduledFor), locale))}`
      : worstIncident
        ? labels.status[impactToStatus(worstIncident.impact)]
        : undefined);

  // Spoken when the situation (its signature) changes, with the latest wording.
  const spoken = React.useRef<string | null>(null);
  React.useLayoutEffect(() => {
    spoken.current = visible ? `${typeof headline === "string" ? headline : labels.overall[status]}` : null;
  });
  const first = React.useRef(true);
  React.useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (spoken.current) announce(spoken.current);
  }, [signature]);

  if (!visible) return null;
  return (
    <Banner
      data-slot="system-status-banner"
      data-status={status}
      variant={bannerVariant[status]}
      label={labels.systemStatus}
      icon={
        // On the filled warning and danger banners the glyph sits on a card chip, so its own fill stays visible.
        <span data-slot="system-status-banner-glyph" aria-hidden="true" className="grid size-6 shrink-0 place-content-center rounded-full bg-card text-card-foreground">
          <ComponentStatusGlyph status={status} />
        </span>
      }
      dismissible={dismissible}
      onOpenChange={(open) => {
        if (open) return;
        setDismissed(signature);
        if (storageKey) {
          try {
            window.localStorage.setItem(storageKey, signature);
          } catch {
            // ignore
          }
        }
      }}
      open
      className={cn("animate-snap-in", className)}
      {...props}
    >
      <BannerTitle>{headline}</BannerTitle>
      {detail ? <BannerDescription>{detail}</BannerDescription> : null}
      {href ? (
        <BannerAction>
          <a href={href} className="inline-flex items-center gap-1 rounded-xs font-semibold underline decoration-current decoration-2 underline-offset-4 focus-ring [&_svg]:size-3.5">
            {labels.viewStatus}
            <ArrowRightIcon className="rtl:rotate-180" />
          </a>
        </BannerAction>
      ) : null}
    </Banner>
  );
}
