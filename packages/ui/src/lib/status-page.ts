/**
 * The status page model: one set of types for the public page (overall
 * banner, components, uptime bars, incidents, maintenance, history), the
 * in-app banner and the admin side. Map your provider's data into these
 * shapes once (adapters for Atlassian Statuspage, Better Stack, Instatus
 * and incident.io are at the bottom) and every status component reads it.
 *
 * Pure functions only (the copy's React context lives in
 * components/status-page-provider.tsx), so a status page can be rendered
 * statically when the main app is down.
 */
import { formatList, formatPercent, formatUnit } from "./format.ts";

// ── Types ────────────────────────────────────────────────────────────────

/** The state of one component (service) right now, or the worst state of a day. */
export type ComponentStatus = "operational" | "degraded" | "partial_outage" | "major_outage" | "maintenance" | "unknown";

export const componentStatuses = ["operational", "degraded", "partial_outage", "major_outage", "maintenance", "unknown"] as const satisfies readonly ComponentStatus[];

/** How bad an incident is for the people using the product. */
export type IncidentImpact = "none" | "minor" | "major" | "critical";

export const incidentImpacts = ["none", "minor", "major", "critical"] as const satisfies readonly IncidentImpact[];

/** Where an incident stands. Updates may also be a plain "update" that does not change the stage. */
export type IncidentStatus = "investigating" | "identified" | "monitoring" | "resolved";
export type IncidentStage = IncidentStatus | "update";

export const incidentStages = ["investigating", "identified", "monitoring", "update", "resolved"] as const satisfies readonly IncidentStage[];

export type MaintenanceStatus = "scheduled" | "in_progress" | "completed";

/** A date as an ISO string, epoch milliseconds or a Date. */
export type DateInput = string | number | Date;

export interface AffectedComponent {
  componentId: string;
  /** The state this incident put the component in. */
  status: ComponentStatus;
}

export interface IncidentUpdate {
  id?: string;
  status: IncidentStage;
  /** Markdown. */
  body: string;
  at: DateInput;
  /** Components whose state changed in this update: "API requests → Partial outage". */
  affected?: readonly AffectedComponent[];
}

export interface Incident {
  id: string;
  title: string;
  impact: IncidentImpact;
  status: IncidentStatus;
  affected: readonly AffectedComponent[];
  /** Any order; components sort newest first. */
  updates: readonly IncidentUpdate[];
  startedAt: DateInput;
  resolvedAt?: DateInput | null;
  /** Link to the incident page. */
  href?: string;
  /** Markdown, shown pinned above the updates once published. */
  postmortem?: string | null;
}

export interface Maintenance {
  id: string;
  title: string;
  /** Markdown. */
  body?: string;
  scheduledFor: DateInput;
  scheduledUntil: DateInput;
  status: MaintenanceStatus;
  affected: readonly AffectedComponent[];
  href?: string;
}

export interface DailyUptime {
  /** The day, "2026-12-14". Read as a calendar day, not an instant. */
  date: string;
  /** 0 to 1, or null when there is no data for the day. */
  uptimeRatio: number | null;
  /** The worst state the component reached that day. */
  worstStatus: ComponentStatus;
  /** Total minutes not operational. */
  downtimeMinutes?: number;
  /** Minutes per state, for "Partial outage 23 min · Major outage 4 min". */
  breakdown?: Partial<Record<ComponentStatus, number>>;
  incidentIds?: readonly string[];
}

export interface StatusComponent {
  id: string;
  name: string;
  /** Shown behind a "?" next to the name. */
  description?: string;
  status: ComponentStatus;
  /** Oldest day first. */
  uptime?: readonly DailyUptime[];
  /** Hide the uptime bar and percentage for this component. Default true. */
  showUptime?: boolean;
  /** Run by someone else (a payment provider, a cloud region). */
  thirdParty?: boolean;
  /** Admin only: a status set by hand wins over monitors. */
  manual?: boolean;
}

export interface StatusComponentGroup {
  id: string;
  name: string;
  description?: string;
  components: readonly StatusComponent[];
}

/** A list may mix groups and loose components (GitHub shows a flat list). */
export type StatusListItem = StatusComponentGroup | StatusComponent;

export function isStatusGroup(item: StatusListItem): item is StatusComponentGroup {
  return Array.isArray((item as StatusComponentGroup).components);
}

/** Every component in a list, groups flattened. */
export function flattenComponents(items: readonly StatusListItem[]): StatusComponent[] {
  return items.flatMap((item) => (isStatusGroup(item) ? [...item.components] : [item]));
}

// ── Severity and precedence ──────────────────────────────────────────────

/** Higher is worse. Unknown sits just above operational: it is a question, not an outage. */
export const statusSeverity: Record<ComponentStatus, number> = {
  operational: 0,
  unknown: 1,
  maintenance: 2,
  degraded: 3,
  partial_outage: 4,
  major_outage: 5,
};

/** The worst of several states. An empty list is operational. */
export function worstStatus(statuses: Iterable<ComponentStatus>): ComponentStatus {
  let worst: ComponentStatus = "operational";
  let any = false;
  let allUnknown = true;
  for (const s of statuses) {
    any = true;
    if (s !== "unknown") allUnknown = false;
    if (statusSeverity[s] > statusSeverity[worst]) worst = s;
  }
  // Unknown only wins when nothing is known.
  if (worst === "unknown" && any && !allUnknown) return "operational";
  return worst;
}

/** What an incident's impact means for the page: minor → degraded, major → partial outage, critical → major outage. */
export function impactToStatus(impact: IncidentImpact): ComponentStatus {
  return impact === "critical" ? "major_outage" : impact === "major" ? "partial_outage" : impact === "minor" ? "degraded" : "operational";
}

/** The impact a set of component states amounts to. */
export function statusToImpact(status: ComponentStatus): IncidentImpact {
  return status === "major_outage" ? "critical" : status === "partial_outage" ? "major" : status === "degraded" ? "minor" : "none";
}

export function isActiveIncident(incident: Pick<Incident, "status">): boolean {
  return incident.status !== "resolved";
}

/** `now: null` (the time is not known yet, as in a server render) goes by the declared status alone. */
export function isActiveMaintenance(m: Pick<Maintenance, "status" | "scheduledFor" | "scheduledUntil">, now: number | null = Date.now()): boolean {
  if (m.status === "in_progress") return true;
  if (m.status === "completed" || now === null) return false;
  return toMs(m.scheduledFor) <= now && now < toMs(m.scheduledUntil);
}

export interface OverallStatusInput {
  components?: readonly StatusListItem[];
  incidents?: readonly Incident[];
  maintenances?: readonly Maintenance[];
  /** Default: the clock. `null` when it is not known yet (a server render): maintenance then goes by its declared status. */
  now?: number | null;
}

/**
 * The single state the page leads with. Precedence: an open incident's
 * impact outranks component states (it is what people came to read about);
 * maintenance shows only when nothing is broken.
 */
export function overallStatus({ components = [], incidents = [], maintenances = [], now = Date.now() }: OverallStatusInput): ComponentStatus {
  const flat = flattenComponents(components);
  const broken = worstStatus(flat.map((c) => c.status).filter((s) => s !== "maintenance"));
  const incidentWorst = worstStatus(incidents.filter(isActiveIncident).map((i) => impactToStatus(i.impact)));
  const worst = worstStatus([broken, incidentWorst]);
  if (statusSeverity[worst] >= statusSeverity.degraded) return worst;
  const inMaintenance = flat.some((c) => c.status === "maintenance") || maintenances.some((m) => isActiveMaintenance(m, now));
  if (inMaintenance) return "maintenance";
  if (flat.length && flat.every((c) => c.status === "unknown")) return "unknown";
  return "operational";
}

/** Map a state to a semantic tone. Operational is neutral: colour is spent only when something is wrong. */
export type StatusTone = "neutral" | "warning" | "danger" | "info" | "muted";

export function componentStatusTone(status: ComponentStatus): StatusTone {
  switch (status) {
    case "degraded":
      return "warning";
    case "partial_outage":
    case "major_outage":
      return "danger";
    case "maintenance":
      return "info";
    case "unknown":
      return "muted";
    default:
      return "neutral";
  }
}

// ── Uptime ───────────────────────────────────────────────────────────────

/** Average uptime over the days that have data, or null when none do. */
export function uptimeRatio(days: readonly DailyUptime[]): number | null {
  const known = days.filter((d) => d.uptimeRatio != null);
  if (!known.length) return null;
  return known.reduce((sum, d) => sum + (d.uptimeRatio as number), 0) / known.length;
}

/**
 * Truncate a ratio to `precision` decimals of a percent, never up: 0.99996
 * at two decimals is 99.99%, not 100%. Honest rounding for uptime.
 */
export function floorRatio(ratio: number, precision = 2): number {
  const factor = 10 ** (precision + 2);
  // A small epsilon so 0.98155 (stored as 0.98154999…) does not lose a digit.
  return Math.floor(ratio * factor + 1e-7) / factor;
}

/** "99.94%", "98,155 %" (es). Truncated, never rounded up. */
export function formatUptime(ratio: number, locale = "en", precision = 2): string {
  return formatPercent(floorRatio(ratio, precision), locale, { minimumFractionDigits: precision, maximumFractionDigits: precision });
}

/** Days that had any trouble (worst state above operational and not unknown). */
export function daysWithIncidents(days: readonly DailyUptime[]): DailyUptime[] {
  return days.filter((d) => d.uptimeRatio != null && statusSeverity[d.worstStatus] >= statusSeverity.maintenance);
}

/** Group uptime: the mean of its components' ratios. */
export function groupUptime(components: readonly StatusComponent[]): number | null {
  const ratios = components.filter((c) => c.showUptime !== false && c.uptime?.length).map((c) => uptimeRatio(c.uptime!)).filter((r): r is number => r != null);
  if (!ratios.length) return null;
  return ratios.reduce((a, b) => a + b, 0) / ratios.length;
}

/** "2026-12-14" in the viewer's calendar → a local Date at midnight. */
export function parseDay(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1);
}

/** A local Date → "2026-12-14". */
export function dayKey(date: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

/**
 * A number of days to show: a whole number from 1 (rounded), or `fallback` for
 * NaN, Infinity, 0 and negatives, so no strip reads "NaN days ago" or "last 0 days".
 */
export function toDayRange(range: unknown, fallback: number): number {
  return typeof range === "number" && Number.isFinite(range) && Math.round(range) >= 1 ? Math.round(range) : fallback;
}

/** Pad or trim a day list to exactly `count` days ending on `end` (default: the last day given, or today). Missing days have no data. */
export function lastDays(days: readonly DailyUptime[], count: number, end?: Date): DailyUptime[] {
  const byDay = new Map(days.map((d) => [d.date, d]));
  const last = end ?? (days.length ? parseDay(days[days.length - 1]!.date) : new Date());
  const out: DailyUptime[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(last.getFullYear(), last.getMonth(), last.getDate() - i);
    const key = dayKey(d);
    out.push(byDay.get(key) ?? { date: key, uptimeRatio: null, worstStatus: "unknown" });
  }
  return out;
}

// ── Time ─────────────────────────────────────────────────────────────────

export function toMs(date: DateInput): number {
  return date instanceof Date ? date.valueOf() : typeof date === "number" ? date : new Date(date).valueOf();
}

/**
 * A span as people say it: "18 h", "2 h 14 min", "3 days, 4 h". Uses
 * Intl.DurationFormat when the engine has it, unit formatting otherwise.
 * Drops seconds past a minute and minutes past a day.
 */
export function formatSpan(ms: number, locale = "en", style: "short" | "narrow" | "long" = "short"): string {
  const totalMinutes = Math.max(0, Math.round(ms / 60_000));
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = days ? 0 : totalMinutes % 60;
  const parts: Record<string, number> = {};
  if (days) parts.days = days;
  if (hours) parts.hours = hours;
  if (minutes || (!days && !hours)) parts.minutes = minutes;
  const DF = (Intl as unknown as { DurationFormat?: new (l: string, o: object) => { format(d: object): string } }).DurationFormat;
  if (DF) {
    try {
      return new DF(locale, { style }).format(parts);
    } catch {
      // fall through
    }
  }
  const unitNames: Record<string, string> = { days: "day", hours: "hour", minutes: "minute" };
  return formatList(
    Object.entries(parts).map(([k, v]) => formatUnit(v, unitNames[k]!, locale, { display: style === "long" ? "long" : style === "narrow" ? "narrow" : "short", maximumFractionDigits: 0 })),
    locale,
    { type: "unit", style: style === "long" ? "long" : "narrow" },
  );
}

/** "14:02 UTC" style text for a title attribute: the same instant in UTC. */
export function formatUtc(date: DateInput, locale = "en"): string {
  return `${new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(toMs(date))} UTC`;
}

// ── Copy ─────────────────────────────────────────────────────────────────

/**
 * Every word the status components print. Pass a partial set to
 * StatusPageProvider to translate or rename (Muvo's page is in Spanish:
 * see `statusPageLabelsEs`). Functions receive already-formatted values.
 */
export interface StatusPageLabels {
  status: Record<ComponentStatus, string>;
  /** The sentence the overall banner leads with. */
  overall: Record<ComponentStatus, string>;
  impact: Record<IncidentImpact, string>;
  stage: Record<IncidentStage, string>;
  maintenance: Record<MaintenanceStatus, string>;
  noData: string;
  noDowntime: string;
  today: string;
  daysAgo: (days: number) => string;
  uptime: string;
  uptimeOver: (percent: string, days: number) => string;
  /** Accessible name of a strip of day bars. */
  uptimeStrip: (name: string | undefined, days: number) => string;
  daysWithIncidents: (count: number) => string;
  lastUpdated: string;
  ongoingFor: (span: string) => string;
  resolvedAfter: (span: string) => string;
  startsIn: string;
  elapsed: (span: string) => string;
  duration: (span: string) => string;
  affects: string;
  components: (count: number) => string;
  viewIncident: string;
  viewStatus: string;
  addToCalendar: string;
  relatedIncidents: string;
  showDays: (days: number) => string;
  noIncidents: string;
  noIncidentsMonth: string;
  postmortem: string;
  latestUpdate: string;
  allComponents: string;
  allImpacts: string;
  showAll: (count: number) => string;
  previousMonth: string;
  nextMonth: string;
  about: (name: string) => string;
  thirdParty: string;
  /** The quiet in-app badge when all is well. */
  badgeOperational: string;
  /** StatusLegend's accessible name. */
  legend: string;
  /** StatusOverall's refresh button. */
  refresh: string;
  /** StatusOverall, when onRefresh rejects: what is on screen is the last status that loaded. */
  refreshFailed: string;
  /** SystemStatusBanner's region name. */
  systemStatus: string;
}

export const defaultStatusPageLabels: StatusPageLabels = {
  status: {
    operational: "Operational",
    degraded: "Degraded performance",
    partial_outage: "Partial outage",
    major_outage: "Major outage",
    maintenance: "Under maintenance",
    unknown: "No data",
  },
  overall: {
    operational: "All systems operational",
    degraded: "Degraded performance",
    partial_outage: "Partial outage",
    major_outage: "Major outage",
    maintenance: "Under maintenance",
    unknown: "Status unknown",
  },
  impact: { none: "No impact", minor: "Minor", major: "Major", critical: "Critical" },
  stage: { investigating: "Investigating", identified: "Identified", monitoring: "Monitoring", update: "Update", resolved: "Resolved" },
  maintenance: { scheduled: "Scheduled", in_progress: "In progress", completed: "Completed" },
  noData: "No data for this day",
  noDowntime: "No downtime recorded",
  today: "Today",
  daysAgo: (d) => `${d} days ago`,
  uptime: "uptime",
  uptimeOver: (p, d) => `${p} uptime over ${d} days`,
  uptimeStrip: (name, d) => `${name ? `${name} uptime` : "Uptime"}, last ${d} days`,
  daysWithIncidents: (n) => (n === 0 ? "no days with incidents" : n === 1 ? "1 day with incidents" : `${n} days with incidents`),
  lastUpdated: "Last updated",
  ongoingFor: (s) => `Ongoing for ${s}`,
  resolvedAfter: (s) => `Resolved after ${s}`,
  startsIn: "Starts",
  elapsed: (s) => `${s} elapsed`,
  duration: (s) => `${s} window`,
  affects: "Affects",
  components: (n) => (n === 1 ? "1 component" : `${n} components`),
  viewIncident: "View incident",
  viewStatus: "View status",
  addToCalendar: "Add to calendar",
  relatedIncidents: "Related",
  showDays: (d) => `Show ${d} days`,
  noIncidents: "No incidents reported.",
  noIncidentsMonth: "No incidents reported this month.",
  postmortem: "Postmortem",
  latestUpdate: "Latest update",
  allComponents: "All components",
  allImpacts: "All impacts",
  showAll: (n) => `Show all ${n}`,
  previousMonth: "Previous month",
  nextMonth: "Next month",
  about: (name) => `About ${name}`,
  thirdParty: "Third party",
  badgeOperational: "All systems normal",
  legend: "Legend",
  refresh: "Refresh",
  refreshFailed: "Couldn't refresh. Showing the last status that loaded.",
  systemStatus: "System status",
};

/** Spanish copy, as status.muvo.es reads. */
export const statusPageLabelsEs: StatusPageLabels = {
  status: {
    operational: "Operacional",
    degraded: "Rendimiento degradado",
    partial_outage: "Caída parcial",
    major_outage: "Caída total",
    maintenance: "En mantenimiento",
    unknown: "Sin datos",
  },
  overall: {
    operational: "Todos los servicios están en línea",
    degraded: "Rendimiento degradado",
    partial_outage: "Caída parcial",
    major_outage: "Caída total",
    maintenance: "En mantenimiento",
    unknown: "Estado desconocido",
  },
  impact: { none: "Sin impacto", minor: "Leve", major: "Grave", critical: "Crítico" },
  stage: { investigating: "Investigando", identified: "Identificado", monitoring: "En observación", update: "Actualización", resolved: "Resuelto" },
  maintenance: { scheduled: "Programado", in_progress: "En curso", completed: "Completado" },
  noData: "Sin datos para este día",
  noDowntime: "Sin caídas registradas",
  today: "Hoy",
  daysAgo: (d) => `hace ${d} días`,
  uptime: "disponible",
  uptimeOver: (p, d) => `${p} disponible en ${d} días`,
  uptimeStrip: (name, d) => `Disponibilidad${name ? ` de ${name}` : ""}, últimos ${d} días`,
  daysWithIncidents: (n) => (n === 0 ? "ningún día con incidentes" : n === 1 ? "1 día con incidentes" : `${n} días con incidentes`),
  lastUpdated: "Última actualización",
  ongoingFor: (s) => `En curso desde hace ${s}`,
  resolvedAfter: (s) => `Resuelto en ${s}`,
  startsIn: "Empieza",
  elapsed: (s) => `${s} transcurridos`,
  duration: (s) => `ventana de ${s}`,
  affects: "Afecta a",
  components: (n) => (n === 1 ? "1 componente" : `${n} componentes`),
  viewIncident: "Ver incidente",
  viewStatus: "Ver estado",
  addToCalendar: "Añadir al calendario",
  relatedIncidents: "Relacionados",
  showDays: (d) => `Mostrar ${d} días`,
  noIncidents: "No se han registrado incidentes.",
  noIncidentsMonth: "No se han registrado incidentes este mes.",
  postmortem: "Análisis posterior",
  latestUpdate: "Última actualización",
  allComponents: "Todos los componentes",
  allImpacts: "Todos los impactos",
  showAll: (n) => `Mostrar los ${n}`,
  previousMonth: "Mes anterior",
  nextMonth: "Mes siguiente",
  about: (name) => `Sobre ${name}`,
  thirdParty: "Externo",
  badgeOperational: "Todo funciona con normalidad",
  legend: "Leyenda",
  refresh: "Actualizar",
  refreshFailed: "No se pudo actualizar. Se muestra el último estado cargado.",
  systemStatus: "Estado del sistema",
};

export type StatusPageLabelsInput = Partial<Omit<StatusPageLabels, "status" | "overall" | "impact" | "stage" | "maintenance">> & {
  status?: Partial<StatusPageLabels["status"]>;
  overall?: Partial<StatusPageLabels["overall"]>;
  impact?: Partial<StatusPageLabels["impact"]>;
  stage?: Partial<StatusPageLabels["stage"]>;
  maintenance?: Partial<StatusPageLabels["maintenance"]>;
};

export function mergeStatusLabels(base: StatusPageLabels, input?: StatusPageLabelsInput): StatusPageLabels {
  if (!input) return base;
  return {
    ...base,
    ...input,
    status: { ...base.status, ...input.status },
    overall: { ...base.overall, ...input.overall },
    impact: { ...base.impact, ...input.impact },
    stage: { ...base.stage, ...input.stage },
    maintenance: { ...base.maintenance, ...input.maintenance },
  } as StatusPageLabels;
}

// ── Calendar (.ics) ──────────────────────────────────────────────────────

function icsDate(date: DateInput): string {
  return new Date(toMs(date)).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Escape text for an iCalendar TEXT value and fold lines at 75 octets. */
function icsText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

function fold(line: string): string {
  const out: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    out.push(rest.slice(0, 74));
    rest = ` ${rest.slice(74)}`;
  }
  out.push(rest);
  return out.join("\r\n");
}

export interface IcsOptions {
  /** PRODID value. Default "-//Kairos//Status page//EN". */
  productId?: string;
  /** Link back to the maintenance page. */
  url?: string;
  /** Lines added to the description, e.g. the affected component names. */
  extraDescription?: string;
  /** Used for DTSTAMP. Default now. */
  now?: DateInput;
  /** Domain for the UID. Default "status.local". */
  domain?: string;
}

/** An RFC 5545 calendar file for one maintenance window, in UTC. */
export function maintenanceToIcs(m: Pick<Maintenance, "id" | "title" | "body" | "scheduledFor" | "scheduledUntil" | "href">, options: IcsOptions = {}): string {
  const { productId = "-//Kairos//Status page//EN", url = m.href, extraDescription, now = Date.now(), domain = "status.local" } = options;
  const description = [m.body, extraDescription, url].filter(Boolean).join("\n\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:${productId}`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${m.id}@${domain}`,
    `DTSTAMP:${icsDate(now)}`,
    `DTSTART:${icsDate(m.scheduledFor)}`,
    `DTEND:${icsDate(m.scheduledUntil)}`,
    `SUMMARY:${icsText(m.title)}`,
    description ? `DESCRIPTION:${icsText(description)}` : null,
    url ? `URL:${url}` : null,
    "TRANSP:TRANSPARENT",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter((l): l is string => l != null);
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** A data: URL for an <a download> "Add to calendar" link. */
export function icsDataUrl(ics: string): string {
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
}

// ── Adapters ─────────────────────────────────────────────────────────────
//
// Status words differ per provider. The status mappers below are exact; the
// summary adapters map the fields Kairos needs from each provider's public
// JSON and ignore the rest. Check them against the API version you call.

/** Atlassian Statuspage: operational, degraded_performance, partial_outage, major_outage, under_maintenance. */
export function fromStatuspageStatus(status: string): ComponentStatus {
  switch (status) {
    case "operational":
      return "operational";
    case "degraded_performance":
      return "degraded";
    case "partial_outage":
      return "partial_outage";
    case "major_outage":
      return "major_outage";
    case "under_maintenance":
      return "maintenance";
    default:
      return "unknown";
  }
}

/** Better Stack: operational, degraded, downtime, maintenance (resource status), plus "not_monitored". */
export function fromBetterStackStatus(status: string): ComponentStatus {
  switch (status) {
    case "operational":
    case "up":
      return "operational";
    case "degraded":
      return "degraded";
    case "downtime":
    case "down":
      return "major_outage";
    case "maintenance":
      return "maintenance";
    default:
      return "unknown";
  }
}

/** Instatus: OPERATIONAL, DEGRADEDPERFORMANCE, PARTIALOUTAGE, MAJOROUTAGE, UNDERMAINTENANCE. */
export function fromInstatusStatus(status: string): ComponentStatus {
  switch (status.toUpperCase()) {
    case "OPERATIONAL":
      return "operational";
    case "DEGRADEDPERFORMANCE":
      return "degraded";
    case "PARTIALOUTAGE":
      return "partial_outage";
    case "MAJOROUTAGE":
      return "major_outage";
    case "UNDERMAINTENANCE":
      return "maintenance";
    default:
      return "unknown";
  }
}

/** incident.io: operational, degraded_performance, partial_outage, full_outage, under_maintenance. */
export function fromIncidentIoStatus(status: string): ComponentStatus {
  if (status === "full_outage") return "major_outage";
  return fromStatuspageStatus(status);
}

function stageOf(status: string): IncidentStage {
  const s = status.toLowerCase();
  if (s === "investigating" || s === "identified" || s === "monitoring" || s === "resolved") return s;
  if (s === "postmortem" || s === "completed") return "resolved";
  return "update";
}

function impactOf(impact: string | null | undefined): IncidentImpact {
  const s = (impact ?? "none").toLowerCase();
  if (s === "minor" || s === "major" || s === "critical") return s;
  if (s === "maintenance") return "none";
  return "none";
}

interface StatuspageComponentJson {
  id: string;
  name: string;
  status: string;
  description?: string | null;
  group?: boolean;
  group_id?: string | null;
  components?: string[];
  position?: number;
  only_show_if_degraded?: boolean;
}
interface StatuspageIncidentJson {
  id: string;
  name: string;
  status: string;
  impact?: string | null;
  created_at: string;
  started_at?: string;
  resolved_at?: string | null;
  shortlink?: string;
  scheduled_for?: string | null;
  scheduled_until?: string | null;
  components?: StatuspageComponentJson[];
  incident_updates?: { id?: string; status: string; body: string; created_at: string; display_at?: string; affected_components?: { code: string; new_status: string }[] | null }[];
}
export interface StatuspageSummaryJson {
  page?: { updated_at?: string };
  components?: StatuspageComponentJson[];
  incidents?: StatuspageIncidentJson[];
  scheduled_maintenances?: StatuspageIncidentJson[];
}

export interface StatusPageData {
  items: StatusListItem[];
  incidents: Incident[];
  maintenances: Maintenance[];
  updatedAt?: string;
}

/** Atlassian Statuspage /api/v2/summary.json (also /incidents.json) → the Kairos model. */
export function fromStatuspage(json: StatuspageSummaryJson): StatusPageData {
  const all = json.components ?? [];
  const toComponent = (c: StatuspageComponentJson): StatusComponent => ({
    id: c.id,
    name: c.name,
    description: c.description ?? undefined,
    status: fromStatuspageStatus(c.status),
  });
  const items: StatusListItem[] = [];
  for (const c of all) {
    if (c.group) {
      items.push({ id: c.id, name: c.name, description: c.description ?? undefined, components: all.filter((x) => x.group_id === c.id).map(toComponent) });
    } else if (!c.group_id) {
      items.push(toComponent(c));
    }
  }
  const affectedOf = (i: StatuspageIncidentJson): AffectedComponent[] =>
    (i.components ?? []).map((c) => ({ componentId: c.id, status: fromStatuspageStatus(c.status) }));
  const updatesOf = (i: StatuspageIncidentJson): IncidentUpdate[] =>
    (i.incident_updates ?? []).map((u) => ({
      id: u.id,
      status: stageOf(u.status),
      body: u.body,
      at: u.display_at ?? u.created_at,
      affected: u.affected_components?.map((a) => ({ componentId: a.code, status: fromStatuspageStatus(a.new_status) })),
    }));
  const incidents: Incident[] = (json.incidents ?? []).map((i) => {
    const stage = stageOf(i.status);
    return {
      id: i.id,
      title: i.name,
      impact: impactOf(i.impact),
      status: stage === "update" ? "investigating" : stage,
      affected: affectedOf(i),
      updates: updatesOf(i),
      startedAt: i.started_at ?? i.created_at,
      resolvedAt: i.resolved_at ?? null,
      href: i.shortlink,
    };
  });
  const maintenances: Maintenance[] = (json.scheduled_maintenances ?? []).map((m) => ({
    id: m.id,
    title: m.name,
    body: m.incident_updates?.[0]?.body,
    scheduledFor: m.scheduled_for ?? m.created_at,
    scheduledUntil: m.scheduled_until ?? m.created_at,
    status: m.status === "in_progress" || m.status === "verifying" ? "in_progress" : m.status === "completed" ? "completed" : "scheduled",
    affected: affectedOf(m),
    href: m.shortlink,
  }));
  return { items, incidents, maintenances, updatedAt: json.page?.updated_at };
}

/** One Better Stack status page resource (GET /api/v2/status-pages/:id/resources, attributes). */
export interface BetterStackResourceJson {
  id: string;
  attributes: {
    public_name: string;
    explanation?: string | null;
    status?: string;
    availability?: number;
    status_history?: { day: string; status: string; downtime_duration?: number }[];
    widget_type?: string;
  };
}

/** Better Stack resources → components with their daily history. Group them yourself by section. */
export function fromBetterStackResources(resources: readonly BetterStackResourceJson[]): StatusComponent[] {
  return resources.map((r) => ({
    id: r.id,
    name: r.attributes.public_name,
    description: r.attributes.explanation ?? undefined,
    status: fromBetterStackStatus(r.attributes.status ?? "unknown"),
    uptime: r.attributes.status_history?.map((d) => {
      const worst = fromBetterStackStatus(d.status);
      const downtime = Math.round((d.downtime_duration ?? 0) / 60);
      return {
        date: d.day,
        uptimeRatio: worst === "unknown" ? null : Math.max(0, 1 - downtime / 1440),
        worstStatus: worst,
        downtimeMinutes: downtime,
        breakdown: downtime && worst !== "operational" ? { [worst]: downtime } : undefined,
      };
    }),
  }));
}

/** Instatus /summary.json-style components → components. */
export function fromInstatusComponents(components: readonly { id: string; name: string; status: string; description?: string; children?: { id: string; name: string; status: string; description?: string }[] }[]): StatusListItem[] {
  return components.map((c) =>
    c.children?.length
      ? { id: c.id, name: c.name, description: c.description, components: c.children.map((x) => ({ id: x.id, name: x.name, description: x.description, status: fromInstatusStatus(x.status) })) }
      : { id: c.id, name: c.name, description: c.description, status: fromInstatusStatus(c.status) },
  );
}

/** "23 min", "2 h 14 min". */
export function formatMinutes(minutes: number, locale = "en"): string {
  return minutes < 60 ? formatUnit(minutes, "minute", locale, { maximumFractionDigits: 0 }) : formatSpan(minutes * 60_000, locale);
}
