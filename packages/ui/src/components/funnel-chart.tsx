"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatPercent } from "../lib/format.ts";
import { ArrowDownIcon } from "../lib/icons.tsx";
import { useLocale } from "./locale-provider.tsx";
import { ChartFrame, chartTones, useChartFormatter, type ChartBaseProps, type ChartTone } from "../lib/chart-core.tsx";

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
  ...props
}: FunnelChartProps<T>) {
  void initialDimension;
  const { locale } = useLocale();
  const fmt = useChartFormatter(valueFormatter, format);
  const [active, setActive] = React.useState<number | null>(null);
  const rows = data as unknown as Record<string, unknown>[];
  const steps = rows.map((r) => ({ name: indexFormatter ? indexFormatter(r[index]) : String(r[index]), value: Math.max(0, Number(r[value]) || 0) }));
  const first = steps[0]?.value ?? 0;
  const pct = (n: number) => formatPercent(n, locale, { maximumFractionDigits: 1 });
  const ofFirst = (v: number) => (first ? v / first : 0);
  const conv = (i: number) => (i > 0 && steps[i - 1]!.value ? steps[i]!.value / steps[i - 1]!.value : 1);
  const last = steps[steps.length - 1];
  const worst = steps.slice(1).reduce<{ i: number; rate: number } | null>((a, _, k) => {
    const i = k + 1;
    return !a || conv(i) < a.rate ? { i, rate: conv(i) } : a;
  }, null);
  const summary =
    ariaLabel ??
    (steps.length
      ? `Funnel chart${label ? `, ${label.charAt(0).toLowerCase()}${label.slice(1)}` : ""}, ${steps.length} steps from ${steps[0]!.name} ${fmt(first)} to ${last!.name} ${fmt(last!.value)}, ${pct(ofFirst(last!.value))} overall.${worst ? ` Biggest drop before ${steps[worst.i]!.name}: ${pct(1 - worst.rate)} lost.` : ""}`
      : "Funnel chart, no data.");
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
        columns: ["Step", "Count", "Of first step", "From previous step"],
        rows: steps.map((s, i) => [s.name, fmt(s.value), pct(ofFirst(s.value)), i ? pct(conv(i)) : "–"]),
      }}
      height="auto"
      loading={loading}
      empty={!steps.length}
      emptyMessage={emptyMessage}
      points={tooltip ? steps.length : 0}
      activeIndex={active}
      onActiveIndexChange={setActive}
      describePoint={(i) =>
        `${steps[i]!.name}: ${fmt(steps[i]!.value)}, ${pct(ofFirst(steps[i]!.value))} of ${steps[0]!.name}${i ? `, ${pct(conv(i))} of ${steps[i - 1]!.name}` : ""}. Step ${i + 1} of ${steps.length}.`
      }
      pointerTooltip
      keyboardTooltip={
        activeStep && active != null ? (
          <div data-slot="chart-tooltip" className="grid min-w-36 gap-1 rounded-md border border-border bg-popover px-3 py-2 text-popover-foreground shadow-md">
            <div className="text-caption text-muted-foreground">{activeStep.name}</div>
            <div className="font-mono text-code font-medium tabular-nums">{fmt(activeStep.value)}</div>
            {active > 0 ? (
              <div className="text-caption text-muted-foreground">
                <span className="font-mono tabular-nums text-foreground">{pct(conv(active))}</span> of {steps[active - 1]!.name}
              </div>
            ) : null}
          </div>
        ) : null
      }
      {...props}
    >
      <ol className="@container grid gap-0" aria-hidden="true" onPointerLeave={() => setActive(null)}>
        {steps.map((s, i) => {
          const share = ofFirst(s.value);
          const lost = i > 0 ? steps[i - 1]!.value - s.value : 0;
          return (
            <li key={s.name + i} className="grid gap-1">
              {dropOff && i > 0 ? (
                <div data-slot="funnel-chart-drop" className="flex items-center gap-1.5 py-1 ps-1 text-caption text-muted-foreground @md:ps-[9.5rem]">
                  <ArrowDownIcon className="size-3" />
                  <span className="font-mono tabular-nums text-foreground">{pct(conv(i))}</span>
                  <span>continue</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{fmt(lost)}</span>
                  <span>lost</span>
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
                    style={{ width: `${share * 100}%`, background: ramp(i) }}
                  />
                </span>
                <span className="col-start-2 row-start-1 flex items-baseline justify-end gap-2 @md:col-start-3 @md:min-w-28">
                  <span className="font-mono text-code tabular-nums text-foreground">{fmt(s.value)}</span>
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
