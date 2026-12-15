"use client";

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
  AspectRatio,
  Avatar,
  AvatarFallback,
  AvatarGroup,
  Badge,
  Banner,
  BannerAction,
  BannerDescription,
  BannerTitle,
  Button,
  Carousel,
  CarouselContent,
  CarouselControls,
  CarouselItem,
  ChartTooltipContent,
  ComparisonTable,
  DataTable,
  DataTablePagination,
  DataTableProvider,
  DataTableToolbar,
  EditableGrid,
  KeyValueTable,
  SegmentedControl,
  SegmentedControlItem,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TreeTable,
  announce,
  highlightMatches,
  useDataTableEngine,
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateHeader,
  EmptyStateMedia,
  EmptyStateTitle,
  List,
  ListGroupLabel,
  ListItem,
  ListItemActions,
  ListItemContent,
  ListItemDescription,
  ListItemMedia,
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
  StatDescription,
  StatIcon,
  StatLabel,
  StatSparkline,
  StatValue,
  StatusGlyph,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  Timeline,
  TimelineContent,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
  formatDuration,
  statusLabel,
  type ActivityStatus,
  type ChartConfig,
  type DataTableColumn,
  type DataTableView,
  type EditableGridColumn,
  type EditableGridRow,
  type NotificationEntry,
} from "@kairos-ds/ui";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
} from "@kairos-ds/ui/charts";
import { InboxIcon } from "@kairos-ds/ui/lib/icons";
import {
  Activity,
  Bot,
  CircleDollarSign,
  Clock3,
  FileCode2,
  GitBranch,
  GitPullRequest,
  Hash,
  Rocket,
  Sparkles,
  Star,
  User,
  Wrench,
} from "lucide-react";
import { useMemo, useState, type ComponentType, type ReactNode } from "react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { useReplay } from "./use-replay";

const usd = (n: number) => new Intl.NumberFormat("en", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(n);

/* Table ------------------------------------------------------------------------------------------ */

const evals = [
  { suite: "Retrieval", cases: 240, score: 0.91, prev: 0.88 },
  { suite: "Tool use", cases: 180, score: 0.84, prev: 0.86 },
  { suite: "Refusals", cases: 96, score: 0.97, prev: 0.97 },
  { suite: "Long context", cases: 64, score: 0.72, prev: 0.65 },
];

function TableDemo() {
  const total = evals.reduce((s, e) => s + e.cases, 0);
  const avg = evals.reduce((s, e) => s + e.score * e.cases, 0) / total;
  return (
    <div className="grid w-full gap-8">
      <div className="grid gap-2">
      <Table framed stickyHeader stickyFirstColumn containerProps={{ className: "max-h-96" }} className="min-w-[34rem]" aria-label="Eval scores" aria-describedby="eval-caption">
        <TableHeader>
          <TableRow>
            <TableHead>Suite</TableHead>
            <TableHead className="text-right">Cases</TableHead>
            <TableHead className="text-right">Score</TableHead>
            <TableHead className="text-right">Change</TableHead>
            <TableHead className="text-right">Median latency</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {evals.map((e, i) => {
            const d = e.score - e.prev;
            return (
              <TableRow key={e.suite} data-state={i === 1 ? "selected" : undefined}>
                <TableCell className="font-medium">{e.suite}</TableCell>
                <TableCell className="text-right">{e.cases}</TableCell>
                <TableCell className="text-right">{e.score.toFixed(2)}</TableCell>
                <TableCell className={`text-right ${d > 0 ? "text-success" : d < 0 ? "text-destructive" : "text-muted-foreground"}`}>
                  {d === 0 ? "±0.00" : `${d > 0 ? "+" : "−"}${Math.abs(d).toFixed(2)}`}
                </TableCell>
                <TableCell className="text-right font-mono text-code">{(1.2 + i * 0.35).toFixed(2)} s</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell>Weighted</TableCell>
            <TableCell className="text-right">{total}</TableCell>
            <TableCell className="text-right">{avg.toFixed(2)}</TableCell>
            <TableCell />
            <TableCell />
          </TableRow>
        </TableFooter>
      </Table>
      <p id="eval-caption" className="text-body-sm text-pretty text-muted-foreground">
        Eval scores for claude-opus-5-5, run 214 against run 213. On a phone the suite column stays put while the rest scrolls.
      </p>
      </div>
      <Table responsive="stack" striped>
        <TableCaption>Open invoices. Below 40rem each row becomes a card.</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead><span className="inline-flex items-center gap-1.5"><Hash aria-hidden="true" strokeWidth={1.75} />Invoice</span></TableHead>
            <TableHead><span className="inline-flex items-center gap-1.5"><User aria-hidden="true" strokeWidth={1.75} />Customer</span></TableHead>
            <TableHead className="text-right"><span className="inline-flex items-center gap-1.5"><CircleDollarSign aria-hidden="true" strokeWidth={1.75} />Amount</span></TableHead>
            <TableHead className="text-right">Due</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {[
            { id: "INV-2041", who: "Paper & Pine", amount: "€1,240.00", due: "Dec 18" },
            { id: "INV-2042", who: "Northwind Labs", amount: "€860.50", due: "Dec 21" },
            { id: "INV-2043", who: "Casa Muvo", amount: "€3,105.00", due: "Jan 2" },
          ].map((inv) => (
            <TableRow key={inv.id}>
              <TableCell label="Invoice" className="font-mono text-code">{inv.id}</TableCell>
              <TableCell label="Customer">{inv.who}</TableCell>
              <TableCell label="Amount" className="text-right">{inv.amount}</TableCell>
              <TableCell label="Due" className="text-right">{inv.due}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/* Tables ----------------------------------------------------------------------------------------- */

type Device = "desktop" | "tablet" | "mobile";
const deviceWidth: Record<Device, string> = { desktop: "100%", tablet: "768px", mobile: "375px" };

/** Renders its children at a chosen width so the container-query layouts can be seen in place. */
function DeviceFrame({ children, label = "Preview width" }: { children: ReactNode; label?: string }) {
  const [device, setDevice] = useState<Device>("desktop");
  return (
    <div className="grid w-full gap-3">
      <SegmentedControl value={device} onValueChange={(v) => setDevice(v as Device)} aria-label={label} className="justify-self-start">
        <SegmentedControlItem value="desktop">Desktop</SegmentedControlItem>
        <SegmentedControlItem value="tablet">Tablet</SegmentedControlItem>
        <SegmentedControlItem value="mobile">Mobile</SegmentedControlItem>
      </SegmentedControl>
      <div
        data-device={device}
        className="mx-auto w-full max-w-full min-w-0 data-[device=mobile]:rounded-xl data-[device=mobile]:border data-[device=mobile]:border-border data-[device=mobile]:p-2 data-[device=tablet]:rounded-xl data-[device=tablet]:border data-[device=tablet]:border-border data-[device=tablet]:p-2"
        style={{ width: deviceWidth[device] }}
      >
        {children}
      </div>
    </div>
  );
}

/* Agent runs: 10,000 rows, virtualized ----------------------------------------------------------- */

interface Run {
  id: string;
  task: string;
  agent: string;
  status: ActivityStatus;
  model: string;
  tokens: number;
  cost: number;
  duration: number;
  started: Date;
  cached: boolean;
}

const tasks = [
  "Refactor auth middleware", "Write release notes", "Fix flaky checkout test", "Migrate to Postgres 17",
  "Triage support inbox", "Summarise Q4 incidents", "Add rate limiting", "Translate onboarding to Spanish",
  "Upgrade Next.js", "Audit dependency licences", "Draft pricing page copy", "Backfill missing invoices",
  "Index product catalogue", "Generate API reference", "Reconcile Stripe payouts", "Clean stale feature flags",
];
const agents = ["Builder", "Reviewer", "Researcher", "Support"];
const models = ["large-2", "medium-3", "small-3"];
const statuses: ActivityStatus[] = ["success", "success", "running", "success", "waiting", "error", "success", "cancelled"];
const statusOptions = (["success", "running", "waiting", "error", "cancelled"] as ActivityStatus[]).map((s) => ({ value: s, label: statusLabel[s] }));

function makeRuns(count: number): Run[] {
  return Array.from({ length: count }, (_, i) => {
    const tokens = ((i * 7919) % 96_000) + 2_400;
    return {
      id: `run_${(46_000 + i).toString(36)}`,
      task: tasks[i % tasks.length]!,
      agent: agents[(i * 3) % agents.length]!,
      status: statuses[(i * 5) % statuses.length]!,
      model: models[(i * 7) % models.length]!,
      tokens,
      cost: tokens * 0.000018,
      duration: ((i * 3571) % 540_000) + 8_000,
      started: new Date(Date.UTC(2026, 11, 14, 9, 0) - i * 7 * 60_000),
      cached: i % 3 === 0,
    };
  });
}

const runColumns: DataTableColumn<Run>[] = [
  {
    id: "task",
    header: "Task",
    accessor: (r) => r.task,
    primary: true,
    pin: "left",
    width: 240,
    hideable: false,
    cell: ({ row, query, formatted }) => (
      <span className="grid min-w-0">
        <span className="truncate text-foreground">{query ? highlightMatches(formatted, query) : formatted}</span>
        <span className="font-mono text-caption text-muted-foreground">{row.id}</span>
      </span>
    ),
  },
  { id: "agent", header: "Agent", accessor: (r) => r.agent, type: "select", facet: true, groupable: true, options: agents.map((a) => ({ value: a, label: a })) },
  {
    id: "status",
    header: "Status",
    accessor: (r) => r.status,
    type: "select",
    facet: true,
    groupable: true,
    options: statusOptions,
    cell: ({ row }) => (
      <span className="inline-flex items-center gap-2">
        <StatusGlyph status={row.status} label="" />
        {statusLabel[row.status]}
      </span>
    ),
  },
  { id: "model", header: "Model", accessor: (r) => r.model, type: "select", groupable: true, priority: 3, options: models.map((m) => ({ value: m, label: m })) },
  { id: "tokens", header: "Tokens", accessor: (r) => r.tokens, type: "number", format: "compact", align: "end", aggregate: "sum", priority: 2 },
  { id: "cost", header: "Cost", accessor: (r) => r.cost, type: "number", format: "currency", currency: "USD", align: "end", aggregate: "sum" },
  { id: "duration", header: "Duration", accessor: (r) => r.duration, type: "number", format: (v) => formatDuration(Number(v)), align: "end", aggregate: "avg", priority: 3 },
  { id: "started", header: "Started", accessor: (r) => r.started, type: "date", format: "datetime", priority: 2 },
  { id: "cached", header: "Cached", accessor: (r) => r.cached, type: "boolean", hidden: true, priority: 3 },
];

const runViews: DataTableView[] = [
  { id: "failures", name: "Failures", state: { filters: { kind: "group", id: "root", join: "and", children: [{ kind: "condition", id: "facet:status", column: "status", operator: "in", value: ["error", "cancelled"] }] }, sort: [{ id: "started", direction: "desc" }] } },
  { id: "expensive", name: "Most expensive", state: { sort: [{ id: "cost", direction: "desc" }] } },
  { id: "by-agent", name: "By agent", state: { grouping: ["agent"] } },
];

function AgentRunsTable() {
  const data = useMemo(() => makeRuns(10_000), []);
  const [views, setViews] = useState(runViews);
  const [activeView, setActiveView] = useState<string | null>(null);
  return (
    <DataTable
      label="Agent runs"
      caption="10,000 runs rendered with row virtualization: only the rows in view are in the DOM."
      columns={runColumns}
      data={data}
      getRowId={(r) => r.id}
      getRowLabel={(r) => `${r.task} (${r.id})`}
      selectable
      virtualize
      maxHeight="28rem"
      responsive="priority"
      defaultState={{ sort: [{ id: "started", direction: "desc" }], density: "compact" }}
      toolbar={{ builder: true, chips: true, sortMenu: true, searchPlaceholder: "Search runs…" }}
      views={{
        views,
        activeViewId: activeView,
        onActiveViewChange: setActiveView,
        onSaveView: (view) => setViews((all) => [...all.filter((v) => v.id !== view.id), view]),
        onDeleteView: (id) => setViews((all) => all.filter((v) => v.id !== id)),
      }}
      rowActions={(r) => [
        { label: "Open trace", onSelect: () => announce(`Opening ${r.id}`) },
        { label: "Re-run", onSelect: () => announce(`Re-running ${r.id}`) },
        { label: "Cancel", variant: "destructive", disabled: r.status !== "running", onSelect: () => announce(`Cancelled ${r.id}`) },
      ]}
      renderDetail={(r) => (
        <p className="text-body-sm text-muted-foreground">
          {r.agent} ran “{r.task}” on {r.model}. {r.cached ? "Prompt cache hit." : "No cache hit."}
        </p>
      )}
      bulkActions={(rows, clear) => (
        <>
          <Button size="sm" variant="outline" onClick={() => { announce(`Re-running ${rows.length} runs`); clear(); }}>Re-run</Button>
          <Button size="sm" variant="ghost" onClick={clear}>Archive</Button>
        </>
      )}
      exportFilename="agent-runs.csv"
    />
  );
}

/* Store orders: stacked cards on mobile ---------------------------------------------------------- */

interface OrderLine {
  sku: string;
  name: string;
  qty: number;
  price: number;
}
interface Order {
  id: string;
  customer: string;
  email: string;
  status: "paid" | "pending" | "shipped" | "refunded";
  channel: "Web" | "App" | "Retail";
  total: number;
  placed: Date;
  gift: boolean;
  lines: OrderLine[];
}

const products = [
  { sku: "MUG-01", name: "Stoneware mug", price: 18 },
  { sku: "TEE-02", name: "Organic tee", price: 32 },
  { sku: "CAP-03", name: "Canvas cap", price: 24 },
  { sku: "BAG-04", name: "Tote bag", price: 15 },
  { sku: "BTL-05", name: "Steel bottle", price: 29 },
];
const customers = ["Lucía Romero", "Noah Fischer", "Aiko Tanaka", "Omar Haddad", "Grace Okafor", "Mateo Silva", "Emma Laurent", "Ravi Patel", "Sofia Rossi", "Liam Byrne", "Yara Nasser", "Jonas Berg"];
const orderStatuses: Order["status"][] = ["paid", "shipped", "pending", "paid", "shipped", "refunded"];
const channels: Order["channel"][] = ["Web", "App", "Web", "Retail"];

const ordersData: Order[] = Array.from({ length: 64 }, (_, i) => {
  const lines = Array.from({ length: (i % 3) + 1 }, (_, j) => {
    const p = products[(i + j * 2) % products.length]!;
    return { ...p, qty: ((i + j) % 3) + 1 };
  });
  const customer = customers[i % customers.length]!;
  return {
    id: `#${(10_480 + i).toString()}`,
    customer,
    email: `${customer.split(" ")[0]!.toLowerCase()}@example.com`,
    status: orderStatuses[(i * 5) % orderStatuses.length]!,
    channel: channels[i % channels.length]!,
    total: lines.reduce((s, l) => s + l.qty * l.price, 0),
    placed: new Date(Date.UTC(2026, 11, 14, 18, 0) - i * 5.5 * 3_600_000),
    gift: i % 4 === 0,
    lines,
  };
});

const orderStatusOptions = [
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "shipped", label: "Shipped" },
  { value: "refunded", label: "Refunded" },
];

const orderColumns: DataTableColumn<Order>[] = [
  { id: "id", header: "Order", accessor: (o) => o.id, primary: true, width: 110, cell: ({ formatted }) => <span className="font-mono text-code">{formatted}</span> },
  {
    id: "customer",
    header: "Customer",
    accessor: (o) => o.customer,
    width: 200,
    cell: ({ row, formatted, query }) => (
      <span className="grid min-w-0">
        <span className="truncate">{query ? highlightMatches(formatted, query) : formatted}</span>
        <span className="truncate text-caption text-muted-foreground">{row.email}</span>
      </span>
    ),
  },
  {
    id: "status",
    header: "Status",
    accessor: (o) => o.status,
    type: "select",
    options: orderStatusOptions,
    facet: true,
    groupable: true,
    cell: ({ row, formatted }) => <Badge variant={row.status === "refunded" ? "danger" : row.status === "pending" ? "outline" : "neutral"}>{formatted}</Badge>,
  },
  { id: "channel", header: "Channel", accessor: (o) => o.channel, type: "select", facet: true, groupable: true, options: channels.filter((c, i, a) => a.indexOf(c) === i).map((c) => ({ value: c, label: c })) },
  { id: "placed", header: "Placed", accessor: (o) => o.placed, type: "date", format: "date" },
  { id: "gift", header: "Gift", accessor: (o) => o.gift, type: "boolean", facet: true },
  { id: "total", header: "Total", accessor: (o) => o.total, type: "number", format: "currency", currency: "EUR", align: "end", aggregate: "sum" },
];

function StoreOrdersTable() {
  const [rows, setRows] = useState(ordersData);
  return (
    <DataTable
      label="Orders"
      columns={orderColumns}
      data={rows}
      getRowId={(o) => o.id}
      getRowLabel={(o) => `order ${o.id}`}
      selectable
      responsive="stack"
      defaultState={{ sort: [{ id: "placed", direction: "desc" }], pageSize: 10 }}
      toolbar={{ searchPlaceholder: "Search orders…", actions: <Button size="sm">New order</Button> }}
      renderDetail={(o) => (
        <ul className="grid gap-1 text-body-sm">
          {o.lines.map((l) => (
            <li key={l.sku} className="flex justify-between gap-4">
              <span>
                {l.qty} × {l.name} <span className="font-mono text-caption text-muted-foreground">{l.sku}</span>
              </span>
              <span className="tabular-nums">{new Intl.NumberFormat("en", { style: "currency", currency: "EUR" }).format(l.qty * l.price)}</span>
            </li>
          ))}
        </ul>
      )}
      rowActions={(o) => [
        { label: "Mark as shipped", disabled: o.status !== "paid", onSelect: () => setRows((all) => all.map((r) => (r.id === o.id ? { ...r, status: "shipped" } : r))) },
        { label: "Refund", variant: "destructive", disabled: o.status === "refunded", onSelect: () => setRows((all) => all.map((r) => (r.id === o.id ? { ...r, status: "refunded" } : r))) },
      ]}
      bulkActions={(selected, clear) => (
        <>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const ids = new Set(selected.map((o) => o.id));
              setRows((all) => all.map((r) => (ids.has(r.id) && r.status === "paid" ? { ...r, status: "shipped" } : r)));
              clear();
            }}
          >
            Mark shipped
          </Button>
          <Button size="sm" variant="ghost" onClick={clear}>
            Print labels
          </Button>
        </>
      )}
      exportFilename="orders.csv"
    />
  );
}

/* Users admin: inline editing -------------------------------------------------------------------- */

interface User {
  id: string;
  name: string;
  email: string;
  role: "owner" | "admin" | "member" | "viewer";
  seats: number;
  active: boolean;
  lastSeen: Date;
}

const roleOptions = [
  { value: "owner", label: "Owner" },
  { value: "admin", label: "Admin" },
  { value: "member", label: "Member" },
  { value: "viewer", label: "Viewer" },
];

const usersData: User[] = customers.map((name, i) => ({
  id: `usr_${(900 + i).toString(36)}`,
  name,
  email: `${name.split(" ")[0]!.toLowerCase()}@acme.dev`,
  role: (["owner", "admin", "member", "member", "viewer"] as const)[i % 5]!,
  seats: (i % 4) + 1,
  active: i % 5 !== 4,
  lastSeen: new Date(Date.UTC(2026, 11, 14, 12) - i * 19 * 3_600_000),
}));

const userColumns: DataTableColumn<User>[] = [
  {
    id: "name",
    header: "Name",
    accessor: (u) => u.name,
    primary: true,
    width: 200,
    editable: { validate: (v) => (String(v ?? "").trim().length < 2 ? "Enter at least 2 characters" : null) },
  },
  { id: "email", header: "Email", accessor: (u) => u.email, width: 200, priority: 2, editable: { validate: (v) => (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(v ?? "")) ? null : "Enter a valid email") } },
  { id: "role", header: "Role", accessor: (u) => u.role, type: "select", options: roleOptions, facet: true, editable: true },
  { id: "seats", header: "Seats", accessor: (u) => u.seats, type: "number", align: "end", aggregate: "sum", editable: { validate: (v) => (typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 50 ? null : "Between 1 and 50") } },
  { id: "active", header: "Active", accessor: (u) => u.active, type: "boolean", facet: true },
  { id: "lastSeen", header: "Last seen", accessor: (u) => u.lastSeen, type: "date", format: "relative", priority: 3 },
];

function UsersAdminTable() {
  const [rows, setRows] = useState(usersData);
  return (
    <DataTable
      label="Members"
      caption="Double-click a cell, or focus it and press Enter, to edit. Seats above 10 are rejected by the server to show the rollback."
      columns={userColumns}
      data={rows}
      getRowId={(u) => u.id}
      getRowLabel={(u) => u.name}
      selectable
      responsive="priority"
      pagination={false}
      toolbar={{ searchPlaceholder: "Search members…", viewOptions: { groupable: false } }}
      onCellEdit={({ rowId, columnId, value }) =>
        new Promise<void>((resolve, reject) =>
          setTimeout(() => {
            if (columnId === "seats" && typeof value === "number" && value > 10) return reject(new Error("Seat limit is 10 on this plan"));
            setRows((all) => all.map((u) => (u.id === rowId ? { ...u, [columnId]: value } : u)));
            resolve();
          }, 600),
        )
      }
      rowActions={(u) => [
        { label: u.active ? "Deactivate" : "Reactivate", onSelect: () => setRows((all) => all.map((x) => (x.id === u.id ? { ...x, active: !x.active } : x))) },
        { label: "Remove", variant: "destructive", disabled: u.role === "owner", onSelect: () => setRows((all) => all.filter((x) => x.id !== u.id)) },
      ]}
    />
  );
}

function DataTableDemo() {
  const [example, setExample] = useState("runs");
  return (
    <div className="grid w-full gap-4">
      <Tabs value={example} onValueChange={setExample} className="grid gap-4">
        <TabsList aria-label="Example">
          <TabsTrigger value="runs">Agent runs (10k)</TabsTrigger>
          <TabsTrigger value="orders">Store orders</TabsTrigger>
          <TabsTrigger value="users">Users admin</TabsTrigger>
        </TabsList>
        <TabsContent value="runs">
          <DeviceFrame>
            <AgentRunsTable />
          </DeviceFrame>
        </TabsContent>
        <TabsContent value="orders">
          <DeviceFrame>
            <StoreOrdersTable />
          </DeviceFrame>
        </TabsContent>
        <TabsContent value="users">
          <DeviceFrame>
            <UsersAdminTable />
          </DeviceFrame>
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* Composable pieces on the engine ---------------------------------------------------------------- */

function DataTableCoreDemo() {
  const table = useDataTableEngine({ columns: orderColumns, data: ordersData, getRowId: (o) => o.id, defaultState: { pageSize: 6 } });
  return (
    <DataTableProvider table={table}>
      <div className="grid w-full gap-3">
        <DataTableToolbar viewOptions={false} />
        <ul className="grid gap-2 @container sm:grid-cols-2">
          {table.entries.map((entry) =>
            entry.type === "row" ? (
              <li key={entry.id} className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
                <span className="grid min-w-0">
                  <span className="truncate">{entry.original.customer}</span>
                  <span className="font-mono text-caption text-muted-foreground">{entry.original.id}</span>
                </span>
                <span className="tabular-nums">{new Intl.NumberFormat("en", { style: "currency", currency: "EUR" }).format(entry.original.total)}</span>
              </li>
            ) : null,
          )}
        </ul>
        <DataTablePagination pageSizeOptions={[6, 12, 24]} />
      </div>
    </DataTableProvider>
  );
}

function DataTablePaginationDemo() {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  return (
    <DeviceFrame>
      <DataTablePagination pageIndex={page} pageSize={size} rowCount={1284} onPageChange={setPage} onPageSizeChange={(n) => { setSize(n); setPage(0); }} />
    </DeviceFrame>
  );
}

/* Eval comparison -------------------------------------------------------------------------------- */

const evalItems = [
  { id: "base", name: "Baseline", description: "large-2 · Nov 30" },
  { id: "rag", name: "RAG v3", description: "large-2 + retrieval", badge: "Best overall" },
  { id: "small", name: "Distilled", description: "small-3 · 4× cheaper" },
  { id: "tools", name: "Tool-first", description: "medium-3 + tools" },
];

const evalSections = [
  {
    id: "quality",
    title: "Quality",
    features: [
      { id: "retrieval", name: "Retrieval accuracy", hint: "Share of 240 questions answered from the right source.", values: { base: "81%", rag: "93%", small: "76%", tools: "88%" } },
      { id: "tool", name: "Tool use", values: { base: "84%", rag: "86%", small: "71%", tools: "92%" } },
      { id: "refusals", name: "Correct refusals", values: { base: "97%", rag: "97%", small: "95%", tools: "96%" } },
    ],
  },
  {
    id: "cost",
    title: "Cost and speed",
    features: [
      { id: "p50", name: "Latency p50", values: { base: "1.8 s", rag: "2.4 s", small: "0.6 s", tools: "2.1 s" } },
      { id: "cost", name: "Cost per 1k tasks", values: { base: "$41", rag: "$47", small: "$11", tools: "$38" } },
    ],
  },
  {
    id: "safety",
    title: "Checks",
    features: [
      { id: "pii", name: "PII filter passed", values: { base: true, rag: true, small: true, tools: true } },
      { id: "regress", name: "No regressions vs. baseline", values: { base: null, rag: true, small: false, tools: true } },
      { id: "shipped", name: "Approved to ship", values: { base: false, rag: true, small: false, tools: false } },
    ],
  },
];

function ComparisonTableDemo() {
  return (
    <DeviceFrame>
      <ComparisonTable
        caption="Eval comparison, December run"
        items={evalItems.map((i) => ({ ...i, action: <Button size="sm" variant={i.id === "rag" ? "primary" : "outline"} className="w-full">{i.id === "rag" ? "Promote" : "Open run"}</Button> }))}
        sections={evalSections}
        highlight="rag"
      />
    </DeviceFrame>
  );
}

/* Editable grid ---------------------------------------------------------------------------------- */

const stockColumns: EditableGridColumn[] = [
  { id: "sku", header: "SKU", readOnly: true, width: 110 },
  { id: "name", header: "Product", width: 180 },
  { id: "price", header: "Price", type: "number", width: 110, validate: (v) => (typeof v === "number" && v < 0 ? "Price can’t be negative" : null) },
  { id: "stock", header: "Stock", type: "number", width: 100 },
  { id: "status", header: "Status", type: "select", width: 130, options: [{ value: "live", label: "Live" }, { value: "draft", label: "Draft" }, { value: "archived", label: "Archived" }] },
];

function EditableGridDemo() {
  const [rows, setRows] = useState<EditableGridRow[]>(() =>
    products.map((p, i) => ({ sku: p.sku, name: p.name, price: p.price, stock: (i * 37) % 120, status: i === 4 ? "draft" : "live" })),
  );
  return (
    <div className="grid w-full gap-2">
      <EditableGrid label="Inventory" columns={stockColumns} rows={rows} onRowsChange={setRows} maxHeight="20rem" />
      <p className="text-caption text-muted-foreground">Select a range with Shift+arrows, Ctrl+C / Ctrl+V to and from a spreadsheet, Ctrl+D to fill down, Ctrl+Z to undo.</p>
    </div>
  );
}

/* Key-value table -------------------------------------------------------------------------------- */

function KeyValueTableDemo() {
  return (
    <DeviceFrame>
      <KeyValueTable
        caption="Run details"
        entries={[
          { key: "Run id", value: "run_9x2k4", copyValue: "run_9x2k4", mono: true },
          { key: "Agent", value: "Builder" },
          { key: "Model", value: "large-2", hint: "Pinned in the project settings" },
          { key: "Started", value: "14 Dec 2026, 09:12 UTC" },
          { key: "Tokens", value: "48,210 in · 6,904 out" },
          { key: "Trace", value: "https://traces.example.com/run_9x2k4", copyValue: "https://traces.example.com/run_9x2k4", mono: true },
        ]}
      />
    </DeviceFrame>
  );
}

/* Tree table ------------------------------------------------------------------------------------- */

interface Span {
  id: string;
  name: string;
  kind: string;
  ms: number;
  tokens?: number;
  children?: Span[];
}

const trace: Span[] = [
  {
    id: "run",
    name: "agent.run",
    kind: "run",
    ms: 18_400,
    tokens: 54_100,
    children: [
      { id: "plan", name: "plan", kind: "llm", ms: 2_100, tokens: 6_200 },
      {
        id: "search",
        name: "tool.search_docs",
        kind: "tool",
        ms: 4_800,
        children: [
          { id: "embed", name: "embed query", kind: "llm", ms: 300, tokens: 120 },
          { id: "vector", name: "vector lookup", kind: "db", ms: 900 },
          { id: "rerank", name: "rerank", kind: "llm", ms: 3_400, tokens: 9_800 },
        ],
      },
      { id: "edit", name: "tool.edit_file", kind: "tool", ms: 1_200 },
      { id: "answer", name: "answer", kind: "llm", ms: 10_300, tokens: 37_980 },
    ],
  },
];

function TreeTableDemo() {
  return (
    <DeviceFrame>
      <TreeTable
        label="Trace"
        data={trace}
        getId={(s) => s.id}
        getChildren={(s) => s.children}
        defaultExpanded={["run"]}
        treeColumn={{
          header: "Span",
          cell: (s) => (
            <>
              {s.kind === "tool" ? <Wrench strokeWidth={1.75} aria-hidden="true" className="text-muted-foreground" /> : s.kind === "llm" ? <Sparkles strokeWidth={1.75} aria-hidden="true" className="text-ai" /> : <FileCode2 strokeWidth={1.75} aria-hidden="true" className="text-muted-foreground" />}
              <span className="truncate font-mono text-code">{s.name}</span>
            </>
          ),
        }}
        columns={[
          { id: "kind", header: "Kind", cell: (s) => s.kind, hideBelow: 480 },
          { id: "tokens", header: "Tokens", align: "end", cell: (s) => (s.tokens ? s.tokens.toLocaleString("en") : "—"), hideBelow: 420 },
          { id: "ms", header: "Duration", align: "end", cell: (s) => formatDuration(s.ms) },
        ]}
      />
    </DeviceFrame>
  );
}

/* Avatar ----------------------------------------------------------------------------------------- */

function AvatarDemo() {
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-4">
        <span className="inline-flex items-center gap-2 text-body-sm">
          <Avatar><AvatarFallback>AR</AvatarFallback></Avatar> Ana Ruiz
        </span>
        <span className="inline-flex items-center gap-2 text-body-sm">
          <Avatar kind="agent"><AvatarFallback>RV</AvatarFallback></Avatar> Review agent
        </span>
        <Avatar size="sm"><AvatarFallback aria-label="Jon Mendez">JM</AvatarFallback></Avatar>
        <Avatar size="lg" kind="agent"><AvatarFallback aria-label="Builder agent">BU</AvatarFallback></Avatar>
      </div>
      <div className="flex items-center gap-3">
        <AvatarGroup label="On this pull request" max={4}>
          <Avatar><AvatarFallback aria-label="Ana Ruiz">AR</AvatarFallback></Avatar>
          <Avatar kind="agent"><AvatarFallback aria-label="Builder agent">BU</AvatarFallback></Avatar>
          <Avatar><AvatarFallback aria-label="Jon Mendez">JM</AvatarFallback></Avatar>
          <Avatar kind="agent"><AvatarFallback aria-label="Review agent">RV</AvatarFallback></Avatar>
          <Avatar><AvatarFallback aria-label="Lea Okafor">LO</AvatarFallback></Avatar>
          <Avatar><AvatarFallback aria-label="Sam Wu">SW</AvatarFallback></Avatar>
        </AvatarGroup>
        <span className="text-body-sm text-muted-foreground">2 agents and 4 people on PR #318</span>
      </div>
    </div>
  );
}

/* Alert ------------------------------------------------------------------------------------------ */

function AlertDemo() {
  return (
    <div className="grid w-full max-w-xl gap-3">
      <Alert icon={<Sparkles strokeWidth={1.75} />}>
        <AlertTitle>Context compacted</AlertTitle>
        <AlertDescription>The first 40 messages were summarised to stay under 200k tokens.</AlertDescription>
      </Alert>
      <Alert variant="success">
        <AlertTitle>Index rebuilt</AlertTitle>
        <AlertDescription>3,800 files indexed; 2 binaries skipped.</AlertDescription>
      </Alert>
      <Alert variant="warning">
        <AlertTitle>Budget at 86%</AlertTitle>
        <AlertDescription>$43 of $50 spent this month. Runs pause at the limit.</AlertDescription>
        <AlertAction><Button size="sm" variant="outline">Raise limit</Button></AlertAction>
      </Alert>
      <Alert variant="danger">
        <AlertTitle>Run failed at step 4</AlertTitle>
        <AlertDescription>The sandbox ran out of memory while installing dependencies.</AlertDescription>
        <AlertAction><Button size="sm" variant="outline">Retry</Button></AlertAction>
      </Alert>
    </div>
  );
}

/* Progress --------------------------------------------------------------------------------------- */

function ProgressDemo() {
  const length = 6000;
  const { t } = useReplay(length);
  const total = 3800;
  const done = Math.round((t / length) * total);
  const eta = ((length - t) / length) * 190_000;
  return (
    <div className="grid w-full max-w-md gap-6">
      <Progress
        label="Indexing repository"
        value={done}
        max={total}
        valueText={`${done.toLocaleString("en")} of ${total.toLocaleString("en")} files`}
        eta={t < length ? eta : undefined}
      />
      <Progress label="Uploading dataset.jsonl" value={Math.min(100, (t / length) * 160)} size="sm" />
      <Progress label="Waiting for the provider to accept the batch" value={null} size="sm" />
    </div>
  );
}

/* Spinner ---------------------------------------------------------------------------------------- */

function SpinnerDemo() {
  return (
    <div className="grid gap-4 text-body-sm">
      <span className="inline-flex items-center gap-2 text-muted-foreground">
        <Spinner label="" /> Refreshing model list…
      </span>
      <div className="flex items-center gap-4">
        <Spinner size="sm" label="Loading" />
        <Spinner label="Loading" />
        <Spinner size="lg" label="Loading" />
      </div>
      <p className="max-w-sm text-muted-foreground">
        For anything longer than a moment, show <span className="font-medium text-foreground">Progress</span> or{" "}
        <span className="font-medium text-foreground">Elapsed</span> instead.
      </p>
    </div>
  );
}

/* Empty state ------------------------------------------------------------------------------------ */

function EmptyStateDemo() {
  return (
    <EmptyState className="w-full max-w-lg">
      <EmptyStateMedia>
        <InboxIcon />
      </EmptyStateMedia>
      <EmptyStateHeader>
        <EmptyStateTitle>No runs yet.</EmptyStateTitle>
        <EmptyStateDescription>
          Runs appear here once an agent starts working on <span className="font-mono text-code">acme/storefront</span>.
        </EmptyStateDescription>
      </EmptyStateHeader>
      <EmptyStateActions>
        <Button>Start a run</Button>
        <Button variant="ghost">Read the guide</Button>
      </EmptyStateActions>
    </EmptyState>
  );
}

/* Scroll area ------------------------------------------------------------------------------------ */

const logLines = Array.from({ length: 40 }, (_, i) => {
  const ms = i * 870;
  const msgs = ["read_file src/auth/session.ts", "grep \"getSession\" src/", "edit src/auth/session.ts (+12 −30)", "run pnpm test auth", "tests passed (48)"];
  return `T+${String(Math.floor(ms / 60000)).padStart(2, "0")}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}.${Math.floor((ms % 1000) / 100)}  ${msgs[i % msgs.length]}`;
});

function ScrollAreaDemo() {
  return (
    <ScrollArea className="h-64 w-full max-w-lg rounded-xl bg-ink text-ink-foreground" viewportProps={{ "aria-label": "Run log" }}>
      <pre className="p-4 font-mono text-code leading-relaxed">
        {logLines.join("\n")}
      </pre>
    </ScrollArea>
  );
}

/* Aspect ratio ----------------------------------------------------------------------------------- */

function AspectRatioDemo() {
  const presets = ["1:1", "4:3", "16:9", "3:4", "21:9"] as const;
  return (
    <div className="grid w-full grid-cols-2 items-start gap-3 sm:grid-cols-5">
      {presets.map((r) => (
        <figure key={r} className="grid gap-1.5">
          <AspectRatio ratio={r} className="grid place-content-center">
            <span className="text-label tabular-nums text-foreground">{r}</span>
          </AspectRatio>
          <figcaption className="text-caption text-muted-foreground">
            {r === "1:1" ? "Avatars, products" : r === "4:3" ? "Photos" : r === "16:9" ? "Video, previews" : r === "3:4" ? "Portraits" : "Banners"}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/* Resizable -------------------------------------------------------------------------------------- */

function ResizableDemo() {
  return (
    <ResizablePanelGroup className="h-80 w-full overflow-hidden rounded-2xl border border-border bg-card">
      <ResizablePanel defaultSize="38" minSize="25">
        <div className="grid h-full content-start gap-3 p-4 text-body-sm">
          <span className="font-display text-heading-4">Chat</span>
          <p>Make the hero headline shorter and keep the price visible.</p>
          <p className="text-muted-foreground">Done. Headline is now 6 words; price moved above the fold.</p>
        </div>
      </ResizablePanel>
      <ResizableHandle withHandle aria-label="Resize chat and preview" />
      <ResizablePanel minSize="30">
        <ResizablePanelGroup orientation="vertical">
          <ResizablePanel defaultSize="65" minSize="30">
            <div className="grid h-full place-content-center gap-1 bg-background p-4 text-center">
              <span className="font-display text-heading-3 text-balance">Ship calmer software.</span>
              <span className="text-caption text-muted-foreground">Preview · from $12/mo</span>
            </div>
          </ResizablePanel>
          <ResizableHandle aria-label="Resize preview and terminal" />
          <ResizablePanel minSize="20">
            <pre className="h-full overflow-auto bg-ink p-3 font-mono text-code text-ink-foreground">$ pnpm build{"\n"}✓ Compiled in 4.1 s</pre>
          </ResizablePanel>
        </ResizablePanelGroup>
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}

/* Carousel --------------------------------------------------------------------------------------- */

const variants = [
  { headline: "Ship calmer software.", note: "Short, declarative. Highest clarity score." },
  { headline: "Your agents work. You decide.", note: "Names the human moment. Tested best with leads." },
  { headline: "Fewer meetings, more merges.", note: "Playful. Weakest on trust." },
  { headline: "Software that waits for your yes.", note: "Approval-first framing." },
];

function CarouselDemo() {
  return (
    <Carousel label="Generated headline variants" className="w-full max-w-md">
      <CarouselContent>
        {variants.map((v, i) => (
          <CarouselItem key={v.headline} index={i}>
            <div className="grid min-h-40 content-between gap-4 rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center justify-between">
                <Badge variant="ai">Variant {String.fromCharCode(65 + i)}</Badge>
              </div>
              <p className="font-display text-heading-3 text-balance">{v.headline}</p>
              <p className="text-body-sm text-muted-foreground">{v.note}</p>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselControls />
    </Carousel>
  );
}

/* Chart ------------------------------------------------------------------------------------------ */

const spendConfig = {
  input: { label: "Input tokens" },
  output: { label: "Output tokens" },
  budget: { label: "Daily budget", tone: "highlight" },
} satisfies ChartConfig;

const spend = Array.from({ length: 14 }, (_, i) => {
  const day = new Date(Date.UTC(2026, 11, 1 + i));
  const weekend = day.getUTCDay() === 0 || day.getUTCDay() === 6;
  const input = Math.round((weekend ? 9 : 18) + ((i * 37) % 11) + i * 0.6);
  return { day: day.toISOString().slice(5, 10), input, output: Math.round(input * 0.42), budget: 32 };
});

function ChartDemo() {
  return (
    <figure className="grid w-full gap-3">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="text-body-sm">Token spend per day, December</span>
        <span className="font-mono text-overline text-muted-foreground">USD</span>
      </figcaption>
      <ChartContainer config={spendConfig} aria-label="Token spend per day, input and output, against a $32 daily budget" className="aspect-[2/1]">
        <LineChart data={spend} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} />
          <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v: number) => `$${v}`} />
          <Line dataKey="input" stroke="var(--color-input)" strokeWidth={1.5} dot={false} type="monotone" />
          <Line dataKey="output" stroke="var(--color-output)" strokeWidth={1.5} dot={false} type="monotone" />
          <Line dataKey="budget" stroke="var(--color-budget)" strokeWidth={1} strokeDasharray="4 4" dot={false} activeDot={false} />
          <ChartTooltip content={<ChartTooltipContent indicator="line" valueFormatter={(v) => usd(Number(v))} />} />
          <ChartLegend content={<ChartLegendContent />} />
        </LineChart>
      </ChartContainer>
    </figure>
  );
}

/* Stat ------------------------------------------------------------------------------------------- */

function StatDemo() {
  return (
    <div className="grid w-full grid-cols-2 gap-x-8 gap-y-6 md:grid-cols-4">
      <Stat>
        <StatLabel><CircleDollarSign strokeWidth={1.75} aria-hidden="true" />Spend, 7 days</StatLabel>
        <StatValue>$412.80</StatValue>
        <StatDelta value={0.08} upIsGood={false} period="vs last week" />
        <StatSparkline data={[52, 61, 58, 70, 64, 48, 59]} />
      </Stat>
      <Stat>
        <StatLabel><Activity strokeWidth={1.75} aria-hidden="true" />Runs</StatLabel>
        <StatValue>1,284</StatValue>
        <StatDelta value={0.21} period="vs last week" />
        <StatSparkline data={[140, 162, 171, 190, 184, 201, 236]} />
      </Stat>
      <Stat>
        <StatLabel><Rocket strokeWidth={1.75} aria-hidden="true" />Success rate</StatLabel>
        <StatValue>94.2%</StatValue>
        <StatDelta value={-0.004} format={(n) => `${(n * 100).toFixed(1)} pt`} period="vs last week" />
        <StatSparkline data={[95, 95.1, 94.6, 94.8, 94.1, 94.4, 94.2]} />
      </Stat>
      <Stat>
        <StatIcon><Clock3 strokeWidth={1.75} /></StatIcon>
        <StatLabel>Waiting for you</StatLabel>
        <StatValue>3</StatValue>
        <StatDescription>Approvals older than 1 h</StatDescription>
        <StatSparkline data={[0, 1, 0, 2, 1, 2, 3]} highlight label="Pending approvals rising over 7 days" />
      </Stat>
    </div>
  );
}

/* Timeline --------------------------------------------------------------------------------------- */

function TimelineDemo() {
  return (
    <Timeline className="w-full max-w-lg">
      <TimelineItem tone="agent">
        <TimelineTime dateTime="2026-12-14T14:02">14:02</TimelineTime>
        <TimelineMarker><GitPullRequest strokeWidth={2} /></TimelineMarker>
        <TimelineContent>
          <TimelineTitle>Builder opened PR #318</TimelineTitle>
          <TimelineDescription>Move session handling into one helper. 3 files, +41 −88.</TimelineDescription>
        </TimelineContent>
      </TimelineItem>
      <TimelineItem tone="agent">
        <TimelineTime dateTime="2026-12-14T14:05">14:05</TimelineTime>
        <TimelineMarker />
        <TimelineContent>
          <TimelineTitle>Reviewer requested a migration</TimelineTitle>
          <TimelineDescription>The sessions table needs a new index before deploy.</TimelineDescription>
        </TimelineContent>
      </TimelineItem>
      <TimelineItem tone="human">
        <TimelineTime dateTime="2026-12-14T14:09">14:09</TimelineTime>
        <TimelineMarker />
        <TimelineContent>
          <TimelineTitle>Ana Ruiz approved the migration</TimelineTitle>
          <TimelineDescription>“Run it in the maintenance window.”</TimelineDescription>
        </TimelineContent>
      </TimelineItem>
      <TimelineItem tone="danger">
        <TimelineTime dateTime="2026-12-14T14:31">14:31</TimelineTime>
        <TimelineMarker />
        <TimelineContent>
          <TimelineTitle>Deploy to staging failed</TimelineTitle>
          <TimelineDescription>Health check timed out after 30 s.</TimelineDescription>
        </TimelineContent>
      </TimelineItem>
      <TimelineItem>
        <TimelineTime dateTime="2026-12-14T14:40">14:40</TimelineTime>
        <TimelineMarker><Rocket strokeWidth={2} /></TimelineMarker>
        <TimelineContent>
          <TimelineTitle>Deploy retried and passed</TimelineTitle>
        </TimelineContent>
      </TimelineItem>
    </Timeline>
  );
}

/* Description list ------------------------------------------------------------------------------- */

function DescriptionListDemo() {
  return (
    <div className="grid w-full gap-8 md:grid-cols-2">
      <DescriptionList>
        <DescriptionItem><DescriptionTerm><Hash strokeWidth={1.75} aria-hidden="true" />Run</DescriptionTerm><DescriptionDetails className="font-mono text-code">run_3a2</DescriptionDetails></DescriptionItem>
        <DescriptionItem><DescriptionTerm><Bot strokeWidth={1.75} aria-hidden="true" />Model</DescriptionTerm><DescriptionDetails className="font-mono text-code">claude-opus-5-5</DescriptionDetails></DescriptionItem>
        <DescriptionItem><DescriptionTerm><User strokeWidth={1.75} aria-hidden="true" />Started by</DescriptionTerm><DescriptionDetails>Ana Ruiz</DescriptionDetails></DescriptionItem>
        <DescriptionItem><DescriptionTerm><Clock3 strokeWidth={1.75} aria-hidden="true" />Duration</DescriptionTerm><DescriptionDetails className="font-mono text-code">1 min 04 s</DescriptionDetails></DescriptionItem>
        <DescriptionItem><DescriptionTerm><CircleDollarSign strokeWidth={1.75} aria-hidden="true" />Cost</DescriptionTerm><DescriptionDetails>$0.42 · 23.4k tokens</DescriptionDetails></DescriptionItem>
      </DescriptionList>
      <DescriptionList layout="stacked">
        <DescriptionItem><DescriptionTerm>Order</DescriptionTerm><DescriptionDetails>#10482</DescriptionDetails></DescriptionItem>
        <DescriptionItem><DescriptionTerm>Total</DescriptionTerm><DescriptionDetails>$128.00</DescriptionDetails></DescriptionItem>
        <DescriptionItem><DescriptionTerm>Ships to</DescriptionTerm><DescriptionDetails>Valencia, ES</DescriptionDetails></DescriptionItem>
        <DescriptionItem><DescriptionTerm>Carrier</DescriptionTerm><DescriptionDetails>Correos Express</DescriptionDetails></DescriptionItem>
      </DescriptionList>
    </div>
  );
}

/* Banner ----------------------------------------------------------------------------------------- */

function BannerDemo() {
  const [open, setOpen] = useState(true);
  return (
    <div className="grid w-full gap-3 overflow-hidden rounded-2xl border border-border bg-background">
      <div className="grid">
        <Banner variant="moment" label="Waiting for you" icon={<GitPullRequest strokeWidth={1.75} />}>
          <BannerTitle>2 runs are waiting for your approval.</BannerTitle>
          <BannerDescription>The oldest has waited 14 min.</BannerDescription>
          <BannerAction><Button size="sm" variant="secondary">Review</Button></BannerAction>
        </Banner>
        <Banner variant="warning" open={open} onOpenChange={setOpen} dismissible label="Service notice">
          <BannerTitle>Provider degraded</BannerTitle>
          <BannerDescription>Responses may be slower until 15:00 UTC.</BannerDescription>
          <BannerAction><a href="#status" className="rounded-xs font-semibold underline underline-offset-4 focus-ring">Status page</a></BannerAction>
        </Banner>
      </div>
      <div className="flex items-center justify-between px-4 pb-3 text-body-sm text-muted-foreground">
        <span>App content</span>
        {!open ? <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>Show notice again</Button> : null}
      </div>
    </div>
  );
}

/* List ------------------------------------------------------------------------------------------- */

function ListDemo() {
  return (
    <div className="grid w-full gap-8 md:grid-cols-2">
      <List variant="outline">
        {[
          { name: "GitHub", detail: "Read and write to 3 repositories", meta: "Synced 2 min ago", Icon: GitBranch },
          { name: "Linear", detail: "Create and update issues in ENG", meta: "Synced 1 h ago", Icon: Wrench },
          { name: "Stripe", detail: "Read-only: payouts and invoices", meta: "Never synced", Icon: CircleDollarSign },
        ].map((i) => (
          <ListItem key={i.name}>
            <ListItemMedia variant="icon"><i.Icon strokeWidth={1.75} aria-hidden="true" /></ListItemMedia>
            <ListItemContent>
              <ListItemTitle>{i.name}</ListItemTitle>
              <ListItemDescription>{i.detail}</ListItemDescription>
            </ListItemContent>
            <ListItemActions><Button size="sm" variant="outline">Manage</Button></ListItemActions>
          </ListItem>
        ))}
      </List>
      <List aria-label="Recent conversations">
        <ListGroupLabel>Today</ListGroupLabel>
        {[
          { title: "Why did checkout tests flake?", who: "Researcher", meta: "14:02", current: true },
          { title: "Draft the December changelog", who: "Builder", meta: "11:40" },
          { title: "Summarise support tickets", who: "Support", meta: "09:15" },
        ].map((c) => (
          <ListItem key={c.title} asChild size="sm">
            <a href="#conversation" aria-current={c.current ? "page" : undefined}>
              <ListItemMedia><Avatar kind="agent" size="sm"><AvatarFallback>{c.who.slice(0, 2)}</AvatarFallback></Avatar></ListItemMedia>
              <ListItemContent><ListItemTitle className="font-normal">{c.title}</ListItemTitle></ListItemContent>
              <ListItemMeta>{c.meta}</ListItemMeta>
            </a>
          </ListItem>
        ))}
      </List>
    </div>
  );
}

/* Notification center ---------------------------------------------------------------------------- */

function NotificationCenterDemo() {
  const now = useMemo(() => Date.now(), []);
  const [items, setItems] = useState<NotificationEntry[]>(() => [
    {
      id: "n1",
      title: "Builder wants to run a database migration",
      description: "add_index_sessions_user_id on production",
      time: now - 3 * 60_000,
      tone: "moment",
      media: <Avatar kind="agent" size="sm"><AvatarFallback>BU</AvatarFallback></Avatar>,
    },
    {
      id: "n2",
      title: "Ana Ruiz commented on PR #318",
      description: "“Run it in the maintenance window.”",
      time: now - 22 * 60_000,
      media: <Avatar size="sm"><AvatarFallback>AR</AvatarFallback></Avatar>,
    },
    { id: "n3", title: "Nightly eval finished: 0.91 on retrieval", time: now - 5 * 3_600_000, read: true, media: <Star className="size-4 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" /> },
    { id: "n4", title: "Monthly budget at 86%", time: now - 26 * 3_600_000, read: true },
  ]);
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card px-4 py-2">
      <span className="min-w-0 truncate text-body-sm font-medium">acme / storefront</span>
      <div className="ms-auto flex items-center gap-2">
        <Button
          size="sm"
          variant="ghost"
          onClick={() =>
            setItems((all) => [
              { id: `n${all.length + 1}-${Date.now()}`, title: "Support agent drafted 4 replies", time: Date.now() },
              ...all,
            ])
          }
        >
          Simulate arrival
        </Button>
        <NotificationCenter
          notifications={items}
          onOpen={(id) => setItems((all) => all.map((n) => (n.id === id ? { ...n, read: true } : n)))}
          onMarkAllRead={() => setItems((all) => all.map((n) => ({ ...n, read: true })))}
          footer={<Button size="sm" variant="link">Open inbox</Button>}
        />
      </div>
    </div>
  );
}

/** slug → demo for the data-display area. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  table: { Demo: TableDemo },
  "data-table": { Demo: DataTableDemo },
  "data-table-core": { Demo: DataTableCoreDemo },
  "data-table-toolbar": { Demo: StoreOrdersTable },
  "data-table-faceted-filter": { Demo: StoreOrdersTable },
  "data-table-bulk-actions": { Demo: StoreOrdersTable },
  "data-table-filter-builder": { Demo: AgentRunsTable },
  "data-table-column-header": { Demo: UsersAdminTable },
  "data-table-view-options": { Demo: UsersAdminTable },
  "data-table-pagination": { Demo: DataTablePaginationDemo },
  "editable-grid": { Demo: EditableGridDemo },
  "comparison-table": { Demo: ComparisonTableDemo },
  "key-value-table": { Demo: KeyValueTableDemo },
  "tree-table": { Demo: TreeTableDemo },
  avatar: { Demo: AvatarDemo },
  alert: { Demo: AlertDemo },
  progress: { Demo: ProgressDemo, timed: true },
  spinner: { Demo: SpinnerDemo },
  "empty-state": { Demo: EmptyStateDemo },
  "scroll-area": { Demo: ScrollAreaDemo },
  "aspect-ratio": { Demo: AspectRatioDemo },
  resizable: { Demo: ResizableDemo },
  carousel: { Demo: CarouselDemo },
  chart: { Demo: ChartDemo },
  stat: { Demo: StatDemo },
  timeline: { Demo: TimelineDemo },
  "description-list": { Demo: DescriptionListDemo },
  banner: { Demo: BannerDemo },
  list: { Demo: ListDemo },
  "notification-center": { Demo: NotificationCenterDemo },
};
