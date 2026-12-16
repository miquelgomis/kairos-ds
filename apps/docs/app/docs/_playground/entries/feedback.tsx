"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
  Avatar,
  AvatarFallback,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Confetti,
  ConfettiButton,
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
  Field,
  FieldDescription,
  FieldLabel,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  IncidentCard,
  IncidentComposer,
  IncidentHistory,
  IncidentUpdates,
  Input,
  Kbd,
  KbdGroup,
  KeyboardShortcuts,
  LiveRegion,
  LoadingBar,
  LoadingOverlay,
  MaintenanceNotice,
  NotificationCenter,
  OfflineIndicator,
  PageSkeleton,
  Popconfirm,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Result,
  ResultActions,
  ResultContent,
  ResultDescription,
  ResultIcon,
  ResultTitle,
  SecretCode,
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Skeleton,
  SkeletonArticle,
  SkeletonCard,
  SkeletonComments,
  SkeletonForm,
  SkeletonList,
  SkeletonMediaCard,
  SkeletonMessage,
  SkeletonStat,
  SkeletonTable,
  SkeletonText,
  StatusAdminComponents,
  StatusBadge,
  StatusComponentList,
  StatusLegend,
  StatusOverall,
  StatusRegionSwitcher,
  StatusSubscribe,
  Switch,
  SystemStatusBanner,
  Textarea,
  Tour,
  UptimeBar,
  flattenComponents,
  toast,
  type ComponentStatus,
  type DailyUptime,
  type Incident,
  type Maintenance,
  type NotificationEntry,
  type StatusListItem,
  type StatusRegion,
} from "@kairos-ds/ui";
import { StatusResponseTime, type ResponseTimePoint } from "@kairos-ds/ui/charts";
import {
  Bot,
  CreditCard,
  Download,
  FolderInput,
  Globe,
  Headphones,
  Link2,
  Mail,
  MessageSquare,
  MessageSquareText,
  PartyPopper,
  Pencil,
  Plus,
  RotateCw,
  Rss,
  Server,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  Webhook,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { field, join, pick, text, type Props, type PlaygroundEntry } from "../types";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

/** A select's value as a literal type, or undefined when left out. */
const lit = <T extends string>(v: unknown) => (typeof v === "string" && v ? (v as T) : undefined);
/** A number field's value, or the fallback. */
const num = (v: unknown, fallback: number) => (typeof v === "number" ? v : fallback);
/** The attributes without the named playground-only ones (`name="…"`, `name={…}` or a bare `name`). */
const strip = (attrs: string, ...names: string[]) =>
  names
    .reduce((a, n) => a.replace(new RegExp(`(^|\\s)${n}(=("[^"]*"|\\{[^}]*\\}))?(?=\\s|$)`, "g"), ""), attrs)
    .trim();
/**
 * The attributes plus the named ones the panel left at a default of its own (an override): the code panel only writes
 * what differs from the panel's default, so these would go missing although the stage passes them.
 */
const keep = (attrs: string, v: Record<string, unknown>, ...names: string[]) =>
  [
    ...names
      .filter((n) => v[n] !== "" && v[n] !== undefined && v[n] !== false && !new RegExp(`(^|\\s)${n}(=|\\s|$)`).test(attrs))
      .map((n) => (v[n] === true ? n : `${n}=${JSON.stringify(v[n])}`)),
    attrs,
  ]
    .filter(Boolean)
    .join(" ");
/** `Name a b` from parts, dropping the empty ones. */
const tag = (name: string, ...parts: string[]) => join(name, parts.filter(Boolean).join(" "));
const frame = "relative overflow-hidden rounded-2xl border border-border bg-background";

/* -------------------------------------------------------------------------- */
/* Status fixtures: fixed dates, so every render draws the same bars          */
/* -------------------------------------------------------------------------- */

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
/** "Now" for the status samples: 16 December 2026, 10:00 UTC. */
const NOW = Date.UTC(2026, 11, 16, 10, 0);
const dayKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Deterministic noise. */
function noise(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

type Trouble = { ago: number; status: ComponentStatus; minutes: number; incident?: string };

function history(seed: number, troubles: Trouble[] = [], noDataBefore = 0, days = 120): DailyUptime[] {
  const rand = noise(seed);
  const out: DailyUptime[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = dayKey(NOW - i * DAY);
    if (noDataBefore && i >= noDataBefore) {
      out.push({ date, uptimeRatio: null, worstStatus: "unknown" });
      continue;
    }
    const t = troubles.find((x) => x.ago === i);
    const blip = !t && rand() > 0.985 ? Math.ceil(rand() * 4) : 0;
    if (t) {
      out.push({ date, uptimeRatio: 1 - t.minutes / 1440, worstStatus: t.status, downtimeMinutes: t.minutes, breakdown: { [t.status]: t.minutes }, incidentIds: t.incident ? [t.incident] : [] });
    } else {
      out.push({ date, uptimeRatio: 1 - blip / 1440, worstStatus: blip ? "degraded" : "operational", downtimeMinutes: blip, breakdown: blip ? { degraded: blip } : undefined });
    }
  }
  return out;
}

const items: StatusListItem[] = [
  {
    id: "platform",
    name: "Platform",
    components: [
      { id: "web", name: "Website", description: "The public site and the booking pages.", status: "operational", uptime: history(11, [{ ago: 12, status: "major_outage", minutes: 47, incident: "inc-payments" }]) },
      { id: "api", name: "API", description: "REST and webhooks for partners.", status: "degraded", uptime: history(12, [{ ago: 0, status: "degraded", minutes: 190, incident: "inc-api" }, { ago: 33, status: "partial_outage", minutes: 27, incident: "inc-old-api" }]) },
      { id: "dashboard", name: "Dashboard", status: "operational", uptime: history(13) },
    ],
  },
  {
    id: "guides",
    name: "AI audio guides",
    components: [
      { id: "generation", name: "Guide generation", status: "operational", uptime: history(21, [], 70) },
      { id: "voice", name: "Voice synthesis", description: "Text to speech in 14 languages.", status: "operational", uptime: history(22, [{ ago: 5, status: "partial_outage", minutes: 134, incident: "inc-voice" }]) },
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
];

const components = flattenComponents(items);
const apiUptime = components.find((c) => c.id === "api")?.uptime ?? [];

const incidents: Incident[] = [
  {
    id: "inc-api",
    title: "Slow API responses in Europe",
    impact: "minor",
    status: "monitoring",
    href: "#incident-inc-api",
    affected: [{ componentId: "api", status: "degraded" }],
    startedAt: NOW - 3 * HOUR - 10 * MIN,
    updates: [
      { status: "investigating", at: NOW - 3 * HOUR - 10 * MIN, body: "Requests to the API from Europe take **2 to 4 seconds** instead of 200 ms. We are looking into it.", affected: [{ componentId: "api", status: "degraded" }] },
      { status: "identified", at: NOW - 2 * HOUR, body: "A database replica in Frankfurt fell behind after a disk filled up. We are moving reads to the other replicas." },
      { status: "monitoring", at: NOW - 40 * MIN, body: "Reads are back on healthy replicas and response times are normal again. We are watching it for the next hour." },
    ],
  },
  {
    id: "inc-email",
    title: "Booking confirmations delayed",
    impact: "minor",
    status: "resolved",
    href: "#incident-inc-email",
    affected: [{ componentId: "email", status: "degraded" }],
    startedAt: NOW - 2 * DAY - 5 * HOUR,
    resolvedAt: NOW - 2 * DAY - 4 * HOUR - 22 * MIN,
    updates: [
      { status: "investigating", at: NOW - 2 * DAY - 5 * HOUR, body: "Confirmation emails are arriving up to 20 minutes late." },
      { status: "resolved", at: NOW - 2 * DAY - 4 * HOUR - 22 * MIN, body: "Our email provider cleared its queue. All delayed emails have been delivered.", affected: [{ componentId: "email", status: "operational" }] },
    ],
  },
  {
    id: "inc-voice",
    title: "Voice synthesis failing for Japanese and Korean",
    impact: "major",
    status: "resolved",
    href: "#incident-inc-voice",
    affected: [{ componentId: "voice", status: "partial_outage" }],
    startedAt: NOW - 5 * DAY - 9 * HOUR,
    resolvedAt: NOW - 5 * DAY - 6 * HOUR - 46 * MIN,
    postmortem:
      "**What happened.** A voice model update shipped without the Japanese and Korean voices. Guides in those languages failed to generate audio for 2 hours 14 minutes.\n\n**What we changed.** Releases now run a smoke test per language before they go live.",
    updates: [
      { status: "investigating", at: NOW - 5 * DAY - 9 * HOUR, body: "Audio for guides in Japanese and Korean fails to generate.", affected: [{ componentId: "voice", status: "partial_outage" }] },
      { status: "identified", at: NOW - 5 * DAY - 8 * HOUR, body: "Yesterday's voice model release is missing two voices. Rolling back." },
      { status: "update", at: NOW - 5 * DAY - 7 * HOUR, body: "Rollback is at 60%. Spanish, English and French were never affected." },
      { status: "resolved", at: NOW - 5 * DAY - 6 * HOUR - 46 * MIN, body: "Rollback complete. Every language generates audio again.", affected: [{ componentId: "voice", status: "operational" }] },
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
    startedAt: NOW - 12 * DAY - 3 * HOUR,
    resolvedAt: NOW - 12 * DAY - 3 * HOUR + 47 * MIN,
    updates: [
      { status: "investigating", at: NOW - 12 * DAY - 3 * HOUR, body: "Every card payment fails at checkout. Our payment provider reports an outage." },
      { status: "resolved", at: NOW - 12 * DAY - 3 * HOUR + 47 * MIN, body: "The provider recovered. Failed bookings were held and can be paid now." },
    ],
  },
  {
    id: "inc-old-api",
    title: "API errors during a deploy",
    impact: "major",
    status: "resolved",
    href: "#incident-inc-old-api",
    affected: [{ componentId: "api", status: "partial_outage" }],
    startedAt: NOW - 33 * DAY - 2 * HOUR,
    resolvedAt: NOW - 33 * DAY - 2 * HOUR + 27 * MIN,
    updates: [{ status: "resolved", at: NOW - 33 * DAY - 2 * HOUR + 27 * MIN, body: "A deploy was rolled back after 27 minutes of 5xx errors." }],
  },
];
const incidentById = (id: unknown, fallback: number) => incidents.find((i) => i.id === id) ?? incidents[fallback]!;

const maintenances: Record<"scheduled" | "in_progress" | "completed", Maintenance> = {
  scheduled: {
    id: "mnt-db",
    title: "Database upgrade",
    body: "We are upgrading the main database to a new major version. The API and dashboard may be read-only for up to **10 minutes** during the window.",
    scheduledFor: Date.UTC(2026, 11, 18, 2),
    scheduledUntil: Date.UTC(2026, 11, 18, 4),
    status: "scheduled",
    affected: [
      { componentId: "api", status: "maintenance" },
      { componentId: "dashboard", status: "maintenance" },
    ],
  },
  in_progress: {
    id: "mnt-cdn",
    title: "Moving audio files to a new CDN",
    body: "Audio may take a few seconds longer to start while files move.",
    scheduledFor: NOW - 25 * MIN,
    scheduledUntil: NOW + 95 * MIN,
    status: "in_progress",
    affected: [{ componentId: "generation", status: "maintenance" }],
  },
  completed: {
    id: "mnt-dns",
    title: "DNS provider migration",
    scheduledFor: NOW - 6 * DAY - 3 * HOUR,
    scheduledUntil: NOW - 6 * DAY - 2 * HOUR,
    status: "completed",
    affected: [{ componentId: "web", status: "maintenance" }],
  },
};

function latency(points: number, stepMs: number, seed: number, spikeFrom = -1): ResponseTimePoint[] {
  const rand = noise(seed);
  return Array.from({ length: points }, (_, i) => {
    const spike = spikeFrom >= 0 && i >= spikeFrom && i < spikeFrom + 4 ? 1600 + rand() * 900 : 0;
    const p50 = Math.round(110 + rand() * 40 + spike * 0.6);
    return { at: NOW - (points - 1 - i) * stepMs, p50, p95: Math.round(p50 * 2.6 + rand() * 60 + spike) };
  });
}

const responseData = { "24h": latency(48, 30 * MIN, 7, 41), "7d": latency(56, 3 * HOUR, 8, 54), "30d": latency(30, DAY, 9) };

const groupIcons = {
  platform: <Server strokeWidth={1.75} />,
  guides: <Headphones strokeWidth={1.75} />,
  services: <CreditCard strokeWidth={1.75} />,
};

const regions: StatusRegion[] = [
  { id: "eu", label: "Europe", status: "degraded", icon: <Globe strokeWidth={1.75} /> },
  { id: "us", label: "United States", status: "operational" },
  { id: "jp", label: "Japan", status: "operational" },
  { id: "au", label: "Australia", status: "maintenance" },
  { id: "br", label: "Brazil", status: "operational" },
  { id: "in", label: "India", status: "partial_outage" },
  { id: "za", label: "South Africa", status: "operational" },
  { id: "ca", label: "Canada", status: "operational" },
];

const statusOptions = ["operational", "degraded", "partial_outage", "major_outage", "maintenance", "unknown"] as const;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/* -------------------------------------------------------------------------- */
/* Small stateful stages                                                      */
/* -------------------------------------------------------------------------- */

/** Fires on mount (every change in the panel) and again from the button. */
function ConfettiStage(props: Props) {
  const [shots, setShots] = useState(1);
  return (
    <div className="grid justify-items-center gap-3 text-center">
      <Confetti fire={shots} {...props} />
      <Button startIcon={<PartyPopper />} onClick={() => setShots((n) => n + 1)}>
        Fire again
      </Button>
      <p className="max-w-[30ch] text-caption text-muted-foreground">It fires when the stage loads and whenever a prop changes.</p>
    </div>
  );
}

const shortcutGroups = [
  { title: "General", shortcuts: [{ keys: "mod+k", description: "Open command menu" }, { keys: "shift+?", description: "Show shortcuts" }, { keys: "mod+s", description: "Save" }] },
  { title: "Navigation", shortcuts: [{ keys: "g i", description: "Go to inbox" }, { keys: "g o", description: "Go to orders" }, { keys: "g s", description: "Go to settings" }] },
  { title: "Orders", shortcuts: [{ keys: "j", description: "Next order" }, { keys: "k", description: "Previous order" }, { keys: "e", description: "Mark as fulfilled" }] },
];

function KeyboardShortcutsStage({ title, description, ...props }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <div className="grid justify-items-center gap-2">
      <Button variant="outline" onClick={() => setOpen(true)}>
        Keyboard shortcuts
      </Button>
      <p className="text-caption text-muted-foreground">Or press ? anywhere.</p>
      <KeyboardShortcuts {...props} title={text(title) || undefined} description={text(description) || undefined} open={open} onOpenChange={setOpen} groups={shortcutGroups} />
    </div>
  );
}

const products = ["Linen apron", "Oak board", "Pine candle", "Paper notebook", "Clay mug", "Wool throw"];

function LiveRegionStage(props: Props) {
  const [q, setQ] = useState("");
  const shown = products.filter((x) => x.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="grid gap-3">
      <Input type="search" aria-label="Filter products" placeholder="Filter, e.g. pine" value={q} onChange={(e) => setQ(e.target.value)} />
      <LiveRegion {...props} className="text-caption text-muted-foreground">
        {shown.length === products.length ? `${products.length} products` : `${shown.length} of ${products.length} products`}
      </LiveRegion>
      <ul className="grid gap-1 text-body-sm">
        {shown.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </div>
  );
}

const notificationSamples: NotificationEntry[] = [
  {
    id: "n1",
    title: "Builder wants to run a database migration",
    description: "add_index_sessions_user_id on production",
    time: NOW - 3 * MIN,
    media: (
      <Avatar kind="agent" size="sm">
        <AvatarFallback>BU</AvatarFallback>
      </Avatar>
    ),
  },
  {
    id: "n2",
    title: "Ana Ruiz commented on PR #318",
    description: "“Run it in the maintenance window.”",
    time: NOW - 22 * MIN,
    media: (
      <Avatar size="sm">
        <AvatarFallback>AR</AvatarFallback>
      </Avatar>
    ),
  },
  { id: "n3", title: "Nightly eval finished: 0.91 on retrieval", time: NOW - 5 * HOUR, read: true, media: <Star className="size-4 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" /> },
  { id: "n4", title: "Monthly budget at 86%", time: NOW - 26 * HOUR, read: true },
  { id: "n5", title: "Support agent drafted 4 replies", time: NOW - 2 * DAY, read: true },
];

function NotificationCenterStage({ count, tone, open, footer, ...props }: Props) {
  const [list, setList] = useState(() =>
    notificationSamples
      .slice(0, Math.max(0, Math.min(5, num(count, 4))))
      .map((n, i) => (i === 0 && tone ? { ...n, tone: tone as NotificationEntry["tone"] } : n)),
  );
  return (
    <div className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-card px-4 py-2">
      <span className="min-w-0 truncate text-body-sm font-medium">acme / storefront</span>
      <NotificationCenter
        {...props}
        // Open on the stage as a group, not a second dialog inside the playground's.
        role={open ? "group" : undefined}
        open={open ? true : undefined}
        align="end"
        notifications={list}
        onOpen={(id) => setList((all) => all.map((n) => (n.id === id ? { ...n, read: true } : n)))}
        onMarkAllRead={() => setList((all) => all.map((n) => ({ ...n, read: true })))}
        footer={
          footer ? (
            <Button size="sm" variant="link">
              Open inbox
            </Button>
          ) : undefined
        }
      />
    </div>
  );
}

/** Starts offline and, when `online` is on, reconnects after mount so "Back online" shows. */
function OfflineStage({ online, ...props }: Props) {
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    if (!online) return;
    const t = setTimeout(() => setConnected(true), 50);
    return () => clearTimeout(t);
  }, [online]);
  return (
    <div className={`${frame} grid h-40 place-items-center p-4`}>
      <OfflineIndicator {...props} online={connected} />
    </div>
  );
}

/** Shows the toast as the stage loads (one at a time: the next load dismisses it) and again from the button. */
function ToastStage({ title, description, action, tone, icon, duration, priority }: Props) {
  const label = text(title);
  const [opts] = useState(
    () =>
      ({
        description: text(description) || undefined,
        tone: lit<"neutral" | "success" | "danger" | "ai">(tone),
        icon: icon as ReactNode,
        duration: typeof duration === "number" ? duration : undefined,
        priority: lit<"foreground" | "background">(priority),
        action: action ? { label: "Open", altText: "Open the run from the runs list", onClick: () => {} } : undefined,
      }) satisfies Parameters<typeof toast>[1],
  );
  useEffect(() => toast(label, opts), [label, opts]);
  return (
    <div className="grid justify-items-center gap-2">
      <Button variant="outline" onClick={() => toast(label, opts)}>
        Show toast
      </Button>
      <p className="text-caption text-muted-foreground">Toasts appear at the bottom right of the window.</p>
    </div>
  );
}

function TourStage({ defaultStep, ...props }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`${frame} grid gap-4 p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Input id="pg-tour-search" aria-label="Search orders" placeholder="Search orders" className="max-w-56" />
        <Button id="pg-tour-new" startIcon={<Plus />}>
          New product
        </Button>
      </div>
      <div id="pg-tour-stats" className="grid grid-cols-3 gap-3">
        {["Orders", "Revenue", "Visitors"].map((s) => (
          <div key={s} className="rounded-xl border border-border bg-card p-3 text-body-sm">
            {s}
          </div>
        ))}
      </div>
      <Button variant="outline" className="w-fit" onClick={() => setOpen(true)}>
        Start the tour
      </Button>
      <Tour
        {...props}
        open={open}
        onOpenChange={setOpen}
        defaultStep={Math.max(0, Math.min(3, num(defaultStep, 0)))}
        steps={[
          { title: "Welcome to your shop", content: "Three things to know. It takes twenty seconds." },
          { target: "#pg-tour-new", title: "Add your first product", content: "Photos, price and stock. You can import a CSV later.", side: "bottom", align: "end" },
          { target: "#pg-tour-search", title: "Find any order", content: "Search by number, name or email.", side: "bottom", align: "start" },
          { target: "#pg-tour-stats", title: "Today at a glance", content: "These update as orders come in.", side: "top" },
        ]}
      />
    </div>
  );
}

const KONAMI_CAPS = ["↑", "↑", "↓", "↓", "←", "→", "←", "→", "B", "A"];

const skeletonPatterns = ["profile", "text", "card", "media-card", "list", "table", "message", "form", "comments", "article", "stat"] as const;

function skeletonFor(pattern: string, count: number | undefined): ReactNode {
  switch (pattern) {
    case "text":
      return <SkeletonText lines={count} />;
    case "card":
      return <SkeletonCard />;
    case "media-card":
      return <SkeletonMediaCard />;
    case "list":
      return <SkeletonList rows={count ?? 3} />;
    case "table":
      return <SkeletonTable rows={count ?? 4} />;
    case "message":
      return <SkeletonMessage lines={count} />;
    case "form":
      return <SkeletonForm fields={count ?? 3} />;
    case "comments":
      return <SkeletonComments count={count ?? 3} />;
    case "article":
      return <SkeletonArticle paragraphs={count ?? 1} />;
    case "stat":
      return <SkeletonStat />;
    default:
      return (
        <div className="flex items-center gap-4">
          <Skeleton className="size-10 rounded-full" />
          <div className="grid flex-1 gap-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </div>
      );
  }
}

const skeletonCode: Record<string, (n: string) => string> = {
  profile: () =>
    `<div className="flex items-center gap-4">\n  <Skeleton className="size-10 rounded-full" />\n  <div className="grid flex-1 gap-2">\n    <Skeleton className="h-4 w-3/4" />\n    <Skeleton className="h-4 w-1/2" />\n  </div>\n</div>`,
  text: (n) => `<SkeletonText${n ? ` lines={${n}}` : ""} />`,
  card: () => "<SkeletonCard />",
  "media-card": () => "<SkeletonMediaCard />",
  list: (n) => `<SkeletonList rows={${n || 3}} />`,
  table: (n) => `<SkeletonTable rows={${n || 4}} />`,
  message: (n) => `<SkeletonMessage${n ? ` lines={${n}}` : ""} />`,
  form: (n) => `<SkeletonForm fields={${n || 3}} />`,
  comments: (n) => `<SkeletonComments count={${n || 3}} />`,
  article: (n) => `<SkeletonArticle paragraphs={${n || 1}} />`,
  stat: () => "<SkeletonStat />",
};

const sides = ["top", "right", "bottom", "left"] as const;
const aligns = ["start", "center", "end"] as const;
type Side = (typeof sides)[number];
type Align = (typeof aligns)[number];

/* -------------------------------------------------------------------------- */
/* Entries                                                                    */
/* -------------------------------------------------------------------------- */

/** Playgrounds for the feedback area: overlays, loading, celebration and the status page. */
export const feedback: Record<string, PlaygroundEntry> = {
  // A modal can't open inside the playground's own dialog without blocking the panel: the stage shows the trigger.
  "alert-dialog": {
    render: (p) => (
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" startIcon={<Trash2 />}>
            Delete agent
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent size={lit<"default" | "sm">(p.size)}>
          <AlertDialogHeader>
            {p.media ? (
              <AlertDialogMedia>
                <Bot />
              </AlertDialogMedia>
            ) : null}
            <AlertDialogTitle>{text(p.title)}</AlertDialogTitle>
            <AlertDialogDescription>{text(p.description)}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep agent</AlertDialogCancel>
            <AlertDialogAction variant={lit<"primary" | "destructive" | "outline" | "secondary" | "ghost">(p.variant)}>Delete agent</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    ),
    extra: [
      { name: "title", kind: "text", default: "Delete “Support triage”?", description: "AlertDialogTitle. Press the button to open it." },
      { name: "description", kind: "text", default: "Its 12 scheduled runs are cancelled. Past run logs are kept. This cannot be undone.", description: "AlertDialogDescription." },
      { name: "media", kind: "boolean", default: true, description: "AlertDialogMedia with an icon." },
    ],
    override: {
      size: { description: "AlertDialogContent size." },
      variant: { default: "destructive", description: "AlertDialogAction variant." },
    },
    code: (_attrs, v) =>
      `<AlertDialog>\n  <AlertDialogTrigger asChild><Button variant="outline">Delete agent</Button></AlertDialogTrigger>\n  <${tag("AlertDialogContent", v.size && v.size !== "default" ? `size="${String(v.size)}"` : "")}>\n    <AlertDialogHeader>${v.media ? "\n      <AlertDialogMedia><Bot /></AlertDialogMedia>" : ""}\n      <AlertDialogTitle>${text(v.title)}</AlertDialogTitle>\n      <AlertDialogDescription>${text(v.description)}</AlertDialogDescription>\n    </AlertDialogHeader>\n    <AlertDialogFooter>\n      <AlertDialogCancel>Keep agent</AlertDialogCancel>\n      <${tag("AlertDialogAction", v.variant && v.variant !== "primary" ? `variant="${String(v.variant)}"` : "")}>Delete agent</AlertDialogAction>\n    </AlertDialogFooter>\n  </AlertDialogContent>\n</AlertDialog>`,
  },
  "confetti-button": {
    render: (p) => <ConfettiButton {...pick(p, "children")}>{p.children as ReactNode}</ConfettiButton>,
    extra: [
      { name: "children", kind: "text", default: "Place order", description: "The label." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    nodes: { startIcon: <ShoppingBag />, endIcon: <Sparkles /> },
  },
  confetti: {
    render: (p) => <ConfettiStage {...p} />,
    skip: ["zIndex"],
    code: (attrs) => `<${tag("Confetti", "fire", attrs)} />`,
  },
  // ContextMenu has no open prop: it opens on right-click (or Shift+F10) on the trigger.
  "context-menu": {
    render: (p) => (
      <ContextMenu modal={p.modal as boolean}>
        <ContextMenuTrigger
          tabIndex={0}
          className="grid h-40 w-72 place-content-center rounded-2xl border border-dashed border-border bg-card p-4 text-center text-body-sm text-muted-foreground outline-none focus-ring data-[state=open]:bg-accent"
        >
          Right-click here, or focus it and press Shift+F10.
        </ContextMenuTrigger>
        <ContextMenuContent className="w-56">
          <ContextMenuItem>
            <MessageSquareText strokeWidth={1.75} />
            Open
            <ContextMenuShortcut>↵</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuItem>
            <Pencil strokeWidth={1.75} />
            Rename
            <ContextMenuShortcut>F2</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuCheckboxItem checked>Pinned</ContextMenuCheckboxItem>
          <ContextMenuSub>
            <ContextMenuSubTrigger>
              <FolderInput strokeWidth={1.75} />
              Move to project
            </ContextMenuSubTrigger>
            <ContextMenuSubContent className="w-48">
              <ContextMenuItem>Checkout revamp</ContextMenuItem>
              <ContextMenuItem>Support automation</ContextMenuItem>
            </ContextMenuSubContent>
          </ContextMenuSub>
          <ContextMenuItem>
            <Download strokeWidth={1.75} />
            Export
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuItem variant={lit<"default" | "destructive">(p.variant)}>
            <Trash2 strokeWidth={1.75} />
            Delete
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    ),
    skip: ["inset"],
    override: { variant: { default: "destructive", description: "Variant of the Delete item." } },
    code: (attrs, v) =>
      `<${tag("ContextMenu", strip(attrs, "variant"))}>\n  <ContextMenuTrigger>Right-click here</ContextMenuTrigger>\n  <ContextMenuContent className="w-56">\n    <ContextMenuItem>\n      <MessageSquareText /> Open\n      <ContextMenuShortcut>\n        ↵\n      </ContextMenuShortcut>\n    </ContextMenuItem>\n    <ContextMenuItem>\n      <Pencil /> Rename\n      <ContextMenuShortcut>\n        F2\n      </ContextMenuShortcut>\n    </ContextMenuItem>\n    <ContextMenuCheckboxItem checked>\n      Pinned\n    </ContextMenuCheckboxItem>\n    <ContextMenuSub>…</ContextMenuSub>\n    <ContextMenuSeparator />\n    <${tag("ContextMenuItem", v.variant && v.variant !== "default" ? `variant="${String(v.variant)}"` : "")}>\n      <Trash2 /> Delete\n    </ContextMenuItem>\n  </ContextMenuContent>\n</ContextMenu>`,
  },
  dialog: {
    render: (p) => (
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline">Rename run</Button>
        </DialogTrigger>
        <DialogContent showClose={p.showClose as boolean}>
          <DialogHeader>
            <DialogTitle>{text(p.title)}</DialogTitle>
            {p.description ? <DialogDescription>{text(p.description)}</DialogDescription> : null}
          </DialogHeader>
          <Field>
            <FieldLabel>Name</FieldLabel>
            <Input defaultValue="Refactor auth" />
          </Field>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <DialogClose asChild>
              <Button>Save</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    ),
    extra: [
      { name: "title", kind: "text", default: "Rename run", description: "DialogTitle. Press the button to open it." },
      { name: "description", kind: "text", default: "Names are visible to everyone on the project.", description: "DialogDescription. Empty leaves it out." },
    ],
    skip: ["labels"],
    code: (attrs, v) =>
      `<Dialog>\n  <DialogTrigger asChild><Button variant="outline">Rename run</Button></DialogTrigger>\n  <${tag("DialogContent", strip(attrs, "title", "description"))}>\n    <DialogHeader>\n      <DialogTitle>${text(v.title)}</DialogTitle>${v.description ? `\n      <DialogDescription>${text(v.description)}</DialogDescription>` : ""}\n    </DialogHeader>\n    <Field>\n      <FieldLabel>Name</FieldLabel>\n      <Input defaultValue="Refactor auth" />\n    </Field>\n    <DialogFooter>\n      <DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose>\n      <DialogClose asChild><Button>Save</Button></DialogClose>\n    </DialogFooter>\n  </DialogContent>\n</Dialog>`,
  },
  "dropdown-menu": {
    // Non-modal, so the panel stays usable while the menu is open on the stage.
    render: (p) => (
      <DropdownMenu open={p.open ? true : undefined} modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">Run actions</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuLabel>Run 42</DropdownMenuLabel>
          <DropdownMenuItem startIcon={<RotateCw />}>
            Rerun <DropdownMenuShortcut>⌘R</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem startIcon={<Link2 />}>Copy link</DropdownMenuItem>
          <DropdownMenuCheckboxItem checked>Verbose log</DropdownMenuCheckboxItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant={lit<"default" | "destructive">(p.variant)} startIcon={<Trash2 />}>
            Delete run
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
    extra: [{ name: "open", kind: "boolean", default: true, description: "Keep the menu open on the stage." }],
    skip: ["inset"],
    override: { variant: { default: "destructive", description: "Variant of the Delete item." } },
    stageClassName: "grid h-80 w-64 content-start justify-items-start",
    code: (_attrs, v) =>
      `<DropdownMenu>\n  <DropdownMenuTrigger asChild>\n    <Button variant="outline">Run actions</Button>\n  </DropdownMenuTrigger>\n  <DropdownMenuContent align="start" className="w-56">\n    <DropdownMenuLabel>Run 42</DropdownMenuLabel>\n    <DropdownMenuItem startIcon={<RotateCw />}>\n      Rerun\n      <DropdownMenuShortcut>\n        ⌘R\n      </DropdownMenuShortcut>\n    </DropdownMenuItem>\n    <DropdownMenuItem startIcon={<Link2 />}>\n      Copy link\n    </DropdownMenuItem>\n    <DropdownMenuCheckboxItem checked={verbose} onCheckedChange={setVerbose}>\n      Verbose log\n    </DropdownMenuCheckboxItem>\n    <DropdownMenuSeparator />\n    <${tag("DropdownMenuItem", v.variant && v.variant !== "default" ? `variant="${String(v.variant)}"` : "", "startIcon={<Trash2 />}")}>\n      Delete run\n    </DropdownMenuItem>\n  </DropdownMenuContent>\n</DropdownMenu>`,
  },
  "easter-egg": {
    render: (p) => (
      <SecretCode {...p} takeover={{ title: "You found it", description: "The oldest cheat code in games, now in your design system.", code: "KONAMI30" }}>
        {({ progress, trigger }) => (
          <Card>
            <CardHeader>
              <CardTitle>Enter the code</CardTitle>
              <CardDescription>Press these keys anywhere on the page, or play the effect from the button.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5">
              <KbdGroup className="flex-wrap gap-1.5">
                <span className="sr-only">Up, up, down, down, left, right, left, right, B, A</span>
                {KONAMI_CAPS.map((cap, i) => (
                  <Kbd
                    key={i}
                    aria-hidden="true"
                    data-state={i < progress ? "on" : "off"}
                    className="min-w-8 justify-center data-[state=on]:border-highlight data-[state=on]:bg-highlight data-[state=on]:text-highlight-foreground"
                  >
                    {cap}
                  </Kbd>
                ))}
              </KbdGroup>
              <Button variant="outline" className="w-fit" startIcon={<PartyPopper />} onClick={trigger}>
                Play the effect
              </Button>
            </CardContent>
          </Card>
        )}
      </SecretCode>
    ),
    stageClassName: "w-[min(30rem,calc(100vw-6rem))]",
    code: (attrs) =>
      `<${tag("SecretCode", attrs, `takeover={{ title: "You found it", code: "KONAMI30" }}`)}>\n  {({ progress, trigger }) => (\n    <Card>…</Card>\n  )}\n</SecretCode>`,
  },
  "hover-card": {
    render: (p) => (
      <p className="max-w-md text-body text-pretty">
        The draft was reviewed by{" "}
        <HoverCard {...pick(p, "open", "side", "align")} open={p.open ? true : undefined}>
          <HoverCardTrigger href="#maya" className="rounded-xs font-semibold underline decoration-primary decoration-2 underline-offset-4 focus-ring">
            Maya Okafor
          </HoverCardTrigger>
          <HoverCardContent side={lit<Side>(p.side)} align={lit<Align>(p.align)} className="grid gap-3">
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-content-center rounded-full bg-highlight text-caption font-semibold text-highlight-foreground" aria-hidden="true">
                MO
              </span>
              <div>
                <p className="text-label">Maya Okafor</p>
                <p className="text-caption text-muted-foreground">Support lead · Lisbon, 14:32</p>
              </div>
            </div>
            <p className="text-caption text-muted-foreground">Approved 41 agent actions this week. Usually replies within an hour.</p>
          </HoverCardContent>
        </HoverCard>{" "}
        before it went out.
      </p>
    ),
    extra: [
      { name: "open", kind: "boolean", default: true, description: "Keep the card open; off, it opens on hover after openDelay." },
      { name: "side", kind: "select", options: sides, default: "", description: "HoverCardContent side." },
      { name: "align", kind: "select", options: aligns, default: "", description: "HoverCardContent align." },
    ],
    stageClassName: "grid h-96 w-[min(36rem,calc(100vw-6rem))] place-items-center",
    code: (attrs, v) =>
      `<${tag("HoverCard", strip(attrs, "open", "side", "align"))}>\n  <HoverCardTrigger href="/people/maya">Maya Okafor</HoverCardTrigger>\n  <${tag("HoverCardContent", v.side ? `side="${String(v.side)}"` : "", v.align ? `align="${String(v.align)}"` : "")}>…</HoverCardContent>\n</HoverCard>`,
  },
  "incident-card": {
    render: (p) => <IncidentCard {...pick(p, "sample")} incident={incidentById(p.sample, 0)} components={components} now={NOW} />,
    extra: [
      {
        name: "sample",
        kind: "select",
        options: ["inc-api", "inc-email", "inc-voice", "inc-payments"],
        default: "inc-api",
        description: "Sample incident: in progress, resolved, with a postmortem, critical.",
      },
    ],
    skip: ["now"],
    stageClassName: "w-[min(44rem,calc(100vw-6rem))]",
    code: (attrs) => `<${tag("IncidentCard", "incident={incident}", "components={components}", strip(attrs, "sample"))} />`,
  },
  "incident-composer": {
    render: (p) => (
      <IncidentComposer
        {...pick(p, "editing", "subscribers")}
        components={items}
        incident={p.editing ? incidents[0] : undefined}
        subscriberCounts={p.subscribers ? { email: 1204, webhook: 12, slack: 3 } : undefined}
        onSubmit={() => wait(500)}
        onDraftPostmortem={() => {}}
      />
    ),
    extra: [
      { name: "editing", kind: "boolean", default: true, description: "Pass an open incident: the composer posts an update to it." },
      { name: "subscribers", kind: "boolean", default: true, description: "subscriberCounts: who gets notified." },
    ],
    stageClassName: "w-[min(60rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${tag("IncidentComposer", "components={items}", v.editing ? "incident={incident}" : "", v.subscribers ? "subscriberCounts={{ email: 1204, webhook: 12, slack: 3 }}" : "", strip(attrs, "editing", "subscribers"), "onSubmit={postUpdate}")} />`,
  },
  "incident-history": {
    render: (p) => <IncidentHistory {...p} incidents={incidents} components={components} now={NOW} defaultMonth="2026-12" minMonth="2026-09" maxMonth="2026-12" />,
    skip: ["now"],
    stageClassName: "w-[min(44rem,calc(100vw-6rem))]",
    code: (attrs) => `<${tag("IncidentHistory", "incidents={incidents}", "components={components}", 'minMonth="2026-09"', attrs)} />`,
  },
  "incident-updates": {
    render: (p) => <IncidentUpdates {...pick(p, "sample")} updates={incidentById(p.sample, 2).updates} components={components} />,
    extra: [{ name: "sample", kind: "select", options: ["inc-api", "inc-voice"], default: "inc-voice", description: "Sample incident: in progress, or resolved in four updates." }],
    nodes: { postmortem: incidents[2]!.postmortem! },
    nodeCode: { postmortem: "incident.postmortem" },
    skip: ["renderBody"],
    stageClassName: "w-[min(40rem,calc(100vw-6rem))]",
    code: (attrs) => `<${tag("IncidentUpdates", "updates={incident.updates}", "components={components}", strip(attrs, "sample"))} />`,
  },
  // A dialog of its own: the stage shows the button that opens it.
  "keyboard-shortcuts": {
    render: (p) => <KeyboardShortcutsStage {...p} />,
    extra: [
      { name: "title", kind: "text", default: "", description: "Dialog title. Empty uses the default." },
      { name: "description", kind: "text", default: "" },
    ],
    skip: ["labels"],
    override: { searchable: { default: true, description: "A filter field above the list (on by default past 8 shortcuts)." } },
    code: (attrs) => `<${tag("KeyboardShortcuts", "open={open}", "onOpenChange={setOpen}", "groups={groups}", attrs)} />`,
  },
  "live-region": {
    render: (p) => <LiveRegionStage {...p} />,
    extra: [
      { name: "atomic", kind: "boolean", default: true, description: "Read the whole region on each change." },
      { name: "visuallyHidden", kind: "boolean", default: false, description: "Only for screen readers." },
    ],
    stageClassName: field,
    code: (attrs) => `<${tag("LiveRegion", attrs)}>\n  {shown.length} of {all.length} products\n</LiveRegion>`,
  },
  "loading-bar": {
    render: (p) => (
      <div className={`${frame} grid h-40 place-items-center`}>
        <LoadingBar {...p} loading={p.loading === true} />
        <p className="text-body-sm text-muted-foreground">Orders</p>
      </div>
    ),
    override: {
      loading: { default: true },
      position: { default: "absolute", description: "fixed sits at the top of the window; absolute at the top of its positioned parent (the frame here)." },
    },
    stageClassName: "w-[min(32rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("LoadingBar", keep(attrs, v, "loading", "position"))} />`,
  },
  "loading-overlay": {
    render: (p) => (
      <LoadingOverlay {...p} loading={p.loading === true} className="rounded-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Today</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 text-body-sm">
            {["#4417 · Ana López · €64.00", "#4416 · Kenji Sato · €18.50", "#4415 · Maya Brooks · €112.00"].map((r) => (
              <p key={r} className="tabular-nums">
                {r}
              </p>
            ))}
          </CardContent>
        </Card>
      </LoadingOverlay>
    ),
    override: { loading: { default: true }, label: { default: "Refreshing orders" } },
    stageClassName: "w-[min(26rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("LoadingOverlay", keep(attrs, v, "loading", "label"), 'className="rounded-2xl"')}>\n  <Card>…</Card>\n</LoadingOverlay>`,
  },
  "maintenance-notice": {
    render: (p) => (
      <MaintenanceNotice {...pick(p, "sample")} maintenance={maintenances[lit<keyof typeof maintenances>(p.sample) ?? "scheduled"]} components={components} now={NOW} />
    ),
    extra: [{ name: "sample", kind: "select", options: ["scheduled", "in_progress", "completed"], default: "scheduled", description: "Sample maintenance, by status." }],
    skip: ["now"],
    stageClassName: "w-[min(40rem,calc(100vw-6rem))]",
    code: (attrs) => `<${tag("MaintenanceNotice", "maintenance={maintenance}", "components={components}", strip(attrs, "sample"))} />`,
  },
  "notification-center": {
    render: (p) => <NotificationCenterStage {...p} />,
    extra: [
      { name: "count", kind: "number", default: "4", description: "Sample notifications, 0 to 5." },
      { name: "open", kind: "boolean", default: true, description: "Keep the list open on the stage." },
      { name: "footer", kind: "boolean", default: true, description: "A footer with a link." },
    ],
    skip: ["locale", "labels"],
    override: { tone: { description: "Tone of the newest notification: moment marks it as needing you." } },
    stageClassName: "grid h-[34rem] w-[min(28rem,calc(100vw-6rem))] content-start",
    code: (attrs, v) =>
      `<${tag("NotificationCenter", "notifications={notifications}", strip(attrs, "count", "tone", "footer", "open"), v.footer ? 'footer={<Button size="sm" variant="link">Open inbox</Button>}' : "", "onOpen={markRead}", "onMarkAllRead={markAllRead}")} />`,
  },
  "offline-indicator": {
    render: (p) => <OfflineStage {...p} />,
    skip: ["labels"],
    override: {
      position: { default: "inline", description: "fixed floats at the bottom of the window; inline sits in the layout." },
      online: { description: "Reconnect after the stage loads, to show the back-online message." },
    },
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("OfflineIndicator", "online={online}", keep(strip(attrs, "online"), v, "position"))} />`,
  },
  "page-skeleton": {
    render: (p) => (
      <div className={`${frame} p-4 sm:p-6`}>
        <PageSkeleton {...p} layout={lit<"dashboard" | "list" | "detail" | "article" | "settings" | "chat">(p.layout) ?? "dashboard"} />
      </div>
    ),
    override: { layout: { default: "dashboard" } },
    stageClassName: "w-[min(56rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("PageSkeleton", keep(attrs, v, "layout"))} />`,
  },
  popconfirm: {
    render: (p) => (
      <Popconfirm
        open={p.open ? true : undefined}
        title={text(p.title)}
        description={text(p.description) || undefined}
        confirmLabel={text(p.confirmLabel) || undefined}
        cancelLabel={text(p.cancelLabel) || undefined}
        destructive={p.destructive as boolean}
        side={lit<Side>(p.side)}
        align={lit<Align>(p.align)}
        onConfirm={() => wait(600)}
      >
        <Button variant="outline" startIcon={<Trash2 />}>
          Remove Ana López
        </Button>
      </Popconfirm>
    ),
    extra: [
      { name: "title", kind: "text", default: "Remove Ana López from the team?" },
      { name: "description", kind: "text", default: "She loses access right away. You can invite her again.", description: "Empty leaves it out." },
      { name: "confirmLabel", kind: "text", default: "Remove" },
      { name: "cancelLabel", kind: "text", default: "" },
      { name: "open", kind: "boolean", default: true, description: "Keep it open on the stage." },
      { name: "side", kind: "select", options: sides, default: "" },
      { name: "align", kind: "select", options: aligns, default: "" },
    ],
    stageClassName: "grid h-96 w-[min(40rem,calc(100vw-6rem))] place-items-center",
    code: (attrs, v) =>
      `<${tag("Popconfirm", `title=${JSON.stringify(text(v.title))}`, v.description ? `description=${JSON.stringify(text(v.description))}` : "", `confirmLabel=${JSON.stringify(text(v.confirmLabel) || "Confirm")}`, strip(attrs, "title", "description", "confirmLabel", "open"), "onConfirm={removeMember}")}>\n  <Button variant="outline" startIcon={<Trash2 />}>Remove Ana López</Button>\n</Popconfirm>`,
  },
  popover: {
    render: (p) => (
      <Popover open={p.open ? true : undefined}>
        <PopoverTrigger asChild>
          <Button variant="outline">Run details</Button>
        </PopoverTrigger>
        <PopoverContent
          // Open on the stage as a group, not a second dialog inside the playground's.
          role={p.open ? "group" : undefined}
          aria-label="Run details"
          side={lit<Side>(p.side)}
          align={lit<Align>(p.align)}
          className="grid gap-3"
        >
          <p className="text-label">
            Run <span className="font-mono">#42</span>
          </p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-body-sm">
            <dt className="text-muted-foreground">Tools</dt>
            <dd>14 calls</dd>
            <dt className="text-muted-foreground">Time</dt>
            <dd>38 s</dd>
            <dt className="text-muted-foreground">Tokens</dt>
            <dd>48k in · 6k out</dd>
          </dl>
        </PopoverContent>
      </Popover>
    ),
    extra: [{ name: "open", kind: "boolean", default: true, description: "Keep the popover open on the stage." }],
    // A modal popover makes everything outside it inert, the panel included.
    skip: ["modal"],
    stageClassName: "grid h-96 w-[min(40rem,calc(100vw-6rem))] place-items-center",
    code: (attrs) =>
      `<Popover>\n  <PopoverTrigger asChild><Button variant="outline">Run details</Button></PopoverTrigger>\n  <${tag("PopoverContent", 'aria-label="Run details"', strip(attrs, "open"))}>…</PopoverContent>\n</Popover>`,
  },
  result: {
    render: (p) => (
      <Card>
        <Result {...pick(p, "title", "description", "details", "actions")}>
          <ResultIcon />
          <ResultTitle>{text(p.title)}</ResultTitle>
          {p.description ? <ResultDescription>{text(p.description)}</ResultDescription> : null}
          {p.details ? (
            <ResultContent className="grid gap-1">
              <span className="flex justify-between">
                <span className="text-muted-foreground">Order</span>
                <span className="font-mono">#4417</span>
              </span>
              <span className="flex justify-between">
                <span className="text-muted-foreground">Total</span>
                <span className="tabular-nums">€64.00</span>
              </span>
            </ResultContent>
          ) : null}
          {p.actions ? (
            <ResultActions>
              <Button variant="outline">Keep shopping</Button>
              <Button>Track order</Button>
            </ResultActions>
          ) : null}
        </Result>
      </Card>
    ),
    extra: [
      { name: "title", kind: "text", default: "Order placed", description: "ResultTitle." },
      { name: "description", kind: "text", default: "We sent the receipt to ana@example.com. It ships on Tuesday.", description: "ResultDescription. Empty leaves it out." },
      { name: "details", kind: "boolean", default: true, description: "ResultContent with the order." },
      { name: "actions", kind: "boolean", default: true, description: "ResultActions with two buttons." },
    ],
    skip: ["asChild"],
    override: { status: { default: "success" } },
    stageClassName: "w-[min(32rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${tag("Result", v.status === "neutral" ? "" : `status="${String(v.status)}"`, strip(attrs, "title", "description", "details", "actions", "status"))}>\n  <ResultIcon />\n  <ResultTitle>${text(v.title)}</ResultTitle>${v.description ? `\n  <ResultDescription>${text(v.description)}</ResultDescription>` : ""}${v.details ? "\n  <ResultContent>…</ResultContent>" : ""}${v.actions ? '\n  <ResultActions>\n    <Button variant="outline">Keep shopping</Button>\n    <Button>Track order</Button>\n  </ResultActions>' : ""}\n</Result>`,
  },
  // A modal of its own: the stage shows the button that opens it.
  sheet: {
    render: (p) => (
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline">Agent settings</Button>
        </SheetTrigger>
        <SheetContent {...pick(p, "title")}>
          <SheetHeader>
            <SheetTitle>{text(p.title)}</SheetTitle>
            <SheetDescription>Changes apply from the next run.</SheetDescription>
          </SheetHeader>
          <SheetBody>
            <Field>
              <FieldLabel>Instructions</FieldLabel>
              <Textarea rows={5} defaultValue="Label incoming tickets by product area. Escalate anything mentioning refunds over €500 to a human." />
            </Field>
            <Field>
              <FieldLabel>Daily budget</FieldLabel>
              <Input defaultValue="€25.00" inputMode="decimal" />
              <FieldDescription>Runs pause when the budget is spent.</FieldDescription>
            </Field>
            <Field className="flex-row items-center justify-between">
              <FieldLabel>Ask before replying to customers</FieldLabel>
              <Switch defaultChecked />
            </Field>
          </SheetBody>
          <SheetFooter>
            <SheetClose asChild>
              <Button variant="ghost">Cancel</Button>
            </SheetClose>
            <SheetClose asChild>
              <Button>Save changes</Button>
            </SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    ),
    extra: [{ name: "title", kind: "text", default: "Support triage", description: "SheetTitle. Press the button to open the sheet." }],
    skip: ["labels"],
    code: (attrs, v) =>
      `<Sheet>\n  <SheetTrigger asChild><Button variant="outline">Agent settings</Button></SheetTrigger>\n  <${tag("SheetContent", strip(attrs, "title"))}>\n    <SheetHeader>\n      <SheetTitle>${text(v.title)}</SheetTitle>\n      <SheetDescription>Changes apply from the next run.</SheetDescription>\n    </SheetHeader>\n    <SheetBody>…</SheetBody>\n    <SheetFooter>\n      <SheetClose asChild><Button variant="ghost">Cancel</Button></SheetClose>\n      <SheetClose asChild><Button>Save changes</Button></SheetClose>\n    </SheetFooter>\n  </SheetContent>\n</Sheet>`,
  },
  skeleton: {
    render: (p) => (
      <div aria-busy="true" aria-label="Loading">
        {skeletonFor(text(p.pattern) || "profile", typeof p.lines === "number" ? Math.max(1, Math.min(12, p.lines)) : undefined)}
      </div>
    ),
    extra: [
      { name: "pattern", kind: "select", options: skeletonPatterns, default: "profile", description: "Skeleton blocks, or one of the ready-made parts." },
      { name: "lines", kind: "number", default: "", description: "Lines, rows, fields or items, for the parts that take a count." },
    ],
    stageClassName: "w-[min(36rem,calc(100vw-6rem))]",
    code: (_attrs, v) => (skeletonCode[text(v.pattern)] ?? skeletonCode.profile!)(text(v.lines)),
  },
  "status-admin-components": {
    render: (p) => (
      <StatusAdminComponents
        defaultItems={items.slice(0, 2)}
        renderMonitor={
          p.monitor
            ? (c) => (
                <span className="text-muted-foreground">
                  Monitor:{" "}
                  <a className="underline" href="#monitor">
                    https check · {c.name}
                  </a>
                </span>
              )
            : undefined
        }
      />
    ),
    extra: [{ name: "monitor", kind: "boolean", default: true, description: "renderMonitor: a line about each component's monitor." }],
    stageClassName: "w-[min(48rem,calc(100vw-6rem))]",
    code: (_attrs, v) => `<${tag("StatusAdminComponents", "defaultItems={items}", v.monitor ? "renderMonitor={(c) => <MonitorLink component={c} />}" : "", "onItemsChange={save}")} />`,
  },
  "status-badge": {
    render: (p) => (
      <StatusBadge {...pick(p, "children", "status")} status={lit<ComponentStatus>(p.status) ?? "operational"}>
        {text(p.children) || undefined}
      </StatusBadge>
    ),
    extra: [{ name: "children", kind: "text", default: "", description: "The label. Empty uses the status's own." }],
    skip: ["asChild", "labels"],
    override: { status: { default: "operational" }, href: { default: "#status" } },
    code: (attrs, v) => {
      const open = tag("StatusBadge", keep(strip(attrs, "children"), v, "status", "href"));
      return v.children ? `<${open}>${text(v.children)}</StatusBadge>` : `<${open} />`;
    },
  },
  "status-component-list": {
    render: (p) => <StatusComponentList {...pick(p, "showIcons")} items={items} incidents={incidents} icons={p.showIcons ? groupIcons : undefined} />,
    extra: [
      { name: "showIcons", kind: "boolean", default: true, description: "icons: one per group." },
      { name: "range", kind: "number", default: "90", description: "Days in each uptime bar." },
      { name: "precision", kind: "number", default: "2", description: "Decimals in the uptime percentage." },
    ],
    stageClassName: "w-[min(48rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("StatusComponentList", "items={items}", "incidents={incidents}", v.showIcons ? "icons={icons}" : "", strip(attrs, "showIcons"))} />`,
  },
  "status-legend": {
    render: (p) => <StatusLegend {...p} />,
    skip: ["labels"],
  },
  "status-overall": {
    render: (p) => (
      <StatusOverall
        {...pick(p, "data", "refresh", "title", "description")}
        title={text(p.title) || undefined}
        description={text(p.description) || undefined}
        components={p.data ? items : undefined}
        incidents={p.data ? incidents : undefined}
        maintenances={p.data ? [maintenances.scheduled] : undefined}
        updatedAt={NOW - 2 * MIN}
        onRefresh={p.refresh ? () => wait(600) : undefined}
      />
    ),
    extra: [
      { name: "data", kind: "boolean", default: true, description: "Pass components, incidents and maintenances: the status and summary come from them." },
      { name: "refresh", kind: "boolean", default: true, description: "onRefresh: shows the refresh button." },
      { name: "title", kind: "text", default: "", description: "Empty uses the status's own." },
      { name: "description", kind: "text", default: "" },
    ],
    override: { status: { description: "Set it to override the computed status." } },
    stageClassName: "w-[min(44rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${tag("StatusOverall", v.data ? "components={items} incidents={incidents} maintenances={maintenances}" : "", strip(attrs, "data", "refresh"), "updatedAt={updatedAt}", v.refresh ? "onRefresh={refresh}" : "")} />`,
  },
  "status-region-switcher": {
    render: (p) => <StatusRegionSwitcher {...pick(p, "count")} regions={regions.slice(0, Math.max(2, Math.min(regions.length, num(p.count, 4))))} defaultValue="eu" />,
    extra: [{ name: "count", kind: "number", default: "4", description: "Sample regions, 2 to 8. auto turns into a select past maxTabs." }],
    override: { label: { default: "Status by region" } },
    stageClassName: "w-[min(48rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("StatusRegionSwitcher", "regions={regions}", 'defaultValue="eu"', keep(strip(attrs, "count"), v, "label"))} />`,
  },
  "status-response-time": {
    render: (p) => (
      <StatusResponseTime
        title={text(p.title) || undefined}
        data={responseData}
        threshold={typeof p.threshold === "number" ? p.threshold : undefined}
        thresholdLabel={text(p.thresholdLabel) || undefined}
        showP95={p.showP95 as boolean}
        height={typeof p.height === "number" ? p.height : undefined}
        incidents={p.incident ? [{ from: NOW - 3 * HOUR - 10 * MIN, to: NOW - 40 * MIN, label: "Slow API responses" }] : undefined}
      />
    ),
    extra: [
      { name: "title", kind: "text", default: "API response time" },
      { name: "threshold", kind: "number", default: "800", description: "A target line, in ms. Empty leaves it out." },
      { name: "thresholdLabel", kind: "text", default: "Target" },
      { name: "showP95", kind: "boolean", default: true, description: "Draw the p95 line too." },
      { name: "height", kind: "number", default: "220" },
      { name: "incident", kind: "boolean", default: true, description: "incidents: shade an incident window." },
    ],
    skip: ["labels", "locale"],
    stageClassName: "w-[min(48rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("StatusResponseTime", "data={data}", keep(strip(attrs, "incident", "threshold"), v, "title"), v.threshold ? `threshold={${String(v.threshold)}}` : "", v.incident ? 'incidents={[{ from, to, label: "Slow API responses" }]}' : "")} />`,
  },
  "status-subscribe": {
    render: (p) => {
      const channels = (["email", "sms", "webhook", "slack", "feed"] as const).filter((c) => p[c]);
      return (
        <div className="rounded-2xl border border-border bg-card p-5">
          <StatusSubscribe
            {...pick(p, "email", "sms", "webhook", "slack", "feed", "picker", "showIcons")}
            channels={channels.length ? channels : ["email"]}
            components={p.picker ? items : undefined}
            feeds={{ rss: "https://status.example.com/history.rss", atom: "https://status.example.com/history.atom" }}
            slackHref="https://slack.com/oauth/v2/authorize"
            icons={
              p.showIcons
                ? { email: <Mail strokeWidth={1.75} />, sms: <Smartphone strokeWidth={1.75} />, webhook: <Webhook strokeWidth={1.75} />, slack: <MessageSquare strokeWidth={1.75} />, feed: <Rss strokeWidth={1.75} /> }
                : undefined
            }
            onSubscribe={() => wait(500)}
            onVerify={({ code }) => wait(400).then(() => code !== "000000")}
          />
        </div>
      );
    },
    extra: [
      { name: "email", kind: "boolean", default: true, description: "Channel: email." },
      { name: "sms", kind: "boolean", default: false, description: "Channel: SMS." },
      { name: "webhook", kind: "boolean", default: true, description: "Channel: webhook." },
      { name: "slack", kind: "boolean", default: true, description: "Channel: Slack." },
      { name: "feed", kind: "boolean", default: true, description: "Channel: RSS and Atom." },
      { name: "picker", kind: "boolean", default: true, description: "components: subscribe to some components only." },
      { name: "showIcons", kind: "boolean", default: true, description: "icons for the channel tabs." },
    ],
    skip: ["labels"],
    override: { manageHref: { default: "#manage" } },
    stageClassName: "w-[min(30rem,calc(100vw-6rem))]",
    code: (attrs, v) => {
      const channels = ["email", "sms", "webhook", "slack", "feed"].filter((c) => v[c]);
      return `<${tag("StatusSubscribe", `channels={[${(channels.length ? channels : ["email"]).map((c) => `"${c}"`).join(", ")}]}`, v.picker ? "components={items}" : "", v.showIcons ? "icons={icons}" : "", keep(strip(attrs, "email", "sms", "webhook", "slack", "feed", "picker", "showIcons"), v, "manageHref"), "onSubscribe={subscribe}")} />`;
    },
  },
  "system-status-banner": {
    render: (p) => (
      <div className={frame}>
        <SystemStatusBanner
          {...pick(p, "status", "title", "description", "dismissible")}
          status={lit<ComponentStatus>(p.status)}
          title={text(p.title) || undefined}
          description={text(p.description) || undefined}
          dismissible={p.dismissible as boolean}
          components={items}
          incidents={incidents}
          maintenances={[maintenances.scheduled]}
          now={NOW}
        />
        <div className="p-5 text-body-sm text-muted-foreground">Your app</div>
      </div>
    ),
    extra: [
      { name: "status", kind: "select", options: statusOptions, default: "", description: "Leave it to compute it from the incidents." },
      { name: "title", kind: "text", default: "", description: "Empty uses the status's own." },
      { name: "description", kind: "text", default: "API requests from Europe are slower than usual." },
      { name: "dismissible", kind: "boolean", default: true },
    ],
    skip: ["now"],
    override: { href: { default: "#status" }, maintenanceLead: { description: "How long before a maintenance the banner announces it, in ms." } },
    stageClassName: "w-[min(48rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("SystemStatusBanner", "components={items}", "incidents={incidents}", "maintenances={maintenances}", keep(attrs, v, "href", "description"))} />`,
  },
  toast: {
    render: (p) => <ToastStage {...p} />,
    extra: [
      { name: "title", kind: "text", default: "Run finished" },
      { name: "description", kind: "text", default: "3 files changed, tests passing.", description: "Empty leaves it out." },
      { name: "action", kind: "boolean", default: true, description: "An action button." },
    ],
    nodes: { icon: <Sparkles /> },
    nodeCode: { icon: "<Sparkles />" },
    skip: ["labels"],
    override: { tone: { default: "success" } },
    code: (_attrs, v) => {
      const opts = [
        v.description ? `description: ${JSON.stringify(text(v.description))}` : "",
        v.tone && v.tone !== "neutral" ? `tone: "${String(v.tone)}"` : "",
        v.icon ? "icon: <Sparkles />" : "",
        v.duration && v.duration !== "5000" ? `duration: ${String(v.duration)}` : "",
        v.priority && v.priority !== "background" ? `priority: "${String(v.priority)}"` : "",
        v.action ? 'action: { label: "Open", altText: "Open the run", onClick: openRun }' : "",
      ].filter(Boolean);
      return `toast(${JSON.stringify(text(v.title))}${opts.length ? `, {\n  ${opts.join(",\n  ")},\n}` : ""});`;
    },
  },
  // The tour is a dialog of its own: the stage shows the button that starts it.
  tour: {
    render: (p) => <TourStage {...p} />,
    extra: [{ name: "defaultStep", kind: "number", default: "0", description: "The step it starts at, 0 to 3." }],
    skip: ["storageKey", "labels"],
    stageClassName: "w-[min(36rem,calc(100vw-6rem))]",
    code: (attrs) => `<${tag("Tour", "open={open}", "onOpenChange={setOpen}", "steps={steps}", attrs)} />`,
  },
  "uptime-bar": {
    render: (p) => (
      <div className="rounded-2xl border border-border bg-card p-5">
        <UptimeBar {...pick(p, "showIncidents")} days={apiUptime} incidents={p.showIncidents ? incidents : undefined} />
      </div>
    ),
    extra: [
      { name: "showUptime", kind: "boolean", default: true, description: "The uptime percentage." },
      { name: "showAxis", kind: "boolean", default: true, description: "The date axis under the bar." },
      { name: "showIncidents", kind: "boolean", default: true, description: "incidents: list them in the day tooltips." },
    ],
    override: { name: { default: "API" } },
    stageClassName: "w-[min(44rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("UptimeBar", "days={api.uptime}", v.showIncidents ? "incidents={incidents}" : "", keep(strip(attrs, "showIncidents"), v, "name"))} />`,
  },
};
