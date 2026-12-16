import * as React from "react";
import { describe, expect, it } from "vitest";
import { act, render, renderHook, screen, fireEvent, within } from "@testing-library/react";
import { LocaleProvider } from "../../src/components/locale-provider.tsx";
import { useDataTableEngine, type DataTableColumn } from "../../src/components/data-table-core.tsx";

process.env.TZ = "UTC";

describe("hunt: data-table", () => {
  it("date 'equals' filter matches the day the cell shows in the LocaleProvider time zone", () => {
    type Row = { id: string; at: Date };
    const columns: DataTableColumn<Row>[] = [{ id: "at", header: "At", type: "date", accessor: (r) => r.at }];
    // 2026-01-05 20:00 UTC is 6 January in Tokyo (UTC+9).
    const data: Row[] = [{ id: "a", at: new Date("2026-01-05T20:00:00Z") }];
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <LocaleProvider locale="en-US" timeZone="Asia/Tokyo">{children}</LocaleProvider>
    );
    const { result } = renderHook(
      () =>
        useDataTableEngine({
          columns,
          data,
          getRowId: (r) => r.id,
          state: { filters: { kind: "group", id: "root", join: "and", children: [{ kind: "condition", id: "c", column: "at", operator: "equals", value: "2026-01-06" }] } },
        }),
      { wrapper },
    );
    const col = result.current.getColumn("at")!;
    expect(result.current.formatValue(col, data[0]!.at)).toContain("Jan 6");
    expect(result.current.viewRows.map((r) => r.id)).toEqual(["a"]);
  });
});

import { EditableGrid, type EditableGridRow } from "../../src/components/editable-grid.tsx";

describe("hunt: editable-grid", () => {
  const columns = [{ id: "price", header: "Price", type: "number" as const }];
  function Harness({ onChange, initial }: { onChange: (rows: EditableGridRow[]) => void; initial: EditableGridRow[] }) {
    const [rows, setRows] = React.useState(initial);
    return (
      <LocaleProvider locale="de-DE">
        <EditableGrid label="Prices" columns={columns} rows={rows} onRowsChange={(r) => { onChange(r); setRows(r); }} />
      </LocaleProvider>
    );
  }

  it("opening a number cell in de-DE and pressing Enter without changes keeps 1.5 (not 15)", () => {
    const changes: EditableGridRow[][] = [];
    render(<Harness initial={[{ price: 1.5 }, { price: 2 }]} onChange={(r) => changes.push(r)} />);
    const grid = screen.getByRole("grid");
    expect(grid).toHaveTextContent("1,5");
    grid.focus();
    fireEvent.keyDown(grid, { key: "Enter" });
    const input = screen.getByRole("textbox");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(changes.at(-1)?.[0]?.price ?? 1.5).toBe(1.5);
  });

  it("copy then paste of a decimal number in de-DE keeps the value", () => {
    const changes: EditableGridRow[][] = [];
    render(<Harness initial={[{ price: 1.5 }, { price: 2 }]} onChange={(r) => changes.push(r)} />);
    const grid = screen.getByRole("grid");
    grid.focus();
    let clip = "";
    fireEvent.copy(grid, { clipboardData: { setData: (_: string, v: string) => (clip = v), getData: () => "" } });
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    fireEvent.paste(grid, { clipboardData: { getData: () => clip, setData: () => {} } });
    expect(changes.at(-1)?.[1]?.price).toBe(1.5);
  });
});

import { DataTable } from "../../src/components/data-table.tsx";

describe("hunt: data-table editing", () => {
  it("in de-DE, editing a number cell to '2,5' saves 2.5", async () => {
    type Row = { id: string; name: string; qty: number };
    const edits: unknown[] = [];
    render(
      <LocaleProvider locale="de-DE">
        <DataTable<Row>
          label="Items"
          navigation="table"
          toolbar={false}
          columns={[
            { id: "name", header: "Name", accessor: (r) => r.name },
            { id: "qty", header: "Qty", type: "number", accessor: (r) => r.qty, editable: true },
          ]}
          data={[{ id: "a", name: "A", qty: 1.5 }]}
          getRowId={(r) => r.id}
          onCellEdit={(e) => void edits.push(e.value)}
        />
      </LocaleProvider>,
    );
    expect(screen.getByRole("table")).toHaveTextContent("1,5");
    fireEvent.click(document.querySelector('[data-slot="data-table-cell-edit"]')!);
    const input = document.querySelector<HTMLInputElement>('[data-slot="data-table-cell-editor"]')!;
    fireEvent.change(input, { target: { value: "2,5" } });
    await act(async () => {
      fireEvent.keyDown(input, { key: "Enter" });
    });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(edits).toEqual([2.5]);
  });
});

describe("hunt: data-table sync onCellEdit", () => {
  it("shows the value the data holds after a synchronous onCellEdit that normalizes it", async () => {
    type Row = { id: string; name: string; qty: number };
    function Harness() {
      const [rows, setRows] = React.useState<Row[]>([{ id: "a", name: "A", qty: 1 }]);
      return (
        <DataTable<Row>
          label="Items"
          navigation="table"
          toolbar={false}
          columns={[
            { id: "name", header: "Name", accessor: (r) => r.name },
            { id: "qty", header: "Qty", type: "number", accessor: (r) => r.qty, editable: true },
          ]}
          data={rows}
          getRowId={(r) => r.id}
          // Synchronous save that clamps to at most 10, as the docs suggest ("Update data here").
          onCellEdit={(e) => setRows((rs) => rs.map((r) => (r.id === e.rowId ? { ...r, qty: Math.min(10, e.value as number) } : r)))}
        />
      );
    }
    render(<Harness />);
    fireEvent.click(document.querySelector('[data-slot="data-table-cell-edit"]')!);
    const input = document.querySelector<HTMLInputElement>('[data-slot="data-table-cell-editor"]')!;
    fireEvent.change(input, { target: { value: "50" } });
    await act(async () => {
      fireEvent.keyDown(input, { key: "Enter" });
    });
    await act(async () => {});
    const cell = document.querySelector('[data-slot="data-table-cell"][data-column="qty"]')!;
    expect(cell).toHaveTextContent("10");
  });
});

import { RunTimeline } from "../../src/components/run-timeline.tsx";

describe("hunt: run-timeline", () => {
  it("ArrowRight steps through events whose start has a fraction of a millisecond", () => {
    const events = [
      { id: "a", kind: "tool" as const, label: "read_file", at: 0, duration: 50 },
      { id: "b", kind: "tool" as const, label: "write_file", at: 100.4, duration: 50 },
      { id: "c", kind: "tool" as const, label: "run_tests", at: 300.2, duration: 50 },
    ];
    render(<RunTimeline events={events} duration={1000} />);
    const slider = screen.getByRole("slider");
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(slider.getAttribute("aria-valuetext")).toContain("write_file");
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(slider.getAttribute("aria-valuetext")).toContain("run_tests");
  });
});

import { Heatmap } from "../../src/components/heatmap.tsx";

describe("hunt: heatmap", () => {
  it("calendar colours days by their summed value, so a 1-event day is lighter than a 10-event day", () => {
    // One row per event, as a commit log gives them: the calendar sums them per day.
    const data = [
      ...Array.from({ length: 10 }, () => ({ date: "2026-01-05", count: 1 })),
      { date: "2026-01-06", count: 1 },
    ];
    const { container } = render(<Heatmap data={data} index="date" value="count" label="Commits" />);
    // The only in-range days are 5 Jan (total 10) and 6 Jan (total 1); days outside the range are transparent.
    const cells = [...container.querySelectorAll('[data-slot="heatmap-cell"]')].filter((c) => c.getAttribute("fill") !== "transparent");
    expect(cells).toHaveLength(2);
    const distinct = new Set(cells.map((c) => c.getAttribute("fill")));
    expect(distinct.size).toBeGreaterThanOrEqual(2);
  });
});

describe("hunt: data-table boolean facet", () => {
  it("the 'No' facet count equals the rows the 'No' filter returns (rows with no value included)", () => {
    type Row = { id: string; active: boolean | null };
    const data: Row[] = [
      { id: "a", active: true },
      { id: "b", active: false },
      { id: "c", active: null },
    ];
    const columns: DataTableColumn<Row>[] = [{ id: "active", header: "Active", type: "boolean", accessor: (r) => r.active }];
    const { result } = renderHook(() => useDataTableEngine({ columns, data, getRowId: (r) => r.id }));
    const noCount = result.current.getFacets("active").get("false") ?? 0;
    act(() => result.current.setColumnFilter("active", { operator: "isFalse" }));
    expect(result.current.viewRows.length).toBe(noCount);
  });
});

import { IncidentHistory } from "../../src/components/incident-history.tsx";

describe("hunt: incident-history days mode", () => {
  it("lists every one of the last 7 days across a daylight-saving change", () => {
    // 30 March 2026, 00:30 in Madrid (clocks went forward on 29 March).
    const now = Date.parse("2026-03-29T22:30:00Z");
    const { container } = render(
      <LocaleProvider locale="en-US" timeZone="Europe/Madrid">
        <IncidentHistory mode="days" incidents={[]} now={now} />
      </LocaleProvider>,
    );
    const keys = [...container.querySelectorAll('[data-slot="incident-history-day"]')].map((d) => d.getAttribute("data-date"));
    expect(keys).toEqual(["2026-03-30", "2026-03-29", "2026-03-28", "2026-03-27", "2026-03-26", "2026-03-25", "2026-03-24"]);
  });
});
