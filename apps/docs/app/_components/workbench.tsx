"use client";

import {
  Approval, ApprovalActions, ApprovalApprove, ApprovalDescription, ApprovalHeader, ApprovalReject, ApprovalTitle,
  Badge, Button, Checkbox, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
  DialogTrigger, Field, FieldDescription, FieldLabel, Input, Kbd, Message, MessageAuthor, MessageContent, PromptInput,
  PromptInputSubmit, PromptInputTextarea, PromptInputToolbar, RadioGroup, RadioGroupItem, Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue, Slider, Stat, StatDelta, StatLabel, StatValue, Step, StepList, StepTitle, Switch, Table,
  TableBody, TableCell, TableHead, TableHeader, TableRow, Tabs, TabsContent, TabsList, TabsTrigger, ToolCall, Tooltip,
  TooltipContent, TooltipTrigger, UsageMeter, toast,
} from "@kairos-ds/ui";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Shape, type Family } from "./parts";

const scenes: { id: string; label: string; family: Family; uses: string[]; note: string; render: () => ReactNode }[] = [
  {
    id: "agent",
    label: "Agent",
    family: "agent",
    uses: ["message", "step-list", "tool-call", "approval", "prompt-input", "kbd"],
    note: "The agent works through its steps on its own. The refund waits for you.",
    render: () => <AgentScene />,
  },
  {
    id: "store",
    label: "Shop",
    family: "kits",
    uses: ["radio-group", "badge", "button", "tooltip", "toast"],
    note: "Pick a size, add to cart, watch the toast.",
    render: () => <StoreScene />,
  },
  {
    id: "dashboard",
    label: "Dashboard",
    family: "core",
    uses: ["stat", "tabs", "table", "badge", "usage-meter"],
    note: "Numbers, a table and plan limits behind a second tab.",
    render: () => <DashboardScene />,
  },
  {
    id: "settings",
    label: "Settings",
    family: "core",
    uses: ["field", "input", "select", "slider", "switch", "checkbox", "dialog"],
    note: "Every control works with the keyboard alone. Try Tab, arrows and Space.",
    render: () => <SettingsScene />,
  },
];

export function Workbench() {
  return (
    <Tabs defaultValue="agent" className="gap-0">
      <TabsList aria-label="Example screens" className="flex-wrap">
        {scenes.map((s) => (
          <TabsTrigger key={s.id} value={s.id} className="gap-2">
            <Shape kind={s.family} className="size-3" color="var(--highlight)" />
            {s.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {scenes.map((s) => (
        <TabsContent key={s.id} value={s.id} className="mt-6">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_15rem]">
            <div className="min-w-0 rounded-2xl border border-border bg-card p-4 shadow-md sm:p-7">{s.render()}</div>
            <aside className="grid content-start gap-4 lg:pt-2">
              <p className="text-body text-pretty">{s.note}</p>
              <div>
                <p className="text-body-sm text-muted-foreground">Built from</p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {s.uses.map((slug) => (
                    <li key={slug}>
                      <Link
                        href={`/docs/components/${slug}`}
                        className="inline-block rounded-full border border-border px-2.5 py-0.5 font-mono text-caption transition-colors hover:border-highlight hover:bg-highlight hover:text-highlight-foreground"
                      >
                        {slug}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        </TabsContent>
      ))}
    </Tabs>
  );
}

function AgentScene() {
  const [t0] = useState(() => Date.now());
  const [phase, setPhase] = useState(0);
  const [status, setStatus] = useState<"pending" | "approved" | "rejected">("pending");
  const [decidedAt, setDecidedAt] = useState<number>();

  useEffect(() => {
    if (phase >= 3) return;
    const id = window.setTimeout(() => setPhase((p) => p + 1), phase === 0 ? 900 : 1300);
    return () => window.clearTimeout(id);
  }, [phase]);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <Message from="user">
        <MessageContent>Refund order #4417. The parcel arrived damaged.</MessageContent>
      </Message>
      <Message from="agent">
        <MessageAuthor>Support agent</MessageAuthor>
        <MessageContent>
          <StepList>
            <Step status={phase >= 1 ? "success" : "running"}><StepTitle>Find the order</StepTitle></Step>
            <Step status={phase >= 2 ? "success" : phase >= 1 ? "running" : "pending"}><StepTitle>Check the refund policy</StepTitle></Step>
            <Step status={phase >= 3 ? (status === "pending" ? "waiting" : status === "approved" ? "success" : "cancelled") : "pending"}>
              <StepTitle>Refund €64.00 to the original card</StepTitle>
            </Step>
          </StepList>
        </MessageContent>
      </Message>
      <div className="grid gap-0.5">
        <ToolCall name="orders.get" target="#4417" status={phase >= 1 ? "success" : "running"} startedAt={t0} duration={phase >= 1 ? 820 : undefined} input={`{ "id": 4417 }`} output={`{ "total": 64.00, "status": "delivered" }`} />
        {phase >= 1 ? <ToolCall name="policy.lookup" target="damaged-in-transit" status={phase >= 2 ? "success" : "running"} startedAt={t0 + 900} duration={phase >= 2 ? 1310 : undefined} /> : null}
      </div>
      {phase >= 3 ? (
        <Approval status={status} requestedAt={t0 + 3500} decidedAt={decidedAt} decidedBy="you" announceRequest={false} onDecision={(d) => { setStatus(d); setDecidedAt(Date.now()); }}>
          <ApprovalHeader />
          <ApprovalTitle>Refund €64.00 to the customer&apos;s Visa ending 4242?</ApprovalTitle>
          <ApprovalDescription>Refunds can&apos;t be undone. The customer gets a receipt by email.</ApprovalDescription>
          <ApprovalActions>
            <ApprovalApprove>Refund €64.00</ApprovalApprove>
            <ApprovalReject />
          </ApprovalActions>
        </Approval>
      ) : null}
      <PromptInput onSubmit={() => toast("This is a demo", { description: "Prompts aren't sent anywhere." })}>
        <PromptInputTextarea placeholder="Reply to the agent…" />
        <PromptInputToolbar>
          <span className="text-caption text-muted-foreground">
            <Kbd>↵</Kbd> to send
          </span>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}

function StoreScene() {
  const [size, setSize] = useState("m");
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="relative grid aspect-square place-items-center overflow-hidden rounded-xl bg-muted">
        {/* An honest product drawing made of the same parts as the logo. */}
        <svg viewBox="0 0 200 200" className="w-3/4" aria-hidden="true">
          <rect x="54" y="30" width="92" height="140" rx="10" fill="var(--ink)" />
          <rect x="54" y="30" width="16" height="140" rx="4" fill="var(--highlight)" />
          <circle cx="112" cy="92" r="22" fill="var(--sun)" />
          <path d="M128 30 v46 l-8 -8 -8 8 v-46 Z" fill="var(--highlight)" />
        </svg>
        <Badge variant="moment" className="absolute top-3 left-3">New</Badge>
      </div>
      <div className="grid gap-4">
        <div>
          <p className="text-caption text-muted-foreground">Stationery · ships in 2 days</p>
          <h3 className="mt-1 font-display text-heading-3">Field notebook, A5</h3>
          <p className="mt-1 text-body-sm text-muted-foreground">Dot grid, 96 pages, lay-flat binding, ribbon marker.</p>
        </div>
        <div className="grid gap-2">
          <span className="text-label" id="store-size-label">Size</span>
          <RadioGroup aria-labelledby="store-size-label" value={size} onValueChange={setSize} className="flex gap-5">
            {["s", "m", "l"].map((s) => (
              <label key={s} className="flex items-center gap-2 text-body-sm">
                <RadioGroupItem value={s} /> {s}
              </label>
            ))}
          </RadioGroup>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <span className="font-mono text-heading-4 tabular-nums">€18.00</span>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button onClick={() => toast("Added to cart", { description: `Field notebook, size ${size.toUpperCase()}`, tone: "success" })}>Add to cart</Button>
            </TooltipTrigger>
            <TooltipContent>Free returns for 30 days</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </div>
  );
}

const orders = [
  { id: "#4421", customer: "Ana Ruiz", total: "€142.50", status: "Paid" },
  { id: "#4420", customer: "Tom Becker", total: "€38.00", status: "Refunded" },
  { id: "#4419", customer: "Léa Martin", total: "€96.20", status: "Paid" },
  { id: "#4418", customer: "Kenji Sato", total: "€210.00", status: "Pending" },
];

function DashboardScene() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
        <Stat>
          <StatLabel>Revenue, 7 days</StatLabel>
          <StatValue>€12,480</StatValue>
          <StatDelta value={0.12} period="vs last week" />
        </Stat>
        <Stat>
          <StatLabel>Orders</StatLabel>
          <StatValue>318</StatValue>
          <StatDelta value={0.04} period="vs last week" />
        </Stat>
        <Stat className="max-sm:col-span-2">
          <StatLabel>Refund rate</StatLabel>
          <StatValue>1.9%</StatValue>
          <StatDelta value={-0.003} upIsGood={false} period="vs last week" />
        </Stat>
      </div>
      <Tabs defaultValue="orders">
        <TabsList aria-label="Dashboard views">
          <TabsTrigger value="orders">Recent orders</TabsTrigger>
          <TabsTrigger value="limits">Plan limits</TabsTrigger>
        </TabsList>
        <TabsContent value="orders">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="font-mono text-code">{o.id}</TableCell>
                  <TableCell>{o.customer}</TableCell>
                  <TableCell className="text-right font-mono text-code tabular-nums">{o.total}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant={o.status === "Paid" ? "success" : o.status === "Pending" ? "warning" : "neutral"}>{o.status}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>
        <TabsContent value="limits" className="grid grid-cols-[minmax(0,1fr)] gap-5 pt-2">
          <UsageMeter label="Products" value={412} max={500} />
          <UsageMeter label="Storage" value={3.1} max={10} format={(n) => `${n} GB`} />
          <UsageMeter label="Team seats" value={5} max={5} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function SettingsScene() {
  return (
    <form className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-[repeat(2,minmax(0,1fr))] sm:gap-x-8" onSubmit={(e) => { e.preventDefault(); toast("Settings saved", { tone: "success" }); }}>
      <Field>
        <FieldLabel>Store name</FieldLabel>
        <Input defaultValue="Paper & Pine" />
      </Field>
      <Field>
        <FieldLabel>Currency</FieldLabel>
        <Select defaultValue="eur">
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="eur">Euro (€)</SelectItem>
            <SelectItem value="usd">US dollar ($)</SelectItem>
            <SelectItem value="gbp">Pound sterling (£)</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <Field className="sm:col-span-2">
        <FieldLabel>Free shipping from</FieldLabel>
        <Slider defaultValue={[60]} max={150} step={5} ticks={6} aria-label="Free shipping threshold" formatValue={(v: number) => `€${v}`} />
        <FieldDescription>Orders above this total ship free.</FieldDescription>
      </Field>
      <label className="flex items-center justify-between gap-4 text-body-sm">
        Email me about low stock
        <Switch defaultChecked />
      </label>
      <label className="flex items-center gap-2 text-body-sm">
        <Checkbox defaultChecked /> Show prices with VAT
      </label>
      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4 sm:col-span-2">
        <Button type="submit">Save</Button>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="ghost" type="button" className="text-destructive">Close store…</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Close Paper &amp; Pine?</DialogTitle>
              <DialogDescription>Visitors see a closed notice and can&apos;t order. Your products and data stay.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Keep it open</Button>
              </DialogClose>
              <DialogClose asChild>
                <Button variant="destructive" onClick={() => toast("This is a demo", { description: "Nothing was closed." })}>Close store</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </form>
  );
}
