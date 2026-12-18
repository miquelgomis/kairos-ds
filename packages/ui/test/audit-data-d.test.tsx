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
