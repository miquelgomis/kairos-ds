"use client";

import {
  AddToCalendar,
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ChoiceCard,
  ChoiceCardGroup,
  ColorPicker,
  CopyButton,
  CopyField,
  Countdown,
  Fab,
  Field,
  FieldLabel,
  InlineEdit,
  Input,
  KeyboardShortcuts,
  LiveRegion,
  Announcer,
  LoadingBar,
  LoadingOverlay,
  OfflineIndicator,
  PageSkeleton,
  Popconfirm,
  Presence,
  QrCode,
  Result,
  ResultActions,
  ResultContent,
  ResultDescription,
  ResultIcon,
  ResultTitle,
  SaveBar,
  SecretField,
  ShowMore,
  Skeleton,
  SkeletonArticle,
  SkeletonBadge,
  SkeletonButton,
  SkeletonCard,
  SkeletonCircle,
  SkeletonComments,
  SkeletonForm,
  SkeletonImage,
  SkeletonInput,
  SkeletonList,
  SkeletonMediaCard,
  SkeletonMessage,
  SkeletonProfileHeader,
  SkeletonRegion,
  SkeletonStat,
  SkeletonTable,
  SkeletonText,
  SpeedDial,
  StatusDot,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tag,
  TagGroup,
  Tour,
  type PageSkeletonLayout,
} from "@kairos-ds/ui";
import {
  Bike,
  Briefcase,
  Camera,
  Download,
  Leaf,
  ListFilter,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  Rocket,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  Truck,
} from "lucide-react";
import { type ComponentType, useEffect, useState } from "react";
import { photo } from "./media";

const frame = "relative w-full overflow-hidden rounded-2xl border border-border bg-background";

/* ------------------------------------------------------------------ */

function CopyButtonDemo() {
  return (
    <div className="grid w-full max-w-md gap-4">
      <p className="flex items-center gap-2 text-body-sm">
        Order <span className="font-mono">ord_8Hk2PqLm</span>
        <CopyButton value="ord_8Hk2PqLm" label="Copy order ID" />
      </p>
      <CopyField label="Webhook URL" value="https://api.paperandpine.shop/hooks/stripe" />
      <div className="flex flex-wrap gap-2">
        <CopyButton value="npx kairos-ds init" label="Copy command" showLabel variant="outline" />
        <CopyButton value="https://kairos.miquelgomis.es" label="Copy link" showLabel variant="secondary" />
      </div>
    </div>
  );
}

function SecretFieldDemo() {
  const [key, setKey] = useState("kai_live_demo0000example9f3a");
  return (
    <div className="grid w-full max-w-md gap-6">
      <SecretField
        label="Secret key"
        value={key}
        prefix="kai_live_"
        description="Use it on your server only. Never ship it to a browser."
        onRegenerate={() => setKey(`kai_live_${Math.random().toString(36).slice(2, 14)}${Date.now().toString(36)}`)}
      />
      <SecretField label="Signing secret" value="kai_whk_demo0000example8Kd" once />
    </div>
  );
}

function TagDemo() {
  const [filters, setFilters] = useState<Record<string, boolean>>({ "In stock": true, "On sale": false, Vegan: false, "Free delivery": false });
  const [people, setPeople] = useState(["Ana López", "Kenji Sato", "Maya Brooks", "Omar Haddad", "Lucía Vidal"]);
  return (
    <div className="grid w-full max-w-lg gap-5">
      <TagGroup label="Filters">
        {Object.entries(filters).map(([name, on]) => (
          <Tag key={name} selected={on} onSelectedChange={(v) => setFilters((f) => ({ ...f, [name]: v }))} startIcon={name === "Free delivery" ? <Truck /> : name === "Vegan" ? <Leaf /> : undefined}>
            {name}
          </Tag>
        ))}
      </TagGroup>
      <TagGroup label="Recipients" max={3}>
        {people.map((p, i) => (
          <Tag
            key={p}
            variant="outline"
            avatar={
              <Avatar size="sm">
                <AvatarImage src={photo(`person-${i}`, 64, 64)} alt="" />
                <AvatarFallback>{p[0]}</AvatarFallback>
              </Avatar>
            }
            onRemove={() => setPeople((list) => list.filter((x) => x !== p))}
          >
            {p}
          </Tag>
        ))}
      </TagGroup>
      <div className="flex flex-wrap gap-1.5">
        <Tag size="sm" startIcon={<Sparkles />}>Generated</Tag>
        <Tag size="sm" onRemove={() => {}}>status:open</Tag>
      </div>
    </div>
  );
}

function StatusDotDemo() {
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <StatusDot status="online" />
        <StatusDot status="away" />
        <StatusDot status="busy" />
        <StatusDot status="offline" />
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <StatusDot status="operational" />
        <StatusDot status="degraded" label="Degraded performance" />
        <StatusDot status="down" label="Payments down" />
        <StatusDot status="maintenance" />
      </div>
      <div className="flex items-center gap-4">
        {(["online", "away", "busy", "offline"] as const).map((s, i) => (
          <Presence key={s} status={s}>
            <Avatar size="lg">
              <AvatarImage src={photo(`presence-${i}`, 80, 80)} alt="" />
              <AvatarFallback>AL</AvatarFallback>
            </Avatar>
          </Presence>
        ))}
        <p className="text-body-sm text-muted-foreground">Host is online · replies in about an hour</p>
      </div>
    </div>
  );
}

function ShowMoreDemo() {
  return (
    <div className="grid w-full max-w-md gap-2">
      <h3 className="font-display text-heading-4">About this place</h3>
      <ShowMore lines={3} className="text-body text-muted-foreground">
        A bright two-bedroom flat on the third floor of a 1920s building, five minutes from the market and the beach. The
        kitchen has everything you need for long dinners, the balcony catches the evening sun, and the street is quiet
        after ten. Bikes are in the courtyard, the Wi-Fi reaches every room, and we leave a map of our favourite bakeries
        on the table.
      </ShowMore>
    </div>
  );
}

function ResultDemo() {
  return (
    <div className="grid w-full gap-4 md:grid-cols-2">
      <Card>
        <Result status="success">
          <ResultIcon />
          <ResultTitle>Order placed</ResultTitle>
          <ResultDescription>We sent the receipt to ana@example.com. It ships on Tuesday.</ResultDescription>
          <ResultContent className="grid gap-1">
            <span className="flex justify-between"><span className="text-muted-foreground">Order</span><span className="font-mono">#4417</span></span>
            <span className="flex justify-between"><span className="text-muted-foreground">Total</span><span className="tabular-nums">€64.00</span></span>
          </ResultContent>
          <ResultActions>
            <Button variant="outline">Keep shopping</Button>
            <Button startIcon={<Package />}>Track order</Button>
          </ResultActions>
        </Result>
      </Card>
      <Card>
        <Result status="error">
          <ResultIcon />
          <ResultTitle>Payment failed</ResultTitle>
          <ResultDescription>Your bank declined the card ending in 4242. Nothing was charged.</ResultDescription>
          <ResultActions>
            <Button variant="ghost">Contact support</Button>
            <Button>Try another card</Button>
          </ResultActions>
        </Result>
      </Card>
      <Card className="md:col-span-2">
        <Result status="info">
          <ResultIcon>
            <MessageCircle />
          </ResultIcon>
          <ResultTitle>You're unsubscribed</ResultTitle>
          <ResultDescription>You won't get the weekly digest any more. Order emails still arrive.</ResultDescription>
          <ResultActions>
            <Button variant="outline">Undo</Button>
          </ResultActions>
        </Result>
      </Card>
    </div>
  );
}

function CountdownDemo() {
  const [to] = useState(() => Date.now() + (2 * 86_400 + 4 * 3_600 + 12 * 60 + 9) * 1000);
  const [soon, setSoon] = useState(() => Date.now() + 8_000);
  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <p className="text-label">Winter sale ends in</p>
        <Countdown to={to} label="Winter sale ends in" />
      </div>
      <p className="flex flex-wrap items-center gap-2 text-body-sm">
        Webinar starts in <Countdown to={soon} variant="inline" label="Webinar starts in" completedLabel="Live now" />
        <Button size="sm" variant="ghost" onClick={() => setSoon(Date.now() + 8_000)}>Restart</Button>
      </p>
    </div>
  );
}

function QrCodeDemo() {
  const value = "https://kairos.miquelgomis.es";
  return (
    <div className="flex flex-wrap items-start gap-8">
      <QrCode
        value={value}
        caption={
          <Button
            size="sm"
            variant="outline"
            startIcon={<Download />}
            onClick={async () => {
              const { qrToSvgString } = await import("@kairos-ds/ui");
              const blob = new Blob([qrToSvgString(value)], { type: "image/svg+xml" });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(blob);
              a.download = "kairos-qr.svg";
              a.click();
            }}
          >
            Download SVG
          </Button>
        }
      />
      <QrCode
        value="otpauth://totp/Kairos:ana@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Kairos"
        size={148}
        showValue={false}
        label="QR code to add Kairos to your authenticator app"
        logo={<span className="grid size-full place-items-center rounded-md bg-foreground font-display text-body font-bold text-background">K</span>}
        caption={<span className="max-w-[12rem] text-caption text-muted-foreground">Can't scan? Enter <span className="font-mono">JBSW Y3DP EHPK 3PXP</span></span>}
      />
    </div>
  );
}

function ChoiceCardDemo() {
  return (
    <div className="grid w-full gap-8">
      <ChoiceCardGroup columns={3} defaultValue="pro" aria-label="Plan">
        <ChoiceCard value="free" title="Starter" description="One shop, 50 products, Kairos branding." aside="€0" />
        <ChoiceCard value="pro" title="Pro" description="Unlimited products, your domain, discounts." aside="€12 / mo" icon={<Rocket />} />
        <ChoiceCard value="team" title="Team" description="Five staff accounts and roles." aside="€39 / mo" icon={<Briefcase />} />
      </ChoiceCardGroup>
      <div className="grid gap-2">
        <p className="text-label">What will you use it for?</p>
        <ChoiceCardGroup type="checkbox" columns={2} defaultValue={["shop"]} aria-label="What will you use it for?">
          <ChoiceCard value="shop" title="Selling online" description="Products, checkout, orders" icon={<ShoppingBag />} />
          <ChoiceCard value="store" title="A physical store" description="Point of sale and stock" icon={<Store />} />
          <ChoiceCard value="delivery" title="Local delivery" description="Riders and time slots" icon={<Bike />} />
          <ChoiceCard value="disabled" title="Wholesale" description="Coming in spring" icon={<Package />} disabled />
        </ChoiceCardGroup>
      </div>
    </div>
  );
}

function SaveBarDemo() {
  const initial = { name: "Paper & Pine", email: "hello@paperandpine.shop", reviews: true };
  const [saved, setSaved] = useState(initial);
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(saved) !== JSON.stringify(form);
  return (
    <div className={`${frame} h-[22rem] overflow-y-auto`}>
      <div className="grid gap-5 p-5 pb-28">
        <h3 className="font-display text-heading-4">Store details</h3>
        <Field>
          <FieldLabel>Store name</FieldLabel>
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field>
          <FieldLabel>Contact email</FieldLabel>
          <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <label className="flex items-center justify-between gap-4 text-body-sm">
          Show product reviews
          <Switch checked={form.reviews} onCheckedChange={(v) => setForm({ ...form, reviews: v })} />
        </label>
        <p className="text-caption text-muted-foreground">Change anything to see the bar.</p>
      </div>
      <SaveBar
        open={dirty}
        position="sticky"
        guard="none"
        saving={saving}
        onDiscard={() => setForm(saved)}
        onSave={() => {
          setSaving(true);
          setTimeout(() => {
            setSaved(form);
            setSaving(false);
          }, 1200);
        }}
      />
    </div>
  );
}

function LoadingBarDemo() {
  const [loading, setLoading] = useState(false);
  return (
    <div className={`${frame} grid h-48 place-items-center`}>
      <LoadingBar loading={loading} position="absolute" />
      <Button
        variant="outline"
        pending={loading}
        onClick={() => {
          setLoading(true);
          setTimeout(() => setLoading(false), 2600);
        }}
      >
        Go to orders
      </Button>
    </div>
  );
}

function LoadingOverlayDemo() {
  const [loading, setLoading] = useState(false);
  return (
    <div className="grid w-full max-w-md gap-3">
      <LoadingOverlay loading={loading} label="Refreshing orders" className="rounded-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Today</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 text-body-sm">
            {["#4417 · Ana López · €64.00", "#4416 · Kenji Sato · €18.50", "#4415 · Maya Brooks · €112.00"].map((r) => (
              <p key={r} className="tabular-nums">{r}</p>
            ))}
          </CardContent>
        </Card>
      </LoadingOverlay>
      <Button
        variant="outline"
        className="w-fit"
        onClick={() => {
          setLoading(true);
          setTimeout(() => setLoading(false), 2200);
        }}
      >
        Refresh
      </Button>
    </div>
  );
}

function PageSkeletonDemo() {
  const [layout, setLayout] = useState<PageSkeletonLayout>("dashboard");
  return (
    <Tabs value={layout} onValueChange={(v) => setLayout(v as PageSkeletonLayout)} className="w-full">
      <TabsList className="max-w-full overflow-x-auto">
        {(["dashboard", "list", "detail", "article", "settings", "chat"] as const).map((l) => (
          <TabsTrigger key={l} value={l} className="capitalize">{l}</TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value={layout} className={`${frame} p-4 sm:p-6`}>
        <PageSkeleton layout={layout} />
      </TabsContent>
    </Tabs>
  );
}

function OfflineIndicatorDemo() {
  const [online, setOnline] = useState(true);
  return (
    <div className={`${frame} grid h-44 content-between p-4`}>
      <label className="flex items-center gap-3 text-body-sm">
        <Switch checked={online} onCheckedChange={setOnline} /> Connected
      </label>
      <div className="flex justify-center">
        <OfflineIndicator online={online} position="inline" />
      </div>
    </div>
  );
}

function TourDemo() {
  const [open, setOpen] = useState(false);
  return (
    <div className={`${frame} grid gap-4 p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Input id="tour-search" aria-label="Search orders" placeholder="Search orders" className="max-w-56" />
        <Button id="tour-new" startIcon={<Plus />}>New product</Button>
      </div>
      <div id="tour-stats" className="grid grid-cols-3 gap-3">
        {["Orders", "Revenue", "Visitors"].map((s) => (
          <div key={s} className="rounded-xl border border-border bg-card p-3 text-body-sm">{s}</div>
        ))}
      </div>
      <Button variant="outline" className="w-fit" onClick={() => setOpen(true)}>Start the tour</Button>
      <Tour
        open={open}
        onOpenChange={setOpen}
        steps={[
          { title: "Welcome to your shop", content: "Three things to know. It takes twenty seconds." },
          { target: "#tour-new", title: "Add your first product", content: "Photos, price and stock. You can import a CSV later.", side: "bottom", align: "end" },
          { target: "#tour-search", title: "Find any order", content: "Search by number, name or email.", side: "bottom", align: "start" },
          { target: "#tour-stats", title: "Today at a glance", content: "These update as orders come in.", side: "top" },
        ]}
      />
    </div>
  );
}

function PopconfirmDemo() {
  const [rows, setRows] = useState(["Ana López", "Kenji Sato", "Maya Brooks"]);
  return (
    <ul className="grid w-full max-w-sm divide-y divide-border">
      {rows.map((r) => (
        <li key={r} className="flex items-center justify-between py-2 text-body-sm">
          {r}
          <Popconfirm
            title={`Remove ${r} from the team?`}
            description="They lose access right away. You can invite them again."
            confirmLabel="Remove"
            onConfirm={() => new Promise<void>((resolve) => setTimeout(() => { setRows((list) => list.filter((x) => x !== r)); resolve(); }, 600))}
          >
            <Button variant="ghost" size="icon-sm" aria-label={`Remove ${r}`}>
              <Trash2 />
            </Button>
          </Popconfirm>
        </li>
      ))}
      {rows.length === 0 ? <li className="py-2 text-body-sm text-muted-foreground">No members left.</li> : null}
    </ul>
  );
}

function ColorPickerDemo() {
  const [value, setValue] = useState("#b71971");
  return (
    <div className="grid w-full max-w-sm gap-4">
      <ColorPicker
        label="Brand colour"
        value={value}
        onValueChange={setValue}
        swatches={[
          { value: "#b71971", name: "Raspberry" },
          { value: "#0c2d21", name: "Pine" },
          { value: "#1d6b4f", name: "Moss" },
          { value: "#ffd45c", name: "Sun" },
          { value: "#2f6fde", name: "Harbour" },
          { value: "#e8590c", name: "Clay" },
          { value: "#f3f8f6", name: "Paper" },
        ]}
      />
      <p className="flex items-center gap-2 text-body-sm text-muted-foreground">
        Saved as <span className="font-mono text-foreground">{value}</span>
      </p>
    </div>
  );
}

function InlineEditDemo() {
  const [title, setTitle] = useState("Spring catalogue");
  const [notes, setNotes] = useState("Shoot on the 14th. Ana brings the props.");
  return (
    <div className="grid w-full max-w-md gap-4">
      <InlineEdit label="Project name" size="heading" value={title} validate={(v) => (v ? null : "Give it a name.")} onSave={(v) => new Promise<void>((resolve, reject) => setTimeout(() => (v.toLowerCase() === "taken" ? reject(new Error("That name is taken. Try another.")) : (setTitle(v), resolve())), 700))} />
      <InlineEdit label="Notes" multiline value={notes} onSave={(v) => setNotes(v)} />
      <p className="text-caption text-muted-foreground">Try renaming it to “taken” to see the error.</p>
    </div>
  );
}

function KeyboardShortcutsDemo() {
  const [open, setOpen] = useState(false);
  return (
    <div className="grid justify-items-start gap-2">
      <Button variant="outline" onClick={() => setOpen(true)}>Keyboard shortcuts</Button>
      <p className="text-caption text-muted-foreground">Or press ? anywhere on this page.</p>
      <KeyboardShortcuts
        open={open}
        onOpenChange={setOpen}
        groups={[
          { title: "General", shortcuts: [{ keys: "mod+k", description: "Open command menu" }, { keys: "shift+?", description: "Show shortcuts" }, { keys: "mod+s", description: "Save" }] },
          { title: "Navigation", shortcuts: [{ keys: "g i", description: "Go to inbox" }, { keys: "g o", description: "Go to orders" }, { keys: "g s", description: "Go to settings" }] },
          { title: "Orders", shortcuts: [{ keys: "j", description: "Next order" }, { keys: "k", description: "Previous order" }, { keys: "e", description: "Mark as fulfilled" }] },
          { title: "Editing", shortcuts: [{ keys: "mod+z", description: "Undo" }, { keys: "mod+shift+z", description: "Redo" }, { keys: "alt+arrowup", description: "Move line up" }] },
        ]}
      />
    </div>
  );
}

function LiveRegionDemo() {
  const all = ["Linen apron", "Oak board", "Pine candle", "Paper notebook", "Clay mug", "Wool throw"];
  const [q, setQ] = useState("");
  const shown = all.filter((x) => x.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="grid w-full max-w-sm gap-3">
      <Input type="search" aria-label="Filter products" placeholder="Filter, e.g. pine" startIcon={<ListFilter />} value={q} onChange={(e) => setQ(e.target.value)} />
      <LiveRegion className="text-caption text-muted-foreground">{shown.length === all.length ? `${all.length} products` : `${shown.length} of ${all.length} products`}</LiveRegion>
      <Announcer message={q ? `${shown.length} results for ${q}` : null} debounce={500} />
      <ul className="grid gap-1 text-body-sm">
        {shown.map((x) => <li key={x}>{x}</li>)}
      </ul>
    </div>
  );
}

function AddToCalendarDemo() {
  return (
    <div className="grid gap-3">
      <div className="grid gap-0.5">
        <p className="font-display text-heading-4">Kairos 1.0 launch</p>
        <p className="text-body-sm text-muted-foreground">Wednesday 20 January · 18:00–19:00 CET · Online</p>
      </div>
      <AddToCalendar
        className="w-fit"
        event={{
          title: "Kairos 1.0 launch",
          start: "2027-01-20T17:00:00Z",
          end: "2027-01-20T18:00:00Z",
          location: "Online",
          description: "A live walkthrough of what's new.",
          url: "https://kairos.miquelgomis.es",
        }}
      />
    </div>
  );
}

function FabDemo() {
  return (
    <div className={`${frame} h-72`}>
      <div className="grid gap-2 p-4">
        {Array.from({ length: 4 }, (_, i) => (
          <SkeletonText key={i} size="body-sm" lines={2} />
        ))}
      </div>
      <Fab position="static" icon={<MessageCircle />} label="Chat with us" tone="secondary" className="absolute bottom-4 start-4" />
      <SpeedDial
        position="static"
        className="absolute end-4 bottom-4"
        label="Create"
        actions={[
          { label: "Product", icon: <ShoppingBag />, onSelect: () => {} },
          { label: "Photo", icon: <Camera />, onSelect: () => {} },
          { label: "Note", icon: <Pencil />, onSelect: () => {} },
        ]}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Skeleton: the whole system                                           */
/* ------------------------------------------------------------------ */

function SkeletonDemo() {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => setLoading(false), 2400);
    return () => clearTimeout(t);
  }, [loading]);
  const block = "grid content-start gap-2";
  const cap = "text-caption text-muted-foreground";
  return (
    <div className="grid w-full gap-10">
      <section className={block}>
        <p className={cap}>Loading swaps for the real thing</p>
        <SkeletonRegion loading={loading} label="Loading profile" doneLabel="Profile loaded" className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5">
          <Skeleton loading={loading} className="rounded-full">
            <Avatar size="lg">
              <AvatarImage src={photo("skeleton-person", 80, 80)} alt="" />
              <AvatarFallback>AL</AvatarFallback>
            </Avatar>
          </Skeleton>
          <div className="grid gap-1">
            <Skeleton loading={loading}>
              <p className="font-display text-heading-4">Ana López</p>
            </Skeleton>
            <Skeleton loading={loading}>
              <p className="text-body-sm text-muted-foreground">Owner · Paper &amp; Pine</p>
            </Skeleton>
          </div>
          <Button size="sm" variant="outline" className="ms-auto" onClick={() => setLoading(true)}>Reload</Button>
        </SkeletonRegion>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className={block}>
          <p className={cap}>Shapes</p>
          <div className="grid gap-4 rounded-2xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-center gap-3">
              <SkeletonCircle size="lg" />
              <SkeletonButton size="sm" />
              <SkeletonBadge />
              <SkeletonButton size="icon" />
            </div>
            <SkeletonInput label />
            <SkeletonImage ratio={21 / 9} />
          </div>
        </div>
        <div className={block}>
          <p className={cap}>Text at the type scale</p>
          <div className="grid gap-3 rounded-2xl border border-border bg-card p-5">
            <SkeletonText size="h2" />
            <SkeletonText size="body" lines={3} />
            <SkeletonText size="caption" lines={1} width="40%" />
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        <div className={block}><p className={cap}>Card</p><SkeletonCard /></div>
        <div className={block}><p className={cap}>Product</p><SkeletonMediaCard /></div>
        <div className={block}><p className={cap}>Stat</p><SkeletonStat /><SkeletonStat /></div>
      </section>

      <section className={block}>
        <p className={cap}>Table (stacked cards on phones)</p>
        <SkeletonTable rows={4} columns={5} />
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className={block}>
          <p className={cap}>List</p>
          <div className="rounded-2xl border border-border bg-card px-5"><SkeletonList rows={3} /></div>
        </div>
        <div className={block}>
          <p className={cap}>Chat</p>
          <div className="grid gap-5 rounded-2xl border border-border bg-card p-5">
            <SkeletonMessage from="user" lines={1} />
            <SkeletonMessage from="agent" lines={3} />
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className={block}><p className={cap}>Form</p><div className="rounded-2xl border border-border bg-card p-5"><SkeletonForm fields={3} /></div></div>
        <div className={block}><p className={cap}>Comments</p><div className="rounded-2xl border border-border bg-card p-5"><SkeletonComments count={3} /></div></div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className={block}><p className={cap}>Profile header</p><SkeletonProfileHeader /></div>
        <div className={block}><p className={cap}>Article</p><SkeletonArticle paragraphs={1} /></div>
      </section>
    </div>
  );
}

export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  skeleton: { Demo: SkeletonDemo, timed: true },
  "copy-button": { Demo: CopyButtonDemo },
  "secret-field": { Demo: SecretFieldDemo },
  tag: { Demo: TagDemo },
  "status-dot": { Demo: StatusDotDemo },
  "show-more": { Demo: ShowMoreDemo },
  result: { Demo: ResultDemo },
  countdown: { Demo: CountdownDemo },
  "qr-code": { Demo: QrCodeDemo },
  "choice-card": { Demo: ChoiceCardDemo },
  "save-bar": { Demo: SaveBarDemo },
  "loading-bar": { Demo: LoadingBarDemo },
  "loading-overlay": { Demo: LoadingOverlayDemo },
  "page-skeleton": { Demo: PageSkeletonDemo },
  "offline-indicator": { Demo: OfflineIndicatorDemo },
  tour: { Demo: TourDemo },
  popconfirm: { Demo: PopconfirmDemo },
  "color-picker": { Demo: ColorPickerDemo },
  "inline-edit": { Demo: InlineEditDemo },
  "keyboard-shortcuts": { Demo: KeyboardShortcutsDemo },
  "live-region": { Demo: LiveRegionDemo },
  "add-to-calendar": { Demo: AddToCalendarDemo },
  fab: { Demo: FabDemo },
};
