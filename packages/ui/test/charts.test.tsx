import * as React from "react";
import { act, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  BarList,
  ChartCard,
  ChartCardContent,
  ChartCardDelta,
  ChartCardHeader,
  ChartCardTitle,
  ChartCardValue,
  DonutChart,
  FunnelChart,
  Gauge,
  Heatmap,
  ProgressRing,
  Sparkline,
  describeChart,
  divergingColor,
  niceTicks,
  sequentialColor,
  useChartFormatter,
} from "../src/index.ts";
import {
  AreaChart,
  BarChart,
  LineChart,
} from "../src/charts.ts";
import { LocaleProvider } from "../src/components/locale-provider.tsx";
import { axeViolations } from "./axe.ts";

// Without ResizeObserver, Recharts keeps initialDimension instead of measuring jsdom's zero-size boxes.
let saved: typeof ResizeObserver;
beforeAll(() => {
  saved = globalThis.ResizeObserver;
  // @ts-expect-error jsdom stub removal
  delete globalThis.ResizeObserver;
});
afterAll(() => {
  globalThis.ResizeObserver = saved;
});

const size = { width: 600, height: 240 };
const revenue = [
  { month: "Jan", revenue: 1200, cost: 800 },
  { month: "Feb", revenue: 1800, cost: 900 },
  { month: "Mar", revenue: 1500, cost: 1000 },
];
const series = { revenue: { label: "Revenue" }, cost: { label: "Cost" } };

describe("describeChart", () => {
  const fmt = (n: number) => String(n);
  it("names the kind, the range and the extremes of one series", () => {
    expect(
      describeChart({ kind: "Bar chart", label: "Revenue by month", data: revenue, index: "month", series: [{ key: "revenue", label: "Revenue" }], format: fmt, locale: "en-US" }),
    ).toBe("Bar chart, revenue by month, 3 points from Jan to Mar, highest Feb 1800, lowest Jan 1200.");
  });

  it("summarises each series when there are several, and says when there is no data", () => {
    const text = describeChart({ kind: "Line chart", data: revenue, index: "month", series: [{ key: "revenue", label: "Revenue" }, { key: "cost", label: "Cost" }], format: fmt, locale: "en-US" });
    expect(text).toContain("Revenue: highest Feb 1800");
    expect(text).toContain("Cost: highest Mar 1000, lowest Jan 800");
    expect(describeChart({ kind: "Bar chart", label: "Sales", data: [], series: [{ key: "a", label: "A" }], format: fmt, locale: "en-US" })).toBe("Bar chart, sales, no data.");
  });
});

describe("Formatting and scales", () => {
  it("formats through LocaleProvider", () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => <LocaleProvider locale="es-ES">{children}</LocaleProvider>;
    const { result } = renderHook(() => useChartFormatter(undefined, "currency"), { wrapper });
    expect(result.current(1234.5).replace(/\s/g, " ")).toBe("1235 €");
    const { result: pct } = renderHook(() => useChartFormatter(undefined, "percent"), { wrapper });
    expect(pct.current(0.25).replace(/\s/g, " ")).toBe("25 %");
  });

  it("prefers a custom formatter", () => {
    const { result } = renderHook(() => useChartFormatter((n) => `${n} tokens`, "currency"));
    expect(result.current(3)).toBe("3 tokens");
  });

  it("picks round ticks that include zero", () => {
    const ticks = niceTicks(0, 28_500);
    expect(ticks[0]).toBe(0);
    expect(ticks.every((t) => t % 5000 === 0)).toBe(true);
    expect(ticks.at(-1)).toBeGreaterThanOrEqual(28_500);
  });

  it("builds sequential and diverging colours from tokens only", () => {
    expect(sequentialColor(1)).toContain("var(--");
    expect(sequentialColor(0.5)).not.toMatch(/#[0-9a-f]{3,6}|oklch\(/i);
    expect(divergingColor(-1)).not.toBe(divergingColor(1));
  });
});

describe("BarChart", () => {
  it("summarises the data for assistive tech and is axe-clean", async () => {
    const { container } = render(
      <BarChart data={revenue} index="month" series={{ revenue: { label: "Revenue" } }} label="Revenue by month" valueFormatter={(n) => `$${n}`} initialDimension={size} />,
    );
    const plot = screen.getByRole("img", { name: /^Bar chart, revenue by month/ });
    expect(plot).toHaveAccessibleName("Bar chart, revenue by month, 3 points from Jan to Mar, highest Feb $1800, lowest Jan $1200.");
    expect(plot).toHaveAttribute("tabindex", "0");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("shows the data as a table on request", async () => {
    const user = userEvent.setup();
    render(<BarChart data={revenue} index="month" series={series} label="Revenue and cost" valueFormatter={(n) => `$${n}`} initialDimension={size} />);
    const toggle = screen.getByRole("button", { name: "Show data as table" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("table")).toBeNull();
    await user.click(toggle);
    expect(screen.getByRole("button", { name: "Hide table" })).toHaveAttribute("aria-expanded", "true");
    const table = screen.getByRole("table", { name: "Revenue and cost" });
    expect(within(table).getByRole("columnheader", { name: "Revenue" })).toBeInTheDocument();
    expect(within(table).getByRole("rowheader", { name: "Feb" })).toBeInTheDocument();
    expect(within(table).getByText("$1800")).toBeInTheDocument();
  });

  it("moves between points with arrow keys and announces each one", () => {
    const { container } = render(<BarChart data={revenue} index="month" series={series} label="Revenue and cost" valueFormatter={(n) => `$${n}`} initialDimension={size} />);
    const plot = screen.getByRole("img", { name: /^Bar chart/ });
    const live = container.querySelector("[data-slot=chart-live]")!;
    act(() => plot.focus());
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    expect(live.textContent).toMatch(/^Jan/);
    expect(live.textContent).toContain("$1200");
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    expect(live.textContent).toMatch(/^Feb/);
    fireEvent.keyDown(plot, { key: "End" });
    expect(live.textContent).toMatch(/^Mar/);
    fireEvent.keyDown(plot, { key: "Escape" });
    expect(live.textContent).toBe("");
  });

  it("has quiet loading and empty states", () => {
    const { rerender } = render(<BarChart data={[]} index="month" series={series} loading initialDimension={size} />);
    expect(screen.getByRole("img", { name: "Loading chart data" })).toHaveAttribute("aria-busy", "true");
    rerender(<BarChart data={[]} index="month" series={series} label="Revenue" emptyMessage="No sales yet" initialDimension={size} />);
    expect(screen.getByRole("img", { name: /No sales yet/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Show data as table" })).toBeNull();
  });
});

describe("Refreshing and keyboard tooltip", () => {
  it("dims the last render while new data loads", () => {
    render(<BarChart data={revenue} index="month" series={series} loading initialDimension={size} />);
    expect(screen.getByRole("img", { name: /^Bar chart, Revenue and Cost/ })).toHaveAttribute("aria-busy", "true");
  });

  it("shows the active point's values next to the mark", () => {
    const { container } = render(<LineChart data={revenue} index="month" series={series} label="Revenue and cost" valueFormatter={(n) => `$${n}`} initialDimension={size} />);
    const plot = screen.getByRole("img", { name: /^Line chart/ });
    act(() => plot.focus());
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    const tip = container.querySelector("[data-slot=chart-keyboard-tooltip]");
    expect(tip?.textContent).toContain("Feb");
    expect(tip?.textContent).toContain("$1800");
    expect(tip?.textContent).toContain("$900");
  });
});

describe("Line and area charts", () => {
  it("summarise every series and stay axe-clean", async () => {
    const { container } = render(
      <>
        <LineChart data={revenue} index="month" series={series} label="Revenue and cost" initialDimension={size} />
        <AreaChart data={revenue} index="month" series={series} label="Stacked spend" type="stacked" initialDimension={size} />
      </>,
    );
    expect(screen.getByRole("img", { name: /^Line chart, revenue and cost.*Revenue: highest Feb/ })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /^Stacked area chart|^Area chart/ })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("DonutChart", () => {
  it("folds small parts into Other and names shares", async () => {
    const data = [
      { name: "Search", value: 50 },
      { name: "Direct", value: 30 },
      { name: "Email", value: 10 },
      { name: "Social", value: 6 },
      { name: "Ads", value: 2 },
      { name: "Print", value: 1 },
      { name: "Radio", value: 1 },
    ];
    const { container } = render(<DonutChart data={data} index="name" value="value" label="Traffic by source" />);
    const plot = screen.getByRole("img", { name: /traffic by source/i });
    expect(plot.getAttribute("aria-label")).toContain("Search");
    expect(screen.getAllByText("Other").length).toBeGreaterThan(0);
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Sparkline, Gauge and ProgressRing", () => {
  it("speak a trend, a meter and a progress value", async () => {
    const { container } = render(
      <>
        <Sparkline data={[3, 5, 4, 8]} label="Signups" />
        <Sparkline data={[1, 2]} decorative />
        <Gauge value={82} max={100} label="Budget used" valueFormatter={(n) => `${n}%`} thresholds={[{ from: 0, status: "good" }, { from: 75, status: "warning", label: "Slow down" }]} />
        <ProgressRing value={3} max={5} label="Steps done" valueText="3 of 5" />
      </>,
    );
    expect(screen.getByRole("img", { name: "Signups: 4 points, up from 3 to 8, high 8, low 3" })).toBeInTheDocument();
    expect(container.querySelectorAll("[data-slot=sparkline][role=img]")).toHaveLength(1);
    const meter = screen.getByRole("meter", { name: "Budget used" });
    expect(meter).toHaveAttribute("aria-valuenow", "82");
    expect(meter).toHaveAttribute("aria-valuetext", "82%, Slow down");
    expect(screen.getByRole("progressbar", { name: "Steps done" })).toHaveAttribute("aria-valuetext", "3 of 5");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("BarList and FunnelChart", () => {
  it("lists ranked rows and reveals the rest on request", async () => {
    const user = userEvent.setup();
    const items = ["a", "b", "c", "d", "e", "f"].map((n, i) => ({ name: `/${n}`, value: 100 - i * 10 }));
    const { container } = render(<BarList items={items} limit={3} aria-label="Top pages" />);
    const list = screen.getByRole("list", { name: "Top pages" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    const more = screen.getByRole("button", { name: "Show all 6" });
    expect(more).toHaveAttribute("aria-expanded", "false");
    await user.click(more);
    expect(within(list).getAllByRole("listitem")).toHaveLength(6);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("states the conversion between funnel steps", async () => {
    const { container } = render(
      <FunnelChart data={[{ step: "Visited", n: 1000 }, { step: "Signed up", n: 250 }]} index="step" value="n" label="Signup funnel" />,
    );
    expect(container.querySelector("[data-slot=funnel-chart-drop]")?.textContent).toMatch(/25%continue·750lost/);
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Heatmap", () => {
  it("navigates the matrix by row and column", () => {
    const data = [
      { day: "Mon", hour: "9", n: 1 },
      { day: "Mon", hour: "10", n: 4 },
      { day: "Tue", hour: "9", n: 2 },
      { day: "Tue", hour: "10", n: 8 },
    ];
    const { container } = render(<Heatmap variant="matrix" data={data} x="hour" y="day" value="n" label="Runs by hour" />);
    const plot = screen.getByRole("img", { name: /runs by hour/i });
    const live = container.querySelector("[data-slot=chart-live]")!;
    act(() => plot.focus());
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    const first = live.textContent;
    fireEvent.keyDown(plot, { key: "ArrowDown" });
    expect(live.textContent).not.toBe(first);
    expect(live.textContent).toContain("Tue");
  });
});

describe("Heatmap calendar", () => {
  it("summarises a year of days and is axe-clean", async () => {
    const data = Array.from({ length: 60 }, (_, i) => ({ date: new Date(2026, 0, 1 + i).toISOString(), n: i % 7 }));
    const { container } = render(<Heatmap data={data} index="date" value="n" label="Contributions" />);
    expect(screen.getByRole("img", { name: /contributions/i })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("ChartCard", () => {
  it("says the direction of change in words", async () => {
    const { container } = render(
      <ChartCard>
        <ChartCardHeader>
          <ChartCardTitle>Revenue</ChartCardTitle>
          <ChartCardValue>$48K</ChartCardValue>
          <ChartCardDelta value={0.12} />
        </ChartCardHeader>
        <ChartCardContent>
          <Sparkline data={[1, 2, 3]} label="Revenue trend" />
        </ChartCardContent>
      </ChartCard>,
    );
    expect(screen.getByRole("heading", { name: "Revenue" })).toBeInTheDocument();
    expect(screen.getByText("Up")).toHaveClass("sr-only");
    expect(await axeViolations(container)).toEqual([]);
  });
});
