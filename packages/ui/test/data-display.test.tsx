import * as React from "react";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Line, LineChart, XAxis } from "recharts";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
  AspectRatio,
  Avatar,
  AvatarFallback,
  AvatarGroup,
  Banner,
  BannerDescription,
  BannerTitle,
  Button,
  Carousel,
  CarouselContent,
  CarouselControls,
  CarouselItem,
  ChartTooltipContent,
  DataTable,
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  EmptyState,
  EmptyStateDescription,
  EmptyStateHeader,
  EmptyStateTitle,
  List,
  ListItem,
  ListItemContent,
  ListItemMeta,
  ListItemTitle,
  NotificationCenter,
  Progress,
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
  ScrollArea,
  Spinner,
  Stat,
  StatDelta,
  StatLabel,
  StatSparkline,
  StatValue,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Timeline,
  TimelineContent,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
  initialsOf,
  relativeTime,
  resolveAspectRatio,
  toneOf,
  type ChartConfig,
  type DataTableColumn,
  ComparisonTable,
  EditableGrid,
  KeyValueTable,
  TreeTable,
  parseTsv,
  toTsv,
  type EditableGridColumn,
  type EditableGridRow,
} from "../src/index.ts";
import {
  ChartContainer,
  ChartLegend,
  ChartTooltip,
  ChartLegendContent,
} from "../src/charts.ts";
import { axeViolations } from "./axe.ts";

// Embla observes intersections; jsdom has no IntersectionObserver.
beforeAll(() => {
  window.IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
    root = null;
    rootMargin = "";
    thresholds = [];
  } as unknown as typeof IntersectionObserver;
});

describe("Table", () => {
  it("renders semantic parts and is axe-clean", async () => {
    const { container } = render(
      <Table>
        <TableCaption>Eval scores</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Suite</TableHead>
            <TableHead>Score</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow data-state="selected">
            <TableCell>Retrieval</TableCell>
            <TableCell>0.91</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getByRole("table", { name: "Eval scores" })).toHaveAttribute("data-slot", "table");
    expect(screen.getByRole("columnheader", { name: "Suite" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

interface Run {
  id: string;
  name: string;
  tokens: number;
}

const runs: Run[] = [
  { id: "r1", name: "Refactor auth", tokens: 3200 },
  { id: "r2", name: "Write changelog", tokens: 900 },
  { id: "r3", name: "Fix flaky test", tokens: 15000 },
];

const columns: DataTableColumn<Run>[] = [
  { id: "name", header: "Run", accessor: (r) => r.name, primary: true },
  { id: "tokens", header: "Tokens", accessor: (r) => r.tokens, type: "number", align: "end" },
];

interface Order {
  id: string;
  customer: string;
  status: "paid" | "pending" | "refunded";
  total: number;
  region: string;
}

const orders: Order[] = [
  { id: "o1", customer: "Ana", status: "paid", total: 120, region: "EU" },
  { id: "o2", customer: "Ben", status: "pending", total: 40, region: "US" },
  { id: "o3", customer: "Cleo", status: "paid", total: 40, region: "US" },
  { id: "o4", customer: "Dev", status: "refunded", total: 300, region: "EU" },
];

const statusOptions = [
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "refunded", label: "Refunded" },
];

const orderColumns: DataTableColumn<Order>[] = [
  { id: "customer", header: "Customer", accessor: (o) => o.customer, primary: true },
  { id: "status", header: "Status", accessor: (o) => o.status, type: "select", options: statusOptions, facet: true, groupable: true },
  { id: "total", header: "Total", accessor: (o) => o.total, type: "number", align: "end", aggregate: "sum" },
  { id: "region", header: "Region", accessor: (o) => o.region, priority: 3, groupable: true },
];

const columnCells = (id: string) =>
  within(screen.getByRole("table")).queryAllByRole("cell").filter((c) => c.getAttribute("data-column") === id).map((c) => c.textContent);

const columnGridCells = (id: string) =>
  within(screen.getByRole("grid")).queryAllByRole("gridcell").filter((c) => c.getAttribute("data-column") === id).map((c) => c.textContent);

function mockWidth(width: number) {
  const spy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    () => ({ width, height: 600, top: 0, left: 0, right: width, bottom: 600, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect,
  );
  return () => spy.mockRestore();
}

describe("DataTable", () => {
  it("sorts from the keyboard and exposes aria-sort", async () => {
    const user = userEvent.setup();
    render(<DataTable label="Agent runs" columns={columns} data={runs} getRowId={(r) => r.id} toolbar={false} />);
    const header = within(screen.getByRole("columnheader", { name: /Tokens/ })).getAllByRole("button")[0]!;
    header.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("columnheader", { name: /Tokens/ })).toHaveAttribute("aria-sort", "ascending");
    expect(columnCells("tokens").map((t) => t?.replace(/\D/g, ""))).toEqual(["900", "3200", "15000"]);
    await user.keyboard("{Enter}");
    expect(screen.getByRole("columnheader", { name: /Tokens/ })).toHaveAttribute("aria-sort", "descending");
  });

  it("multi-sorts with Shift+click and shows sort levels", async () => {
    const user = userEvent.setup();
    const { container } = render(<DataTable label="Orders" columns={orderColumns} data={orders} getRowId={(o) => o.id} toolbar={false} />);
    const sortButton = (name: RegExp) => within(screen.getByRole("columnheader", { name })).getAllByRole("button")[0]!;
    await user.click(sortButton(/Total/));
    await user.keyboard("{Shift>}");
    await user.click(sortButton(/Customer/));
    await user.keyboard("{/Shift}");
    expect(container.querySelectorAll("[data-slot=data-table-sort-index]")).toHaveLength(2);
    // Total ascending, then customer ascending for the tie at 40.
    expect(columnCells("customer")).toEqual(["Ben", "Cleo", "Ana", "Dev"]);
  });

  it("filters with a facet and the search, then clears", async () => {
    const user = userEvent.setup();
    render(<DataTable label="Orders" columns={orderColumns} data={orders} getRowId={(o) => o.id} />);
    await user.click(screen.getAllByRole("button", { name: /Status/ }).find((b) => b.getAttribute("data-slot") === "data-table-faceted-filter")!);
    await user.click(await screen.findByRole("checkbox", { name: /Paid/ }));
    await user.keyboard("{Escape}");
    expect(columnCells("customer")).toEqual(["Ana", "Cleo"]);
    await user.type(screen.getByRole("searchbox"), "cle");
    await vi.waitFor(() => expect(columnCells("customer")).toHaveLength(1));
    await user.click(screen.getByRole("button", { name: "Clear all" }));
    await vi.waitFor(() => expect(columnCells("customer")).toHaveLength(4));
  });

  it("applies an OR filter tree from controlled state, keeping facets ANDed", () => {
    render(
      <DataTable
        label="Orders"
        columns={orderColumns}
        data={orders}
        getRowId={(o) => o.id}
        toolbar={false}
        state={{
          filters: {
            kind: "group",
            id: "root",
            join: "or",
            children: [
              { kind: "condition", id: "a", column: "total", operator: "gt", value: 100 },
              { kind: "condition", id: "b", column: "customer", operator: "contains", value: "ben" },
            ],
          },
        }}
      />,
    );
    expect(columnCells("customer")).toEqual(["Ana", "Ben", "Dev"]);
  });

  it("builds a filter in the filter builder", async () => {
    const user = userEvent.setup();
    render(<DataTable label="Orders" columns={orderColumns} data={orders} getRowId={(o) => o.id} toolbar={{ builder: true, facets: false }} />);
    await user.click(document.querySelector("[data-slot=data-table-filter-builder-trigger]") as HTMLElement);
    await user.click(await screen.findByRole("button", { name: /Add condition/ }));
    const panel = document.querySelector("[data-slot=data-table-filter-builder]") as HTMLElement;
    await user.selectOptions(within(panel).getByRole("combobox", { name: "Column" }), "total");
    await user.selectOptions(within(panel).getByRole("combobox", { name: "Condition" }), "gt");
    await user.type(within(panel).getByRole("spinbutton", { name: "Total value" }), "100");
    await vi.waitFor(() => expect(columnCells("customer")).toEqual(["Ana", "Dev"]));
  });

  it("hides a column from the view options and pins one with sticky offsets", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <DataTable label="Orders" columns={orderColumns} data={orders} getRowId={(o) => o.id} defaultState={{ columnPinning: { left: ["customer"], right: [] } }} />,
    );
    const pinned = container.querySelector("td[data-column=customer]");
    expect(pinned).toHaveAttribute("data-pinned", "left");
    expect((pinned as HTMLElement).style.position || getComputedStyle(pinned as HTMLElement).position).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /View/ }));
    await user.click(await screen.findByRole("checkbox", { name: "Region" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("columnheader", { name: /Region/ })).not.toBeInTheDocument();
  });

  it("resizes a column from the keyboard", async () => {
    const user = userEvent.setup();
    const onStateChange = vi.fn();
    render(<DataTable label="Orders" columns={orderColumns} data={orders} getRowId={(o) => o.id} toolbar={false} onStateChange={onStateChange} />);
    const resizer = screen.getByRole("separator", { name: /Resize Total/ });
    const before = Number(resizer.getAttribute("aria-valuenow"));
    resizer.focus();
    await user.keyboard("{ArrowRight}");
    expect(Number(resizer.getAttribute("aria-valuenow"))).toBe(before + 16);
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(Number(resizer.getAttribute("aria-valuenow"))).toBe(before - 48);
    expect(onStateChange).toHaveBeenCalled();
  });

  it("edits a cell inline: Enter commits, validation blocks, Escape cancels", async () => {
    const user = userEvent.setup();
    const onCellEdit = vi.fn();
    const editable: DataTableColumn<Order>[] = [
      orderColumns[0]!,
      { ...orderColumns[2]!, editable: { validate: (v) => (typeof v === "number" && v < 0 ? "Must be positive" : null) } },
    ];
    render(<DataTable label="Orders" columns={editable} data={orders} getRowId={(o) => o.id} toolbar={false} onCellEdit={onCellEdit} />);
    expect(screen.getByRole("grid")).toBeInTheDocument();
    const first = screen.getAllByRole("gridcell").find((c) => c.getAttribute("data-column") === "total")!;
    first.focus();
    await user.keyboard("{Enter}");
    const input = await screen.findByRole("textbox", { name: /Total, editing/ });
    await user.clear(input);
    await user.type(input, "-5{Enter}");
    expect(screen.getByRole("alert")).toHaveTextContent("Must be positive");
    await user.clear(input);
    await user.type(input, "150{Enter}");
    expect(onCellEdit).toHaveBeenCalledWith(expect.objectContaining({ rowId: "o1", columnId: "total", value: 150, previous: 120 }));
    expect(columnGridCells("total")[0]).toMatch(/150/);
    // Focus returns to the cell; arrow down to the next row and cancel an edit there.
    await vi.waitFor(() => expect(first).toHaveFocus());
    await user.keyboard("{ArrowDown}");
    const second = screen.getAllByRole("gridcell").filter((c) => c.getAttribute("data-column") === "total")[1]!;
    expect(second).toHaveFocus();
    await user.keyboard("{Enter}");
    await user.type(await screen.findByRole("textbox", { name: /Total, editing/ }), "9{Escape}");
    await vi.waitFor(() => expect(second).toHaveFocus());
    expect(onCellEdit).toHaveBeenCalledTimes(1);
  });

  it("groups rows with aggregates and collapses a group", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <DataTable label="Orders" columns={orderColumns} data={orders} getRowId={(o) => o.id} toolbar={false} defaultState={{ grouping: ["status"] }} />,
    );
    const groups = container.querySelectorAll("[data-slot=data-table-group-row]");
    expect(groups).toHaveLength(3);
    const paid = Array.from(groups).find((g) => g.textContent?.includes("Paid"))!;
    expect(paid.textContent).toMatch(/160/);
    await user.click(within(paid as HTMLElement).getByRole("button"));
    expect(columnCells("customer")).not.toContain("Ana");
  });

  it("virtualizes 10,000 rows into a small window", () => {
    const many = Array.from({ length: 10_000 }, (_, i) => ({ id: `r${i}`, name: `Run ${i}`, tokens: i }));
    const { container } = render(
      <DataTable label="Agent runs" columns={columns} data={many} getRowId={(r) => r.id} toolbar={false} virtualize maxHeight="30rem" />,
    );
    const rendered = container.querySelectorAll("[data-slot=data-table-row]").length;
    expect(rendered).toBeGreaterThan(5);
    expect(rendered).toBeLessThan(100);
    expect(container.querySelector("[data-slot=data-table-spacer]")).toBeInTheDocument();
  });

  it("stacks rows into cards on a narrow container", () => {
    const restore = mockWidth(360);
    try {
      const { container } = render(
        <DataTable label="Orders" columns={orderColumns} data={orders} getRowId={(o) => o.id} toolbar={false} responsive="stack" />,
      );
      expect(container.querySelector("[data-slot=data-table]")).toHaveAttribute("data-layout", "stack");
      const list = screen.getByRole("list", { name: "Orders" });
      expect(within(list).getAllByRole("listitem")).toHaveLength(4);
      expect(within(list).getAllByRole("listitem")[0]).toHaveTextContent("Ana");
    } finally {
      restore();
    }
  });

  it("shows skeletons while loading, an empty state, paginates, and is axe-clean", async () => {
    const user = userEvent.setup();
    const { container, rerender } = render(<DataTable label="Orders" columns={orderColumns} data={[]} loading selectable />);
    expect(container.querySelectorAll("[data-slot=data-table-skeleton-row]").length).toBeGreaterThan(0);
    rerender(<DataTable label="Orders" columns={orderColumns} data={[]} empty="No orders yet." />);
    expect(screen.getByText("No orders yet.")).toBeInTheDocument();
    rerender(
      <DataTable
        label="Orders"
        columns={orderColumns}
        data={orders}
        getRowId={(o) => o.id}
        getRowLabel={(o) => o.customer}
        selectable
        defaultState={{ pageSize: 2 }}
        rowActions={() => [{ label: "Refund", onSelect: () => {} }]}
        bulkActions={() => <Button size="sm">Export</Button>}
      />,
    );
    const next = screen.getByRole("button", { name: /Next page/ });
    next.focus();
    await user.keyboard("{Enter}");
    expect(next).toHaveFocus();
    expect(next).toHaveAttribute("aria-disabled", "true");
    await user.click(screen.getByRole("checkbox", { name: "Select Cleo" }));
    expect(screen.getByRole("toolbar", { name: /1 selected/ })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Table responsive", () => {
  it("exposes density, stack mode and cell labels", () => {
    render(
      <Table responsive="stack" density="compact" striped aria-label="Plans">
        <TableBody>
          <TableRow>
            <TableCell label="Plan">Pro</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    const table = screen.getByRole("table", { name: "Plans" });
    expect(table).toHaveAttribute("data-responsive", "stack");
    expect(table).toHaveAttribute("data-density", "compact");
    expect(screen.getByRole("cell", { name: "Pro" })).toHaveAttribute("data-label", "Plan");
  });
});

describe("EditableGrid", () => {
  const gridColumns: EditableGridColumn[] = [
    { id: "sku", header: "SKU", readOnly: true },
    { id: "qty", header: "Qty", type: "number", validate: (v) => (typeof v === "number" && v < 0 ? "No negatives" : null) },
    { id: "note", header: "Note" },
  ];
  function Harness({ onChange }: { onChange?: (rows: EditableGridRow[]) => void }) {
    const [rows, setRows] = React.useState<EditableGridRow[]>([
      { sku: "A-1", qty: 1, note: "" },
      { sku: "A-2", qty: 2, note: "" },
      { sku: "A-3", qty: 3, note: "" },
    ]);
    return (
      <EditableGrid
        label="Stock"
        columns={gridColumns}
        rows={rows}
        onRowsChange={(next) => {
          setRows(next);
          onChange?.(next);
        }}
      />
    );
  }

  it("parses and writes TSV", () => {
    expect(parseTsv("a\tb\r\nc\td\n")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
    expect(toTsv([["a", 1], [null, "x"]])).toBe("a\t1\n\tx");
  });

  it("edits with typing, validates, moves with arrows and fills down", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { container } = render(<Harness onChange={onChange} />);
    const grid = screen.getByRole("grid", { name: "Stock" });
    grid.focus();
    await user.keyboard("{ArrowRight}");
    expect(grid).toHaveAttribute("aria-activedescendant", expect.stringMatching(/cell-0-1$/));
    await user.keyboard("-");
    const input = screen.getByRole("textbox", { name: "Qty, row 1" });
    await user.type(input, "4{Enter}");
    expect(screen.getByRole("alert")).toHaveTextContent("No negatives");
    await user.clear(input);
    await user.type(input, "7{Enter}");
    expect(onChange).toHaveBeenLastCalledWith(expect.arrayContaining([expect.objectContaining({ sku: "A-1", qty: 7 })]));
    await vi.waitFor(() => expect(grid).toHaveFocus());
    // Select rows 1-3 of Qty and fill down.
    await user.keyboard("{ArrowUp}{Shift>}{ArrowDown}{ArrowDown}{/Shift}");
    expect(container.querySelectorAll("[data-selected]")).toHaveLength(3);
    await user.keyboard("{Control>}d{/Control}");
    expect(onChange.mock.lastCall![0].map((r: EditableGridRow) => r.qty)).toEqual([7, 7, 7]);
    await user.keyboard("{Control>}z{/Control}");
    expect(within(grid).getAllByRole("gridcell").filter((c) => c.getAttribute("aria-colindex") === "2").map((c) => c.textContent)).toEqual(["7", "2", "3"]);
  });

  it("pastes a TSV block, skipping read-only cells, and is axe-clean", async () => {
    const onChange = vi.fn();
    const { container } = render(<Harness onChange={onChange} />);
    const grid = screen.getByRole("grid", { name: "Stock" });
    grid.focus();
    const paste = new Event("paste", { bubbles: true, cancelable: true }) as Event & { clipboardData: unknown };
    paste.clipboardData = { getData: () => "X\t10\tok\nY\t20\tfine" };
    act(() => {
      grid.dispatchEvent(paste);
    });
    const last = onChange.mock.lastCall![0] as EditableGridRow[];
    expect(last[0]).toEqual({ sku: "A-1", qty: 10, note: "ok" });
    expect(last[1]).toEqual({ sku: "A-2", qty: 20, note: "fine" });
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("ComparisonTable", () => {
  const items = [
    { id: "free", name: "Free" },
    { id: "pro", name: "Pro", badge: "Recommended" },
    { id: "team", name: "Team" },
  ];
  const features = [
    { id: "seats", name: "Seats", values: { free: "1", pro: "5", team: "50" } },
    { id: "sso", name: "SSO", hint: "Single sign-on", values: { free: false, pro: false, team: true } },
  ];

  it("renders the matrix with row headers and a highlighted column; axe-clean", async () => {
    const { container } = render(<ComparisonTable caption="Plans" items={items} features={features} highlight="pro" />);
    expect(screen.getByRole("table", { name: "Plans" })).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: /SSO/ })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /Pro/ })).toHaveAttribute("data-highlighted", "true");
    expect(screen.getAllByText("Included")).toHaveLength(1);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("shows one item with a picker on narrow containers", async () => {
    const restore = mockWidth(360);
    try {
      const user = userEvent.setup();
      render(<ComparisonTable caption="Plans" items={items} features={features} highlight="pro" />);
      expect(screen.getAllByRole("columnheader")).toHaveLength(1);
      expect(screen.getByRole("columnheader")).toHaveTextContent("Pro");
      await user.selectOptions(screen.getByRole("combobox", { name: "Showing" }), "team");
      expect(screen.getByRole("columnheader")).toHaveTextContent("Team");
    } finally {
      restore();
    }
  });
});

describe("KeyValueTable", () => {
  it("uses row headers, copies values and is axe-clean", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const { container } = render(
      <KeyValueTable caption="Run" entries={[{ key: "Run id", value: "run_1", copyValue: "run_1", mono: true }, { key: "Model", value: "large" }]} />,
    );
    expect(screen.getByRole("rowheader", { name: "Run id" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Copy Run id" }));
    expect(writeText).toHaveBeenCalledWith("run_1");
    expect(screen.getByRole("button", { name: "Copy Run id" })).toHaveAttribute("data-state", "copied");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("TreeTable", () => {
  interface Span {
    id: string;
    name: string;
    ms: number;
    children?: Span[];
  }
  const spans: Span[] = [
    { id: "root", name: "agent.run", ms: 900, children: [{ id: "a", name: "plan", ms: 100 }, { id: "b", name: "tool.search", ms: 700, children: [{ id: "c", name: "http", ms: 600 }] }] },
  ];

  it("is a treegrid with levels and arrow-key expansion; axe-clean", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <TreeTable
        label="Trace"
        data={spans}
        getId={(s) => s.id}
        getChildren={(s) => s.children}
        treeColumn={{ header: "Span", cell: (s) => s.name }}
        columns={[{ id: "ms", header: "Duration", align: "end", cell: (s) => `${s.ms} ms` }]}
      />,
    );
    const rows = () => within(screen.getByRole("treegrid", { name: "Trace" })).getAllByRole("row").slice(1);
    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toHaveAttribute("aria-level", "1");
    expect(rows()[0]).toHaveAttribute("aria-expanded", "false");
    rows()[0]!.focus();
    await user.keyboard("{ArrowRight}");
    expect(rows()).toHaveLength(3);
    await user.keyboard("{ArrowRight}");
    await vi.waitFor(() => expect(rows()[1]).toHaveFocus());
    expect(rows()[1]).toHaveAttribute("aria-level", "2");
    expect(rows()[1]).toHaveAttribute("aria-posinset", "1");
    expect(rows()[1]).toHaveAttribute("aria-setsize", "2");
    await user.keyboard("{ArrowLeft}");
    await vi.waitFor(() => expect(rows()[0]).toHaveFocus());
    await user.keyboard("{ArrowLeft}");
    expect(rows()).toHaveLength(1);
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Avatar", () => {
  it("marks agents and collapses a group into a count", async () => {
    const { container } = render(
      <AvatarGroup label="On this run" max={2}>
        <Avatar><AvatarFallback>AR</AvatarFallback></Avatar>
        <Avatar kind="agent"><AvatarFallback>RV</AvatarFallback></Avatar>
        <Avatar><AvatarFallback>JM</AvatarFallback></Avatar>
      </AvatarGroup>,
    );
    expect(container.querySelector("[data-kind=agent]")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "1 more" })).toHaveTextContent("+1");
    expect(initialsOf("Ana María López")).toBe("AL");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Alert", () => {
  it("uses alert for danger and status for info; the action is reachable", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <>
        <Alert variant="danger">
          <AlertTitle>Run failed</AlertTitle>
          <AlertDescription>The sandbox ran out of memory.</AlertDescription>
          <AlertAction><Button size="sm">Retry</Button></AlertAction>
        </Alert>
        <Alert>
          <AlertTitle>Index rebuilt</AlertTitle>
        </Alert>
      </>,
    );
    expect(within(container).getByRole("alert")).toHaveAttribute("data-variant", "danger");
    expect(within(container).getByRole("status")).toHaveAttribute("data-variant", "info");
    await user.tab();
    expect(screen.getByRole("button", { name: "Retry" })).toHaveFocus();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Progress", () => {
  it("names the bar and speaks the value with the ETA", async () => {
    const { container } = render(<Progress label="Indexing" value={30} max={120} eta={95_000} />);
    const bar = screen.getByRole("progressbar", { name: "Indexing" });
    expect(bar).toHaveAttribute("aria-valuenow", "30");
    expect(bar.getAttribute("aria-valuetext")).toContain("25%");
    expect(bar.getAttribute("aria-valuetext")).toContain("1 minute 35 seconds");
    expect(screen.getByText("About 1 min left")).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("is indeterminate only with null", () => {
    render(<Progress aria-label="Waiting for provider" value={null} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("data-state", "indeterminate");
  });
});

describe("Spinner", () => {
  it("is a named status", async () => {
    const { container } = render(<Spinner label="Loading models" />);
    expect(within(container).getByRole("status")).toHaveTextContent("Loading models");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("EmptyState", () => {
  it("renders a heading and is axe-clean", async () => {
    const { container } = render(
      <EmptyState>
        <EmptyStateHeader>
          <EmptyStateTitle>No runs yet.</EmptyStateTitle>
          <EmptyStateDescription>Start one.</EmptyStateDescription>
        </EmptyStateHeader>
      </EmptyState>,
    );
    expect(screen.getByRole("heading", { level: 3, name: "No runs yet." })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("ScrollArea", () => {
  // The viewport is only a tab stop while it overflows (audit 10 · Layout): stub an overflow.
  it("has a focusable viewport", async () => {
    const scrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", { configurable: true, get: () => 500 });
    const user = userEvent.setup();
    const { container } = render(
      <ScrollArea className="h-20" viewportProps={{ "aria-label": "Log" }}>
        <p>line</p>
      </ScrollArea>,
    );
    await user.tab();
    expect(container.querySelector("[data-slot=scroll-area-viewport]")).toHaveFocus();
    expect(await axeViolations(container)).toEqual([]);
    if (scrollHeight) Object.defineProperty(HTMLElement.prototype, "scrollHeight", scrollHeight);
    else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
  });
});

describe("AspectRatio", () => {
  it("resolves presets and custom ratios", () => {
    expect(resolveAspectRatio("4:3")).toBeCloseTo(4 / 3);
    expect(resolveAspectRatio("5/4")).toBeCloseTo(1.25);
    expect(resolveAspectRatio(2)).toBe(2);
    expect(resolveAspectRatio("0:0" as "1:1")).toBeCloseTo(16 / 9);
    const { container } = render(<AspectRatio ratio="21:9"><img src="data:," alt="Preview" /></AspectRatio>);
    expect(container.querySelector("[data-slot=aspect-ratio]")).toHaveAttribute("data-ratio", "21:9");
  });
});

describe("Resizable", () => {
  it("renders a focusable separator that moves with arrow keys", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ResizablePanelGroup style={{ width: 400, height: 200 }}>
        <ResizablePanel defaultSize="50">Chat</ResizablePanel>
        <ResizableHandle withHandle aria-label="Resize chat and preview" />
        <ResizablePanel defaultSize="50">Preview</ResizablePanel>
      </ResizablePanelGroup>,
    );
    const handle = screen.getByRole("separator", { name: "Resize chat and preview" });
    await user.tab();
    expect(handle).toHaveFocus();
    expect(container.querySelector("[data-slot=resizable-grip]")).toBeInTheDocument();
  });
});

describe("Carousel", () => {
  it("names the region and slides, with reachable controls", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Carousel label="Variants">
        <CarouselContent>
          <CarouselItem index={0}>A</CarouselItem>
          <CarouselItem index={1}>B</CarouselItem>
        </CarouselContent>
        <CarouselControls />
      </Carousel>,
    );
    expect(screen.getByRole("region", { name: "Variants" })).toHaveAttribute("aria-roledescription", "carousel");
    await user.tab();
    expect(screen.getByRole("button", { name: "Previous slide" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Next slide" })).toHaveFocus();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Chart", () => {
  // Without ResizeObserver, Recharts keeps initialDimension instead of measuring jsdom's zero-size boxes.
  let saved: typeof ResizeObserver;
  beforeAll(() => {
    saved = globalThis.ResizeObserver;
    // @ts-expect-error removing it on purpose for this suite
    delete globalThis.ResizeObserver;
  });
  afterAll(() => {
    globalThis.ResizeObserver = saved;
  });

  const config = {
    spend: { label: "Spend" },
    cached: { label: "Cached" },
    budget: { label: "Budget", tone: "highlight" },
  } satisfies ChartConfig;

  it("maps series to the categorical order, pink only when a series is marked as the highlight", async () => {
    const { container } = render(
      <ChartContainer config={config} aria-label="Daily spend" initialDimension={{ width: 400, height: 200 }}>
        <LineChart data={[{ d: "Mon", spend: 1 }, { d: "Tue", spend: 2 }]}>
          <XAxis dataKey="d" />
          <Line dataKey="spend" stroke="var(--color-spend)" />
        </LineChart>
      </ChartContainer>,
    );
    const figure = screen.getByRole("figure", { name: "Daily spend" });
    expect(figure.style.getPropertyValue("--color-spend")).toBe("var(--color-chart-2)");
    expect(figure.style.getPropertyValue("--color-cached")).toBe("var(--color-chart-4)");
    expect(figure.style.getPropertyValue("--color-budget")).toBe("var(--color-chart-1)");
    expect(toneOf(config, "spend")).not.toBe("var(--color-chart-1)");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("renders tooltip and legend content with config labels and formatted values", () => {
    const { container } = render(
      <ChartContainer config={config} aria-label="Spend" initialDimension={{ width: 400, height: 200 }}>
        <LineChart width={400} height={200} data={[{ d: "Mon", spend: 1.5 }, { d: "Tue", spend: 2.25 }]}>
          <XAxis dataKey="d" />
          <Line dataKey="spend" stroke="var(--color-spend)" isAnimationActive={false} />
          <ChartTooltip active defaultIndex={1} content={<ChartTooltipContent valueFormatter={(v) => `$${v}`} />} />
          <ChartLegend content={<ChartLegendContent />} />
        </LineChart>
      </ChartContainer>,
    );
    const tooltip = container.querySelector("[data-slot=chart-tooltip]");
    expect(tooltip).toHaveTextContent("Spend");
    expect(tooltip).toHaveTextContent("$2.25");
    expect(container.querySelector("[data-slot=chart-legend]")).toHaveTextContent("Spend");
  });
});

describe("Stat", () => {
  it("says the direction in words, colour only marks good or bad", async () => {
    const { container } = render(
      <Stat>
        <StatLabel>Spend</StatLabel>
        <StatValue>$412</StatValue>
        <StatDelta value={0.08} upIsGood={false} period="vs last week" />
        <StatSparkline data={[1, 3, 2]} label="Spend over 7 days" />
      </Stat>,
    );
    const delta = container.querySelector("[data-slot=stat-delta]")!;
    expect(delta).toHaveTextContent("Up 8% vs last week");
    expect(delta).toHaveAttribute("data-trend", "bad");
    expect(screen.getByRole("img", { name: "Spend over 7 days" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Timeline", () => {
  it("is a list of timed events", async () => {
    const { container } = render(
      <Timeline>
        <TimelineItem tone="human">
          <TimelineTime dateTime="2026-12-14T14:09">14:09</TimelineTime>
          <TimelineMarker />
          <TimelineContent><TimelineTitle>Ana approved</TimelineTitle></TimelineContent>
        </TimelineItem>
      </Timeline>,
    );
    expect(screen.getByRole("listitem")).toHaveAttribute("data-tone", "human");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("DescriptionList", () => {
  it("pairs terms and details, axe-clean", async () => {
    const { container } = render(
      <DescriptionList>
        <DescriptionItem>
          <DescriptionTerm>Model</DescriptionTerm>
          <DescriptionDetails>opus</DescriptionDetails>
        </DescriptionItem>
      </DescriptionList>,
    );
    expect(screen.getByRole("term")).toHaveTextContent("Model");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("Banner", () => {
  it("is a named region that can be dismissed by keyboard", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { container } = render(
      <Banner variant="warning" dismissible onOpenChange={onOpenChange}>
        <BannerTitle>Provider degraded</BannerTitle>
        <BannerDescription>Slower until 15:00.</BannerDescription>
      </Banner>,
    );
    expect(screen.getByRole("region", { name: "Announcement" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
    await user.tab();
    await user.keyboard("{Enter}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });
});

describe("List", () => {
  it("renders rows, link rows are focusable", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <List variant="outline">
        <ListItem asChild>
          <a href="/runs/1">
            <ListItemContent><ListItemTitle>Refactor auth</ListItemTitle></ListItemContent>
            <ListItemMeta>2 min</ListItemMeta>
          </a>
        </ListItem>
        <ListItem>
          <ListItemContent><ListItemTitle>Static row</ListItemTitle></ListItemContent>
        </ListItem>
      </List>,
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    await user.tab();
    expect(screen.getByRole("link", { name: /Refactor auth/ })).toHaveFocus();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("NotificationCenter", () => {
  const now = Date.now();
  const items = [
    { id: "n1", title: "Deploy agent needs approval", time: now - 60_000, tone: "moment" as const },
    { id: "n2", title: "Eval finished", time: now - 3_600_000, read: true },
  ];

  it("names the bell with the unread count and opens with the keyboard", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const onMarkAllRead = vi.fn();
    render(<NotificationCenter notifications={items} onOpen={onOpen} onMarkAllRead={onMarkAllRead} />);
    const bell = screen.getByRole("button", { name: "Notifications, 1 unread" });
    bell.focus();
    await user.keyboard("{Enter}");
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Notifications" })).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: /Deploy agent needs approval/ }));
    expect(onOpen).toHaveBeenCalledWith("n1");
    await user.click(within(dialog).getByRole("button", { name: /Unread 1/ }));
    expect(within(dialog).queryByText("Eval finished")).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Mark all read" }));
    expect(onMarkAllRead).toHaveBeenCalled();
    expect(await axeViolations(dialog)).toEqual([]);
    await user.keyboard("{Escape}");
    expect(bell).toHaveFocus();
  });

  it("formats relative times", () => {
    expect(relativeTime(now - 5 * 60_000, now)).toBe("5 min. ago");
    expect(relativeTime(now - 10_000, now)).toBe("now");
  });

  it("announces arrivals without moving focus", async () => {
    vi.useFakeTimers();
    const { rerender } = render(<NotificationCenter notifications={items} />);
    rerender(<NotificationCenter notifications={[{ id: "n3", title: "New", time: now }, ...items]} />);
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(document.querySelector("[data-kairos-announcer]")).toHaveTextContent("1 new notification");
    vi.useRealTimers();
  });
});
