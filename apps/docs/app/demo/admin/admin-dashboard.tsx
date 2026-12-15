"use client";

import {
  BarList,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DataTable,
  DonutChart,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  Stat,
  StatDelta,
  StatLabel,
  StatSparkline,
  StatValue,
  StockIndicator,
  Timeline,
  TimelineContent,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
  UserMenu,
  toast,
  type DataTableColumn,
} from "@kairos-ds/ui";
import { BarChart3, Boxes, LayoutDashboard, MessageSquare, Package, Settings, Tag, Users } from "lucide-react";

interface Order {
  id: string;
  customer: string;
  placed: Date;
  items: number;
  total: number;
  status: "paid" | "shipped" | "refunded" | "awaiting";
  channel: "Shop" | "Market stall" | "Wholesale";
}

const names = ["Ines Rocha", "Leo Martin", "Sara Okafor", "Jon Ibarra", "Mei Chen", "Pau Vidal", "Nora Hale", "Ola Berg", "Ana Ruiz", "Tim Ross", "Lea Roy", "Dan Cole"];
const statuses: Order["status"][] = ["paid", "shipped", "shipped", "paid", "awaiting", "shipped", "refunded", "paid"];
const channels: Order["channel"][] = ["Shop", "Shop", "Wholesale", "Shop", "Market stall"];
const orders: Order[] = Array.from({ length: 36 }, (_, i) => ({
  id: `Q-${4180 - i}`,
  customer: names[i % names.length]!,
  placed: new Date(Date.UTC(2026, 11, 15, 16 - Math.floor(i / 3), (i * 17) % 60)),
  items: 1 + ((i * 7) % 5),
  total: Math.round((18 + ((i * 37) % 140)) * 100) / 100,
  status: statuses[i % statuses.length]!,
  channel: channels[i % channels.length]!,
}));

const statusOptions = [
  { value: "awaiting", label: "Awaiting payment" },
  { value: "paid", label: "Paid" },
  { value: "shipped", label: "Shipped" },
  { value: "refunded", label: "Refunded" },
];

const columns: DataTableColumn<Order>[] = [
  { id: "id", header: "Order", accessor: (o) => o.id, primary: true, pin: "left" },
  { id: "customer", header: "Customer", accessor: (o) => o.customer, searchable: true },
  { id: "placed", header: "Placed", accessor: (o) => o.placed, type: "date", priority: 2 },
  { id: "channel", header: "Channel", accessor: (o) => o.channel, type: "select", facet: true, options: ["Shop", "Market stall", "Wholesale"].map((c) => ({ value: c, label: c })), priority: 3 },
  { id: "items", header: "Items", accessor: (o) => o.items, type: "number", align: "end", priority: 3 },
  { id: "status", header: "Status", accessor: (o) => o.status, type: "select", facet: true, options: statusOptions },
  { id: "total", header: "Total", accessor: (o) => o.total, type: "number", format: "currency", currency: "EUR", align: "end", aggregate: "sum" },
];

const nav = [
  { label: "Overview", icon: LayoutDashboard, active: true },
  { label: "Orders", icon: Package, badge: "4" },
  { label: "Products", icon: Tag },
  { label: "Stock", icon: Boxes, badge: "3" },
  { label: "Customers", icon: Users },
  { label: "Messages", icon: MessageSquare },
  { label: "Reports", icon: BarChart3 },
];

const demoToast = () => toast("This is a demo", { description: "Only the overview is wired up." });

/** The shop's back office: the same Quire as the store demo, seen from behind the counter. */
export function AdminDashboard() {
  return (
    <SidebarProvider className="min-h-[calc(100dvh-3rem)]">
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <p className="truncate px-2 py-1.5 font-display text-heading-4 font-bold group-data-[collapsible=icon]:sr-only">Quire</p>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Shop</SidebarGroupLabel>
            <SidebarMenu>
              {nav.map(({ label, icon: Icon, active, badge }) => (
                <SidebarMenuItem key={label}>
                  <SidebarMenuButton isActive={active} tooltip={label} onClick={active ? undefined : demoToast}>
                    <Icon />
                    <span>{label}</span>
                  </SidebarMenuButton>
                  {badge ? <SidebarMenuBadge>{badge}</SidebarMenuBadge> : null}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Workspace</SidebarGroupLabel>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Settings" onClick={demoToast}>
                  <Settings />
                  <span>Settings</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <UserMenu user={{ name: "Ines Rocha", email: "ines@quire.example" }} onSignOut={demoToast} />
        </SidebarFooter>
      </Sidebar>
      <SidebarInset as="div">
        <header className="flex h-14 items-center gap-3 border-b border-border px-4 sm:px-6">
          <SidebarTrigger />
          <h1 className="font-display text-heading-4 font-bold">Overview</h1>
          <span className="ml-auto text-caption text-muted-foreground max-sm:hidden">Tuesday, 15 December</span>
          <Button size="sm" className="max-sm:ms-auto" onClick={() => toast("This is a demo", { description: "No product is created." })}>New product</Button>
        </header>
        <main className="grid grid-cols-[minmax(0,1fr)] gap-6 p-4 sm:p-6">
          <section aria-label="Today" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <Card size="sm"><CardContent><Stat><StatLabel>Revenue, 7 days</StatLabel><StatValue>€4,812</StatValue><StatDelta value={0.12} period="vs last week" /><StatSparkline data={[512, 590, 610, 540, 720, 880, 960]} /></Stat></CardContent></Card>
            <Card size="sm"><CardContent><Stat><StatLabel>Orders, 7 days</StatLabel><StatValue>183</StatValue><StatDelta value={0.06} period="vs last week" /><StatSparkline data={[21, 24, 22, 19, 28, 33, 36]} /></Stat></CardContent></Card>
            <Card size="sm"><CardContent><Stat><StatLabel>Average order</StatLabel><StatValue>€26.30</StatValue><StatDelta value={0.04} period="vs last week" /><StatSparkline data={[24, 25, 25.5, 26, 25.8, 26.4, 26.3]} /></Stat></CardContent></Card>
            <Card size="sm"><CardContent><Stat><StatLabel>Refund rate</StatLabel><StatValue>1.6%</StatValue><StatDelta value={-0.004} format={(n) => `${(n * 100).toFixed(1)} pts`} upIsGood={false} period="vs last week" /><StatSparkline data={[2.4, 2.1, 2, 1.9, 1.8, 1.7, 1.6]} /></Stat></CardContent></Card>
          </section>

          <section aria-label="Sales" className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <Card>
              <CardHeader>
                <CardTitle><h2>Sales by channel</h2></CardTitle>
                <CardDescription>Last 30 days</CardDescription>
              </CardHeader>
              <CardContent>
                <DonutChart label="Sales by channel, last 30 days" data={[{ channel: "Shop", sales: 12840 }, { channel: "Wholesale", sales: 5210 }, { channel: "Market stall", sales: 2130 }]} index="channel" value="sales" format="currency" legend="bottom" />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle><h2>Best sellers</h2></CardTitle>
                <CardDescription>Units, last 30 days</CardDescription>
              </CardHeader>
              <CardContent>
                <BarList aria-label="Best sellers, units in the last 30 days" items={[{ name: "Field notebook, A5", value: 412 }, { name: "Pocket notebook, 3-pack", value: 288 }, { name: "Graphite pencils", value: 241 }, { name: "Weekly planner 2027", value: 196 }, { name: "Leather cover", value: 74 }]} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle><h2>Low stock</h2></CardTitle>
                <CardDescription>Reorder before the weekend</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="grid gap-3 text-body-sm">
                  {[
                    { name: "Leather cover, tan", quantity: 3 },
                    { name: "Fountain pen, green", quantity: 5 },
                    { name: "Brass clip", quantity: 0 },
                  ].map((p) => (
                    <li key={p.name} className="flex flex-wrap items-center justify-between gap-2">
                      <span>{p.name}</span>
                      <StockIndicator quantity={p.quantity} />
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </section>

          <section aria-labelledby="orders-title" className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="grid min-w-0 gap-3">
              <h2 id="orders-title" className="font-display text-heading-4">Recent orders</h2>
              <DataTable label="Recent orders" columns={columns} data={orders} getRowId={(o) => o.id} selectable responsive="stack" maxHeight="30rem" now={Date.UTC(2026, 11, 15, 18)} />
            </div>
            <div className="grid content-start gap-3">
              <h2 className="font-display text-heading-4">Today</h2>
              <Timeline>
                {[
                  { at: "17:40", tone: "human" as const, title: "Leo packed 12 orders for the evening pickup" },
                  { at: "16:05", tone: "agent" as const, title: "Stock agent drafted a reorder for leather covers" },
                  { at: "14:30", tone: "human" as const, title: "Ines refunded order Q-4162, damaged in transit" },
                  { at: "11:12", tone: "human" as const, title: "Sara published the Weekly planner 2027" },
                  { at: "09:00", tone: "agent" as const, title: "Daily report sent to the team" },
                ].map((e) => (
                  <TimelineItem key={e.title} tone={e.tone}>
                    <TimelineTime dateTime={`2026-12-15T${e.at}`}>{e.at}</TimelineTime>
                    <TimelineMarker />
                    <TimelineContent><TimelineTitle>{e.title}</TimelineTitle></TimelineContent>
                  </TimelineItem>
                ))}
              </Timeline>
            </div>
          </section>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
