"use client";

import {
  Avatar,
  AvatarFallback,
  Badge,
  BarList,
  Button,
  Carousel,
  CarouselContent,
  CarouselControls,
  CarouselItem,
  ChartCard,
  ChartCardActions,
  ChartCardContent,
  ChartCardDelta,
  ChartCardDescription,
  ChartCardFooter,
  ChartCardHeader,
  ChartCardTitle,
  ChartCardValue,
  ChartTooltipContent,
  ComparisonTable,
  Countdown,
  CountryFlag,
  CsvImport,
  DataTable,
  DataTableBulkActions,
  DataTableColumnHeader,
  DataTableFacetedFilter,
  DataTableFilterBuilder,
  DataTableFilterBuilderPanel,
  DataTableFilterChips,
  DataTablePagination,
  DataTableProvider,
  DataTableToolbar,
  DataTableViewOptions,
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  DonutChart,
  EditableGrid,
  Emoji,
  FileList,
  FileListItem,
  FunnelChart,
  Gauge,
  Heatmap,
  Kbd,
  KbdGroup,
  KeyValueTable,
  Leaderboard,
  List,
  ListGroupLabel,
  ListItem,
  ListItemActions,
  ListItemContent,
  ListItemDescription,
  ListItemMedia,
  ListItemMeta,
  ListItemTitle,
  NumberFormat,
  PieChart,
  Presence,
  ProgressRing,
  RadialBarChart,
  RelativeTime,
  SegmentedControl,
  SegmentedControlItem,
  Sparkline,
  Stat,
  StatDelta,
  StatDescription,
  StatIcon,
  StatLabel,
  StatSparkline,
  StatValue,
  StatusDot,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  Timeline,
  TimelineContent,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
  Treemap,
  TreeTable,
  useDataTable,
  useDataTableEngine,
  type ChartConfig,
  type ComparisonSection,
  type CsvImportField,
  type DataTableColumn,
  type DataTableState,
  type EditableGridColumn,
  type EditableGridRow,
  type LeaderboardEntry,
} from "@kairos-ds/ui";
import { AreaChart, BarChart, ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ComboChart, LineChart, RadarChart, ScatterChart } from "@kairos-ds/ui/charts";
import { Kanban, KanbanCardDescription, KanbanCardFooter, KanbanCardTitle, type KanbanColumnData } from "@kairos-ds/ui/dnd";
import {
  Activity,
  AtSign,
  Bot,
  CircleDollarSign,
  Clock3,
  ExternalLink,
  FileCode2,
  GitBranch,
  GitPullRequest,
  Globe,
  Hash,
  Mail,
  Mic,
  Rocket,
  Search,
  Sparkles,
  TrendingUp,
  User,
  Wrench,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { CartesianGrid, Line, LineChart as RechartsLineChart, XAxis, YAxis } from "recharts";
import { join, pick, text, type Control, type PlaygroundEntry, type Props } from "../types";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

/** A select's value as a literal type, or undefined when left out. */
const lit = <T extends string>(v: unknown) => (typeof v === "string" && v ? (v as T) : undefined);
/** A number field's value, or the fallback. */
const num = (v: unknown, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
/** A whole number between min and max. */
const clamp = (v: unknown, fallback: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(num(v, fallback))));
/** The attributes without the named playground-only ones (`name="…"`, `name={…}` or a bare `name`). */
const strip = (attrs: string, ...names: string[]) =>
  names
    .reduce((a, n) => a.replace(new RegExp(`(^|\\s)${n}(=("[^"]*"|\\{[^}]*\\}))?(?=\\s|$)`, "g"), ""), attrs)
    .replace(/\s+/g, " ")
    .trim();
/** `Name a b` from parts, dropping the empty ones. */
const tag = (name: string, ...parts: string[]) => join(name, parts.filter(Boolean).join(" "));
const count = (def: number, description: string): Control => ({ name: "count", kind: "number", default: String(def), description });
/** "true" / "false" from a select, as the boolean the prop takes; other values pass through. */
const boolish = <T extends string>(v: unknown): T | boolean | undefined => (v === "true" ? true : v === "false" ? false : lit<T>(v));
/** The code panel writes select values like legend="false" as strings: turn them back into booleans. */
const fixBools = (attrs: string) => attrs.replace(/(\w+)="(true|false)"/g, "$1={$2}");

const legendControl: Control = { name: "legend", kind: "select", options: ["top", "bottom", "false"], default: "", description: "Legend placement, or false to hide it. Default: at the bottom from two series." };
const sideLegendControl: Control = { name: "legend", kind: "select", options: ["side", "bottom", "false"], default: "", description: "Legend placement, or false to hide it. Default side." };
const gridControl: Control = { name: "grid", kind: "boolean", default: true, description: "Value grid lines." };
const toneOptions = ["pine", "blue", "green", "sun", "pink", "ink", "muted", "success", "warning", "danger", "info"] as const;
type Tone = (typeof toneOptions)[number];
const toneControl = (def: Tone, description = "Colour of the marks."): Control => ({ name: "tone", kind: "select", options: toneOptions, default: def, description });

const wide = "w-[min(48rem,calc(100vw-30rem))] max-lg:w-[calc(100vw-6rem)]";
const medium = "w-[min(36rem,calc(100vw-30rem))] max-lg:w-[calc(100vw-6rem)]";
const narrow = "w-[min(26rem,calc(100vw-6rem))]";

const eur = (n: number) => new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n < 100 && n % 1 !== 0 ? 2 : 0 }).format(n);

/** Deterministic noise, so server and client draw the same numbers. */
function noise(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/* -------------------------------------------------------------------------- */
/* Sample series                                                              */
/* -------------------------------------------------------------------------- */

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const apparel = [14_200, 13_100, 15_800, 16_400, 17_900, 16_800, 18_400, 16_900, 21_300, 23_800, 31_200, 36_700];
const home = [7_100, 6_800, 7_900, 8_300, 8_800, 8_400, 9_200, 8_700, 10_400, 12_900, 17_600, 21_300];
const accessories = [4_300, 4_100, 4_900, 5_200, 5_600, 5_300, 6_100, 5_600, 7_200, 7_900, 11_800, 14_200];
const salesByMonth = monthNames.map((month, i) => ({ month, apparel: apparel[i]!, home: home[i]!, accessories: accessories[i]! }));
const salesSeries = { apparel: { label: "Apparel" }, home: { label: "Home" }, accessories: { label: "Accessories" } };
const firstSeries = <S extends Record<string, unknown>>(all: S, n: number) => Object.fromEntries(Object.entries(all).slice(0, n)) as S;

const mrr = [
  { month: "Jan", mrr: 31_200, starter: 6_100, team: 14_800, enterprise: 10_300 },
  { month: "Feb", mrr: 32_900, starter: 6_300, team: 15_600, enterprise: 11_000 },
  { month: "Mar", mrr: 34_100, starter: 6_200, team: 16_400, enterprise: 11_500 },
  { month: "Apr", mrr: 35_800, starter: 6_500, team: 17_100, enterprise: 12_200 },
  { month: "May", mrr: 37_400, starter: 6_400, team: 17_900, enterprise: 13_100 },
  { month: "Jun", mrr: 38_200, starter: 6_000, team: 18_300, enterprise: 13_900 },
  { month: "Jul", mrr: 39_900, starter: 6_200, team: 18_800, enterprise: 14_900 },
  { month: "Aug", mrr: 41_300, starter: 6_100, team: 19_400, enterprise: 15_800 },
  { month: "Sep", mrr: 43_000, starter: 6_300, team: 20_100, enterprise: 16_600 },
  { month: "Oct", mrr: 44_800, starter: 6_400, team: 20_700, enterprise: 17_700 },
  { month: "Nov", mrr: 46_100, starter: 6_200, team: 21_200, enterprise: 18_700 },
  { month: "Dec", mrr: 48_200, starter: 6_300, team: 21_900, enterprise: 20_000 },
];
const planSeries = { team: { label: "Team" }, enterprise: { label: "Enterprise" }, starter: { label: "Starter" } };

const spendDays = [64, 70, 72, 41, 38, 80, 84, 88, 90, 52, 47, 95, 99, 102].map((sonnet, i) => ({
  day: `Dec ${i + 1}`,
  sonnet,
  opus: [38, 40, 43, 24, 22, 46, 49, 51, 53, 30, 28, 57, 58, 61][i]!,
  haiku: [14, 15, 15, 8, 8, 16, 17, 17, 18, 10, 10, 19, 19, 20][i]!,
}));
const modelSeries = { sonnet: { label: "Sonnet" }, opus: { label: "Opus" }, haiku: { label: "Haiku" } };

const weeks = [
  { week: "W44", orders: 412, conversion: 0.021, target: 450 },
  { week: "W45", orders: 438, conversion: 0.022, target: 450 },
  { week: "W46", orders: 401, conversion: 0.019, target: 460 },
  { week: "W47", orders: 529, conversion: 0.026, target: 470 },
  { week: "W48", orders: 884, conversion: 0.037, target: 700 },
  { week: "W49", orders: 612, conversion: 0.028, target: 520 },
  { week: "W50", orders: 655, conversion: 0.029, target: 540 },
  { week: "W51", orders: 731, conversion: 0.031, target: 580 },
];

const evals = [
  { suite: "Coding", candidate: 88, current: 82, baseline: 71 },
  { suite: "Tool use", candidate: 85, current: 76, baseline: 64 },
  { suite: "Retrieval", candidate: 84, current: 88, baseline: 79 },
  { suite: "Reasoning", candidate: 86, current: 79, baseline: 70 },
  { suite: "Safety", candidate: 94, current: 93, baseline: 90 },
  { suite: "Latency", candidate: 62, current: 71, baseline: 83 },
];
const evalSeries = { candidate: { label: "Candidate" }, current: { label: "Current model" }, baseline: { label: "Baseline" } };

const models = [
  { model: "Atlas L", vendor: "Hosted", cost: 15, score: 91, volume: 1_200 },
  { model: "Atlas M", vendor: "Hosted", cost: 3, score: 86, volume: 8_400 },
  { model: "Atlas S", vendor: "Hosted", cost: 0.8, score: 74, volume: 14_200 },
  { model: "Fjord 70B", vendor: "Open weights", cost: 0.9, score: 79, volume: 3_100 },
  { model: "Fjord 8B", vendor: "Open weights", cost: 0.2, score: 63, volume: 9_800 },
  { model: "Kestrel", vendor: "Open weights", cost: 1.4, score: 81, volume: 2_200 },
  { model: "Tern Pro", vendor: "Partner", cost: 10, score: 88, volume: 900 },
  { model: "Tern Flash", vendor: "Partner", cost: 0.4, score: 72, volume: 6_300 },
];

const referrers = [
  { source: "Organic search", sessions: 18_420 },
  { source: "Direct", sessions: 9_310 },
  { source: "Newsletter", sessions: 6_120 },
  { source: "Instagram", sessions: 4_980 },
  { source: "Partner blogs", sessions: 2_210 },
  { source: "Podcast ads", sessions: 1_140 },
  { source: "Affiliates", sessions: 860 },
  { source: "Other social", sessions: 540 },
];
const referrerIcons: Record<string, ReactNode> = {
  "Organic search": <Search />,
  Direct: <Globe />,
  Newsletter: <Mail />,
  Instagram: <AtSign />,
  "Podcast ads": <Mic />,
};

const checkout = [
  { step: "Viewed a product", count: 48_210 },
  { step: "Added to cart", count: 9_120 },
  { step: "Started checkout", count: 4_380 },
  { step: "Entered payment", count: 3_270 },
  { step: "Paid", count: 2_840 },
];

const agentSpend = [
  { agent: "Support triage", team: "Support", spend: 4_820 },
  { agent: "Refund helper", team: "Support", spend: 1_940 },
  { agent: "Macro writer", team: "Support", spend: 610 },
  { agent: "Code review", team: "Engineering", spend: 6_310 },
  { agent: "Test fixer", team: "Engineering", spend: 3_480 },
  { agent: "Incident notes", team: "Engineering", spend: 1_120 },
  { agent: "Migration bot", team: "Engineering", spend: 880 },
  { agent: "Lead research", team: "Sales", spend: 2_260 },
  { agent: "Call summaries", team: "Sales", spend: 1_530 },
  { agent: "Proposal drafts", team: "Sales", spend: 740 },
];

/** 26 weeks of agent runs per day, from June 15 2026. */
const contributions = (() => {
  const r = noise(42);
  return Array.from({ length: 182 }, (_, i) => {
    const d = new Date(Date.UTC(2026, 5, 15 + i));
    const weekend = d.getUTCDay() === 0 || d.getUTCDay() === 6;
    const busy = r();
    const runs = weekend ? (busy > 0.8 ? Math.round(r() * 4) : 0) : busy > 0.18 ? Math.round(1 + r() * 9 + (busy > 0.9 ? 12 : 0)) : 0;
    return { date: d.toISOString().slice(0, 10), runs };
  });
})();
const traffic = (() => {
  const r = noise(11);
  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].flatMap((day, di) =>
    ["00", "03", "06", "09", "12", "15", "18", "21"].map((hour, hi) => {
      const office = hi >= 3 && hi <= 6 ? 1 : 0.35;
      const weekend = di >= 5 ? 0.45 : 1;
      return { day, hour: `${hour}:00`, requests: Math.round((180 + r() * 120) * office * weekend * 10) };
    }),
  );
})();
const scoreChange = ["Coding", "Tool use", "Retrieval", "Reasoning", "Safety"].flatMap((suite, si) =>
  ["Atlas M", "Fjord 70B", "Kestrel", "Tern Flash"].map((model, mi) => ({ suite, model, delta: [[4, -2, 6, 1], [9, 3, -4, 2], [-3, 1, 2, -6], [5, 7, -1, 3], [0, -1, 2, -2]][si]![mi]! })),
);

/* -------------------------------------------------------------------------- */
/* Category charts (bar, line, area, combo)                                   */
/* -------------------------------------------------------------------------- */

const legendOf = (v: unknown) => boolish<"top" | "bottom">(v);
const sideLegendOf = (v: unknown) => boolish<"side" | "bottom">(v);

function BarChartStage(p: Props) {
  const n = clamp(p.seriesCount, 3, 1, 3);
  const data = salesByMonth.slice(-clamp(p.points, 6, 2, 12));
  return (
    <BarChart
      {...pick(p, "seriesCount", "points", "reference", "highlightLast", "legend", "texture")}
      label={text(p.label) || undefined}
      data={data}
      index="month"
      series={firstSeries(salesSeries, n)}
      valueFormatter={eur}
      legend={legendOf(p.legend)}
      texture={boolish<"auto">(p.texture)}
      highlight={p.highlightLast ? data[data.length - 1]!.month : undefined}
      referenceLines={p.reference ? [{ value: 20_000, label: "Target" }] : undefined}
    />
  );
}

function LineChartStage(p: Props) {
  const n = clamp(p.seriesCount, 1, 1, 3);
  const data = mrr.slice(0, clamp(p.points, 12, 3, 12));
  return (
    <LineChart
      {...pick(p, "seriesCount", "points", "reference", "forecastLast", "legend", "endLabels")}
      label={text(p.label) || undefined}
      data={data}
      index="month"
      series={n === 1 ? { mrr: { label: "MRR" } } : firstSeries(planSeries, n)}
      valueFormatter={usd}
      legend={legendOf(p.legend)}
      endLabels={boolish<"auto">(p.endLabels)}
      forecast={p.forecastLast && data.length > 3 ? { from: data[data.length - 3]!.month, label: "Forecast" } : undefined}
      referenceLines={p.reference ? [{ value: n === 1 ? 45_000 : 18_000, label: "Target" }] : undefined}
    />
  );
}

function AreaChartStage(p: Props) {
  const n = clamp(p.seriesCount, 3, 1, 3);
  return (
    <AreaChart
      {...pick(p, "seriesCount", "points", "reference", "legend", "endLabels", "texture")}
      label={text(p.label) || undefined}
      data={spendDays.slice(0, clamp(p.points, 14, 3, 14))}
      index="day"
      series={firstSeries(modelSeries, n)}
      valueFormatter={usd}
      legend={legendOf(p.legend)}
      endLabels={boolish<"auto">(p.endLabels)}
      texture={boolish<"auto">(p.texture)}
      referenceLines={p.reference ? [{ value: 120, label: "Daily budget" }] : undefined}
    />
  );
}

function ComboChartStage(p: Props) {
  const dual = p.mode !== "target";
  return (
    <ComboChart
      {...pick(p, "mode", "points", "legend", "curve")}
      label={text(p.label) || undefined}
      data={weeks.slice(-clamp(p.points, 8, 3, 8))}
      index="week"
      series={dual ? { orders: { label: "Orders" }, conversion: { label: "Conversion", type: "line", axis: "right" } } : { orders: { label: "Orders" }, target: { label: "Target", type: "line", dashed: true, tone: "muted" } }}
      rightFormat={dual ? "percent" : undefined}
      curve={lit<"monotone" | "linear" | "step" | "natural">(p.curve)}
      legend={legendOf(p.legend)}
    />
  );
}

const categoryControls = (seriesDefault: number, pointsDefault: number, pointsMax: number, pointsLabel: string): Control[] => [
  { name: "seriesCount", kind: "number", default: String(seriesDefault), description: "Series in the sample (1–3)." },
  { name: "points", kind: "number", default: String(pointsDefault), description: `${pointsLabel} (up to ${pointsMax}).` },
  legendControl,
  gridControl,
];

/** `<Name head attrs />` for a chart, with playground-only controls taken out. */
const chartCode = (name: string, head: string, attrs: string, ...extras: string[]) => `<${tag(name, head, fixBools(strip(attrs, ...extras)))} />`;

/* -------------------------------------------------------------------------- */
/* The Chart primitives on recharts                                           */
/* -------------------------------------------------------------------------- */

const spendPerDay = [18, 21, 22, 23, 13, 11, 24, 26, 27, 25, 15, 13, 29, 31].map((input, i) => ({ day: `Dec ${i + 1}`, input, output: Math.round(input * 0.42), budget: 32 }));

function ChartStage(p: Props) {
  const config = {
    input: { label: "Input tokens", tone: lit<Tone>(p.tone) },
    output: { label: "Output tokens" },
    budget: { label: "Daily budget", tone: "highlight" },
  } satisfies ChartConfig;
  return (
    <ChartContainer config={config} aria-label="Token spend per day, input and output, against a $32 daily budget" className="aspect-[2/1]">
      <RechartsLineChart data={spendPerDay} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        {p.grid ? <CartesianGrid vertical={false} /> : null}
        <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v: number) => `$${v}`} />
        <Line dataKey="input" stroke="var(--color-input)" strokeWidth={1.5} dot={false} type="monotone" isAnimationActive={false} />
        <Line dataKey="output" stroke="var(--color-output)" strokeWidth={1.5} dot={false} type="monotone" isAnimationActive={false} />
        {p.budget ? <Line dataKey="budget" stroke="var(--color-budget)" strokeWidth={1} strokeDasharray="4 4" dot={false} activeDot={false} isAnimationActive={false} /> : null}
        <ChartTooltip
          defaultIndex={p.tooltipOpen ? 8 : undefined}
          content={<ChartTooltipContent indicator={lit<"line" | "dot" | "dashed">(p.indicator)} showTotal={p.showTotal === true} valueFormatter={(v) => usd(Number(v))} />}
        />
        {p.legend ? <ChartLegend content={<ChartLegendContent />} /> : null}
      </RechartsLineChart>
    </ChartContainer>
  );
}

/* -------------------------------------------------------------------------- */
/* Data tables                                                                */
/* -------------------------------------------------------------------------- */

interface Order {
  id: string;
  customer: string;
  email: string;
  status: "paid" | "pending" | "shipped" | "refunded";
  channel: "Web" | "App" | "Retail";
  total: number;
  placed: Date;
  gift: boolean;
}

const customers = ["Lucía Romero", "Noah Fischer", "Aiko Tanaka", "Omar Haddad", "Grace Okafor", "Mateo Silva", "Emma Laurent", "Ravi Patel", "Sofia Rossi", "Liam Byrne", "Yara Nasser", "Jonas Berg"];
const orderStatuses: Order["status"][] = ["paid", "shipped", "pending", "paid", "shipped", "refunded"];
const orderChannels: Order["channel"][] = ["Web", "App", "Web", "Retail"];
const orders: Order[] = Array.from({ length: 36 }, (_, i) => {
  const customer = customers[i % customers.length]!;
  return {
    id: `#${10_480 + i}`,
    customer,
    email: `${customer.split(" ")[0]!.toLowerCase()}@example.com`,
    status: orderStatuses[(i * 5) % orderStatuses.length]!,
    channel: orderChannels[i % orderChannels.length]!,
    total: [54, 96, 18, 141, 72, 29, 87, 160, 45, 64][i % 10]!,
    placed: new Date(Date.UTC(2026, 11, 14, 18, 0) - i * 5.5 * 3_600_000),
    gift: i % 4 === 0,
  };
});

const orderColumns: DataTableColumn<Order>[] = [
  { id: "id", header: "Order", accessor: (o) => o.id, primary: true, width: 110, cell: ({ formatted }) => <span className="font-mono text-code">{formatted}</span> },
  {
    id: "customer",
    header: "Customer",
    accessor: (o) => o.customer,
    width: 200,
    cell: ({ row, formatted }) => (
      <span className="grid min-w-0">
        <span className="truncate">{formatted}</span>
        <span className="truncate text-caption text-muted-foreground">{row.email}</span>
      </span>
    ),
  },
  {
    id: "status",
    header: "Status",
    accessor: (o) => o.status,
    type: "select",
    options: [
      { value: "pending", label: "Pending" },
      { value: "paid", label: "Paid" },
      { value: "shipped", label: "Shipped" },
      { value: "refunded", label: "Refunded" },
    ],
    facet: true,
    groupable: true,
    cell: ({ row, formatted }) => <Badge variant={row.status === "refunded" ? "danger" : row.status === "pending" ? "outline" : "neutral"}>{formatted}</Badge>,
  },
  {
    id: "channel",
    header: "Channel",
    accessor: (o) => o.channel,
    type: "select",
    facet: true,
    groupable: true,
    options: [
      { value: "Web", label: "Web" },
      { value: "App", label: "App" },
      { value: "Retail", label: "Retail" },
    ],
  },
  { id: "placed", header: "Placed", accessor: (o) => o.placed, type: "date", format: "date" },
  { id: "gift", header: "Gift", accessor: (o) => o.gift, type: "boolean", facet: true },
  { id: "total", header: "Total", accessor: (o) => o.total, type: "number", format: "currency", currency: "EUR", align: "end", aggregate: "sum" },
];

const statusFilter = (values: string[]): Partial<DataTableState> => ({
  filters: { kind: "group", id: "root", join: "and", children: [{ kind: "condition", id: "facet:status", column: "status", operator: "in", value: values }] },
});
const builderFilter: Partial<DataTableState> = {
  filters: {
    kind: "group",
    id: "root",
    join: "and",
    children: [
      { kind: "condition", id: "c1", column: "total", operator: "gt", value: 50 },
      { kind: "condition", id: "c2", column: "channel", operator: "in", value: ["Web", "App"] },
    ],
  },
};

/** The engine and its provider around a part, as the docs demos build them. */
function OrdersEngine({ defaultState, children }: { defaultState?: Partial<DataTableState>; children: ReactNode }) {
  const table = useDataTableEngine({ columns: orderColumns, data: orders, getRowId: (o) => o.id, getRowLabel: (o) => `order ${o.id}`, defaultState: { pageSize: 6, ...defaultState } });
  return <DataTableProvider table={table}>{children}</DataTableProvider>;
}

/** A plain list of the rows on the current page, so parts that filter or select have something to act on. */
function OrderRows() {
  const table = useDataTable<Order>();
  const rows = table.entries.flatMap((e) => (e.type === "row" ? [e.original] : []));
  return (
    <ul className="grid gap-1.5">
      {rows.map((o) => (
        <li key={o.id} className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2 text-body-sm">
          <span className="grid min-w-0">
            <span className="truncate">{o.customer}</span>
            <span className="font-mono text-caption text-muted-foreground">{o.id}</span>
          </span>
          <span className="tabular-nums">{eur(o.total)}</span>
        </li>
      ))}
    </ul>
  );
}

function DataTableStage(p: Props) {
  const [rows, setRows] = useState(orders);
  return (
    <DataTable
      {...pick(p, "selectable", "toolbar", "pagination", "density", "rowActions", "detail", "bulk", "emptyData", "caption")}
      label={text(p.label) || "Orders"}
      caption={text(p.caption) || undefined}
      columns={orderColumns}
      data={p.emptyData ? [] : rows}
      getRowId={(o) => o.id}
      getRowLabel={(o) => `order ${o.id}`}
      selectable={p.selectable === true}
      toolbar={p.toolbar ? { searchPlaceholder: "Search orders…", actions: <Button size="sm">New order</Button> } : false}
      pagination={p.pagination === true}
      defaultState={{ sort: [{ id: "placed", direction: "desc" }], pageSize: 8, density: lit<"compact" | "comfortable">(p.density) }}
      rowActions={
        p.rowActions
          ? (o) => [
              { label: "Mark as shipped", disabled: o.status !== "paid", onSelect: () => setRows((all) => all.map((r) => (r.id === o.id ? { ...r, status: "shipped" } : r))) },
              { label: "Refund", variant: "destructive", disabled: o.status === "refunded", onSelect: () => setRows((all) => all.map((r) => (r.id === o.id ? { ...r, status: "refunded" } : r))) },
            ]
          : undefined
      }
      renderDetail={p.detail ? (o) => <p className="text-body-sm text-muted-foreground">{o.customer} paid {eur(o.total)} through the {o.channel.toLowerCase()} channel.</p> : undefined}
      bulkActions={
        p.bulk
          ? (_selected, clear) => (
              <>
                <Button size="sm" variant="outline" onClick={clear}>
                  Mark shipped
                </Button>
                <Button size="sm" variant="ghost" onClick={clear}>
                  Print labels
                </Button>
              </>
            )
          : undefined
      }
    />
  );
}

function PaginationStage(p: Props) {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  return (
    <DataTablePagination
      {...pick(p, "rowCount")}
      pageIndex={page}
      pageSize={size}
      rowCount={clamp(p.rowCount, 1284, 0, 1_000_000)}
      onPageChange={setPage}
      onPageSizeChange={(n) => {
        setSize(n);
        setPage(0);
      }}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Other data display                                                         */
/* -------------------------------------------------------------------------- */

const headlines = [
  { headline: "Ship calmer software.", note: "Short, declarative. Highest clarity score." },
  { headline: "Your agents work. You decide.", note: "Names the human moment. Tested best with leads." },
  { headline: "Fewer meetings, more merges.", note: "Playful. Weakest on trust." },
  { headline: "Software that waits for your yes.", note: "Approval-first framing." },
  { headline: "Review less, trust more.", note: "Leans on the audit trail." },
  { headline: "The pull request writes itself.", note: "Bold. Legal flagged it." },
];

const evalItems = [
  { id: "base", name: "Baseline", description: "large-2 · Nov 30" },
  { id: "rag", name: "RAG v3", description: "large-2 + retrieval", badge: "Best overall" },
  { id: "small", name: "Distilled", description: "small-3 · 4× cheaper" },
  { id: "tools", name: "Tool-first", description: "medium-3 + tools" },
];
const evalSections: ComparisonSection[] = [
  {
    id: "quality",
    title: "Quality",
    features: [
      { id: "retrieval", name: "Retrieval accuracy", hint: "Share of 240 questions answered from the right source.", values: { base: "81%", rag: "93%", small: "76%", tools: "88%" } },
      { id: "tool", name: "Tool use", values: { base: "84%", rag: "86%", small: "71%", tools: "92%" } },
    ],
  },
  {
    id: "cost",
    title: "Cost and speed",
    features: [
      { id: "p50", name: "Latency p50", values: { base: "1.8 s", rag: "2.4 s", small: "0.6 s", tools: "2.1 s" } },
      { id: "cost", name: "Cost per 1k tasks", values: { base: "$41", rag: "$47", small: "$11", tools: "$38" } },
    ],
  },
  {
    id: "checks",
    title: "Checks",
    features: [
      { id: "pii", name: "PII filter passed", values: { base: true, rag: true, small: true, tools: true } },
      { id: "regress", name: "No regressions vs. baseline", values: { base: null, rag: true, small: false, tools: true } },
    ],
  },
];

const productFields: CsvImportField[] = [
  { id: "sku", label: "SKU", required: true, unique: true, example: "CH-OAK-01", aliases: ["reference", "ref", "code"] },
  { id: "name", label: "Product name", required: true, example: "Oak dining chair", aliases: ["title", "product"] },
  { id: "price", label: "Price", type: "number", required: true, example: "129.00" },
  { id: "stock", label: "Stock", type: "integer", example: "24", aliases: ["quantity", "qty", "inventory"] },
  { id: "status", label: "Status", type: "enum", options: ["Active", "Draft", "Archived"], example: "Active" },
];
const sampleCsv = [
  "Reference;Title;Price;Qty;Status",
  "CH-OAK-01;Oak dining chair;129.00;24;Active",
  "TB-WAL-02;Walnut side table;189.50;8;Active",
  'LP-BRS-03;"Brass lamp, small";64;12;Draft',
  "RG-WOL-04;Wool rug 160×230;;3;Active",
  "CH-OAK-01;Oak dining chair (dup);129;5;Active",
  "SF-LIN-06;Linen sofa;1299;two;Sold out",
].join("\n");

const stockColumns: EditableGridColumn[] = [
  { id: "sku", header: "SKU", readOnly: true, width: 110 },
  { id: "name", header: "Product", width: 180 },
  { id: "price", header: "Price", type: "number", width: 110, validate: (v) => (typeof v === "number" && v < 0 ? "Price can’t be negative" : null) },
  { id: "stock", header: "Stock", type: "number", width: 100 },
  {
    id: "status",
    header: "Status",
    type: "select",
    width: 130,
    options: [
      { value: "live", label: "Live" },
      { value: "draft", label: "Draft" },
      { value: "archived", label: "Archived" },
    ],
  },
];
const stockRows: EditableGridRow[] = [
  { sku: "MUG-01", name: "Stoneware mug", price: 18, stock: 0, status: "live" },
  { sku: "TEE-02", name: "Organic tee", price: 32, stock: 37, status: "live" },
  { sku: "CAP-03", name: "Canvas cap", price: 24, stock: 74, status: "live" },
  { sku: "BAG-04", name: "Tote bag", price: 15, stock: 111, status: "live" },
  { sku: "BTL-05", name: "Steel bottle", price: 29, stock: 28, status: "draft" },
];

function EditableGridStage(p: Props) {
  const [rows, setRows] = useState(stockRows);
  return <EditableGrid {...p} label={text(p.label) || "Inventory"} columns={stockColumns} rows={rows} onRowsChange={setRows} />;
}

interface Ticket {
  id: string;
  title: string;
  customer: string;
  priority: "urgent" | "normal" | "low";
  age: string;
}
const ticketBoard = (limit: boolean): KanbanColumnData<Ticket>[] => [
  {
    id: "new",
    title: "New",
    items: [
      { id: "T-1042", title: "Refund not received after 10 days", customer: "Lena Ortiz", priority: "urgent", age: "2h" },
      { id: "T-1043", title: "Can't change billing email", customer: "Kofi Mensah", priority: "normal", age: "3h" },
      { id: "T-1046", title: "Export to CSV drops accents", customer: "Aiko Sato", priority: "low", age: "5h" },
    ],
  },
  {
    id: "progress",
    title: "In progress",
    limit: limit ? 2 : undefined,
    items: [
      { id: "T-1038", title: "Login loop on Safari 18", customer: "Marta Ruiz", priority: "urgent", age: "1d" },
      { id: "T-1040", title: "Invoice shows the wrong VAT", customer: "Jonas Berg", priority: "normal", age: "1d" },
    ],
  },
  { id: "waiting", title: "Waiting on customer", items: [{ id: "T-1031", title: "Duplicate charge on May 3", customer: "Priya Nair", priority: "normal", age: "2d" }] },
  { id: "resolved", title: "Resolved", items: [] },
];

function KanbanStage(p: Props) {
  const [columns, setColumns] = useState(() => ticketBoard(p.limit === true));
  return (
    <Kanban
      {...pick(p, "limit", "addCard", "emptyText")}
      aria-label="Support tickets"
      columns={columns}
      onChange={setColumns}
      emptyText={text(p.emptyText) || undefined}
      onAddCard={
        p.addCard
          ? (columnId) =>
              setColumns((cols) => cols.map((c) => (c.id === columnId ? { ...c, items: [...c.items, { id: `T-${1047 + c.items.length}`, title: "New ticket", customer: "Unassigned", priority: "normal", age: "now" }] } : c)))
          : undefined
      }
      renderCard={(t) => (
        <>
          <KanbanCardTitle>{t.title}</KanbanCardTitle>
          <KanbanCardDescription>{t.customer}</KanbanCardDescription>
          <KanbanCardFooter>
            <span className="font-mono text-code">{t.id}</span>
            <span>· {t.age}</span>
            {t.priority === "urgent" && <Badge variant="danger">Urgent</Badge>}
          </KanbanCardFooter>
        </>
      )}
    />
  );
}

const sellers: LeaderboardEntry[] = [
  { id: "s1", name: "Lena Ortiz", subtitle: "Valencia store", score: 182, previousRank: 2 },
  { id: "s2", name: "Sam Okafor", subtitle: "Online", score: 176, previousRank: 1 },
  { id: "s3", name: "Mei Tan", subtitle: "Lisbon store", score: 176, previousRank: 5 },
  { id: "s4", name: "Ravi Iyer", subtitle: "Marketplace", score: 151, previousRank: null },
  { id: "s5", name: "Noor Haddad", subtitle: "Online", score: 140, previousRank: 4 },
  { id: "s6", name: "Jonas Berg", subtitle: "Oslo store", score: 122, previousRank: 6 },
  ...Array.from({ length: 12 }, (_, i) => ({ id: `f${i}`, name: `Seller ${i + 7}`, score: 118 - i * 6, previousRank: i + 8 })),
  { id: "s48", name: "Alex Moreno", subtitle: "Bilbao store", score: 41, previousRank: 23 },
];

type Span = { id: string; name: string; kind: string; ms: number; tokens?: number; children?: Span[] };
const trace: Span[] = [
  {
    id: "run",
    name: "agent.run",
    kind: "run",
    ms: 18_400,
    tokens: 54_100,
    children: [
      { id: "plan", name: "plan", kind: "llm", ms: 2_100, tokens: 6_200 },
      {
        id: "search",
        name: "tool.search_docs",
        kind: "tool",
        ms: 4_800,
        children: [
          { id: "embed", name: "embed query", kind: "llm", ms: 300, tokens: 120 },
          { id: "vector", name: "vector lookup", kind: "db", ms: 900 },
          { id: "rerank", name: "rerank", kind: "llm", ms: 3_400, tokens: 9_800 },
        ],
      },
      { id: "edit", name: "tool.edit_file", kind: "tool", ms: 1_200 },
      { id: "answer", name: "answer", kind: "llm", ms: 10_300, tokens: 37_980 },
    ],
  },
];
const seconds = (n: number) => (n < 1000 ? `${n} ms` : `${(n / 1000).toFixed(1)} s`);

const timelineEvents: { time: string; tone: "event" | "agent" | "human" | "danger"; icon?: ReactNode; title: string; description: string }[] = [
  { time: "14:02", tone: "agent", icon: <GitPullRequest strokeWidth={2} />, title: "Builder opened PR #318", description: "Move session handling into one helper. 3 files, +41 −88." },
  { time: "14:05", tone: "agent", title: "Reviewer requested a migration", description: "The sessions table needs a new index before deploy." },
  { time: "14:09", tone: "human", title: "Ana Ruiz approved the migration", description: "“Run it in the maintenance window.”" },
  { time: "14:31", tone: "danger", title: "Deploy to staging failed", description: "Health check timed out after 30 s." },
  { time: "14:40", tone: "event", icon: <Rocket strokeWidth={2} />, title: "Deploy retried and passed", description: "All checks green." },
];

const descriptionRows = [
  { term: "Run", icon: Hash, details: "run_3a2", mono: true },
  { term: "Model", icon: Bot, details: "claude-opus-5-5", mono: true },
  { term: "Started by", icon: User, details: "Ana Ruiz" },
  { term: "Duration", icon: Clock3, details: "1 min 04 s", mono: true },
  { term: "Cost", icon: CircleDollarSign, details: "$0.42 · 23.4k tokens" },
  { term: "Branch", icon: GitBranch, details: "fix/session-cookie", mono: true },
];

const integrations = [
  { name: "GitHub", detail: "Read and write to 3 repositories", meta: "Synced 2 min ago", Icon: GitBranch, initials: "GH" },
  { name: "Linear", detail: "Create and update issues in ENG", meta: "Synced 1 h ago", Icon: Wrench, initials: "LN" },
  { name: "Stripe", detail: "Read-only: payouts and invoices", meta: "Never synced", Icon: CircleDollarSign, initials: "ST" },
  { name: "Notion", detail: "Search the engineering wiki", meta: "Synced yesterday", Icon: FileCode2, initials: "NO" },
  { name: "Slack", detail: "Post run summaries to #deploys", meta: "Synced 5 min ago", Icon: Activity, initials: "SL" },
];
const svgUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
const thumb = (hue: number) =>
  svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="hsl(${hue} 40% 70%)"/><circle cx="14" cy="14" r="5" fill="#fff8"/><path d="M0 32 14 22l10 6 16-12v24H0z" fill="#0003"/></svg>`);

const invoices = [
  { id: "INV-2041", who: "Paper & Pine", amount: 1240, due: "Dec 18" },
  { id: "INV-2042", who: "Northwind Labs", amount: 860.5, due: "Dec 21" },
  { id: "INV-2043", who: "Casa Muvo", amount: 3105, due: "Jan 2" },
  { id: "INV-2044", who: "Fjord Studio", amount: 412.75, due: "Jan 6" },
  { id: "INV-2045", who: "Kestrel Coffee", amount: 98, due: "Jan 9" },
  { id: "INV-2046", who: "Atlas Freight", amount: 2210, due: "Jan 12" },
];
const money = (n: number) => new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(n);
const presenceStatuses = ["online", "away", "busy", "offline"] as const;
const presenceOf = (v: unknown) => presenceStatuses.find((s) => s === v) ?? "online";

/* -------------------------------------------------------------------------- */
/* Entries                                                                    */
/* -------------------------------------------------------------------------- */

/** Playgrounds for the data area: charts, tables and the components that show values. */
export const data: Record<string, PlaygroundEntry> = {
  /* ---------------------------------------------------------------- charts */
  "bar-chart": {
    render: (p) => <BarChartStage {...p} />,
    extra: [
      ...categoryControls(3, 6, 12, "Months, counting back from December"),
      { name: "highlightLast", kind: "boolean", default: false, description: "highlight: the last month." },
      { name: "reference", kind: "boolean", default: false, description: "referenceLines: a target at €20,000." },
    ],
    override: { label: { default: "Store sales by category and month" } },
    skip: ["format", "emptyMessage"],
    stageClassName: wide,
    code: (attrs) => chartCode("BarChart", 'data={sales} index="month" series={{ apparel: { label: "Apparel" }, home: { label: "Home" }, accessories: { label: "Accessories" } }} valueFormatter={eur}', attrs, "seriesCount", "points", "highlightLast", "reference"),
  },
  "line-chart": {
    render: (p) => <LineChartStage {...p} />,
    extra: [
      ...categoryControls(1, 12, 12, "Months from January"),
      { name: "forecastLast", kind: "boolean", default: false, description: "forecast: the last two months dashed." },
      { name: "reference", kind: "boolean", default: false, description: "referenceLines: a target line." },
    ],
    override: { label: { default: "MRR by month" }, endLabels: { description: "Series names at the line ends. Default auto." } },
    skip: ["format"],
    stageClassName: wide,
    code: (attrs) => chartCode("LineChart", 'data={mrr} index="month" series={{ mrr: { label: "MRR" } }} valueFormatter={usd}', attrs, "seriesCount", "points", "forecastLast", "reference"),
  },
  "area-chart": {
    render: (p) => <AreaChartStage {...p} />,
    extra: [
      ...categoryControls(3, 14, 14, "Days of December"),
      { name: "endLabels", kind: "select", options: ["auto", "true", "false"], default: "", description: "Series names at the area ends. Default auto." },
      { name: "texture", kind: "select", options: ["auto", "true", "false"], default: "", description: "Textures over fills. Default auto: on past two series." },
      { name: "reference", kind: "boolean", default: false, description: "referenceLines: a daily budget." },
      { name: "loading", kind: "boolean", default: false },
    ],
    override: { label: { default: "Token spend by model per day" } },
    stageClassName: wide,
    code: (attrs) => chartCode("AreaChart", 'data={spend} index="day" series={{ sonnet: { label: "Sonnet" }, opus: { label: "Opus" }, haiku: { label: "Haiku" } }} valueFormatter={usd}', attrs, "seriesCount", "points", "reference"),
  },
  "combo-chart": {
    render: (p) => <ComboChartStage {...p} />,
    extra: [
      { name: "label", kind: "text", default: "Orders and conversion rate by week" },
      { name: "mode", kind: "select", options: ["dual", "target"], default: "dual", description: "Sample: a rate on a right axis, or a dashed target on the same axis." },
      { name: "points", kind: "number", default: "8", description: "Weeks (up to 8)." },
      { name: "curve", kind: "select", options: ["monotone", "linear", "step", "natural"], default: "", description: "Shape of the line series." },
      legendControl,
      gridControl,
      { name: "loading", kind: "boolean", default: false },
    ],
    stageClassName: wide,
    code: (attrs, v) =>
      chartCode(
        "ComboChart",
        v.mode === "target"
          ? 'data={weeks} index="week" series={{ orders: { label: "Orders" }, target: { label: "Target", type: "line", dashed: true, tone: "muted" } }}'
          : 'data={weeks} index="week" series={{ orders: { label: "Orders" }, conversion: { label: "Conversion", type: "line", axis: "right" } }} rightFormat="percent"',
        attrs,
        "mode",
        "points",
      ),
  },
  "radar-chart": {
    render: (p) => (
      <RadarChart
        {...pick(p, "seriesCount", "legend")}
        label={text(p.label) || undefined}
        data={evals}
        index="suite"
        series={firstSeries(evalSeries, clamp(p.seriesCount, 2, 1, 3))}
        legend={legendOf(p.legend)}
      />
    ),
    extra: [{ name: "seriesCount", kind: "number", default: "2", description: "Models compared (1–3)." }, legendControl],
    override: { label: { default: "Eval scores by suite" }, max: { default: "100" } },
    stageClassName: medium,
    code: (attrs) => chartCode("RadarChart", 'data={evals} index="suite" series={{ candidate: { label: "Candidate" }, current: { label: "Current model" } }}', attrs, "seriesCount"),
  },
  "scatter-chart": {
    render: (p) => (
      <ScatterChart
        {...pick(p, "mode", "texture", "legend", "reference")}
        label={text(p.label) || undefined}
        data={models}
        x="cost"
        y="score"
        name="model"
        size={p.mode === "bubble" ? "volume" : undefined}
        category={p.mode === "plain" ? undefined : "vendor"}
        xLabel="Cost per 1M tokens"
        yLabel="Eval score"
        sizeLabel="Runs per day"
        xFormatter={usd}
        sizeFormat="compact"
        texture={boolish<"auto">(p.texture)}
        legend={legendOf(p.legend)}
        referenceLines={p.reference ? [{ value: 80, label: "Quality bar" }] : undefined}
      />
    ),
    extra: [
      { name: "mode", kind: "select", options: ["groups", "bubble", "plain"], default: "groups", description: "Sample: grouped by vendor, bubbles sized by volume, or one series." },
      legendControl,
      { name: "reference", kind: "boolean", default: true, description: "referenceLines: a quality bar at 80." },
    ],
    override: { label: { default: "Cost and eval score per model" } },
    skip: ["name", "size", "category"],
    stageClassName: wide,
    code: (attrs, v) =>
      chartCode(
        "ScatterChart",
        `data={models} x="cost" y="score" name="model"${v.mode === "plain" ? "" : ' category="vendor"'}${v.mode === "bubble" ? ' size="volume"' : ""} xLabel="Cost per 1M tokens" yLabel="Eval score"${v.reference ? ' referenceLines={[{ value: 80, label: "Quality bar" }]}' : ""}`,
        attrs,
        "mode",
        "reference",
      ),
  },
  "donut-chart": {
    render: (p) => (
      <DonutChart
        {...pick(p, "count", "legend", "centerLabel")}
        label={text(p.label) || undefined}
        data={referrers.slice(0, clamp(p.count, 5, 1, 8))}
        index="source"
        value="sessions"
        format="compact"
        centerLabel={text(p.centerLabel) || undefined}
        legend={sideLegendOf(p.legend)}
      />
    ),
    extra: [count(5, "Sources in the sample (1–8); past maxParts they fold into Other."), { name: "centerLabel", kind: "text", default: "Sessions", description: "Word under the total." }, sideLegendControl],
    override: { label: { default: "Sessions by source, December" } },
    stageClassName: medium,
    code: (attrs) => chartCode("DonutChart", 'data={referrers} index="source" value="sessions" format="compact"', attrs, "count"),
  },
  "pie-chart": {
    render: (p) => (
      <PieChart
        {...pick(p, "legend")}
        label={text(p.label) || undefined}
        data={[
          { priority: "Low", count: 48 },
          { priority: "Normal", count: 112 },
          { priority: "High", count: 31 },
          { priority: "Urgent", count: 9 },
        ]}
        index="priority"
        value="count"
        legend={sideLegendOf(p.legend)}
      />
    ),
    extra: [{ name: "label", kind: "text", default: "Open support tickets by priority" }, sideLegendControl],
    stageClassName: medium,
    code: (attrs) => chartCode("PieChart", 'data={tickets} index="priority" value="count"', attrs),
  },
  "radial-bar-chart": {
    render: (p) => (
      <RadialBarChart
        {...pick(p, "count", "limits", "legend")}
        label={text(p.label) || undefined}
        data={[
          { resource: "Seats", used: 42, limit: 50 },
          { resource: "Agent runs", used: 7_820, limit: 10_000 },
          { resource: "Storage, GB", used: 61, limit: 100 },
          { resource: "Connectors", used: 3, limit: 10 },
        ].slice(0, clamp(p.count, 4, 1, 4))}
        index="resource"
        value="used"
        maxKey={p.limits ? "limit" : undefined}
        format="compact"
        legend={sideLegendOf(p.legend)}
      />
    ),
    extra: [
      { name: "label", kind: "text", default: "Team plan usage this month" },
      count(4, "Rings (1–4)."),
      { name: "limits", kind: "boolean", default: true, description: "maxKey: each ring against its own plan limit." },
      sideLegendControl,
    ],
    stageClassName: medium,
    code: (attrs, v) => chartCode("RadialBarChart", `data={usage} index="resource" value="used"${v.limits ? ' maxKey="limit"' : ""} format="compact"`, attrs, "count", "limits"),
  },
  "funnel-chart": {
    render: (p) => <FunnelChart {...pick(p, "count", "tone")} label={text(p.label) || undefined} data={checkout.slice(0, clamp(p.count, 5, 2, 5))} index="step" value="count" tone={lit<Tone>(p.tone)} />,
    extra: [{ name: "label", kind: "text", default: "Checkout funnel, December" }, count(5, "Steps (2–5)."), toneControl("pine")],
    stageClassName: medium,
    code: (attrs) => chartCode("FunnelChart", 'data={checkout} index="step" value="count"', attrs, "count"),
  },
  treemap: {
    render: (p) => <Treemap {...pick(p, "grouped")} label={text(p.label) || undefined} data={agentSpend} index="agent" value="spend" group={p.grouped ? "team" : undefined} valueFormatter={usd} />,
    extra: [{ name: "label", kind: "text", default: "Token spend by agent, December" }, { name: "grouped", kind: "boolean", default: true, description: "group: tiles coloured by team." }],
    stageClassName: wide,
    code: (attrs, v) => chartCode("Treemap", `data={agentSpend} index="agent" value="spend"${v.grouped ? ' group="team"' : ""} valueFormatter={usd}`, attrs, "grouped"),
  },
  heatmap: {
    render: (p) => {
      const rest = { ...pick(p, "showValues", "tone", "legend", "unit", "label"), showValues: p.showValues ? true : undefined, tone: lit<Tone>(p.tone), legend: p.legend !== false, label: text(p.label) || undefined };
      if (p.variant !== "matrix") return <Heatmap {...rest} data={contributions} index="date" value="runs" unit={text(p.unit) || undefined} />;
      return p.scale === "diverging" ? (
        <Heatmap {...rest} data={scoreChange} x="model" y="suite" value="delta" xLabel="Model" yLabel="Suite" valueFormatter={(n) => (n > 0 ? `+${n}` : String(n))} />
      ) : (
        <Heatmap {...rest} data={traffic} x="hour" y="day" value="requests" xLabel="Hour" yLabel="Day" format="compact" />
      );
    },
    extra: [
      { name: "label", kind: "text", default: "Agent activity" },
      { name: "unit", kind: "text", default: "runs", description: "Calendar: the unit in the tooltip." },
      toneControl("pine", "Sequential colour."),
      { name: "legend", kind: "boolean", default: true },
      { name: "showValues", kind: "boolean", default: false, description: "Off: automatic (values on matrices up to 12 columns)." },
    ],
    stageClassName: wide,
    code: (attrs, v) =>
      chartCode(
        "Heatmap",
        v.variant === "matrix" ? (v.scale === "diverging" ? 'data={scoreChange} x="model" y="suite" value="delta"' : 'data={traffic} x="hour" y="day" value="requests"') : 'data={runsPerDay} index="date" value="runs"',
        attrs,
      ),
  },
  sparkline: {
    render: (p) => (
      <Sparkline {...pick(p, "points")} data={[212, 230, 198, 260, 301, 288, 342, 330, 360, 412, 398, 430, 441, 452].slice(-clamp(p.points, 14, 2, 14))} label={text(p.label) || undefined} valueFormatter={usd} />
    ),
    extra: [{ name: "points", kind: "number", default: "14", description: "Days (2–14)." }],
    override: { label: { default: "Support triage spend, last 14 days" } },
    skip: ["dataKey"],
    stageClassName: "w-48",
    code: (attrs) => chartCode("Sparkline", "data={spend} valueFormatter={usd}", attrs, "points"),
  },
  gauge: {
    render: (p) => (
      <Gauge
        {...pick(p, "value", "thresholds")}
        label={text(p.label) || "Monthly AI budget used"}
        value={num(p.value, 0.82)}
        max={1}
        format="percent"
        thresholds={
          p.thresholds
            ? [
                { from: 0, status: "good", label: "On track" },
                { from: 0.75, status: "warning", label: "Slow down" },
                { from: 0.95, status: "critical", label: "Budget almost gone" },
              ]
            : undefined
        }
      />
    ),
    extra: [
      { name: "value", kind: "number", default: "0.82", description: "Share of the budget, 0 to 1." },
      { name: "thresholds", kind: "boolean", default: true, description: "Good, warning and critical bands at 0, 0.75 and 0.95." },
    ],
    override: { label: { default: "Monthly AI budget used" } },
    skip: ["min", "max"],
    stageClassName: narrow,
    code: (attrs, v) => `<${tag("Gauge", strip(attrs, "thresholds"), 'max={1} format="percent"', v.thresholds ? 'thresholds={[{ from: 0, status: "good" }, { from: 0.75, status: "warning" }, { from: 0.95, status: "critical" }]}' : "")} />`,
  },
  "progress-ring": {
    render: (p) => (
      <ProgressRing {...pick(p, "value", "children", "showValue")} value={num(p.value, 72)} label={text(p.label) || "Profile complete"} showValue={p.showValue === "true" ? true : p.showValue === "false" ? false : undefined}>
        {text(p.children) || undefined}
      </ProgressRing>
    ),
    extra: [
      { name: "value", kind: "number", default: "72", description: "Out of max (100)." },
      { name: "showValue", kind: "select", options: ["true", "false"], default: "", description: "Default: shown from md up." },
      { name: "children", kind: "text", default: "", description: "Custom centre content, e.g. 3/5." },
    ],
    override: { label: { default: "Profile complete" } },
    skip: ["max"],
    code: (attrs, v) => {
      const a = fixBools(attrs);
      return v.children ? `<${tag("ProgressRing", a)}>${text(v.children)}</ProgressRing>` : `<${tag("ProgressRing", a)} />`;
    },
  },
  "bar-list": {
    render: (p) => (
      <BarList
        {...pick(p, "count", "icons", "tone")}
        aria-label="Sessions by referrer"
        tone={lit<Tone>(p.tone)}
        items={referrers.slice(0, clamp(p.count, 6, 1, 8)).map((r) => ({ name: r.source, value: r.sessions, icon: p.icons ? referrerIcons[r.source] : undefined }))}
      />
    ),
    extra: [count(6, "Rows in the sample (1–8)."), { name: "icons", kind: "boolean", default: true, description: "An icon per row where one fits." }, toneControl("pine", "Colour of the bars.")],
    override: { limit: { default: "5" } },
    stageClassName: medium,
    code: (attrs) => `<${tag("BarList", 'aria-label="Sessions by referrer" items={referrers}', strip(attrs, "count", "icons"))} />`,
  },
  "chart-card": {
    render: (p) => (
      <ChartCard {...pick(p, "delta", "upIsGood", "period", "actions", "footer", "chart")}>
        <ChartCardHeader>
          <ChartCardTitle>
            <TrendingUp aria-hidden="true" />
            Monthly recurring revenue
          </ChartCardTitle>
          <ChartCardDescription>All plans, billed in USD</ChartCardDescription>
          <ChartCardValue>
            {usd(48_200)}
            <ChartCardDelta value={num(p.delta, 0.54)} upIsGood={p.upIsGood !== false} period={text(p.period) || undefined} />
          </ChartCardValue>
          {p.actions ? (
            <ChartCardActions>
              <Button size="sm" variant="outline">
                Export
              </Button>
            </ChartCardActions>
          ) : null}
        </ChartCardHeader>
        <ChartCardContent>
          {p.chart === "bar" ? (
            <BarChart label="MRR by month" data={mrr} index="month" series={{ mrr: { label: "MRR" } }} format="compact" highlight="Dec" height={180} />
          ) : (
            <AreaChart label="MRR by month" data={mrr} index="month" series={{ mrr: { label: "MRR" } }} format="compact" height={180} />
          )}
        </ChartCardContent>
        {p.footer ? (
          <ChartCardFooter>
            <span>Updated 4 minutes ago</span>
            <a href="#mrr-report" className="rounded-xs font-semibold text-foreground underline-offset-4 focus-ring hover:underline">
              Open report
              <ExternalLink aria-hidden="true" className="ms-1 inline size-3.5 align-[-2px]" />
            </a>
          </ChartCardFooter>
        ) : null}
      </ChartCard>
    ),
    extra: [
      { name: "chart", kind: "select", options: ["area", "bar"], default: "area", description: "The chart in ChartCardContent." },
      { name: "delta", kind: "number", default: "0.54", description: "ChartCardDelta value, a ratio." },
      { name: "upIsGood", kind: "boolean", default: true, description: "ChartCardDelta: a rise reads as good." },
      { name: "period", kind: "text", default: "vs January", description: "ChartCardDelta period." },
      { name: "actions", kind: "boolean", default: true, description: "ChartCardActions with a button." },
      { name: "footer", kind: "boolean", default: true, description: "ChartCardFooter." },
    ],
    stageClassName: medium,
    code: (attrs, v) =>
      `<${tag("ChartCard", strip(attrs, "chart", "delta", "upIsGood", "period", "actions", "footer"))}>\n  <ChartCardHeader>\n    <ChartCardTitle><TrendingUp aria-hidden="true" />Monthly recurring revenue</ChartCardTitle>\n    <ChartCardDescription>All plans, billed in USD</ChartCardDescription>\n    <ChartCardValue>\n      $48,200\n      <ChartCardDelta value={${num(Number(v.delta), 0.54)}}${v.upIsGood === false ? " upIsGood={false}" : ""}${v.period ? ` period=${JSON.stringify(v.period)}` : ""} />\n    </ChartCardValue>${v.actions ? '\n    <ChartCardActions><Button size="sm" variant="outline">Export</Button></ChartCardActions>' : ""}\n  </ChartCardHeader>\n  <ChartCardContent>\n    <${v.chart === "bar" ? "BarChart" : "AreaChart"} label="MRR by month" data={mrr} index="month" series={{ mrr: { label: "MRR" } }} height={180} />\n  </ChartCardContent>${v.footer ? "\n  <ChartCardFooter>Updated 4 minutes ago</ChartCardFooter>" : ""}\n</ChartCard>`,
  },
  chart: {
    render: (p) => <ChartStage {...p} />,
    extra: [
      { name: "tooltipOpen", kind: "boolean", default: true, description: "Show the tooltip on Dec 9 without hovering (recharts defaultIndex)." },
      { name: "showTotal", kind: "boolean", default: false, description: "ChartTooltipContent: a total row." },
      { name: "legend", kind: "boolean", default: true, description: "ChartLegend with ChartLegendContent." },
      gridControl,
      { name: "budget", kind: "boolean", default: true, description: "A dashed budget line in the highlight tone." },
    ],
    override: { tone: { description: "Tone of the input series in the config." }, indicator: { description: "ChartTooltipContent indicator." } },
    skip: ["config", "initialDimension"],
    stageClassName: wide,
    code: (_attrs, v) =>
      `<ChartContainer config={{ input: { label: "Input tokens"${v.tone ? `, tone: "${text(v.tone)}"` : ""} }, output: { label: "Output tokens" }${v.budget ? ', budget: { label: "Daily budget", tone: "highlight" }' : ""} }} aria-label="Token spend per day">\n  <LineChart data={spend}>\n${v.grid ? "    <CartesianGrid vertical={false} />\n" : ""}    <XAxis dataKey="day" />\n    <YAxis />\n    <Line dataKey="input" stroke="var(--color-input)" dot={false} />\n    <Line dataKey="output" stroke="var(--color-output)" dot={false} />\n${v.budget ? '    <Line dataKey="budget" stroke="var(--color-budget)" strokeDasharray="4 4" dot={false} />\n' : ""}    <ChartTooltip content={<ChartTooltipContent${v.indicator ? ` indicator="${text(v.indicator)}"` : ""}${v.showTotal ? " showTotal" : ""} />} />\n${v.legend ? "    <ChartLegend content={<ChartLegendContent />} />\n" : ""}  </LineChart>\n</ChartContainer>`,
  },

  /* ----------------------------------------------------------- data tables */
  "data-table": {
    render: (p) => <DataTableStage {...p} />,
    extra: [
      { name: "caption", kind: "text", default: "", description: "A visible caption under the table." },
      { name: "density", kind: "select", options: ["compact", "comfortable"], default: "", description: "defaultState.density." },
      { name: "toolbar", kind: "boolean", default: true, description: "Search, facets, filter builder and View menu, with an action." },
      { name: "selectable", kind: "boolean", default: true },
      { name: "bulk", kind: "boolean", default: true, description: "bulkActions for the selected rows." },
      { name: "rowActions", kind: "boolean", default: true, description: "A menu on each row." },
      { name: "detail", kind: "boolean", default: false, description: "renderDetail: an expandable row panel." },
      { name: "pagination", kind: "boolean", default: true },
      { name: "striped", kind: "boolean", default: false },
      { name: "bordered", kind: "boolean", default: false },
      { name: "stickyHeader", kind: "boolean", default: false },
      { name: "stickyFirstColumn", kind: "boolean", default: false },
      { name: "loading", kind: "boolean", default: false },
      { name: "stale", kind: "boolean", default: false, description: "Dim the rows while refetching." },
      { name: "emptyData", kind: "boolean", default: false, description: "No rows: the empty state." },
    ],
    override: { label: { default: "Orders" } },
    skip: ["locale", "exportFilename", "maxHeight"],
    stageClassName: wide,
    code: (attrs, v) =>
      `<${tag(
        "DataTable",
        fixBools(strip(attrs, "caption", "density", "toolbar", "selectable", "bulk", "rowActions", "detail", "pagination", "emptyData")),
        v.caption ? `caption=${JSON.stringify(v.caption)}` : "",
        "columns={columns} data={orders} getRowId={(o) => o.id}",
        v.selectable ? "selectable" : "",
        v.toolbar ? "" : "toolbar={false}",
        v.pagination ? "" : "pagination={false}",
        v.density ? `defaultState={{ density: "${text(v.density)}" }}` : "",
        v.rowActions ? "rowActions={(order) => [...]}" : "",
        v.detail ? "renderDetail={(order) => <OrderLines order={order} />}" : "",
        v.bulk ? 'bulkActions={(selected, clear) => <Button size="sm" onClick={clear}>Mark shipped</Button>}' : "",
      )} />`,
  },
  "data-table-core": {
    render: (p) => (
      <OrdersEngine defaultState={{ pageSize: clamp(p.pageSize, 6, 1, 36), search: text(p.search) }}>
        <div className="grid w-full gap-3">
          {p.toolbar ? <DataTableToolbar viewOptions={false} builder={false} /> : null}
          <OrderRows />
          {p.pagination ? <DataTablePagination pageSizeOptions={[6, 12, 24]} /> : null}
        </div>
      </OrdersEngine>
    ),
    extra: [
      { name: "pageSize", kind: "number", default: "6", description: "defaultState.pageSize." },
      { name: "search", kind: "text", default: "", description: "defaultState.search." },
      { name: "toolbar", kind: "boolean", default: true, description: "A DataTableToolbar on the same engine." },
      { name: "pagination", kind: "boolean", default: true, description: "A DataTablePagination on the same engine." },
    ],
    skip: ["locale"],
    stageClassName: medium,
    code: (_attrs, v) =>
      `const table = useDataTableEngine({ columns, data: orders, getRowId: (o) => o.id, defaultState: { pageSize: ${clamp(Number(v.pageSize), 6, 1, 36)}${v.search ? `, search: ${JSON.stringify(v.search)}` : ""} } });\n\n<DataTableProvider table={table}>${v.toolbar ? "\n  <DataTableToolbar viewOptions={false} builder={false} />" : ""}\n  <ul>{table.entries.map((e) => e.type === "row" ? <OrderCard key={e.id} order={e.original} /> : null)}</ul>${v.pagination ? "\n  <DataTablePagination pageSizeOptions={[6, 12, 24]} />" : ""}\n</DataTableProvider>`,
  },
  "data-table-toolbar": {
    render: (p) => (
      <OrdersEngine defaultState={p.filtered ? statusFilter(["paid"]) : undefined}>
        <div className="grid w-full gap-3">
          <DataTableToolbar {...pick(p, "filtered", "actions")} searchPlaceholder={text(p.searchPlaceholder) || undefined} actions={p.actions ? <Button size="sm">New order</Button> : undefined} />
          <OrderRows />
        </div>
      </OrdersEngine>
    ),
    extra: [
      { name: "searchPlaceholder", kind: "text", default: "Search orders…" },
      { name: "search", kind: "boolean", default: true },
      { name: "facets", kind: "boolean", default: true, description: "A faceted filter button per faceted column." },
      { name: "builder", kind: "boolean", default: true, description: "The AND/OR condition builder." },
      { name: "sortMenu", kind: "boolean", default: false, description: "The sort menu even on wide screens." },
      { name: "chips", kind: "boolean", default: true, description: "Filter chips under the toolbar." },
      { name: "viewOptions", kind: "boolean", default: true, description: "The View menu." },
      { name: "actions", kind: "boolean", default: true, description: "Your actions at the end." },
      { name: "filtered", kind: "boolean", default: true, description: "Start with Status = Paid, so a chip shows." },
    ],
    stageClassName: wide,
    code: (attrs, v) => `<DataTableProvider table={table}>\n  <${tag("DataTableToolbar", fixBools(strip(attrs, "filtered", "actions")), v.actions ? 'actions={<Button size="sm">New order</Button>}' : "")} />\n</DataTableProvider>`,
  },
  "data-table-faceted-filter": {
    render: (p) => (
      <OrdersEngine defaultState={p.preset ? statusFilter(["paid", "shipped"]) : undefined}>
        <DataTableFacetedFilter column={text(p.column) || "status"} title={text(p.title) || undefined} />
      </OrdersEngine>
    ),
    extra: [
      { name: "column", kind: "select", options: ["status", "channel", "gift", "total", "customer", "placed"], default: "status", description: "Column id: select columns list options, numbers a range, booleans yes/no, text a match." },
      { name: "title", kind: "text", default: "", description: "Button text. Default: the column label." },
      { name: "preset", kind: "boolean", default: true, description: "Start with Status = Paid or Shipped." },
    ],
    code: (attrs) => `<DataTableProvider table={table}>\n  <${tag("DataTableFacetedFilter", strip(attrs, "preset"))} />\n</DataTableProvider>`,
  },
  "data-table-filter-builder": {
    render: (p) => (
      <OrdersEngine defaultState={p.preset ? builderFilter : undefined}>
        <div className="grid w-full justify-items-start gap-3">
          <DataTableFilterBuilder />
          {p.chips ? <DataTableFilterChips /> : null}
          {p.panel ? <DataTableFilterBuilderPanel className="w-full rounded-xl border border-border p-3" /> : null}
        </div>
      </OrdersEngine>
    ),
    extra: [
      { name: "preset", kind: "boolean", default: true, description: "Start with two conditions: Total > 50 and Channel is Web or App." },
      { name: "chips", kind: "boolean", default: true, description: "DataTableFilterChips." },
      { name: "panel", kind: "boolean", default: true, description: "DataTableFilterBuilderPanel inline: the panel the button opens." },
    ],
    stageClassName: medium,
    code: (_attrs, v) => `<DataTableProvider table={table}>\n  <DataTableFilterBuilder />${v.chips ? "\n  <DataTableFilterChips />" : ""}${v.panel ? "\n  <DataTableFilterBuilderPanel />" : ""}\n</DataTableProvider>`,
  },
  "data-table-column-header": {
    render: (p) => (
      <OrdersEngine defaultState={p.sorted ? { sort: [{ id: "total", direction: "desc" }, { id: "customer", direction: "asc" }] } : undefined}>
        <div className="grid w-full grid-cols-3 gap-2 rounded-lg border border-border px-2 py-1.5">
          {["customer", "status", "total"].map((id) => (
            <DataTableColumnHeader key={id} column={id} menu={p.menu !== false} />
          ))}
        </div>
      </OrdersEngine>
    ),
    extra: [
      { name: "menu", kind: "boolean", default: true, description: "The column menu (sort, filter, pin, move, group, hide)." },
      { name: "sorted", kind: "boolean", default: true, description: "Start with a two-level sort: Total, then Customer." },
    ],
    skip: ["column"],
    stageClassName: medium,
    code: (_attrs, v) =>
      `<DataTableProvider table={table}>\n${["customer", "status", "total"].map((c) => `  <DataTableColumnHeader column="${c}"${v.menu === false ? " menu={false}" : ""} />`).join("\n")}\n</DataTableProvider>`,
  },
  "data-table-view-options": {
    render: (p) => (
      <OrdersEngine>
        <DataTableViewOptions {...p} exportFilename={text(p.exportFilename) || undefined} />
      </OrdersEngine>
    ),
    override: { exportable: { default: true }, groupable: { default: true }, exportFilename: { default: "orders.csv" } },
    code: (attrs) => `<DataTableProvider table={table}>\n  <${tag("DataTableViewOptions", attrs)} />\n</DataTableProvider>`,
  },
  "data-table-pagination": {
    render: (p) => <PaginationStage {...p} />,
    override: { rowCount: { default: "1284" }, showFirstLast: { default: true } },
    skip: ["pageIndex", "pageSize"],
    stageClassName: wide,
    code: (attrs) => `<${tag("DataTablePagination", "pageIndex={page} pageSize={size}", attrs, "onPageChange={setPage} onPageSizeChange={setSize}")} />`,
  },
  "data-table-bulk-actions": {
    render: (p) => (
      <OrdersEngine defaultState={{ selection: orders.slice(0, clamp(p.selected, 2, 1, 6)).map((o) => o.id) }}>
        {/* The transform makes this box the containing block, so placement="bar" (position: fixed) stays on the stage. */}
        <div className="grid w-full [transform:translateZ(0)] gap-3 pb-16">
          <OrderRows />
          <DataTableBulkActions placement={lit<"floating" | "bar">(p.placement)}>
            {(_rows, clear) => (
              <>
                <Button size="sm" variant="outline" onClick={clear}>
                  Mark shipped
                </Button>
                <Button size="sm" variant="ghost" onClick={clear}>
                  Print labels
                </Button>
              </>
            )}
          </DataTableBulkActions>
        </div>
      </OrdersEngine>
    ),
    extra: [{ name: "selected", kind: "number", default: "2", description: "Rows selected at start (1–6). Clearing the selection hides the bar; change a control to bring it back." }],
    stageClassName: medium,
    code: (attrs) =>
      `<DataTableProvider table={table}>\n  <${tag("DataTableBulkActions", strip(attrs, "selected"))}>\n    {(selected, clear) => (\n      <>\n        <Button size="sm" variant="outline" onClick={clear}>Mark shipped</Button>\n        <Button size="sm" variant="ghost" onClick={clear}>Print labels</Button>\n      </>\n    )}\n  </DataTableBulkActions>\n</DataTableProvider>`,
  },
  "editable-grid": {
    render: (p) => <EditableGridStage {...p} />,
    override: { label: { default: "Inventory" }, rowNumbers: { default: true } },
    stageClassName: wide,
    code: (attrs) => `<${tag("EditableGrid", attrs, "columns={columns} rows={rows} onRowsChange={setRows}")} />`,
  },
  "tree-table": {
    render: (p) => (
      <TreeTable<Span>
        {...pick(p, "expandAll")}
        label={text(p.label) || "Trace"}
        data={trace}
        getId={(s) => s.id}
        getChildren={(s) => s.children}
        defaultExpanded={p.expandAll ? "all" : ["run"]}
        treeColumn={{
          header: "Span",
          cell: (s) => (
            <>
              {s.kind === "tool" ? (
                <Wrench strokeWidth={1.75} aria-hidden="true" className="text-muted-foreground" />
              ) : s.kind === "llm" ? (
                <Sparkles strokeWidth={1.75} aria-hidden="true" className="text-ai" />
              ) : (
                <FileCode2 strokeWidth={1.75} aria-hidden="true" className="text-muted-foreground" />
              )}
              <span className="truncate font-mono text-code">{s.name}</span>
            </>
          ),
        }}
        columns={[
          { id: "kind", header: "Kind", cell: (s) => s.kind, hideBelow: 480 },
          { id: "tokens", header: "Tokens", align: "end", cell: (s) => (s.tokens ? s.tokens.toLocaleString("en") : "—"), hideBelow: 420 },
          { id: "ms", header: "Duration", align: "end", cell: (s) => seconds(s.ms) },
        ]}
      />
    ),
    extra: [{ name: "expandAll", kind: "boolean", default: false, description: 'defaultExpanded="all" instead of the root only.' }],
    override: { label: { default: "Trace" } },
    skip: ["selectedId"],
    stageClassName: medium,
    code: (attrs, v) =>
      `<${tag("TreeTable", strip(attrs, "expandAll"), `data={trace} getId={(s) => s.id} getChildren={(s) => s.children} defaultExpanded={${v.expandAll ? '"all"' : '["run"]'}}`, 'treeColumn={{ header: "Span", cell: (s) => s.name }}', "columns={columns}")} />`,
  },
  "comparison-table": {
    render: (p) => {
      const items = evalItems.slice(0, clamp(p.count, 4, 2, 4));
      const highlight = items.some((i) => i.id === p.highlight) ? text(p.highlight) : undefined;
      return (
        <ComparisonTable
          {...pick(p, "count", "caption", "showCaption", "actions", "grouped", "highlight")}
          caption={text(p.caption) || "Eval comparison"}
          showCaption={p.showCaption === true}
          items={items.map((i) => ({
            ...i,
            action: p.actions ? (
              <Button size="sm" variant={i.id === "rag" ? "primary" : "outline"} className="w-full">
                {i.id === "rag" ? "Promote" : "Open run"}
              </Button>
            ) : undefined,
          }))}
          sections={p.grouped ? evalSections : undefined}
          features={p.grouped ? undefined : evalSections.flatMap((s) => s.features)}
          highlight={highlight}
        />
      );
    },
    extra: [
      { name: "caption", kind: "text", default: "Eval comparison, December run" },
      { name: "showCaption", kind: "boolean", default: true, description: "Show the caption (otherwise it is for screen readers only)." },
      count(4, "Columns compared (2–4)."),
      { name: "grouped", kind: "boolean", default: true, description: "sections instead of a flat features list." },
      { name: "actions", kind: "boolean", default: true, description: "A button under each column." },
    ],
    override: { highlight: { default: "rag", description: "Item id to highlight: base, rag, small or tools." } },
    stageClassName: wide,
    code: (attrs, v) => `<${tag("ComparisonTable", strip(attrs, "count", "grouped", "actions"), "items={items}", v.grouped ? "sections={sections}" : "features={features}")} />`,
  },
  "key-value-table": {
    render: (p) => (
      <KeyValueTable
        {...pick(p, "caption", "showCaption", "hints", "copy")}
        caption={text(p.caption) || "Run details"}
        showCaption={p.showCaption === true}
        entries={[
          { key: "Run id", value: "run_9x2k4", copyValue: p.copy ? "run_9x2k4" : undefined, mono: true },
          { key: "Agent", value: "Builder" },
          { key: "Model", value: "large-2", hint: p.hints ? "Pinned in the project settings" : undefined },
          { key: "Started", value: "14 Dec 2026, 09:12 UTC" },
          { key: "Tokens", value: "48,210 in · 6,904 out" },
          { key: "Trace", value: "https://traces.example.com/run_9x2k4", copyValue: p.copy ? "https://traces.example.com/run_9x2k4" : undefined, mono: true },
        ]}
      />
    ),
    extra: [
      { name: "caption", kind: "text", default: "Run details" },
      { name: "showCaption", kind: "boolean", default: true },
      { name: "copy", kind: "boolean", default: true, description: "copyValue on the id and trace rows: a copy button." },
      { name: "hints", kind: "boolean", default: true, description: "A hint on the model row." },
    ],
    stageClassName: medium,
    code: (attrs) => `<${tag("KeyValueTable", strip(attrs, "copy", "hints"), "entries={entries}")} />`,
  },
  table: {
    render: (p) => {
      const rows = invoices.slice(0, clamp(p.rows, 4, 1, 6));
      return (
        <Table {...pick(p, "rows", "caption", "footer", "selected")} aria-label="Open invoices" className="min-w-[30rem]">
          {p.caption ? <TableCaption>{text(p.caption)}</TableCaption> : null}
          <TableHeader>
            <TableRow>
              <TableHead>Invoice</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-right">Due</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((inv, i) => (
              <TableRow key={inv.id} data-state={p.selected && i === 1 ? "selected" : undefined}>
                <TableCell label="Invoice" className="font-mono text-code">
                  {inv.id}
                </TableCell>
                <TableCell label="Customer">{inv.who}</TableCell>
                <TableCell label="Amount" className="text-right">
                  {money(inv.amount)}
                </TableCell>
                <TableCell label="Due" className="text-right">
                  {inv.due}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          {p.footer ? (
            <TableFooter>
              <TableRow>
                <TableCell colSpan={2}>Total</TableCell>
                <TableCell className="text-right">{money(rows.reduce((s, r) => s + r.amount, 0))}</TableCell>
                <TableCell />
              </TableRow>
            </TableFooter>
          ) : null}
        </Table>
      );
    },
    extra: [
      { name: "rows", kind: "number", default: "4", description: "Invoices (1–6)." },
      { name: "caption", kind: "text", default: "Open invoices", description: "TableCaption. Empty leaves it out." },
      { name: "footer", kind: "boolean", default: true, description: "TableFooter with a total." },
      { name: "selected", kind: "boolean", default: false, description: 'The second row with data-state="selected".' },
    ],
    skip: ["containerProps"],
    stageClassName: medium,
    code: (attrs, v) =>
      `<${tag("Table", strip(attrs, "rows", "caption", "footer", "selected"))}>${v.caption ? `\n  <TableCaption>${text(v.caption)}</TableCaption>` : ""}\n  <TableHeader>\n    <TableRow>\n      <TableHead>Invoice</TableHead>\n      <TableHead>Customer</TableHead>\n      <TableHead className="text-right">Amount</TableHead>\n    </TableRow>\n  </TableHeader>\n  <TableBody>\n    <TableRow>\n      <TableCell label="Invoice">INV-2041</TableCell>\n      <TableCell label="Customer">Paper & Pine</TableCell>\n      <TableCell label="Amount" className="text-right">€1,240.00</TableCell>\n    </TableRow>\n  </TableBody>${v.footer ? "\n  <TableFooter>…</TableFooter>" : ""}\n</Table>`,
  },

  /* --------------------------------------------------------- data display */
  "description-list": {
    render: (p) => (
      <DescriptionList {...pick(p, "count", "icons")}>
        {descriptionRows.slice(0, clamp(p.count, 5, 1, 6)).map((r) => (
          <DescriptionItem key={r.term}>
            <DescriptionTerm>
              {p.icons ? <r.icon strokeWidth={1.75} aria-hidden="true" /> : null}
              {r.term}
            </DescriptionTerm>
            <DescriptionDetails className={r.mono ? "font-mono text-code" : undefined}>{r.details}</DescriptionDetails>
          </DescriptionItem>
        ))}
      </DescriptionList>
    ),
    extra: [count(5, "Items (1–6)."), { name: "icons", kind: "boolean", default: true, description: "An icon in each term." }],
    stageClassName: narrow,
    code: (attrs, v) =>
      `<${tag("DescriptionList", strip(attrs, "count", "icons"))}>\n  <DescriptionItem>\n    <DescriptionTerm>${v.icons ? '<Hash aria-hidden="true" />' : ""}Run</DescriptionTerm>\n    <DescriptionDetails>run_3a2</DescriptionDetails>\n  </DescriptionItem>\n</DescriptionList>`,
  },
  list: {
    render: (p) => {
      const media = lit<"avatar" | "icon" | "image">(p.media) ?? "avatar";
      return (
        <List {...pick(p, "count", "media", "size", "description", "meta", "actions", "groupLabel")} aria-label="Integrations">
          {p.groupLabel ? <ListGroupLabel>Connected</ListGroupLabel> : null}
          {integrations.slice(0, clamp(p.count, 3, 1, 5)).map((i, n) => (
            <ListItem key={i.name} size={lit<"sm" | "md" | "lg">(p.size)}>
              <ListItemMedia variant={media}>
                {media === "icon" ? (
                  <i.Icon strokeWidth={1.75} aria-hidden="true" />
                ) : media === "image" ? (
                  <img src={thumb(n * 70)} alt="" />
                ) : (
                  <Avatar size="sm">
                    <AvatarFallback>{i.initials}</AvatarFallback>
                  </Avatar>
                )}
              </ListItemMedia>
              <ListItemContent>
                <ListItemTitle>{i.name}</ListItemTitle>
                {p.description ? <ListItemDescription>{i.detail}</ListItemDescription> : null}
              </ListItemContent>
              {p.meta ? <ListItemMeta>{i.meta}</ListItemMeta> : null}
              {p.actions ? (
                <ListItemActions>
                  <Button size="sm" variant="outline">
                    Manage
                  </Button>
                </ListItemActions>
              ) : null}
            </ListItem>
          ))}
        </List>
      );
    },
    extra: [
      count(3, "Items (1–5)."),
      { name: "description", kind: "boolean", default: true, description: "ListItemDescription." },
      { name: "meta", kind: "boolean", default: false, description: "ListItemMeta." },
      { name: "actions", kind: "boolean", default: true, description: "ListItemActions with a button." },
      { name: "groupLabel", kind: "boolean", default: false, description: "A ListGroupLabel above the items." },
    ],
    override: { media: { description: "ListItemMedia variant." }, size: { description: "ListItem size." } },
    skip: ["asChild"],
    stageClassName: medium,
    code: (attrs, v) =>
      `<${tag("List", strip(attrs, "count", "media", "size", "description", "meta", "actions", "groupLabel"))}>${v.groupLabel ? "\n  <ListGroupLabel>Connected</ListGroupLabel>" : ""}\n  <ListItem${v.size ? ` size="${text(v.size)}"` : ""}>\n    <ListItemMedia${v.media ? ` variant="${text(v.media)}"` : ""}>…</ListItemMedia>\n    <ListItemContent>\n      <ListItemTitle>GitHub</ListItemTitle>${v.description ? "\n      <ListItemDescription>Read and write to 3 repositories</ListItemDescription>" : ""}\n    </ListItemContent>${v.meta ? "\n    <ListItemMeta>Synced 2 min ago</ListItemMeta>" : ""}${v.actions ? '\n    <ListItemActions><Button size="sm" variant="outline">Manage</Button></ListItemActions>' : ""}\n  </ListItem>\n</List>`,
  },
  timeline: {
    render: (p) => (
      <Timeline {...pick(p, "count", "tone", "icons", "descriptions")}>
        {timelineEvents.slice(0, clamp(p.count, 5, 1, 5)).map((e, i) => (
          <TimelineItem key={e.time} tone={(i === 0 ? lit<"event" | "agent" | "human" | "danger">(p.tone) : undefined) ?? e.tone}>
            {p.timePosition === "inline" ? null : <TimelineTime dateTime={`2026-12-14T${e.time}`}>{e.time}</TimelineTime>}
            <TimelineMarker>{p.icons ? e.icon : null}</TimelineMarker>
            <TimelineContent>
              <TimelineTitle>{e.title}</TimelineTitle>
              {p.descriptions ? <TimelineDescription>{e.description}</TimelineDescription> : null}
              {/* An inline time goes inside the content, after the text. */}
              {p.timePosition === "inline" ? <TimelineTime dateTime={`2026-12-14T${e.time}`}>{e.time}</TimelineTime> : null}
            </TimelineContent>
          </TimelineItem>
        ))}
      </Timeline>
    ),
    extra: [
      count(5, "Events (1–5)."),
      { name: "icons", kind: "boolean", default: true, description: "Icons in two of the markers." },
      { name: "descriptions", kind: "boolean", default: true, description: "TimelineDescription." },
    ],
    override: { tone: { default: "", description: "TimelineItem tone of the first event (the others keep theirs)." } },
    stageClassName: medium,
    code: (attrs, v) =>
      `<${tag("Timeline", strip(attrs, "count", "tone", "icons", "descriptions"))}>\n  <TimelineItem tone="${text(v.tone) || "agent"}">${v.timePosition === "inline" ? "" : '\n    <TimelineTime dateTime="2026-12-14T14:02">14:02</TimelineTime>'}\n    <TimelineMarker>${v.icons ? "<GitPullRequest />" : ""}</TimelineMarker>\n    <TimelineContent>\n      <TimelineTitle>Builder opened PR #318</TimelineTitle>${v.descriptions ? "\n      <TimelineDescription>Move session handling into one helper.</TimelineDescription>" : ""}${v.timePosition === "inline" ? '\n      <TimelineTime dateTime="2026-12-14T14:02">14:02</TimelineTime>' : ""}\n    </TimelineContent>\n  </TimelineItem>\n</Timeline>`,
  },
  stat: {
    render: (p) => (
      <Stat>
        {p.icon ? (
          <StatIcon>
            <CircleDollarSign strokeWidth={1.75} />
          </StatIcon>
        ) : null}
        <StatLabel>{text(p.label)}</StatLabel>
        <StatValue>{text(p.value)}</StatValue>
        {p.showDelta ? <StatDelta value={num(p.delta, 0.08)} upIsGood={p.upIsGood !== false} period={text(p.period) || undefined} /> : null}
        {p.description ? <StatDescription>{text(p.description)}</StatDescription> : null}
        {p.sparkline ? <StatSparkline data={[52, 61, 58, 70, 64, 48, 59]} highlight={p.highlight === true} label="Spend over 7 days" /> : null}
      </Stat>
    ),
    extra: [
      { name: "label", kind: "text", default: "Spend, 7 days", description: "StatLabel." },
      { name: "value", kind: "text", default: "$412.80", description: "StatValue." },
      { name: "showDelta", kind: "boolean", default: true, description: "StatDelta." },
      { name: "delta", kind: "number", default: "0.08", description: "StatDelta value, a ratio." },
      { name: "upIsGood", kind: "boolean", default: false, description: "StatDelta: a rise reads as good." },
      { name: "period", kind: "text", default: "vs last week", description: "StatDelta period." },
      { name: "description", kind: "text", default: "", description: "StatDescription. Empty leaves it out." },
      { name: "sparkline", kind: "boolean", default: true, description: "StatSparkline." },
      { name: "highlight", kind: "boolean", default: false, description: "StatSparkline: mark the last point." },
      { name: "icon", kind: "boolean", default: false, description: "StatIcon." },
    ],
    skip: ["format", "data", "locale"],
    stageClassName: "w-56",
    code: (_attrs, v) =>
      `<Stat>${v.icon ? "\n  <StatIcon><CircleDollarSign /></StatIcon>" : ""}\n  <StatLabel>${text(v.label)}</StatLabel>\n  <StatValue>${text(v.value)}</StatValue>${v.showDelta ? `\n  <StatDelta value={${num(Number(v.delta), 0.08)}}${v.upIsGood === false ? " upIsGood={false}" : ""}${v.period ? ` period=${JSON.stringify(v.period)}` : ""} />` : ""}${v.description ? `\n  <StatDescription>${text(v.description)}</StatDescription>` : ""}${v.sparkline ? `\n  <StatSparkline data={[52, 61, 58, 70, 64, 48, 59]}${v.highlight ? " highlight" : ""} />` : ""}\n</Stat>`,
  },
  "status-dot": {
    render: (p) =>
      p.presence ? (
        <Presence status={presenceOf(p.status)}>
          <Avatar size="lg">
            <AvatarFallback>AL</AvatarFallback>
          </Avatar>
        </Presence>
      ) : (
        <StatusDot {...pick(p, "label", "showLabel", "presence")} status={lit<"online">(p.status) ?? "online"} label={p.showLabel === false ? false : text(p.label) || undefined} />
      ),
    extra: [
      { name: "label", kind: "text", default: "", description: "Custom text. Empty: the status name." },
      { name: "showLabel", kind: "boolean", default: true, description: "Off: label={false}, the dot alone." },
      { name: "presence", kind: "boolean", default: false, description: "Presence on an avatar instead (online, away, busy or offline)." },
    ],
    override: { status: { default: "online" } },
    code: (attrs, v) =>
      v.presence
        ? `<Presence status="${presenceOf(v.status)}">\n  <Avatar size="lg"><AvatarFallback>AL</AvatarFallback></Avatar>\n</Presence>`
        : `<${tag("StatusDot", strip(attrs, "label", "showLabel", "presence"), v.showLabel === false ? "label={false}" : v.label ? `label=${JSON.stringify(v.label)}` : "")} />`,
  },
  kbd: {
    render: (p) => {
      const keys = text(p.keys).split(/\s+/).filter(Boolean);
      return keys.length > 1 || p.group ? (
        <KbdGroup>
          {keys.map((k, i) => (
            <Kbd key={`${k}-${i}`}>{k}</Kbd>
          ))}
        </KbdGroup>
      ) : (
        <Kbd>{keys[0] ?? ""}</Kbd>
      );
    },
    extra: [
      { name: "keys", kind: "text", default: "⌘ K", description: "Keys separated by spaces; more than one makes a KbdGroup." },
      { name: "group", kind: "boolean", default: false, description: "Wrap a single key in KbdGroup too." },
    ],
    code: (_attrs, v) => {
      const keys = text(v.keys).split(/\s+/).filter(Boolean);
      return keys.length > 1 || v.group ? `<KbdGroup>\n${keys.map((k) => `  <Kbd>${k}</Kbd>`).join("\n")}\n</KbdGroup>` : `<Kbd>${keys[0] ?? ""}</Kbd>`;
    },
  },
  "number-format": {
    render: (p) => (
      <span className="text-heading-4">
        <NumberFormat
          {...pick(p, "value", "unit", "signDisplay")}
          value={num(p.value, 1834.5)}
          unit={p.format === "unit" ? text(p.unit) || "millisecond" : undefined}
          signDisplay={lit<NonNullable<Intl.NumberFormatOptions["signDisplay"]>>(p.signDisplay)}
        />
      </span>
    ),
    extra: [
      { name: "value", kind: "number", default: "1834.5" },
      { name: "unit", kind: "text", default: "millisecond", description: 'With format="unit": an Intl unit (gigabyte, kilometer-per-hour…).' },
      { name: "signDisplay", kind: "select", options: ["auto", "always", "exceptZero", "negative", "never"], default: "" },
    ],
    override: { currency: { default: "EUR" } },
    skip: ["locale", "options"],
    code: (attrs, v) => `<${tag("NumberFormat", v.format === "unit" ? attrs : strip(attrs, "unit"))} />`,
  },
  "relative-time": {
    render: (p) => <RelativeTime {...pick(p, "date")} date={text(p.date) || "2026-12-14T09:12:00Z"} now={new Date("2026-12-14T12:00:00Z")} className="font-mono tabular-nums" />,
    extra: [{ name: "date", kind: "text", default: "2026-12-14T09:12:00Z", description: "Compared with a fixed now of 2026-12-14 12:00 UTC." }],
    skip: ["locale", "now"],
    code: (attrs) => `<${tag("RelativeTime", attrs, 'now={new Date("2026-12-14T12:00:00Z")}')} />`,
  },
  countdown: {
    render: (p) => <Countdown {...pick(p, "to", "completedLabel")} to={text(p.to) || "2027-03-01T09:00:00Z"} completedLabel={text(p.completedLabel) || undefined} />,
    extra: [
      { name: "to", kind: "text", default: "2027-03-01T09:00:00Z", description: "The moment it counts down to. A past date shows completedLabel." },
      { name: "completedLabel", kind: "text", default: "Ended", description: "Shown at zero." },
    ],
    override: { label: { default: "Winter sale ends in" } },
    skip: ["locale"],
  },
  "country-flag": {
    render: (p) => <CountryFlag {...p} code={text(p.code) || "KE"} />,
    override: { code: { default: "KE", description: "ISO 3166-1 alpha-2 code." }, size: { default: "lg" } },
    skip: ["locale"],
  },
  emoji: {
    render: (p) => (
      <span className="text-heading-3">
        <Emoji {...p} emoji={text(p.emoji) || "🚀"} />
      </span>
    ),
    override: { emoji: { default: "🚀" }, label: { default: "rocket", description: "Accessible name. Empty: decorative, hidden from screen readers." } },
    skip: ["asChild", "src", "imageUrl"],
  },
  "file-list": {
    render: (p) => (
      <FileList aria-label="Attachments">
        <FileListItem
          {...pick(p, "fileName", "size", "loaded", "error", "meta", "removable", "retry", "others", "href")}
          name={text(p.fileName) || "pricing-model.xlsx"}
          size={num(p.size, 940_000)}
          loaded={p.status === "uploading" ? num(p.loaded, 610_000) : undefined}
          error={p.status === "error" ? text(p.error) || undefined : undefined}
          meta={text(p.meta) || undefined}
          href={text(p.href) || undefined}
          onRemove={p.removable ? () => {} : undefined}
          onRetry={p.retry ? () => {} : undefined}
        />
        {p.others ? (
          <>
            <FileListItem name="q3-board-report-final.pdf" size={4_812_000} status="done" meta="12 pages" onRemove={() => {}} />
            <FileListItem name="launch-teaser.mp4" size={88_400_000} status="processing" meta="Transcoding" />
          </>
        ) : null}
      </FileList>
    ),
    extra: [
      { name: "fileName", kind: "text", default: "pricing-model.xlsx", description: "FileListItem name; the extension picks the icon." },
      { name: "size", kind: "number", default: "940000", description: "Bytes." },
      { name: "loaded", kind: "number", default: "610000", description: 'Bytes sent, with status="uploading".' },
      { name: "error", kind: "text", default: "Over the 100 MB limit", description: 'With status="error".' },
      { name: "meta", kind: "text", default: "", description: "A short note after the size." },
      { name: "href", kind: "text", default: "", description: "Makes the name a link." },
      { name: "removable", kind: "boolean", default: true, description: "onRemove: a remove button." },
      { name: "retry", kind: "boolean", default: true, description: "onRetry: a retry button when it failed." },
      { name: "others", kind: "boolean", default: true, description: "Two more files in other states." },
    ],
    override: { status: { default: "uploading" } },
    skip: ["thumbnail", "category"],
    stageClassName: narrow,
    code: (attrs, v) =>
      `<FileList aria-label="Attachments">\n  <${tag(
        "FileListItem",
        strip(attrs, "fileName", "size", "loaded", "error", "removable", "retry", "others"),
        `name=${JSON.stringify(text(v.fileName) || "pricing-model.xlsx")} size={${num(Number(v.size), 940_000)}}`,
        v.status === "uploading" ? `loaded={${num(Number(v.loaded), 610_000)}}` : "",
        v.status === "error" && v.error ? `error=${JSON.stringify(v.error)}` : "",
        v.removable ? "onRemove={remove}" : "",
        v.retry ? "onRetry={retry}" : "",
      )} />\n</FileList>`,
  },
  kanban: {
    render: (p) => <KanbanStage {...p} />,
    extra: [
      { name: "emptyText", kind: "text", default: "Nothing resolved yet. Drop a ticket here when it is done.", description: "Shown in an empty column." },
      { name: "limit", kind: "boolean", default: true, description: "A WIP limit of 2 on In progress (reached)." },
      { name: "addCard", kind: "boolean", default: true, description: "onAddCard: an Add button under each column." },
    ],
    stageClassName: wide,
    code: (attrs, v) =>
      `<${tag("Kanban", 'aria-label="Support tickets" columns={columns} onChange={setColumns}', strip(attrs, "limit", "addCard"), v.addCard ? "onAddCard={addTicket}" : "", "renderCard={(t) => <KanbanCardTitle>{t.title}</KanbanCardTitle>}")} />`,
  },
  leaderboard: {
    render: (p) => <Leaderboard {...pick(p, "title", "loading", "emptyList")} title={text(p.title) || undefined} entries={p.emptyList ? [] : sellers} loading={p.loading === true} currentId={text(p.currentId) || undefined} />,
    extra: [
      { name: "title", kind: "text", default: "Top sellers" },
      { name: "loading", kind: "boolean", default: false },
      { name: "emptyList", kind: "boolean", default: false, description: "No entries: the empty state." },
    ],
    nodes: {
      period: (
        <SegmentedControl defaultValue="week" aria-label="Period" size="sm">
          <SegmentedControlItem value="week">This week</SegmentedControlItem>
          <SegmentedControlItem value="month">This month</SegmentedControlItem>
        </SegmentedControl>
      ),
      countdown: (
        <span className="inline-flex items-center gap-1.5">
          Ends in <Countdown variant="inline" precision="minute" to="2027-03-01T09:00:00Z" label="Week ends in" />
        </span>
      ),
    },
    nodeCode: { period: "<SegmentedControl …>", countdown: '<Countdown variant="inline" to={end} />' },
    override: { currentId: { default: "s48", description: "Entry id of the viewer: pinned under the list when outside it." }, limit: { default: "6" }, scoreLabel: { default: "orders" } },
    stageClassName: medium,
    code: (attrs) => `<${tag("Leaderboard", strip(attrs, "emptyList"), "entries={sellers}")} />`,
  },
  "csv-import": {
    render: (p) => (
      <CsvImport
        {...pick(p, "title", "sample")}
        title={text(p.title) || undefined}
        noun={["product", "products"]}
        fields={productFields}
        defaultCsv={p.sample ? sampleCsv : undefined}
        defaultFileName="catalogue-december.csv"
        templateFilename="products-template.csv"
        onImport={async (rows, { signal, onProgress }) => {
          for (let done = 0; done < rows.length; ) {
            await new Promise((r) => setTimeout(r, 300));
            if (signal.aborted) return;
            done = Math.min(rows.length, done + 2);
            onProgress(done);
          }
        }}
      />
    ),
    extra: [
      { name: "title", kind: "text", default: "Import products" },
      { name: "sample", kind: "boolean", default: false, description: "defaultCsv: start at the mapping step with a 6-row sample (3 with problems)." },
    ],
    skip: ["maxSize"],
    stageClassName: wide,
    code: (attrs, v) => `<${tag("CsvImport", strip(attrs, "sample"), 'noun={["product", "products"]} fields={fields}', v.sample ? 'defaultCsv={csv} defaultFileName="catalogue-december.csv"' : "", "onImport={importRows}")} />`,
  },
  carousel: {
    render: (p) => (
      <Carousel {...pick(p, "count")} label={text(p.label) || "Generated headline variants"}>
        <CarouselContent className={p.orientation === "vertical" ? "h-56" : undefined}>
          {headlines.slice(0, clamp(p.count, 4, 1, 6)).map((v, i) => (
            <CarouselItem key={v.headline} index={i}>
              <div className="grid h-full min-h-40 content-between gap-4 rounded-2xl border border-border bg-card p-5">
                <Badge variant="ai" className="justify-self-start">
                  Variant {String.fromCharCode(65 + i)}
                </Badge>
                <p className="font-display text-heading-3 text-balance">{v.headline}</p>
                <p className="text-body-sm text-muted-foreground">{v.note}</p>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselControls />
      </Carousel>
    ),
    extra: [count(4, "Slides (1–6).")],
    override: { label: { default: "Generated headline variants" } },
    skip: ["direction", "index"],
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${tag("Carousel", strip(attrs, "count"))}>\n  <CarouselContent${v.orientation === "vertical" ? ' className="h-56"' : ""}>\n    <CarouselItem index={0}>…</CarouselItem>\n    <CarouselItem index={1}>…</CarouselItem>\n  </CarouselContent>\n  <CarouselControls />\n</Carousel>`,
  },
};
