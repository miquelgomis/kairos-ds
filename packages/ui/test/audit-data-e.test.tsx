import * as React from "react";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { describeChart } from "../src/lib/chart-core.tsx";
import { Sparkline } from "../src/components/sparkline.tsx";

const fmt = (n: number) => String(n);

describe("Chart summaries never read a gap as zero", () => {
  it("describeChart skips null and says no data for an empty series", () => {
    const data = [
      { m: "Jan", a: 5, b: null },
      { m: "Feb", a: null, b: null },
      { m: "Mar", a: 3, b: Number.NaN },
    ];
    const text = describeChart({ kind: "Line chart", data, index: "m", series: [{ key: "a", label: "A" }, { key: "b", label: "B" }], format: fmt, locale: "en" } as Parameters<typeof describeChart>[0]);
    expect(text).toContain("lowest Mar 3");
    expect(text).not.toMatch(/Feb 0/);
    expect(text).toMatch(/B: no data/);
  });

  it("Sparkline low ignores NaN and null", () => {
    const { container } = render(<Sparkline label="Visits" data={[1, Number.NaN, 3]} />);
    const label = container.querySelector("[aria-label]")!.getAttribute("aria-label")!;
    expect(label).toContain("2 points");
    expect(label).toMatch(/low 1/);
  });
});

import { BarList } from "../src/components/bar-list.tsx";
import { RadialBarChart } from "../src/components/radial-bar-chart.tsx";

describe("Totals and maxima are never invented", () => {
  it("BarList share leaves out NaN and negatives", () => {
    const { container } = render(
      <BarList
        showShare
        sort="none"
        items={[
          { name: "A", value: 100 },
          { name: "B", value: -50 },
          { name: "C", value: Number.NaN },
          { name: "D", value: 10 },
        ]}
      />,
    );
    expect(container.textContent).not.toMatch(/NaN/);
    expect(container.textContent).toContain("A10090.9%");
  });

  it("RadialBarChart with a row limit of 0 has no share", () => {
    const data = [
      { name: "X", done: 5, limit: 0 },
      { name: "Y", done: 30, limit: 60 },
    ];
    const { container } = render(<RadialBarChart label="Quotas" data={data} index="name" value="done" maxKey="limit" />);
    const text = container.innerHTML;
    expect(text).not.toMatch(/X 5 of 60/);
    expect(text).toMatch(/X: no data/);
    expect(text).toMatch(/Y 30 of 60 \(50%\)/);
  });
});
