"use client";

import * as React from "react";
import type { ComponentType } from "react";
import {
  Button,
  ComponentStatusGlyph,
  IncidentCard,
  IncidentComposer,
  IncidentHistory,
  IncidentUpdates,
  LocaleProvider,
  MaintenanceNotice,
  Popover,
  PopoverContent,
  PopoverTrigger,
  SegmentedControl,
  SegmentedControlItem,
  StatusAdminComponents,
  StatusBadge,
  StatusComponentList,
  StatusLegend,
  StatusOverall,
  StatusPageProvider,
  StatusRegionSwitcher,
  StatusSubscribe,
  SystemStatusBanner,
  UptimeBar,
  UptimeCalendar,
  flattenComponents,
  statusPageLabelsEs,
  type DailyUptime,
  type Incident,
  type Maintenance,
  type StatusListItem,
} from "@kairos-ds/ui";
import {
  StatusResponseTime,
  type ResponseTimePoint,
} from "@kairos-ds/ui/charts";
import {
  Activity,
  Bell,
  CreditCard,
  Globe,
  Headphones,
  LayoutDashboard,
  Mail,
  MessageSquare,
  Rss,
  Server,
  Smartphone,
  Webhook,
} from "lucide-react";

/* -------------------------------------------------------------------------- */
/* Fixtures: a product with a web app, an API and AI audio guides             */
/* -------------------------------------------------------------------------- */

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

function key(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Deterministic noise so server and client render the same bars. */
function noise(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

type Trouble = { ago: number; status: DailyUptime["worstStatus"]; minutes: number; incident?: string; also?: Partial<Record<DailyUptime["worstStatus"], number>> };

function history(seed: number, troubles: Trouble[] = [], noDataBefore = 0, days = 120): DailyUptime[] {
  const rand = noise(seed);
  const today = startOfToday();
  const out: DailyUptime[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    if (noDataBefore && i >= noDataBefore) {
      out.push({ date: key(d), uptimeRatio: null, worstStatus: "unknown" });
      continue;
    }
    const t = troubles.find((x) => x.ago === i);
    // a few minutes of blips on some quiet days, so the ratio is honest
    const blip = !t && rand() > 0.985 ? Math.ceil(rand() * 4) : 0;
    if (t) {
      const breakdown = { [t.status]: t.minutes, ...t.also };
      const total = Object.values(breakdown).reduce((a, b) => a + (b ?? 0), 0);
      out.push({ date: key(d), uptimeRatio: 1 - total / 1440, worstStatus: t.status, downtimeMinutes: total, breakdown, incidentIds: t.incident ? [t.incident] : [] });
    } else {
      out.push({ date: key(d), uptimeRatio: 1 - blip / 1440, worstStatus: blip ? "degraded" : "operational", downtimeMinutes: blip, breakdown: blip ? { degraded: blip } : undefined });
    }
  }
  return out;
}

const now = Date.now();

const items: StatusListItem[] = [
  {
    id: "platform",
    name: "Platform",
    components: [
      { id: "web", name: "Website", description: "The public site and the booking pages.", status: "operational", uptime: history(11, [{ ago: 12, status: "major_outage", minutes: 47, incident: "inc-payments" }]) },
      { id: "api", name: "API", description: "REST and webhooks for partners. Latency is measured from Frankfurt and Virginia.", status: "degraded", uptime: history(12, [{ ago: 0, status: "degraded", minutes: 190, incident: "inc-api" }, { ago: 33, status: "partial_outage", minutes: 23, incident: "inc-old-api", also: { major_outage: 4 } }]) },
      { id: "dashboard", name: "Dashboard", status: "operational", uptime: history(13) },
    ],
  },
  {
    id: "guides",
    name: "AI audio guides",
    components: [
      { id: "generation", name: "Guide generation", status: "operational", uptime: history(21, [], 70) },
      { id: "voice", name: "Voice synthesis", description: "Text to speech in 14 languages.", status: "operational", uptime: history(22, [{ ago: 5, status: "partial_outage", minutes: 134, incident: "inc-voice" }]) },
      { id: "translation", name: "Translation", status: "operational", uptime: history(23) },
    ],
  },
  {
    id: "services",
    name: "Services",
    components: [
      { id: "payments", name: "Payments", thirdParty: true, status: "operational", uptime: history(31, [{ ago: 12, status: "major_outage", minutes: 47, incident: "inc-payments" }]) },
      { id: "email", name: "Email delivery", status: "operational", uptime: history(32, [{ ago: 2, status: "degraded", minutes: 38, incident: "inc-email" }]) },
    ],
  },
  { id: "status-api", name: "Status API", status: "operational", uptime: history(41), showUptime: false },
];

const components = flattenComponents(items);

const incidents: Incident[] = [
  {
    id: "inc-api",
    title: "Slow API responses in Europe",
    impact: "minor",
    status: "monitoring",
    href: "#incident-inc-api",
    affected: [{ componentId: "api", status: "degraded" }],
    startedAt: now - 3 * HOUR - 10 * MIN,
    updates: [
      { status: "investigating", at: now - 3 * HOUR - 10 * MIN, body: "Requests to the API from Europe take **2 to 4 seconds** instead of 200 ms. We are looking into it.", affected: [{ componentId: "api", status: "degraded" }] },
      { status: "identified", at: now - 2 * HOUR, body: "A database replica in Frankfurt fell behind after a disk filled up. We are moving reads to the other replicas." },
      { status: "monitoring", at: now - 40 * MIN, body: "Reads are back on healthy replicas and response times are normal again. We are watching it for the next hour.\n\n- p95 latency: 340 ms\n- Error rate: 0.02%" },
    ],
  },
  {
    id: "inc-email",
    title: "Booking confirmations delayed",
    impact: "minor",
    status: "resolved",
    href: "#incident-inc-email",
    affected: [{ componentId: "email", status: "degraded" }],
    startedAt: now - 2 * DAY - 5 * HOUR,
    resolvedAt: now - 2 * DAY - 4 * HOUR - 22 * MIN,
    updates: [
      { status: "investigating", at: now - 2 * DAY - 5 * HOUR, body: "Confirmation emails are arriving up to 20 minutes late." },
      { status: "resolved", at: now - 2 * DAY - 4 * HOUR - 22 * MIN, body: "Our email provider cleared its queue. All delayed emails have been delivered.", affected: [{ componentId: "email", status: "operational" }] },
    ],
  },
  {
    id: "inc-voice",
    title: "Voice synthesis failing for Japanese and Korean",
    impact: "major",
    status: "resolved",
    href: "#incident-inc-voice",
    affected: [{ componentId: "voice", status: "partial_outage" }],
    startedAt: now - 5 * DAY - 9 * HOUR,
    resolvedAt: now - 5 * DAY - 6 * HOUR - 46 * MIN,
    postmortem:
      "**What happened.** A voice model update shipped without the Japanese and Korean voices. Guides in those languages failed to generate audio for 2 hours 14 minutes.\n\n**What we changed.** Releases now run a smoke test per language before they go live.",
    updates: [
      { status: "investigating", at: now - 5 * DAY - 9 * HOUR, body: "Audio for guides in Japanese and Korean fails to generate.", affected: [{ componentId: "voice", status: "partial_outage" }] },
      { status: "identified", at: now - 5 * DAY - 8 * HOUR, body: "Yesterday's voice model release is missing two voices. Rolling back." },
      { status: "update", at: now - 5 * DAY - 7 * HOUR, body: "Rollback is at 60%. Spanish, English and French were never affected." },
      { status: "resolved", at: now - 5 * DAY - 6 * HOUR - 46 * MIN, body: "Rollback complete. Every language generates audio again.", affected: [{ componentId: "voice", status: "operational" }] },
    ],
  },
  {
    id: "inc-payments",
    title: "Card payments failing",
    impact: "critical",
    status: "resolved",
    href: "#incident-inc-payments",
    affected: [
      { componentId: "payments", status: "major_outage" },
      { componentId: "web", status: "major_outage" },
    ],
    startedAt: now - 12 * DAY - 3 * HOUR,
    resolvedAt: now - 12 * DAY - 3 * HOUR + 47 * MIN,
    updates: [
      { status: "investigating", at: now - 12 * DAY - 3 * HOUR, body: "Every card payment fails at checkout. Our payment provider reports an outage." },
      { status: "resolved", at: now - 12 * DAY - 3 * HOUR + 47 * MIN, body: "The provider recovered. Failed bookings were held and can be paid now." },
    ],
  },
  {
    id: "inc-old-api",
    title: "API errors during a deploy",
    impact: "major",
    status: "resolved",
    href: "#incident-inc-old-api",
    affected: [{ componentId: "api", status: "partial_outage" }],
    startedAt: now - 33 * DAY - 2 * HOUR,
    resolvedAt: now - 33 * DAY - 2 * HOUR + 27 * MIN,
    updates: [{ status: "resolved", at: now - 33 * DAY - 2 * HOUR + 27 * MIN, body: "A deploy was rolled back after 27 minutes of 5xx errors." }],
  },
];

function at(daysFromNow: number, hour: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, 0, 0, 0);
  return d.valueOf();
}

const maintenances: Maintenance[] = [
  {
    id: "mnt-db",
    title: "Database upgrade",
    body: "We are upgrading the main database to a new major version. The API and dashboard may be read-only for up to **10 minutes** during the window.",
    scheduledFor: at(2, 2),
    scheduledUntil: at(2, 4),
    status: "scheduled",
    affected: [
      { componentId: "api", status: "maintenance" },
      { componentId: "dashboard", status: "maintenance" },
    ],
  },
  {
    id: "mnt-cdn",
    title: "Moving audio files to a new CDN",
    scheduledFor: now - 25 * MIN,
    scheduledUntil: now + 95 * MIN,
    status: "in_progress",
    affected: [{ componentId: "generation", status: "maintenance" }],
  },
];

function latency(points: number, stepMs: number, seed: number, spikeFrom = -1): ResponseTimePoint[] {
  const rand = noise(seed);
  return Array.from({ length: points }, (_, i) => {
    const t = now - (points - 1 - i) * stepMs;
    const spike = spikeFrom >= 0 && i >= spikeFrom && i < spikeFrom + 4 ? 1600 + rand() * 900 : 0;
    const p50 = Math.round(110 + rand() * 40 + spike * 0.6);
    return { at: t, p50, p95: Math.round(p50 * 2.6 + rand() * 60 + spike) };
  });
}

const responseData = {
  "24h": latency(48, 30 * MIN, 7, 41),
  "7d": latency(56, 3 * HOUR, 8, 54),
  "30d": latency(30, DAY, 9),
};

const icons = {
  platform: <Server strokeWidth={1.75} />,
  guides: <Headphones strokeWidth={1.75} />,
  services: <CreditCard strokeWidth={1.75} />,
};

const shell = "w-full max-w-3xl";

/* -------------------------------------------------------------------------- */
/* Component demos                                                            */
/* -------------------------------------------------------------------------- */

function StatusOverallDemo() {
  return (
    <div className={`${shell} grid gap-4`}>
      <StatusOverall components={items} incidents={incidents} updatedAt={now - 2 * MIN} onRefresh={() => new Promise((r) => setTimeout(r, 600))} />
      <StatusOverall status="operational" updatedAt={now - 30 * 1000} />
      <StatusOverall status="maintenance" description="Moving audio files to a new CDN until 11:30." />
      <StatusOverall status="major_outage" description="Card payments fail at checkout." />
    </div>
  );
}

function StatusComponentListDemo() {
  return <StatusComponentList className={shell} items={items} incidents={incidents} icons={icons} />;
}

function UptimeBarDemo() {
  const api = components.find((c) => c.id === "api")!;
  return (
    <div className={`${shell} grid gap-8 rounded-2xl border border-border bg-card p-5`}>
      <UptimeBar days={api.uptime!} name="API" incidents={incidents} />
      <UptimeBar days={components.find((c) => c.id === "generation")!.uptime!} name="Guide generation" precision={3} />
    </div>
  );
}

function StatusLegendDemo() {
  return <StatusLegend />;
}

function IncidentCardDemo() {
  return (
    <div className={`${shell} grid gap-4`}>
      <IncidentCard incident={incidents[0]!} components={components} />
      <div className="rounded-2xl border border-border bg-card px-5 divide-y divide-border">
        <IncidentCard incident={incidents[2]!} variant="compact" components={components} />
        <IncidentCard incident={incidents[3]!} variant="compact" components={components} />
      </div>
    </div>
  );
}

function IncidentUpdatesDemo() {
  return (
    <div className={`${shell} grid gap-10`}>
      <IncidentUpdates updates={incidents[0]!.updates} components={components} />
      <IncidentUpdates updates={incidents[2]!.updates} components={components} postmortem={incidents[2]!.postmortem} />
    </div>
  );
}

function MaintenanceNoticeDemo() {
  return (
    <div className={`${shell} grid gap-4`}>
      <MaintenanceNotice maintenance={maintenances[0]!} components={components} />
      <MaintenanceNotice maintenance={maintenances[1]!} components={components} />
    </div>
  );
}

function monthKey(offset: number) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function IncidentHistoryDemo() {
  const api = components.find((c) => c.id === "api")!;
  return (
    <div className={`${shell} grid gap-10`}>
      <IncidentHistory incidents={incidents} components={components} minMonth={monthKey(-3)} pageSize={3} />
      <div className="grid gap-3">
        <p className="text-label">API uptime by month</p>
        <div className="grid gap-6 sm:grid-cols-3">
          {[-2, -1, 0].map((o) => (
            <UptimeCalendar key={o} days={api.uptime!} month={monthKey(o)} />
          ))}
        </div>
      </div>
    </div>
  );
}

const subscribeProps = {
  components: items,
  channels: ["email", "sms", "webhook", "slack", "feed"] as const,
  feeds: { rss: "https://status.example.com/history.rss", atom: "https://status.example.com/history.atom" },
  slackHref: "https://slack.com/oauth/v2/authorize",
  teamsHref: "https://teams.microsoft.com",
  manageHref: "#manage",
  icons: { email: <Mail strokeWidth={1.75} />, sms: <Smartphone strokeWidth={1.75} />, webhook: <Webhook strokeWidth={1.75} />, slack: <MessageSquare strokeWidth={1.75} />, feed: <Rss strokeWidth={1.75} /> },
  onSubscribe: () => new Promise<void>((r) => setTimeout(r, 500)),
  // In the demo any code works except 000000.
  onVerify: ({ code }: { code: string }) => new Promise<boolean>((r) => setTimeout(() => r(code !== "000000"), 400)),
  onResend: () => undefined,
};

function StatusSubscribeDemo() {
  return (
    <div className="grid w-full max-w-xl grid-cols-1 gap-6">
      <Popover>
        <PopoverTrigger asChild>
          <Button className="w-fit">
            <Bell />
            Subscribe to updates
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[min(26rem,calc(100vw-2rem))] p-5">
          <StatusSubscribe {...subscribeProps} channels={["email", "webhook", "slack", "feed"]} />
        </PopoverContent>
      </Popover>
      <div className="rounded-2xl border border-border bg-card p-5">
        <StatusSubscribe {...subscribeProps} />
      </div>
    </div>
  );
}

function StatusRegionSwitcherDemo() {
  return (
    <div className="grid w-full max-w-3xl gap-6">
      <StatusRegionSwitcher
        label="Status by region"
        regions={[
          { id: "eu", label: "Europe", status: "degraded", icon: <Globe strokeWidth={1.75} /> },
          { id: "us", label: "United States", status: "operational" },
          { id: "jp", label: "Japan", status: "operational" },
          { id: "au", label: "Australia", status: "maintenance" },
        ]}
      />
      <StatusRegionSwitcher
        label="Status by product"
        regions={[
          { id: "api", label: "API", status: "degraded" },
          { id: "dashboard", label: "Dashboard", status: "operational" },
          { id: "guides", label: "Audio guides", status: "operational" },
          { id: "voice", label: "Voice", status: "operational" },
          { id: "payments", label: "Payments", status: "operational" },
          { id: "email", label: "Email", status: "operational" },
          { id: "mobile", label: "Mobile apps", status: "partial_outage" },
        ]}
      />
    </div>
  );
}

function StatusResponseTimeDemo() {
  return (
    <StatusResponseTime
      className={shell}
      title="API response time"
      data={responseData}
      threshold={800}
      thresholdLabel="Target"
      incidents={[{ from: now - 3 * HOUR - 10 * MIN, to: now - 40 * MIN, label: "Slow API responses" }]}
    />
  );
}

function SystemStatusBannerDemo() {
  return (
    <div className="grid w-full max-w-3xl gap-4">
      <div className="overflow-hidden rounded-2xl border border-border bg-background">
        <SystemStatusBanner incidents={incidents} components={items} href="#status" description="API requests from Europe are slower than usual." />
        <div className="p-5 text-body-sm text-muted-foreground">Your app</div>
      </div>
      <div className="overflow-hidden rounded-2xl border border-border bg-background">
        <SystemStatusBanner aria-label="Planned maintenance" maintenances={[maintenances[0]!]} href="#status" maintenanceLead={3 * DAY} />
        <div className="p-5 text-body-sm text-muted-foreground">Your app</div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge status="operational" href="#status" />
        <StatusBadge status="degraded" href="#status" />
        <StatusBadge status="major_outage" href="#status" />
      </div>
    </div>
  );
}

function StatusBadgeDemo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <StatusBadge status="operational" href="#status" />
      <StatusBadge status="degraded" href="#status" />
      <StatusBadge status="partial_outage" href="#status" />
      <StatusBadge status="major_outage" href="#status" />
      <StatusBadge status="maintenance" href="#status" />
      <StatusBadge status="operational" asChild>
        <a href="#status">
          <Activity strokeWidth={1.75} className="size-3.5" />
          Status
        </a>
      </StatusBadge>
    </div>
  );
}

function IncidentComposerDemo() {
  const [posted, setPosted] = React.useState<string | null>(null);
  return (
    <div className="grid w-full max-w-5xl gap-4">
      <IncidentComposer
        components={items}
        incident={incidents[0]}
        subscriberCounts={{ email: 1204, webhook: 12, slack: 3 }}
        onSubmit={(d) => new Promise<void>((r) => setTimeout(() => (setPosted(`${d.stage}: ${d.title}`), r()), 500))}
        onDraftPostmortem={() => setPosted("Postmortem draft opened")}
      />
      {posted ? <p className="text-body-sm text-muted-foreground" role="status">Posted {posted}</p> : null}
    </div>
  );
}

function StatusAdminComponentsDemo() {
  return <StatusAdminComponents className={shell} defaultItems={items.slice(0, 2)} renderMonitor={(c) => <span className="text-muted-foreground">Monitor: <a className="underline" href="#monitor">https check · {c.name}</a></span>} />;
}

/* -------------------------------------------------------------------------- */
/* Blocks                                                                     */
/* -------------------------------------------------------------------------- */

function StatusHeader({ page, setPage, lang, setLang }: { page: string; setPage: (p: string) => void; lang: string; setLang: (l: string) => void }) {
  const es = lang === "es";
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
      <a href="#status" className="flex items-center gap-2 rounded-xs focus-ring" onClick={() => setPage("home")}>
        <span aria-hidden="true" className="size-6 rounded-md bg-foreground" />
        <span className="font-display text-heading-4">Northwind {es ? "estado" : "status"}</span>
      </a>
      <nav aria-label={es ? "Páginas de estado" : "Status pages"} className="order-3 -mx-1 w-full overflow-x-auto px-1 sm:order-none sm:w-auto">
        <ul className="flex items-center gap-1 text-body-sm">
          {[
            ["home", es ? "Estado" : "Status"],
            ["incident", es ? "Incidente" : "Incident"],
            ["history", es ? "Historial" : "Incident history"],
          ].map(([id, label]) => (
            <li key={id}>
              <button
                type="button"
                aria-current={page === id ? "page" : undefined}
                onClick={() => setPage(id!)}
                className={`h-8 rounded-full px-3 font-semibold whitespace-nowrap pressable focus-ring ${page === id ? "bg-highlight text-highlight-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}
              >
                {label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex items-center gap-2">
        <SegmentedControl size="sm" aria-label="Language" value={lang} onValueChange={setLang}>
          <SegmentedControlItem value="en">EN</SegmentedControlItem>
          <SegmentedControlItem value="es">ES</SegmentedControlItem>
        </SegmentedControl>
        <Popover>
          <PopoverTrigger asChild>
            <Button size="sm">
              <Bell />
              {es ? "Suscribirse" : "Subscribe"}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-[min(26rem,calc(100vw-2rem))] p-5">
            <StatusSubscribe {...subscribeProps} channels={["email", "webhook", "slack", "feed"]} />
          </PopoverContent>
        </Popover>
      </div>
    </header>
  );
}

function StatusPageBlockDemo() {
  const [page, setPage] = React.useState("home");
  const [lang, setLang] = React.useState("en");
  const es = lang === "es";
  const content = (
    <div className="grid w-full max-w-3xl gap-8">
      <StatusHeader page={page} setPage={setPage} lang={lang} setLang={setLang} />
      {page === "home" ? (
        <>
          <StatusOverall components={items} incidents={incidents} maintenances={maintenances} updatedAt={now - 2 * MIN} headingLevel={1} incidentHref={() => "#incident"} />
          <section aria-labelledby="active-h" className="grid gap-3">
            <h2 id="active-h" className="font-display text-heading-4">{es ? "Incidentes activos" : "Active incidents"}</h2>
            <IncidentCard incident={incidents[0]!} components={components} href="#incident" />
          </section>
          <section aria-labelledby="mnt-h" className="grid gap-3">
            <h2 id="mnt-h" className="font-display text-heading-4">{es ? "Mantenimiento" : "Maintenance"}</h2>
            {maintenances.map((m) => (
              <MaintenanceNotice key={m.id} maintenance={m} components={components} />
            ))}
          </section>
          <section aria-labelledby="sys-h" className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="sys-h" className="font-display text-heading-4">{es ? "Sistemas" : "Systems"}</h2>
              <StatusRegionSwitcher
                label={es ? "Región" : "Region"}
                regions={[
                  { id: "eu", label: es ? "Europa" : "Europe", status: "degraded" },
                  { id: "us", label: "US", status: "operational" },
                  { id: "ap", label: es ? "Asia-Pacífico" : "Asia Pacific", status: "operational" },
                ]}
              />
            </div>
            <StatusComponentList items={items} incidents={incidents} icons={icons} precision={es ? 3 : 2} />
            <StatusLegend className="px-1" />
          </section>
          <StatusResponseTime title={es ? "Tiempo de respuesta de la API" : "API response time"} data={responseData} threshold={800} incidents={[{ from: now - 3 * HOUR - 10 * MIN, to: now - 40 * MIN, label: "Slow API" }]} />
          <section aria-labelledby="past-h" className="grid gap-3">
            <h2 id="past-h" className="font-display text-heading-4">{es ? "Incidentes recientes" : "Past incidents"}</h2>
            <IncidentHistory mode="days" days={7} incidents={incidents} components={components} headingLevel={3} />
          </section>
        </>
      ) : null}
      {page === "incident" ? (
        <article className="grid gap-6">
          <div className="grid gap-3">
            <a href="#status" onClick={() => setPage("home")} className="w-fit rounded-xs text-body-sm text-muted-foreground underline decoration-border decoration-2 underline-offset-4 focus-ring">
              {es ? "← Estado actual" : "← Current status"}
            </a>
            <IncidentCard incident={incidents[2]!} components={components} headingLevel={2} href={undefined} />
          </div>
          <IncidentUpdates updates={incidents[2]!.updates} components={components} postmortem={incidents[2]!.postmortem} />
        </article>
      ) : null}
      {page === "history" ? (
        <div className="grid gap-10">
          <IncidentHistory incidents={incidents} components={components} minMonth={monthKey(-6)} headingLevel={2} />
          <section aria-labelledby="up-h" className="grid gap-3">
            <h2 id="up-h" className="font-display text-heading-4">{es ? "Disponibilidad de la API" : "API uptime"}</h2>
            <div className="grid gap-6 sm:grid-cols-3">
              {[-2, -1, 0].map((o) => (
                <UptimeCalendar key={o} days={components.find((c) => c.id === "api")!.uptime!} month={monthKey(o)} />
              ))}
            </div>
          </section>
        </div>
      ) : null}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-caption text-muted-foreground">
        <span className="flex items-center gap-3">
          <a href="#rss" className="inline-flex items-center gap-1 rounded-xs hover:text-foreground focus-ring">
            <Rss strokeWidth={1.75} className="size-3.5" /> RSS
          </a>
          <a href="#atom" className="inline-flex items-center gap-1 rounded-xs hover:text-foreground focus-ring">
            <Rss strokeWidth={1.75} className="size-3.5" /> Atom
          </a>
        </span>
        <span>{es ? "Funciona con Kairos" : "Powered by Kairos"}</span>
      </footer>
    </div>
  );
  return es ? (
    <LocaleProvider locale="es-ES">
      <StatusPageProvider labels={statusPageLabelsEs}>{content}</StatusPageProvider>
    </LocaleProvider>
  ) : (
    content
  );
}

function StatusAdminBlockDemo() {
  const [view, setView] = React.useState<"incidents" | "compose" | "components">("incidents");
  const [editing, setEditing] = React.useState<Incident | undefined>(undefined);
  return (
    <div className="grid w-full max-w-5xl gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-heading-3">Status admin</h2>
        <SegmentedControl aria-label="Section" value={view === "compose" ? "incidents" : view} onValueChange={(v) => setView(v as typeof view)}>
          <SegmentedControlItem value="incidents">Incidents</SegmentedControlItem>
          <SegmentedControlItem value="components">Components</SegmentedControlItem>
        </SegmentedControl>
      </div>
      <div className="overflow-hidden rounded-2xl border border-border bg-background">
        <SystemStatusBanner incidents={incidents} components={items} href="#status" dismissible={false} />
      </div>
      {view === "incidents" ? (
        <section className="grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-label">Recent incidents</p>
            <Button
              size="sm"
              onClick={() => {
                setEditing(undefined);
                setView("compose");
              }}
            >
              New incident
            </Button>
          </div>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
            {incidents.slice(0, 4).map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 px-5">
                <IncidentCard incident={i} variant="compact" components={components} className="min-w-0 flex-1" href={undefined} />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEditing(i);
                    setView("compose");
                  }}
                >
                  {i.status === "resolved" ? "Add update" : "Update"}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {view === "compose" ? (
        <IncidentComposer key={editing?.id ?? "new"} components={items} incident={editing} subscriberCounts={{ email: 1204, webhook: 12, slack: 3 }} onSubmit={() => setView("incidents")} onCancel={() => setView("incidents")} />
      ) : null}
      {view === "components" ? <StatusAdminComponents defaultItems={items} /> : null}
    </div>
  );
}

/** A peek at the glyphs alone, used by the docs foundations if wanted. */
export function StatusGlyphsDemo() {
  return (
    <div className="flex items-center gap-3">
      {(["operational", "degraded", "partial_outage", "major_outage", "maintenance", "unknown"] as const).map((s) => (
        <ComponentStatusGlyph key={s} status={s} label={s} className="size-6" />
      ))}
    </div>
  );
}

export { StatusPageBlockDemo, StatusAdminBlockDemo };

/** Full-page blocks, listed on /docs/blocks. */
export const blocks: Record<string, { Demo: ComponentType; title: string }> = {
  "status-page": { Demo: StatusPageBlockDemo, title: "Public status page" },
  "status-admin": { Demo: StatusAdminBlockDemo, title: "Status admin" },
};

/** The sample data is relative to the moment the module loads, so the server's build-time render never matches the browser: draw these demos after mount. */
function clientOnly(Demo: ComponentType): ComponentType {
  function ClientOnlyDemo() {
    const [mounted, setMounted] = React.useState(false);
    React.useEffect(() => setMounted(true), []);
    return mounted ? <Demo /> : <div aria-hidden="true" className="min-h-40" />;
  }
  return ClientOnlyDemo;
}

const rawDemos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  "status-overall": { Demo: StatusOverallDemo },
  "status-component-list": { Demo: StatusComponentListDemo },
  "uptime-bar": { Demo: UptimeBarDemo },
  "status-legend": { Demo: StatusLegendDemo },
  "incident-card": { Demo: IncidentCardDemo },
  "incident-updates": { Demo: IncidentUpdatesDemo },
  "maintenance-notice": { Demo: MaintenanceNoticeDemo },
  "incident-history": { Demo: IncidentHistoryDemo },
  "status-subscribe": { Demo: StatusSubscribeDemo },
  "status-region-switcher": { Demo: StatusRegionSwitcherDemo },
  "status-response-time": { Demo: StatusResponseTimeDemo },
  "system-status-banner": { Demo: SystemStatusBannerDemo },
  "status-badge": { Demo: StatusBadgeDemo },
  "incident-composer": { Demo: IncidentComposerDemo },
  "status-admin-components": { Demo: StatusAdminComponentsDemo },
  // Blocks: full pages built from the components above.
  "status-page": { Demo: StatusPageBlockDemo },
  "status-admin": { Demo: StatusAdminBlockDemo },
};

export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = Object.fromEntries(
  Object.entries(rawDemos).map(([slug, d]) => [slug, { ...d, Demo: clientOnly(d.Demo) }]),
);

