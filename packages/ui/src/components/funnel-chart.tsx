"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatPercent } from "../lib/format.ts";
import { ArrowDownIcon } from "../lib/icons.tsx";
import { useLocale } from "./locale-provider.tsx";
import { ChartFrame, chartTones, defaultChartLabels, useChartFormatter, type ChartBaseProps, type ChartLabels, type ChartTone } from "../lib/chart-core.tsx";

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** The chart frame's words plus the funnel's own: its generated summary, point text, table and drop-off. */
export interface FunnelChartLabels extends ChartLabels {
  /** The kind at the start of the summary; ChartLabels.kind wins. */
  chart: string;
  /** "Funnel chart, signups, 4 steps from Visited 1,000 to Paid 120, 12% overall." */
  summary: (kind: string, label: string | undefined, steps: number, first: { name: string; value: string }, last: { name: string; value: string }, overall: string) => string;
  /** Appended to the summary: the step with the biggest drop. */
  biggestDrop: (step: string, lost: string) => string;
  noData: string;
  /** Keyboard text of a step; previous is undefined on the first step. */
  point: (name: string, value: string, ofFirst: string, firstName: string, previous: { share: string; name: string } | undefined) => string;
  /** Replaces ChartLabels.position for steps. */
  step: (index: number, total: number) => string;
  columns: [step: string, count: string, ofFirst: string, fromPrevious: string];
  /** Tooltip: share of the previous step; the share is already styled. */
  ofPrevious: (share: React.ReactNode, previous: string) => React.ReactNode;
  continue: string;
  lost: string;
}

export const defaultFunnelChartLabels: FunnelChartLabels = {
  ...defaultChartLabels,
  chart: "Funnel chart",
  summary: (kind, label, n, first, last, overall) => `${kind}${label ? `, ${lowerFirst(label)}` : ""}, ${n} steps from ${first.name} ${first.value} to ${last.name} ${last.value}, ${overall} overall.`,
  biggestDrop: (step, lost) => ` Biggest drop before ${step}: ${lost} lost.`,
  noData: "Funnel chart, no data.",
  point: (name, value, ofFirst, firstName, previous) => `${name}: ${value}, ${ofFirst} of ${firstName}${previous ? `, ${previous.share} of ${previous.name}` : ""}.`,
  step: (i, n) => `Step ${i} of ${n}.`,
  columns: ["Step", "Count", "Of first step", "From previous step"],
  ofPrevious: (share, previous) => <>{share} of {previous}</>,
  continue: "continue",
  lost: "lost",
};

export interface FunnelChartProps<T extends object> extends Omit<ChartBaseProps<T>, "legend" | "height" | "texture"> {
  /** The field that names each step, in order: "Visited", "Added to cart", "Paid". */
  index: keyof T & string;
  /** The field with how many reached the step. */
  value: keyof T & string;
  /** "start" aligns bars to the left; "center" draws the classic funnel. Default "start". */
  align?: "start" | "center";
  /** Tone of the ordinal ramp. Default "pine". */
  tone?: ChartTone;
  /** Show the drop-off between steps. Default true. */
  dropOff?: boolean;
  /** Every string, including the generated summary, for translation. */
  labels?: Partial<FunnelChartLabels>;
}

/**
 * Conversion steps as bars that shrink from the first step, with the share
 * kept and the drop-off between each pair. The ramp is one hue, darker to
 * lighter, because the steps have an order.
 */
export function FunnelChart<T extends object>({
  data,
  index,
  value,
  align = "start",
  tone = "pine",
  dropOff = true,
  label,
  "aria-label": ariaLabel,
  valueFormatter,
  format,
  indexFormatter,
  tooltip = true,
  loading,
  emptyMessage,
  animate = true,
  initialDimension,
  labels: labelsProp,
  ...props
}: FunnelChartProps<T>) {
  void initialDimension;
  const { locale } = useLocale();
  const l = { ...defaultFunnelChartLabels, ...labelsProp };
  const fmt = useChartFormatter(valueFormatter, format);
  const [active, setActive] = React.useState<number | null>(null);
  const rows = data as unknown as Record<string, unknown>[];
  // A step with no count (null, NaN, Infinity) keeps its place but reads "—": never 0, never a drop.
  const steps = rows.map((r) => {
    const raw = r[value] == null || r[value] === "" ? NaN : Number(r[value]);
    return { name: indexFormatter ? indexFormatter(r[index]) : String(r[index]), value: Number.isFinite(raw) ? Math.max(0, raw) : null };
  });
  const first = steps[0]?.value ?? null;
  const pct = (n: number | null) => (n == null ? "—" : formatPercent(n, locale, { maximumFractionDigits: 1 }));
  const num = (v: number | null) => (v == null ? "—" : fmt(v));
  const ofFirst = (v: number | null) => (v == null || first == null ? null : first ? v / first : 0);
  const conv = (i: number): number | null => {
    const prev = steps[i - 1]?.value ?? null;
    const cur = steps[i]!.value;
    if (i === 0) return 1;
    if (prev == null || cur == null) return null;
    return prev ? cur / prev : 1;
  };
  const last = steps[steps.length - 1];
  const worst = steps.slice(1).reduce<{ i: number; rate: number } | null>((a, _, k) => {
    const i = k + 1;
    const rate = conv(i);
    return rate != null && (!a || rate < a.rate) ? { i, rate } : a;
  }, null);
  const summary =
    ariaLabel ??
    (steps.length
      ? `${l.summary(l.kind ?? l.chart, label, steps.length, { name: steps[0]!.name, value: num(first) }, { name: last!.name, value: num(last!.value) }, pct(ofFirst(last!.value)))}${worst ? l.biggestDrop(steps[worst.i]!.name, pct(1 - worst.rate)) : ""}`
      : l.noData);
  const ramp = (i: number) => {
    const t = steps.length > 1 ? i / (steps.length - 1) : 0;
    return `color-mix(in oklab, ${chartTones[tone]} ${Math.round(100 - t * 45)}%, var(--chart-surface, var(--color-card)))`;
  };
  const activeStep = active != null ? steps[active] : undefined;

  return (
    <ChartFrame
      data-slot="funnel-chart"
      data-align={align}
      summary={summary}
      tableCaption={label ?? summary}
      table={{
        columns: [...l.columns],
        rows: steps.map((s, i) => [s.name, num(s.value), pct(ofFirst(s.value)), i ? pct(conv(i)) : "–"]),
      }}
      height="auto"
      loading={loading}
      empty={!steps.length}
      emptyMessage={emptyMessage}
      points={tooltip ? steps.length : 0}
      activeIndex={active}
      onActiveIndexChange={setActive}
      describePoint={(i) =>
        `${l.point(steps[i]!.name, num(steps[i]!.value), pct(ofFirst(steps[i]!.value)), steps[0]!.name, i ? { share: pct(conv(i)), name: steps[i - 1]!.name } : undefined)} ${l.step(i + 1, steps.length)}`
      }
      pointerTooltip
      keyboardTooltip={
        activeStep && active != null ? (
          <div data-slot="chart-tooltip" className="grid min-w-36 gap-1 rounded-md border border-border bg-popover px-3 py-2 text-popover-foreground shadow-md">
            <div className="text-caption text-muted-foreground">{activeStep.name}</div>
            <div className="font-mono text-code font-medium tabular-nums">{num(activeStep.value)}</div>
            {active > 0 ? (
              <div className="text-caption text-muted-foreground">
                {l.ofPrevious(<span className="font-mono tabular-nums text-foreground">{pct(conv(active))}</span>, steps[active - 1]!.name)}
              </div>
            ) : null}
          </div>
        ) : null
      }
      labels={labelsProp}
      {...props}
    >
      <ol className="@container grid gap-0" aria-hidden="true" onPointerLeave={() => setActive(null)}>
        {steps.map((s, i) => {
          const share = ofFirst(s.value);
          const prev = i > 0 ? steps[i - 1]!.value : null;
          const lost = prev != null && s.value != null ? prev - s.value : null;
          return (
            <li key={s.name + i} className="grid gap-1">
              {dropOff && i > 0 ? (
                <div data-slot="funnel-chart-drop" className="flex items-center gap-1.5 py-1 ps-1 text-caption text-muted-foreground @md:ps-[9.5rem]">
                  <ArrowDownIcon className="size-3" />
                  <span className="font-mono tabular-nums text-foreground">{pct(conv(i))}</span>
                  <span>{l.continue}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{num(lost)}</span>
                  <span>{l.lost}</span>
                </div>
              ) : null}
              <div
                data-slot="funnel-chart-step"
                data-chart-index={i}
                data-state={active === i ? "active" : undefined}
                onPointerEnter={() => setActive(i)}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-lg p-1 transition-colors motion-hover data-[state=active]:bg-foreground/10 @md:grid-cols-[9rem_minmax(0,1fr)_auto]"
              >
                <span className="truncate text-body-sm text-foreground">{s.name}</span>
                <span className={cn("col-span-full row-start-2 flex h-6 @md:col-span-1 @md:col-start-2 @md:row-start-1", align === "center" && "justify-center")}>
                  <span
                    data-slot="funnel-chart-bar"
                    className={cn("h-full min-w-1 rounded-sm", animate && "origin-left animate-draw-x", align === "center" && "origin-center")}
                    style={{ width: `${(share ?? 0) * 100}%`, background: ramp(i) }}
                  />
                </span>
                <span className="col-start-2 row-start-1 flex items-baseline justify-end gap-2 @md:col-start-3 @md:min-w-28">
                  <span className="font-mono text-code tabular-nums text-foreground">{num(s.value)}</span>
                  <span className="w-12 text-end font-mono text-caption tabular-nums text-muted-foreground">{pct(share)}</span>
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </ChartFrame>
  );
}
