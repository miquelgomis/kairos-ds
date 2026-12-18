import * as React from "react";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DonutChart } from "../src/components/donut-chart.tsx";
import { FunnelChart } from "../src/components/funnel-chart.tsx";
import { RadialBarChart } from "../src/components/radial-bar-chart.tsx";
import { Heatmap } from "../src/components/heatmap.tsx";
import { ScatterChart } from "../src/components/scatter-chart.tsx";
import { Leaderboard, rankEntries } from "../src/components/leaderboard.tsx";
import { DataTablePagination } from "../src/components/data-table-pagination.tsx";
import { BarList } from "../src/components/bar-list.tsx";
import { FileList, FileListItem } from "../src/components/file-list.tsx";
import { ListItem } from "../src/components/list.tsx";
import { Table, TableCaption } from "../src/components/table.tsx";

describe("Charts never announce impossible numbers", () => {
  it("DonutChart leaves Infinity/NaN out of total, shares and legend", () => {
    const data = [
      { k: "A", v: 1 },
      { k: "B", v: 3 },
      { k: "C", v: Number.POSITIVE_INFINITY },
      { k: "D", v: Number.NaN },
    ];
    const { container } = render(<DonutChart data={data} index="k" value="v" />);
    const text = container.innerHTML;
    expect(text).not.toMatch(/∞|NaN/);
    expect(text).toMatch(/total 4/);
    expect(text).toMatch(/B 3 \(75%\)/);
  });

  it("FunnelChart reads a NaN step as no data, never as a 100% drop", () => {
    const data = [
      { s: "A", v: 100 },
      { s: "B", v: Number.NaN },
      { s: "C", v: 40 },
    ];
    const { container } = render(<FunnelChart data={data} index="s" value="v" />);
    const text = container.innerHTML;
    expect(text).not.toMatch(/100% lost/);
    expect(text).not.toMatch(/NaN/);
    expect(container.textContent).toContain("—");
  });

  it("RadialBarChart centre shows — when the lead ring has no data", () => {
    const data = [
      { n: "A", v: Number.NaN },
      { n: "B", v: null },
    ];
    const { container } = render(<RadialBarChart data={data} index="n" value="v" />);
    expect(container.textContent).not.toMatch(/0%/);
    expect(container.textContent).toContain("—");
  });

  it("Heatmap calendar counts a negative day as activity and ignores Infinity", () => {
    const data = [
      { d: "2026-01-01", v: -3 },
      { d: "2026-01-02", v: Number.POSITIVE_INFINITY },
    ];
    const { container } = render(<Heatmap variant="calendar" data={data} index="d" value="v" from={new Date(2026, 0, 1)} to={new Date(2026, 0, 2)} />);
    const text = container.innerHTML;
    expect(text).not.toMatch(/∞/);
    expect(text).toMatch(/Total -3, 1 days with activity/);
  });

  it("ScatterChart doesn't name a group whose points are all invalid", () => {
    const data = [
      { x: 1, y: 2, g: "V" },
      { x: Number.NaN, y: 3, g: "W" },
    ];
    const { container } = render(<ScatterChart data={data} x="x" y="y" category="g" />);
    const text = container.innerHTML;
    expect(text).toMatch(/1 points in 1 groups \(V\)/);
    expect(text).not.toMatch(/\(V, W\)/);
  });
});

describe("Leaderboard never ranks a score that isn't a number", () => {
  it("rankEntries leaves out NaN/Infinity", () => {
    const ranked = rankEntries([
      { id: "a", name: "Ana", score: Number.NaN },
      { id: "b", name: "Ben", score: Number.POSITIVE_INFINITY },
      { id: "c", name: "Cy", score: 5 },
    ]);
    expect(ranked.map((e) => [e.id, e.rank])).toEqual([["c", 1]]);
  });

  it("Leaderboard lists them last, without a rank or a number", () => {
    const { container } = render(
      <Leaderboard
        entries={[
          { id: "a", name: "Ana", score: Number.NaN },
          { id: "c", name: "Cy", score: 5 },
        ]}
      />,
    );
    const rows = [...container.querySelectorAll('[data-slot="leaderboard-row"]')];
    expect(rows.map((r) => r.textContent)).toEqual([expect.stringContaining("Cy"), expect.stringContaining("Ana")]);
    expect(rows[1]!.textContent).toMatch(/Not ranked/);
    expect(rows[1]!.textContent).toMatch(/No data/);
    expect(container.textContent).not.toMatch(/NaN|∞/);
  });
});

describe("DataTablePagination never announces impossible ranges", () => {
  it.each([
    [{ pageSize: Number.NaN, rowCount: Number.NaN }, /^0–0 of 0/],
    [{ rowCount: Number.POSITIVE_INFINITY }, /^0–0 of 0/],
    [{ rowCount: -30 }, /^0–0 of 0/],
  ])("%o", (props, expected) => {
    const { container } = render(<DataTablePagination pageIndex={Number.NaN} {...props} />);
    const range = container.querySelector('[data-slot="data-table-pagination-range"]')!.textContent!;
    expect(range).toMatch(expected);
    expect(container.textContent).not.toMatch(/NaN|∞/);
  });
});

describe("hrefs from data are sanitized", () => {
  const bad = ["data:text/html,<script>alert(1)</script>", "vbscript:msgbox(1)"];
  it.each(bad)("BarList %s", (href) => {
    const { container } = render(<BarList items={[{ name: "A", value: 1, href }]} />);
    expect(container.querySelector("a")).toBeNull();
  });
  it.each(bad)("FileListItem %s", (href) => {
    const { container } = render(
      <FileList>
        <FileListItem name="a.pdf" href={href} status="done" />
      </FileList>,
    );
    expect(container.querySelector("a")).toBeNull();
  });
  it.each(bad)("Leaderboard %s", (href) => {
    const { container } = render(<Leaderboard entries={[{ id: "a", name: "Ana", score: 1, href }]} />);
    expect(container.querySelector("a")).toBeNull();
  });
  it("safe links still render", () => {
    const { container } = render(<BarList items={[{ name: "A", value: 1, href: "/pages/a" }]} />);
    expect(container.querySelector("a")?.getAttribute("href")).toBe("/pages/a");
    const fl = render(
      <FileList>
        <FileListItem name="a.pdf" href="blob:https://x/1" status="done" />
      </FileList>,
    );
    expect(fl.container.querySelector("a")?.getAttribute("href")).toBe("blob:https://x/1");
  });
});

describe("RTL: logical alignment", () => {
  it("ListItem and TableCaption use text-start", () => {
    const { container } = render(
      <>
        <ul>
          <ListItem>x</ListItem>
        </ul>
        <Table>
          <TableCaption>c</TableCaption>
        </Table>
      </>,
    );
    expect(container.querySelector('[data-slot="table-caption"]')!.className).toContain("text-start");
    expect(container.querySelector("li")!.className).toContain("text-start");
    expect(container.innerHTML).not.toMatch(/text-left/);
  });
});
