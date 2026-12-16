"use client";

import * as React from "react";
import type { ComponentType } from "react";
import { AtSignIcon, ExternalLinkIcon, GlobeIcon, MailIcon, MicIcon, SearchIcon, TrendingUpIcon, UsersIcon } from "lucide-react";
import {
  BarList,
  ChartCard,
  ChartCardActions,
  ChartCardContent,
  ChartCardDelta,
  ChartCardDescription,
  ChartCardFooter,
  ChartCardHeader,
  ChartCardTitle,
  ChartCardValue,
  DonutChart,
  FunnelChart,
  Gauge,
  Heatmap,
  PieChart,
  ProgressRing,
  RadialBarChart,
  SegmentedControl,
  SegmentedControlItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sparkline,
  Treemap,
} from "@kairos-ds/ui";
import {
  AreaChart,
  BarChart,
  ComboChart,
  LineChart,
  RadarChart,
  ScatterChart,
} from "@kairos-ds/ui/charts";

/* -------------------------------------------------------------------------- */
/* Shared bits                                                                 */
/* -------------------------------------------------------------------------- */

function Variants<V extends string>({ label, value, onChange, options }: { label: string; value: V; onChange: (v: V) => void; options: readonly (readonly [V, string])[] }) {
  return (
    <SegmentedControl size="sm" value={value} onValueChange={(v) => onChange(v as V)} aria-label={label} className="max-w-full justify-self-start overflow-x-auto">
      {options.map(([v, text]) => (
        <SegmentedControlItem key={v} value={v}>
          {text}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}

function DemoFrame({ children }: { children: React.ReactNode }) {
  return <div className="grid w-full min-w-0 gap-4">{children}</div>;
}

/** Deterministic noise, so server and client render the same numbers. */
function noise(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const eur = (n: number) => new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n < 100 && n % 1 !== 0 ? 2 : 0 }).format(n);
const usdCompact = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 }).format(n);
const pct = (n: number) => new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 }).format(n);
const ms = (n: number) => `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n)} ms`;

/* -------------------------------------------------------------------------- */
/* Bar chart: store sales by category                                          */
/* -------------------------------------------------------------------------- */

const salesByMonth = [
  { month: "Jul", apparel: 18_400, home: 9_200, accessories: 6_100 },
  { month: "Aug", apparel: 16_900, home: 8_700, accessories: 5_600 },
  { month: "Sep", apparel: 21_300, home: 10_400, accessories: 7_200 },
  { month: "Oct", apparel: 23_800, home: 12_900, accessories: 7_900 },
  { month: "Nov", apparel: 31_200, home: 17_600, accessories: 11_800 },
  { month: "Dec", apparel: 36_700, home: 21_300, accessories: 14_200 },
];

const marginByLine = [
  { line: "Linen shirts", margin: 8_420 },
  { line: "Wool throws", margin: 6_380 },
  { line: "Ceramic mugs", margin: 3_910 },
  { line: "Leather wallets", margin: 2_150 },
  { line: "Gift cards", margin: 1_260 },
  { line: "Returns and damages", margin: -1_840 },
];

type BarVariant = "grouped" | "stacked" | "percent" | "highlight" | "negative";

function BarChartDemo() {
  const [variant, setVariant] = React.useState<BarVariant>("grouped");
  const categories = { apparel: { label: "Apparel" }, home: { label: "Home" }, accessories: { label: "Accessories" } };
  return (
    <DemoFrame>
      <Variants
        label="Bar chart variant"
        value={variant}
        onChange={setVariant}
        options={[
          ["grouped", "Grouped"],
          ["stacked", "Stacked"],
          ["percent", "100%"],
          ["highlight", "Highlight"],
          ["negative", "Negative"],
        ]}
      />
      {variant === "highlight" ? (
        <BarChart label="Apparel sales by month" data={salesByMonth} index="month" series={{ apparel: { label: "Apparel" } }} valueFormatter={eur} valueLabels highlight="Dec" />
      ) : variant === "negative" ? (
        <BarChart label="Margin by product line, December" data={marginByLine} index="line" orientation="horizontal" series={{ margin: { label: "Margin" } }} valueFormatter={eur} valueLabels height={250} />
      ) : (
        <BarChart
          label="Store sales by category and month"
          data={salesByMonth}
          index="month"
          type={variant}
          series={categories}
          valueFormatter={eur}
          valueLabels={variant === "stacked"}
          referenceLines={variant === "grouped" ? [{ value: 20_000, label: "Target" }] : []}
        />
      )}
    </DemoFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* Line chart: SaaS MRR and churn                                              */
/* -------------------------------------------------------------------------- */

const mrr = [
  { month: "Jan", mrr: 31_200, starter: 6_100, team: 14_800, enterprise: 10_300, churn: 0.031 },
  { month: "Feb", mrr: 32_900, starter: 6_300, team: 15_600, enterprise: 11_000, churn: 0.028 },
  { month: "Mar", mrr: 34_100, starter: 6_200, team: 16_400, enterprise: 11_500, churn: 0.034 },
  { month: "Apr", mrr: 35_800, starter: 6_500, team: 17_100, enterprise: 12_200, churn: 0.026 },
  { month: "May", mrr: 37_400, starter: 6_400, team: 17_900, enterprise: 13_100, churn: 0.022 },
  { month: "Jun", mrr: 38_200, starter: 6_000, team: 18_300, enterprise: 13_900, churn: 0.029 },
  { month: "Jul", mrr: 39_900, starter: 6_200, team: 18_800, enterprise: 14_900, churn: 0.019 },
  { month: "Aug", mrr: 41_300, starter: 6_100, team: 19_400, enterprise: 15_800, churn: 0.021 },
  { month: "Sep", mrr: 43_000, starter: 6_300, team: 20_100, enterprise: 16_600, churn: 0.018 },
  { month: "Oct", mrr: 44_800, starter: 6_400, team: 20_700, enterprise: 17_700, churn: 0.017 },
  { month: "Nov", mrr: 46_100, starter: 6_200, team: 21_200, enterprise: 18_700, churn: 0.02 },
  { month: "Dec", mrr: 48_200, starter: 6_300, team: 21_900, enterprise: 20_000, churn: 0.016 },
  { month: "Jan ’27", mrr: 50_100, starter: 6_400, team: 22_600, enterprise: 21_100, churn: 0.017 },
  { month: "Feb ’27", mrr: 52_300, starter: 6_500, team: 23_300, enterprise: 22_500, churn: 0.016 },
  { month: "Mar ’27", mrr: 54_200, starter: 6_500, team: 24_000, enterprise: 23_700, churn: 0.015 },
];

type LineVariant = "forecast" | "plans" | "churn" | "dots";

function LineChartDemo() {
  const [variant, setVariant] = React.useState<LineVariant>("forecast");
  return (
    <DemoFrame>
      <Variants
        label="Line chart variant"
        value={variant}
        onChange={setVariant}
        options={[
          ["forecast", "Forecast"],
          ["plans", "By plan"],
          ["churn", "Churn band"],
          ["dots", "Steps and dots"],
        ]}
      />
      {variant === "forecast" ? (
        <LineChart
          label="MRR by month, with forecast"
          data={mrr}
          index="month"
          series={{ mrr: { label: "MRR" } }}
          valueFormatter={usd}
          forecast={{ from: "Dec", label: "Forecast" }}
          referenceLines={[{ value: 50_000, label: "Target" }]}
        />
      ) : variant === "plans" ? (
        <LineChart
          label="MRR by plan"
          data={mrr.slice(0, 12)}
          index="month"
          series={{ team: { label: "Team" }, enterprise: { label: "Enterprise" }, starter: { label: "Starter" } }}
          valueFormatter={usd}
          zeroBaseline
        />
      ) : variant === "churn" ? (
        <LineChart
          label="Monthly logo churn"
          data={mrr.slice(0, 12)}
          index="month"
          series={{ churn: { label: "Churn" } }}
          format="percent"
          referenceBands={[{ from: 0, to: 0.02, label: "Healthy, under 2%" }]}
          zeroBaseline
        />
      ) : (
        <LineChart label="Logo churn, month over month" data={mrr.slice(0, 12)} index="month" series={{ churn: { label: "Churn" } }} format="percent" curve="step" dots />
      )}
    </DemoFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* Area chart: agent token spend and latency                                   */
/* -------------------------------------------------------------------------- */

const spendDays = (() => {
  const r = noise(7);
  return Array.from({ length: 21 }, (_, i) => {
    const day = new Date(Date.UTC(2026, 10, 23 + i));
    const weekend = day.getUTCDay() === 0 || day.getUTCDay() === 6;
    const scale = weekend ? 0.55 : 1;
    const opus = Math.round((38 + i * 1.6 + r() * 12) * scale);
    const sonnet = Math.round((64 + i * 2.2 + r() * 18) * scale);
    const haiku = Math.round((14 + i * 0.4 + r() * 6) * scale);
    const p50 = Math.round(820 + r() * 160 - i * 6);
    return { day: day.toISOString().slice(5, 10), opus, sonnet, haiku, p50, p10: Math.round(p50 * 0.55), p90: Math.round(p50 * 1.9 + r() * 200) };
  });
})();

const dayLabel = (v: unknown) => {
  const [m, d] = String(v).split("-");
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(Date.UTC(2026, Number(m) - 1, Number(d)));
};

type AreaVariant = "stacked" | "percent" | "overlap" | "band";

function AreaChartDemo() {
  const [variant, setVariant] = React.useState<AreaVariant>("stacked");
  const models = { sonnet: { label: "Sonnet" }, opus: { label: "Opus" }, haiku: { label: "Haiku" } };
  return (
    <DemoFrame>
      <Variants
        label="Area chart variant"
        value={variant}
        onChange={setVariant}
        options={[
          ["stacked", "Stacked"],
          ["percent", "100%"],
          ["overlap", "Overlap"],
          ["band", "Range band"],
        ]}
      />
      {variant === "band" ? (
        <AreaChart
          label="Agent response latency, p10 to p90 with median"
          data={spendDays}
          index="day"
          indexFormatter={dayLabel}
          series={{ range: { label: "p10 to p90", range: ["p10", "p90"] }, p50: { label: "Median" } }}
          valueFormatter={ms}
          referenceLines={[{ value: 1_500, label: "SLO" }]}
        />
      ) : (
        <AreaChart
          label="Token spend by model per day"
          data={spendDays}
          index="day"
          indexFormatter={dayLabel}
          type={variant === "overlap" ? "default" : variant}
          series={variant === "overlap" ? { sonnet: models.sonnet, opus: models.opus } : models}
          valueFormatter={usd}
        />
      )}
    </DemoFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* Donut and pie                                                               */
/* -------------------------------------------------------------------------- */

const channels = [
  { channel: "Online store", sales: 61_400 },
  { channel: "Marketplace", sales: 24_900 },
  { channel: "Retail", sales: 18_300 },
  { channel: "Wholesale", sales: 9_700 },
];

const referrerIcons: Record<string, React.ReactNode> = {
  "Organic search": <SearchIcon />,
  Direct: <GlobeIcon />,
  Newsletter: <MailIcon />,
  Instagram: <AtSignIcon />,
  "Podcast ads": <MicIcon />,
};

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

type DonutVariant = "donut" | "half" | "fold";

function DonutChartDemo() {
  const [variant, setVariant] = React.useState<DonutVariant>("donut");
  return (
    <DemoFrame>
      <Variants
        label="Donut chart variant"
        value={variant}
        onChange={setVariant}
        options={[
          ["donut", "Donut"],
          ["half", "Half donut"],
          ["fold", "Fold into Other"],
        ]}
      />
      {variant === "fold" ? (
        <DonutChart label="Sessions by source, December" data={referrers} index="source" value="sessions" format="compact" centerLabel="Sessions" />
      ) : (
        <DonutChart label="Sales by channel, Q4" data={channels} index="channel" value="sales" valueFormatter={eur} variant={variant} centerLabel="Q4 sales" />
      )}
    </DemoFrame>
  );
}

function PieChartDemo() {
  return (
    <PieChart
      label="Open support tickets by priority"
      data={[
        { priority: "Low", count: 48 },
        { priority: "Normal", count: 112 },
        { priority: "High", count: 31 },
        { priority: "Urgent", count: 9 },
      ]}
      index="priority"
      value="count"
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Radial bars, gauge, progress ring                                           */
/* -------------------------------------------------------------------------- */

function RadialBarChartDemo() {
  const [variant, setVariant] = React.useState<"full" | "open">("full");
  return (
    <DemoFrame>
      <Variants
        label="Radial bar chart variant"
        value={variant}
        onChange={setVariant}
        options={[
          ["full", "Full rings"],
          ["open", "Open rings"],
        ]}
      />
      <RadialBarChart
        label="Team plan usage this month"
        data={[
          { resource: "Seats", used: 42, limit: 50 },
          { resource: "Agent runs", used: 7_820, limit: 10_000 },
          { resource: "Storage, GB", used: 61, limit: 100 },
          { resource: "Connectors", used: 3, limit: 10 },
        ]}
        index="resource"
        value="used"
        maxKey="limit"
        format="compact"
        sweep={variant === "open" ? 270 : 360}
      />
    </DemoFrame>
  );
}

function GaugeDemo() {
  const [variant, setVariant] = React.useState<"good" | "warning" | "critical">("warning");
  const value = { good: 0.46, warning: 0.82, critical: 0.97 }[variant];
  return (
    <DemoFrame>
      <Variants
        label="Gauge value"
        value={variant}
        onChange={setVariant}
        options={[
          ["good", "46%"],
          ["warning", "82%"],
          ["critical", "97%"],
        ]}
      />
      <div className="grid gap-8 sm:grid-cols-2">
        <Gauge
          label="Monthly AI budget used"
          value={value}
          max={1}
          format="percent"
          thresholds={[
            { from: 0, status: "good", label: "On track" },
            { from: 0.75, status: "warning", label: "Slow down" },
            { from: 0.95, status: "critical", label: "Budget almost gone" },
          ]}
        />
        <Gauge
          label="p95 latency"
          value={{ good: 640, warning: 1_180, critical: 1_740 }[variant]}
          max={2_000}
          valueFormatter={ms}
          thresholds={[
            { from: 0, status: "good", label: "Within SLO" },
            { from: 1_000, status: "warning", label: "Close to SLO" },
            { from: 1_500, status: "critical", label: "SLO breached" },
          ]}
        />
      </div>
    </DemoFrame>
  );
}

function ProgressRingDemo() {
  return (
    <div className="grid w-full gap-6">
      <div className="flex flex-wrap items-center gap-6">
        <ProgressRing value={72} label="Profile complete" size="lg" />
        <ProgressRing value={3} max={5} label="Onboarding steps done" size="lg" valueText="3 of 5 steps">
          3/5
        </ProgressRing>
        <ProgressRing value={100} label="Import finished" size="md" tone="green" />
        <ProgressRing value={18} label="Storage used" size="md" />
        <ProgressRing value={88} label="Seats used" size="sm" tone="blue" />
      </div>
      <ul className="grid max-w-md gap-2">
        {[
          ["Connect a data source", 100],
          ["Invite your team", 60],
          ["Ship the first agent", 15],
        ].map(([task, v]) => (
          <li key={task} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2 text-body-sm">
            <ProgressRing value={Number(v)} label={String(task)} size="sm" />
            <span className="flex-1">{task}</span>
            <span className="font-mono text-caption tabular-nums text-muted-foreground">{v}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Radar and scatter: evals and model choice                                   */
/* -------------------------------------------------------------------------- */

const evals = [
  { suite: "Coding", current: 82, candidate: 88, baseline: 71 },
  { suite: "Tool use", current: 76, candidate: 85, baseline: 64 },
  { suite: "Retrieval", current: 88, candidate: 84, baseline: 79 },
  { suite: "Reasoning", current: 79, candidate: 86, baseline: 70 },
  { suite: "Safety", current: 93, candidate: 94, baseline: 90 },
  { suite: "Latency", current: 71, candidate: 62, baseline: 83 },
];

function RadarChartDemo() {
  const [variant, setVariant] = React.useState<"two" | "three" | "circle">("two");
  return (
    <DemoFrame>
      <Variants
        label="Radar chart variant"
        value={variant}
        onChange={setVariant}
        options={[
          ["two", "Two models"],
          ["three", "With baseline"],
          ["circle", "Circle grid"],
        ]}
      />
      <RadarChart
        label="Eval scores by suite"
        data={evals}
        index="suite"
        max={100}
        gridShape={variant === "circle" ? "circle" : "polygon"}
        series={
          variant === "three"
            ? { candidate: { label: "Candidate" }, current: { label: "Current model" }, baseline: { label: "Baseline" } }
            : { candidate: { label: "Candidate" }, current: { label: "Current model" } }
        }
      />
    </DemoFrame>
  );
}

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

function ScatterChartDemo() {
  const [variant, setVariant] = React.useState<"scatter" | "bubble" | "groups">("groups");
  return (
    <DemoFrame>
      <Variants
        label="Scatter chart variant"
        value={variant}
        onChange={setVariant}
        options={[
          ["groups", "By vendor"],
          ["bubble", "Bubbles by volume"],
          ["scatter", "Plain"],
        ]}
      />
      <ScatterChart
        label="Cost and eval score per model"
        data={models}
        x="cost"
        y="score"
        name="model"
        size={variant === "bubble" ? "volume" : undefined}
        category={variant === "scatter" ? undefined : "vendor"}
        xLabel="Cost per 1M tokens"
        yLabel="Eval score"
        sizeLabel="Runs per day"
        xFormatter={usd}
        sizeFormat="compact"
        referenceLines={[{ value: 80, label: "Quality bar" }]}
      />
    </DemoFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* Combo and funnel: the store                                                 */
/* -------------------------------------------------------------------------- */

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

function ComboChartDemo() {
  const [variant, setVariant] = React.useState<"dual" | "target">("dual");
  return (
    <DemoFrame>
      <Variants
        label="Combo chart variant"
        value={variant}
        onChange={setVariant}
        options={[
          ["dual", "Rate on a second axis"],
          ["target", "Target on one axis"],
        ]}
      />
      {variant === "dual" ? (
        <ComboChart
          label="Orders and conversion rate by week"
          data={weeks}
          index="week"
          series={{ orders: { label: "Orders" }, conversion: { label: "Conversion", type: "line", axis: "right" } }}
          rightFormat="percent"
        />
      ) : (
        <ComboChart
          label="Orders against target by week"
          data={weeks}
          index="week"
          series={{ orders: { label: "Orders" }, target: { label: "Target", type: "line", dashed: true, tone: "muted" } }}
        />
      )}
    </DemoFrame>
  );
}

const checkout = [
  { step: "Viewed a product", count: 48_210 },
  { step: "Added to cart", count: 9_120 },
  { step: "Started checkout", count: 4_380 },
  { step: "Entered payment", count: 3_270 },
  { step: "Paid", count: 2_840 },
];

function FunnelChartDemo() {
  const [align, setAlign] = React.useState<"start" | "center">("start");
  return (
    <DemoFrame>
      <Variants
        label="Funnel alignment"
        value={align}
        onChange={setAlign}
        options={[
          ["start", "Aligned"],
          ["center", "Centred"],
        ]}
      />
      <FunnelChart label="Checkout funnel, December" data={checkout} index="step" value="count" align={align} />
    </DemoFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* Treemap and heatmap                                                         */
/* -------------------------------------------------------------------------- */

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

function TreemapDemo() {
  const [variant, setVariant] = React.useState<"team" | "flat">("team");
  return (
    <DemoFrame>
      <Variants
        label="Treemap variant"
        value={variant}
        onChange={setVariant}
        options={[
          ["team", "By team"],
          ["flat", "One tone"],
        ]}
      />
      <Treemap label="Token spend by agent, December" data={agentSpend} index="agent" value="spend" group={variant === "team" ? "team" : undefined} valueFormatter={usd} />
    </DemoFrame>
  );
}

const contributions = (() => {
  const r = noise(42);
  const start = new Date(2025, 11, 15);
  return Array.from({ length: 365 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const weekend = d.getDay() === 0 || d.getDay() === 6;
    const busy = r();
    const runs = weekend ? (busy > 0.8 ? Math.round(r() * 4) : 0) : busy > 0.18 ? Math.round(1 + r() * 9 + (busy > 0.9 ? 12 : 0)) : 0;
    return { date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, runs };
  });
})();

const hours = ["00", "03", "06", "09", "12", "15", "18", "21"];
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const traffic = (() => {
  const r = noise(11);
  return weekdays.flatMap((day, di) =>
    hours.map((hour, hi) => {
      const office = hi >= 3 && hi <= 6 ? 1 : 0.35;
      const weekend = di >= 5 ? 0.45 : 1;
      return { day, hour: `${hour}:00`, requests: Math.round((180 + r() * 120) * office * weekend * 10) };
    }),
  );
})();

const scoreChange = ["Coding", "Tool use", "Retrieval", "Reasoning", "Safety"].flatMap((suite, si) =>
  ["Atlas M", "Fjord 70B", "Kestrel", "Tern Flash"].map((model, mi) => ({ suite, model, delta: [[4, -2, 6, 1], [9, 3, -4, 2], [-3, 1, 2, -6], [5, 7, -1, 3], [0, -1, 2, -2]][si]![mi]! })),
);

function HeatmapDemo() {
  const [variant, setVariant] = React.useState<"calendar" | "matrix" | "diverging">("calendar");
  return (
    <DemoFrame>
      <Variants
        label="Heatmap variant"
        value={variant}
        onChange={setVariant}
        options={[
          ["calendar", "Calendar"],
          ["matrix", "Hour by day"],
          ["diverging", "Diverging"],
        ]}
      />
      {variant === "calendar" ? (
        <Heatmap label="Agent runs per day, last 12 months" data={contributions} index="date" value="runs" unit="runs" />
      ) : variant === "matrix" ? (
        <Heatmap label="API requests by hour and weekday" variant="matrix" data={traffic} x="hour" y="day" value="requests" xLabel="Hour" yLabel="Day" format="compact" />
      ) : (
        <Heatmap
          label="Eval score change by model and suite, points"
          variant="matrix"
          scale="diverging"
          data={scoreChange}
          x="model"
          y="suite"
          value="delta"
          xLabel="Model"
          yLabel="Suite"
          valueFormatter={(n) => (n > 0 ? `+${n}` : String(n))}
        />
      )}
    </DemoFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* Sparkline and bar list                                                      */
/* -------------------------------------------------------------------------- */

function SparklineDemo() {
  const rows = [
    { name: "Support triage", value: "$4,820", data: [212, 230, 198, 260, 301, 288, 342, 330, 360, 412, 398, 430, 441, 452], variant: "area" as const },
    { name: "Code review", value: "$6,310", data: [520, 498, 530, 512, 470, 455, 430, 441, 420, 402, 398, 380, 371, 365], variant: "line" as const },
    { name: "Lead research", value: "$2,260", data: [140, 160, 90, 180, 210, 60, 70, 150, 190, 170, 220, 80, 60, 240], variant: "bar" as const, highlight: true },
  ];
  return (
    <div tabIndex={0} role="region" aria-label="Agent spend" className="w-full overflow-x-auto rounded-xs outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring">
      <table className="w-full min-w-[28rem] text-body-sm">
        <thead>
          <tr className="border-b border-border text-caption text-muted-foreground">
            <th className="py-2 text-start font-medium">Agent</th>
            <th className="py-2 text-end font-medium">Spend</th>
            <th className="w-40 py-2 ps-6 text-start font-medium">Last 14 days</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} className="border-b border-border last:border-0">
              <td className="py-2.5">{r.name}</td>
              <td className="py-2.5 text-end font-mono text-code tabular-nums">{r.value}</td>
              <td className="py-2.5 ps-6">
                <Sparkline data={r.data} variant={r.variant} highlight={r.highlight} label={`${r.name} spend, last 14 days`} valueFormatter={usd} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BarListDemo() {
  const [variant, setVariant] = React.useState<"pages" | "referrers">("pages");
  return (
    <DemoFrame>
      <Variants
        label="Bar list example"
        value={variant}
        onChange={setVariant}
        options={[
          ["pages", "Top pages"],
          ["referrers", "Referrers"],
        ]}
      />
      {variant === "pages" ? (
        <BarList
          aria-label="Top pages by visits"
          format="compact"
          limit={5}
          items={[
            { name: "/pricing", value: 18_420, href: "#pricing" },
            { name: "/docs/agents/tool-calls", value: 9_310, href: "#tool-calls" },
            { name: "/", value: 8_870, href: "#home" },
            { name: "/blog/approvals-that-respect-time", value: 4_120, href: "#blog" },
            { name: "/changelog", value: 2_640, href: "#changelog" },
            { name: "/docs/install", value: 2_210, href: "#install" },
            { name: "/careers", value: 610, href: "#careers" },
          ]}
        />
      ) : (
        <BarList aria-label="Sessions by referrer" showShare tone="blue" items={referrers.map((r) => ({ name: r.source, value: r.sessions, icon: referrerIcons[r.source] }))} />
      )}
    </DemoFrame>
  );
}

/* -------------------------------------------------------------------------- */
/* Chart card                                                                  */
/* -------------------------------------------------------------------------- */

function ChartCardDemo() {
  const [period, setPeriod] = React.useState("12m");
  const months = period === "6m" ? mrr.slice(6, 12) : mrr.slice(0, 12);
  const first = months[0]!.mrr;
  const last = months[months.length - 1]!.mrr;
  return (
    <div className="grid w-full gap-4 lg:grid-cols-2">
      <ChartCard>
        <ChartCardHeader>
          <ChartCardTitle>
            <TrendingUpIcon aria-hidden="true" />
            Monthly recurring revenue
          </ChartCardTitle>
          <ChartCardDescription>All plans, billed in USD</ChartCardDescription>
          <ChartCardValue>
            {usd(last)}
            <ChartCardDelta value={(last - first) / first} period={period === "6m" ? "vs June" : "vs January"} />
          </ChartCardValue>
          <ChartCardActions>
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger aria-label="Period" className="h-8 w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="6m">Last 6 months</SelectItem>
                <SelectItem value="12m">Last 12 months</SelectItem>
              </SelectContent>
            </Select>
          </ChartCardActions>
        </ChartCardHeader>
        <ChartCardContent>
          <AreaChart label="MRR by month" data={months} index="month" series={{ mrr: { label: "MRR" } }} valueFormatter={usdCompact} height={180} />
        </ChartCardContent>
        <ChartCardFooter>
          <span>Updated 4 minutes ago</span>
          <a href="#mrr-report" className="rounded-xs font-semibold text-foreground underline-offset-4 focus-ring hover:underline">
            Open report

            <ExternalLinkIcon aria-hidden="true" className="ms-1 inline size-3.5 align-[-2px]" />
          </a>
        </ChartCardFooter>
      </ChartCard>
      <ChartCard>
        <ChartCardHeader>
          <ChartCardTitle>
            <UsersIcon aria-hidden="true" />
            Logo churn
          </ChartCardTitle>
          <ChartCardDescription>Accounts lost per month</ChartCardDescription>
          <ChartCardValue>
            1.6%
            <ChartCardDelta value={-0.2} upIsGood={false} period="vs November" />
          </ChartCardValue>
        </ChartCardHeader>
        <ChartCardContent>
          <BarChart label="Churn by month" data={mrr.slice(0, 12)} index="month" series={{ churn: { label: "Churn" } }} format="percent" highlight="Dec" height={180} />
        </ChartCardContent>
      </ChartCard>
    </div>
  );
}

/** slug → demo for the charts area. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  "bar-chart": { Demo: BarChartDemo },
  "line-chart": { Demo: LineChartDemo },
  "area-chart": { Demo: AreaChartDemo },
  "donut-chart": { Demo: DonutChartDemo },
  "pie-chart": { Demo: PieChartDemo },
  "radial-bar-chart": { Demo: RadialBarChartDemo },
  "radar-chart": { Demo: RadarChartDemo },
  "scatter-chart": { Demo: ScatterChartDemo },
  "combo-chart": { Demo: ComboChartDemo },
  "funnel-chart": { Demo: FunnelChartDemo },
  treemap: { Demo: TreemapDemo },
  heatmap: { Demo: HeatmapDemo },
  sparkline: { Demo: SparklineDemo },
  gauge: { Demo: GaugeDemo },
  "bar-list": { Demo: BarListDemo },
  "progress-ring": { Demo: ProgressRingDemo },
  "chart-card": { Demo: ChartCardDemo },
};
