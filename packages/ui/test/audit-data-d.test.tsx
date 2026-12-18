import * as React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChartCardDelta } from "../src/components/chart-card.tsx";
import { StatDelta } from "../src/components/stat.tsx";
import { Gauge } from "../src/components/gauge.tsx";

describe("NaN is no data, never no change", () => {
  it("ChartCardDelta and StatDelta say No data", () => {
    const { container } = render(
      <>
        <ChartCardDelta value={Number.NaN} />
        <StatDelta value={Number.POSITIVE_INFINITY} />
      </>,
    );
    expect(screen.getAllByText("No data")).toHaveLength(2);
    expect(container.textContent).not.toMatch(/No change|0%|±0|∞|NaN/);
  });

  it("Gauge reads NaN as no reading", () => {
    render(<Gauge label="Load" value={Number.NaN} thresholds={[{ from: 0, status: "good" }]} />);
    const meter = screen.getByRole("meter");
    expect(meter).toHaveAttribute("aria-valuetext", "No data");
    expect(meter.textContent).toContain("—");
  });
});

import { ProgressRing } from "../src/components/progress-ring.tsx";

describe("ProgressRing and Gauge never invent a reading", () => {
  it("ProgressRing with max 0 or NaN is no data, not 5% or 0%", () => {
    render(
      <>
        <ProgressRing label="A" value={5} max={0} />
        <ProgressRing label="B" value={Number.NaN} />
      </>,
    );
    for (const bar of screen.getAllByRole("progressbar")) {
      expect(bar).toHaveAttribute("aria-valuetext", "No data");
      expect(bar).not.toHaveAttribute("aria-valuenow");
    }
  });

  it("Gauge with an empty range is no data", () => {
    render(<Gauge label="Load" value={0} max={0} />);
    const meter = screen.getByRole("meter");
    expect(meter).toHaveAttribute("aria-valuetext", "No data");
    expect(meter).not.toHaveAttribute("aria-valuenow");
  });
});
