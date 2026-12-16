"use client";

import {
  AvatarUpload,
  Button,
  Calendar,
  CheckboxMatrix,
  ChoiceCard,
  ChoiceCardGroup,
  ColorPicker,
  Combobox,
  CurrencyInput,
  DateField,
  DatePicker,
  DateRangePicker,
  DateTimePicker,
  DragHandle,
  Dropzone,
  EmojiPicker,
  EmojiShortcodeAutocomplete,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FileDropOverlay,
  FileInput,
  FileUpload,
  FileUploadDropzone,
  FileUploadItem,
  FileUploadList,
  Form,
  FormActions,
  FormErrorSummary,
  FormSection,
  InlineEdit,
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
  Label,
  MonthPicker,
  PasswordRequirements,
  PercentInput,
  RadioGroup,
  RadioGroupItem,
  RangeSlider,
  RoleSelect,
  SaveBar,
  SecretField,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  TagInput,
  Textarea,
  TimePicker,
  TimeRangePicker,
  UnitInput,
  WeekPicker,
  YearPicker,
  dateRangePresets,
  getWeekOf,
  useLocale,
  type ComboboxOption,
  type FileUploadStatus,
  type RoleOption,
} from "@kairos-ds/ui";
import {
  ImageUpload,
  ReorderItem,
  ReorderItemActions,
  ReorderItemContent,
  ReorderItemDescription,
  ReorderItemMoveButtons,
  ReorderItemTitle,
  ReorderList,
  RepeaterField,
  SortableGrid,
  SortableGridHandle,
  SortableGridItem,
  SortableHandle,
  SortableItem,
  SortableList,
  SortableTree,
  TransferList,
  type ImageUploadItem,
  type SortableTreeNode,
  type TransferItem,
} from "@kairos-ds/ui/dnd";
import {
  Briefcase,
  Building2,
  CalendarCheck,
  CalendarDays,
  Clock,
  CloudUpload,
  FileText,
  Globe,
  Home,
  Paperclip,
  Rocket,
  ShoppingBag,
  Sparkles,
  Webhook,
} from "lucide-react";
import { useRef, useState, type ComponentProps } from "react";
import { photo } from "../../_demos/media";
import { field, join, pick, text, type PlaygroundEntry, type Props } from "../types";

/** A date in 2026 (month 1–12), so the stage never depends on today. */
const day = (month: number, date: number, hour = 0, minute = 0) => new Date(2026, month - 1, date, hour, minute);
/** The attributes without the named ones (playground-only controls), for the code panel. */
const drop = (attrs: string, ...names: string[]) =>
  names.reduce((a, n) => a.replace(new RegExp(`(^|\\s)${n}(=("[^"]*"|\\{[^}]*\\}))?(?=\\s|$)`, "g"), ""), attrs).trim();
/** `<Name extra attrs />`. */
const tag = (name: string, attrs: string, extra = "") => `<${[name, extra, attrs].filter(Boolean).join(" ")} />`;
/**
 * The attributes plus the given ones that are missing: a control left at its default is not in `attrs`, but some
 * props are required or differ from the component's default, so the code shows them anyway.
 */
const ensure = (attrs: string, ...parts: string[]) =>
  [...parts.filter((part) => part && !new RegExp(`(^|\\s)${part.split("=")[0]}(=|\\s|$)`).test(attrs)), attrs].filter(Boolean).join(" ");
/** `name="value"`, or "" when empty. */
const str = (name: string, v: unknown) => (typeof v === "string" && v ? `${name}=${JSON.stringify(v)}` : "");
/** `name={n}`, or "" when not a number. */
const numAttr = (name: string, v: unknown) => (v !== "" && v !== undefined && Number.isFinite(Number(v)) ? `${name}={${Number(v)}}` : "");
const num = (v: unknown, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
const clamp = (v: unknown, fallback: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(num(v, fallback))));
const lucide = { strokeWidth: 1.75, "aria-hidden": true } as const;

// ── Sample data ─────────────────────────────────────────────────────────

const models: ComboboxOption[] = [
  { value: "atlas-large", label: "Atlas Large", description: "1M context", group: "Hosted" },
  { value: "atlas-mini", label: "Atlas Mini", description: "256k context", group: "Hosted" },
  { value: "orbit-reasoner", label: "Orbit Reasoner", description: "Thinks first", group: "Hosted", keywords: ["reasoning"] },
  { value: "llama-70b", label: "Llama 70B", description: "Your GPU cluster", group: "Self-hosted", keywords: ["local"] },
  { value: "qwen-32b", label: "Qwen 32B", description: "Your GPU cluster", group: "Self-hosted", keywords: ["local"] },
  { value: "legacy-1", label: "Legacy 1", description: "Retired on 1 March", group: "Hosted", disabled: true },
];

const roles: RoleOption[] = [
  { value: "admin", label: "Admin", description: "Everything except billing and deleting the workspace" },
  { value: "editor", label: "Editor", description: "Edit listings, prices and calendars" },
  { value: "viewer", label: "Viewer", description: "See bookings and reports" },
  { value: "cleaner", label: "Cleaning crew", description: "Check-out times and notes only", custom: true },
  { value: "owner", label: "Owner", disabled: "You can't grant a role above your own" },
];

const planSteps = [
  { id: "read", title: "Read the billing module", detail: "src/billing/*.ts · 14 files" },
  { id: "tests", title: "Run the current test suite", detail: "Baseline before changes" },
  { id: "migrate", title: "Write the invoice migration", detail: "Adds tax_region to invoices" },
  { id: "backfill", title: "Backfill tax regions", detail: "≈ 48,000 rows, batched" },
  { id: "pr", title: "Open a pull request", detail: "Draft, assigned to you" },
];

const siteMenu: SortableTreeNode[] = [
  { id: "home", label: "Home" },
  {
    id: "shop",
    label: "Shop",
    children: [
      { id: "new", label: "New arrivals" },
      { id: "kitchen", label: "Kitchen", children: [{ id: "mugs", label: "Mugs" }, { id: "knives", label: "Knives" }] },
      { id: "sale", label: "Sale" },
    ],
  },
  { id: "journal", label: "Journal" },
  { id: "about", label: "About", children: [{ id: "stores", label: "Stores" }, { id: "contact", label: "Contact" }] },
];

const exportColumns: TransferItem[] = [
  { id: "name", label: "Name" },
  { id: "email", label: "Email" },
  { id: "plan", label: "Plan", description: "Free, Pro or Team" },
  { id: "mrr", label: "Monthly revenue" },
  { id: "seats", label: "Seats" },
  { id: "country", label: "Country" },
  { id: "created", label: "Signed up" },
  { id: "ssn", label: "Tax ID", description: "Restricted", disabled: true },
];

const tiles = ["desk", "lamp", "chair", "shelf", "rug", "vase", "mirror", "stool"].map((seed) => ({
  id: seed,
  alt: `${seed[0]!.toUpperCase()}${seed.slice(1)} in the showroom`,
}));

const uploads = [
  { name: "q3-board-report.pdf", size: 4_800_000, loaded: 1_900_000 },
  { name: "support-tickets.csv", size: 18_200_000, loaded: 6_100_000 },
  { name: "pricing-model.md", size: 240_000, loaded: 120_000 },
];

const unitSets: Record<string, { units: string[]; value: { amount: number; unit: string } }> = {
  storage: { units: ["megabyte", "gigabyte", "terabyte"], value: { amount: 50, unit: "gigabyte" } },
  duration: { units: ["second", "minute", "hour"], value: { amount: 30, unit: "second" } },
  weight: { units: ["gram", "kilogram"], value: { amount: 2.4, unit: "kilogram" } },
};

const swatches = [
  { value: "#b71971", name: "Raspberry" },
  { value: "#0c2d21", name: "Pine" },
  { value: "#1d6b4f", name: "Moss" },
  { value: "#ffd45c", name: "Sun" },
  { value: "#2f6fde", name: "Harbour" },
  { value: "#e8590c", name: "Clay" },
];

// ── Stages that keep state (calendar selection, drag and drop, uploads) ──

function CalendarStage({ mode, weekends, ...p }: Props) {
  const m = text(mode) || "single";
  const [selected, setSelected] = useState<unknown>(() =>
    m === "range" ? { from: day(3, 10), to: day(3, 14) } : m === "multiple" ? [day(3, 10), day(3, 17), day(3, 24)] : day(3, 12),
  );
  const props = {
    ...p,
    mode: m,
    selected,
    onSelect: setSelected,
    defaultMonth: day(3, 1),
    disabled: weekends ? { dayOfWeek: [0, 6] } : undefined,
    className: "rounded-lg border border-border",
  } as unknown as ComponentProps<typeof Calendar>;
  return <Calendar {...props} />;
}

function SortableStage({ count, dragFrom, ...p }: Props) {
  const all = ["Overview", "Runs", "Costs", "Settings", "Members", "Billing"];
  const [items, setItems] = useState(() => all.slice(0, clamp(count, 4, 2, all.length)));
  const strategy = text(p.strategy) || "vertical";
  const item =
    strategy === "horizontal"
      ? "flex h-9 shrink-0 items-center gap-1 rounded-full border border-border bg-card ps-1 pe-4 text-label shadow-xs"
      : strategy === "grid"
        ? "flex h-20 items-start gap-1 rounded-xl border border-border bg-card p-2 text-label shadow-xs"
        : "flex items-center gap-2 rounded-lg border border-border bg-card p-2 text-label shadow-xs";
  return (
    <SortableList
      aria-label="Tab order"
      {...(p as object)}
      items={items}
      onReorder={setItems}
      className={strategy === "horizontal" ? "flex flex-wrap gap-2" : "grid gap-2"}
      style={strategy === "grid" ? { gridTemplateColumns: `repeat(${clamp(p.columns, 3, 1, 6)}, minmax(0, 1fr))` } : undefined}
    >
      {items.map((id) => (
        <SortableItem key={id} id={id} label={id} dragFrom={dragFrom === "item" ? "item" : "handle"} className={item}>
          <SortableHandle size="sm" orientation={strategy === "horizontal" ? "horizontal" : "vertical"} />
          {id}
        </SortableItem>
      ))}
    </SortableList>
  );
}

function ReorderStage({ count, descriptions, moveButtons, handle, ...p }: Props) {
  const [steps, setSteps] = useState(() => planSteps.slice(0, clamp(count, 4, 1, planSteps.length)));
  return (
    <ReorderList aria-label="Proposed plan" {...(p as object)} items={steps} onReorder={setSteps}>
      {steps.map((s) => (
        <ReorderItem key={s.id} id={s.id} label={s.title} handle={handle !== false}>
          <ReorderItemContent>
            <ReorderItemTitle>{s.title}</ReorderItemTitle>
            {descriptions ? <ReorderItemDescription>{s.detail}</ReorderItemDescription> : null}
          </ReorderItemContent>
          {moveButtons ? (
            <ReorderItemActions>
              <ReorderItemMoveButtons />
            </ReorderItemActions>
          ) : null}
        </ReorderItem>
      ))}
    </ReorderList>
  );
}

function GridStage({ count, ratio, ...p }: Props) {
  const [items, setItems] = useState(() => tiles.slice(0, clamp(count, 6, 1, tiles.length)));
  const r = num(ratio, 0.8);
  return (
    <SortableGrid aria-label="Lookbook" {...(p as object)} items={items} onReorder={setItems}>
      {items.map((t, i) => (
        <SortableGridItem key={t.id} id={t.id} label={t.alt} ratio={r > 0 ? r : null}>
          <SortableGridHandle label={`Reorder ${t.alt}, position ${i + 1}`}>
            <img src={photo(t.id, 400, 500)} alt="" className="pointer-events-none size-full object-cover" />
          </SortableGridHandle>
        </SortableGridItem>
      ))}
    </SortableGrid>
  );
}

function TreeStage({ icons, collapsed, ...p }: Props) {
  const [menu, setMenu] = useState(siteMenu);
  return (
    <div className="rounded-2xl border border-border bg-card p-2">
      <SortableTree
        aria-label="Main navigation"
        {...(p as object)}
        items={menu}
        onChange={setMenu}
        defaultCollapsed={collapsed ? ["about"] : undefined}
        renderItem={
          icons
            ? (node, { depth }) => (
                <>
                  {node.id === "home" ? (
                    <Home {...lucide} className="text-muted-foreground" />
                  ) : node.id === "shop" ? (
                    <ShoppingBag {...lucide} className="text-muted-foreground" />
                  ) : depth === 0 ? (
                    <FileText {...lucide} className="text-muted-foreground" />
                  ) : null}
                  <span className="truncate">{node.label}</span>
                </>
              )
            : undefined
        }
      />
    </div>
  );
}

function TransferStage(p: Props) {
  const [source, setSource] = useState(() => exportColumns.slice(2));
  const [target, setTarget] = useState(() => exportColumns.slice(0, 2));
  return (
    <TransferList
      {...(p as object)}
      sourceTitle={text(p.sourceTitle) || undefined}
      targetTitle={text(p.targetTitle) || undefined}
      source={source}
      target={target}
      onChange={(s, t) => {
        setSource(s);
        setTarget(t);
      }}
    />
  );
}

const mugPhotos = [
  ["front", "Stoneware mug, front, matte glaze"],
  ["side", ""],
  ["handle", "Close-up of the handle"],
  ["stack", "Four mugs stacked"],
  ["glaze", "Glaze detail"],
] as const;

function ImageUploadStage({ images, ratio, ...p }: Props) {
  const [items, setItems] = useState<ImageUploadItem[]>(() =>
    mugPhotos.slice(0, clamp(images, 3, 0, mugPhotos.length)).map(([id, alt]) => ({ id, src: photo(`mug-${id}`, 400, 400), alt, status: "done" })),
  );
  return <ImageUpload {...(p as object)} ratio={num(ratio, 1) > 0 ? num(ratio, 1) : 1} value={items} onChange={setItems} />;
}

function WeekStage({ picked, ...p }: Props) {
  // The sample week follows the locale's week rules, so it lines up with the calendar's rows.
  const { weekStartsOn, firstWeekContainsDate } = useLocale();
  return (
    <WeekPicker
      aria-label="Sprint week"
      {...(p as object)}
      placeholder={text(p.placeholder) || undefined}
      defaultValue={picked ? getWeekOf(day(3, 10), weekStartsOn, firstWeekContainsDate) : null}
    />
  );
}

function FileDropStage({ title, hint, accept, ...p }: Props) {
  const region = useRef<HTMLDivElement>(null);
  return (
    <div ref={region} className="relative grid gap-3 rounded-2xl border border-border bg-card p-4">
      <FileDropOverlay {...(p as object)} target={region} accept={text(accept) || undefined} title={text(title) || undefined} hint={text(hint) || undefined} />
      <div className="grid gap-2 text-body-sm">
        <p className="max-w-[85%] justify-self-start rounded-2xl rounded-bl-md bg-raised px-3.5 py-2">Can you check why the March invoice total doesn&apos;t match?</p>
        <p className="max-w-[85%] justify-self-end rounded-2xl rounded-br-md bg-secondary px-3.5 py-2 text-secondary-foreground">
          Sure. Drop the invoice here and I&apos;ll compare it.
        </p>
      </div>
      <p className="text-caption text-muted-foreground">Drag a file from your desktop onto this panel to see the overlay.</p>
    </div>
  );
}

// ── Entries ─────────────────────────────────────────────────────────────

/** Playgrounds for the inputs area: fields, pickers, uploads and drag-and-drop lists. */
export const inputs: Record<string, PlaygroundEntry> = {
  "avatar-upload": {
    render: (p) => <AvatarUpload {...pick(p, "photo")} src={p.photo ? photo("ana-portrait", 240, 240) : undefined} onChange={() => {}} />,
    extra: [
      { name: "photo", kind: "boolean", default: false, description: "src: a saved picture. Off shows the fallback." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    nodes: { fallback: <span className="text-label font-medium">MG</span> },
    nodeCode: { fallback: '<span className="text-label font-medium">MG</span>' },
    skip: ["src"],
    code: (attrs, v) => tag("AvatarUpload", drop(attrs, "photo"), `${v.photo ? "src={user.avatar} " : ""}onChange={save}`),
  },
  calendar: {
    render: (p) => <CalendarStage {...p} />,
    extra: [{ name: "weekends", kind: "boolean", default: false, description: "disabled={{ dayOfWeek: [0, 6] }}." }],
    skip: ["locale"],
    override: { mode: { default: "single" } },
    code: (attrs, v) =>
      tag(
        "Calendar",
        drop(attrs, "weekends", "mode"),
        `mode="${text(v.mode) || "single"}" selected={selected} onSelect={setSelected}${v.weekends ? " disabled={{ dayOfWeek: [0, 6] }}" : ""}`,
      ),
  },
  "checkbox-matrix": {
    render: (p) => (
      <CheckboxMatrix
        {...pick(p, "caption", "locked")}
        caption={text(p.caption) || "API key scopes"}
        columns={[
          { id: "read", label: "Read" },
          { id: "write", label: "Write" },
          { id: "delete", label: "Delete" },
        ]}
        groups={[
          { id: "content", label: "Content", rows: [{ id: "listings", label: "Listings" }, { id: "photos", label: "Photos" }] },
          { id: "money", label: "Money", rows: [{ id: "payouts", label: "Payouts", description: "Write needs a verified account" }, { id: "invoices", label: "Invoices" }] },
        ]}
        defaultValue={{ listings: ["read", "write"], photos: ["read"], invoices: ["read"] }}
        getCell={p.locked ? (row, col) => (row === "payouts" && col !== "read" ? { locked: true, reason: "Verify your identity first" } : undefined) : undefined}
      />
    ),
    extra: [
      { name: "caption", kind: "text", default: "API key scopes", description: "The table's name." },
      { name: "showCaption", kind: "boolean", default: true, description: "Show the caption above the table." },
      { name: "cornerLabel", kind: "text", default: "Resource", description: "Header of the row-label column." },
      { name: "locked", kind: "boolean", default: true, description: "getCell locks two Payouts cells, with a reason." },
    ],
    stageClassName: "w-[min(40rem,calc(100vw-6rem))]",
    code: (attrs, v) => tag("CheckboxMatrix", ensure(drop(attrs, "locked"), str("caption", v.caption), v.showCaption ? "showCaption" : "", str("cornerLabel", v.cornerLabel)), `columns={columns} groups={groups}${v.locked ? " getCell={lockPayouts}" : ""}`),
  },
  "choice-card": {
    render: (p) => {
      const checkbox = p.type === "checkbox";
      const group = {
        ...pick(p, "icons", "asides", "descriptions", "disabledCard", "columns"),
        columns: Number(p.columns) || 1,
        defaultValue: checkbox ? ["pro", "team"] : "pro",
        "aria-label": "Plan",
      } as unknown as ComponentProps<typeof ChoiceCardGroup>;
      const cards = [
        { value: "starter", title: "Starter", description: "One shop, 50 products.", aside: "€0", icon: <Sparkles /> },
        { value: "pro", title: "Pro", description: "Unlimited products, your domain.", aside: "€12 / mo", icon: <Rocket /> },
        { value: "team", title: "Team", description: "Five staff accounts and roles.", aside: "€39 / mo", icon: <Briefcase /> },
        { value: "enterprise", title: "Enterprise", description: "SSO, audit log, invoicing.", aside: "Talk to us", icon: <Building2 /> },
      ];
      return (
        <ChoiceCardGroup {...group}>
          {cards.map((c) => (
            <ChoiceCard
              key={c.value}
              value={c.value}
              title={c.title}
              description={p.descriptions ? c.description : undefined}
              aside={p.asides ? c.aside : undefined}
              icon={p.icons ? c.icon : undefined}
              disabled={p.disabledCard === true && c.value === "enterprise"}
            />
          ))}
        </ChoiceCardGroup>
      );
    },
    extra: [
      { name: "descriptions", kind: "boolean", default: true, description: "ChoiceCard description." },
      { name: "asides", kind: "boolean", default: true, description: "ChoiceCard aside: the price." },
      { name: "icons", kind: "boolean", default: false, description: "ChoiceCard icon." },
      { name: "disabledCard", kind: "boolean", default: false, description: "Disable one card (Enterprise)." },
    ],
    override: { columns: { default: "2" } },
    stageClassName: "w-[min(52rem,calc(100vw-6rem))]",
    code: (attrs, v) => {
      const card = (value: string, title: string, description: string, aside: string, icon: string) =>
        `\n  <ChoiceCard value="${value}" title="${title}"${v.descriptions ? ` description="${description}"` : ""}${v.asides ? ` aside="${aside}"` : ""}${v.icons ? ` icon={<${icon} />}` : ""}${v.disabledCard && value === "enterprise" ? " disabled" : ""} />`;
      const rest = ensure(drop(attrs, "descriptions", "asides", "icons", "disabledCard"), str("columns", v.columns)).replace(/columns="(\d)"/, "columns={$1}");
      const open = `${rest} defaultValue=${v.type === "checkbox" ? '{["pro", "team"]}' : '"pro"'} aria-label="Plan"`.trim();
      return `<${join("ChoiceCardGroup", open)}>${card("starter", "Starter", "One shop, 50 products.", "€0", "Sparkles")}${card("pro", "Pro", "Unlimited products, your domain.", "€12 / mo", "Rocket")}${card("team", "Team", "Five staff accounts and roles.", "€39 / mo", "Briefcase")}${card("enterprise", "Enterprise", "SSO, audit log, invoicing.", "Talk to us", "Building2")}\n</ChoiceCardGroup>`;
    },
  },
  "color-picker": {
    render: (p) => <ColorPicker {...pick(p, "swatches")} defaultValue="#b71971" swatches={p.swatches ? swatches : undefined} />,
    extra: [{ name: "swatches", kind: "boolean", default: true, description: "A row of brand swatches." }],
    override: { label: { default: "Brand colour" } },
    stageClassName: field,
    code: (attrs, v) => tag("ColorPicker", ensure(drop(attrs, "swatches"), str("label", v.label)), `defaultValue="#b71971"${v.swatches ? " swatches={brandSwatches}" : ""}`),
  },
  combobox: {
    render: (p) => {
      const props = {
        ...p,
        "aria-label": "Model",
        options: models,
        defaultValue: p.multiple === true ? ["atlas-mini", "llama-70b"] : "atlas-mini",
        open: p.open === true ? true : undefined,
        placeholder: text(p.placeholder) || undefined,
        searchPlaceholder: text(p.searchPlaceholder) || undefined,
      } as unknown as ComponentProps<typeof Combobox>;
      return <Combobox {...props} />;
    },
    extra: [
      { name: "placeholder", kind: "text", default: "Choose a model" },
      { name: "searchPlaceholder", kind: "text", default: "Search models" },
      { name: "disabled", kind: "boolean", default: false },
      { name: "open", kind: "boolean", default: false, description: "Keep the list open." },
    ],
    skip: ["name", "contentClassName"],
    stageClassName: field,
    code: (attrs, v) => tag("Combobox", ensure(attrs, str("placeholder", v.placeholder), str("searchPlaceholder", v.searchPlaceholder)), `options={models} defaultValue=${v.multiple ? '{["atlas-mini", "llama-70b"]}' : '"atlas-mini"'}`),
  },
  "currency-input": {
    render: (p) => (
      <CurrencyInput
        aria-label="Monthly budget"
        {...pick(p, "currencies")}
        currency={text(p.currency) || undefined}
        currencies={p.currencies ? ["USD", "EUR", "GBP", "JPY"] : undefined}
      />
    ),
    extra: [
      { name: "defaultValue", kind: "number", default: "500" },
      { name: "currencies", kind: "boolean", default: false, description: "A currency picker: USD, EUR, GBP, JPY." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    skip: ["locale", "name"],
    override: { currency: { default: "USD" } },
    stageClassName: field,
    code: (attrs, v) => tag("CurrencyInput", ensure(drop(attrs, "currencies"), numAttr("defaultValue", v.defaultValue), str("currency", v.currency)), v.currencies ? 'currencies={["USD", "EUR", "GBP", "JPY"]}' : ""),
  },
  "date-field": {
    render: (p) => <DateField aria-label="Contract start" defaultValue={day(3, 1, 9, 30)} {...p} />,
    extra: [
      { name: "disabled", kind: "boolean", default: false },
      { name: "readOnly", kind: "boolean", default: false },
    ],
    skip: ["locale", "name", "trailing"],
    stageClassName: field,
    code: (attrs) => tag("DateField", attrs, "defaultValue={new Date(2026, 2, 1, 9, 30)}"),
  },
  "date-picker": {
    render: (p) => (
      <DatePicker
        aria-label="Report date"
        {...pick(p, "picked", "presets", "open")}
        placeholder={text(p.placeholder) || undefined}
        open={p.open === true ? true : undefined}
        defaultValue={p.picked ? day(3, 12) : null}
        presets={
          p.presets
            ? [
                { label: "Tomorrow", value: day(3, 13) },
                { label: "In 3 days", value: day(3, 15) },
                { label: "Next week", value: day(3, 19) },
              ]
            : undefined
        }
      />
    ),
    extra: [
      { name: "picked", kind: "boolean", default: true, description: "defaultValue: 12 March 2026." },
      { name: "presets", kind: "boolean", default: false, description: "Quick picks next to the calendar." },
      { name: "disabled", kind: "boolean", default: false },
      { name: "open", kind: "boolean", default: false, description: "Keep the calendar open." },
    ],
    nodes: { icon: <CalendarCheck {...lucide} />, footer: "Runs at 09:00 UTC" },
    nodeCode: { icon: "<CalendarCheck />", footer: '"Runs at 09:00 UTC"' },
    skip: ["locale", "name"],
    stageClassName: field,
    code: (attrs, v) =>
      tag("DatePicker", drop(attrs, "picked", "presets"), [v.picked ? "defaultValue={new Date(2026, 2, 12)}" : "", v.presets ? "presets={presets}" : ""].filter(Boolean).join(" ")),
  },
  "date-range-picker": {
    render: (p) => (
      <DateRangePicker
        aria-label="Usage period"
        {...pick(p, "picked", "presets", "open")}
        open={p.open === true ? true : undefined}
        defaultValue={p.picked ? { from: day(3, 6), to: day(3, 12) } : undefined}
        presets={p.presets ? [dateRangePresets.lastDays(7), dateRangePresets.lastDays(30), dateRangePresets.thisMonth()] : undefined}
      />
    ),
    extra: [
      { name: "picked", kind: "boolean", default: true, description: "defaultValue: 6–12 March 2026." },
      { name: "presets", kind: "boolean", default: false, description: "Last 7 days, last 30 days, this month." },
      { name: "disabled", kind: "boolean", default: false },
      { name: "open", kind: "boolean", default: false, description: "Keep the calendars open." },
    ],
    nodes: { icon: <CalendarDays {...lucide} /> },
    nodeCode: { icon: "<CalendarDays />" },
    skip: ["locale", "name"],
    stageClassName: "w-[min(26rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      tag(
        "DateRangePicker",
        drop(attrs, "picked", "presets"),
        [
          v.picked ? "defaultValue={{ from: new Date(2026, 2, 6), to: new Date(2026, 2, 12) }}" : "",
          v.presets ? "presets={[dateRangePresets.lastDays(7), dateRangePresets.lastDays(30), dateRangePresets.thisMonth()]}" : "",
        ]
          .filter(Boolean)
          .join(" "),
      ),
  },
  "date-time-picker": {
    render: (p) => <DateTimePicker aria-label="Publish at" defaultValue={new Date(Date.UTC(2026, 2, 12, 10))} {...p} timeZone={text(p.timeZone) || undefined} />,
    extra: [{ name: "disabled", kind: "boolean", default: false }],
    nodes: { icon: <Clock {...lucide} /> },
    nodeCode: { icon: "<Clock />" },
    skip: ["name"],
    override: { timeZone: { default: "Europe/Madrid" } },
    stageClassName: field,
    code: (attrs, v) => tag("DateTimePicker", ensure(attrs, str("timeZone", v.timeZone)), "defaultValue={new Date(Date.UTC(2026, 2, 12, 10))}"),
  },
  "drag-handle": {
    render: (p) => <DragHandle {...p} />,
    skip: ["asChild"],
  },
  dropzone: {
    render: (p) => <Dropzone {...p} title={text(p.title) || undefined} hint={text(p.hint) || undefined} accept={text(p.accept) || undefined} />,
    extra: [
      { name: "title", kind: "text", default: "", description: "Main line. Empty keeps the default." },
      { name: "hint", kind: "text", default: "", description: "Second line. Empty: the accepted types." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    nodes: { icon: <CloudUpload {...lucide} /> },
    nodeCode: { icon: "<CloudUpload />" },
    skip: ["children", "name"],
    override: { accept: { default: ".pdf,.csv,image/*" }, maxFiles: { default: "5" } },
    stageClassName: "w-[min(32rem,calc(100vw-6rem))]",
    code: (attrs, v) => tag("Dropzone", ensure(attrs, str("accept", v.accept), numAttr("maxFiles", v.maxFiles)), "onFilesAccepted={upload}"),
  },
  "emoji-picker": {
    render: (p) => <EmojiPicker className="rounded-2xl border border-border bg-popover" {...p} noHistory />,
    extra: [
      { name: "search", kind: "boolean", default: true, description: "The search field." },
      { name: "preview", kind: "boolean", default: true, description: "The preview bar under the grid." },
      { name: "skinTones", kind: "boolean", default: true, description: "The skin tone picker." },
    ],
    skip: ["categoryIcons", "maxVersion"],
    override: { columns: { default: "8" } },
    code: (attrs) => tag("EmojiPicker", attrs, "onSelect={insert}"),
  },
  "emoji-shortcode-autocomplete": {
    render: (p) => (
      <EmojiShortcodeAutocomplete {...pick(p, "placeholder")}>
        <Textarea aria-label="Comment" placeholder={text(p.placeholder)} />
      </EmojiShortcodeAutocomplete>
    ),
    extra: [{ name: "placeholder", kind: "text", default: "Write a comment. Try :tada", description: "The Textarea's placeholder." }],
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${join("EmojiShortcodeAutocomplete", drop(attrs, "placeholder"))}>\n  <Textarea placeholder=${JSON.stringify(text(v.placeholder))} />\n</EmojiShortcodeAutocomplete>`,
  },
  field: {
    render: (p) => (
      <Field invalid={p.invalid === true}>
        <FieldLabel>{text(p.label)}</FieldLabel>
        <Input placeholder="owner/name" disabled={p.disabled === true} />
        {text(p.description) ? <FieldDescription>{text(p.description)}</FieldDescription> : null}
        <FieldError>{text(p.error)}</FieldError>
      </Field>
    ),
    extra: [
      { name: "label", kind: "text", default: "Repository", description: "FieldLabel." },
      { name: "description", kind: "text", default: "The agent gets read access only.", description: "FieldDescription. Empty leaves it out." },
      { name: "error", kind: "text", default: "That repository doesn't exist or is private.", description: "FieldError: shown when invalid." },
      { name: "disabled", kind: "boolean", default: false, description: "On the Input." },
    ],
    stageClassName: field,
    code: (attrs, v) =>
      `<${join("Field", drop(attrs, "label", "description", "error", "disabled"))}>\n  <FieldLabel>${text(v.label)}</FieldLabel>\n  <Input placeholder="owner/name"${v.disabled ? " disabled" : ""} />${text(v.description) ? `\n  <FieldDescription>${text(v.description)}</FieldDescription>` : ""}\n  <FieldError>${text(v.error)}</FieldError>\n</Field>`,
  },
  "file-drop-overlay": {
    render: (p) => <FileDropStage {...p} />,
    extra: [
      { name: "title", kind: "text", default: "Drop to attach", description: "Main line." },
      { name: "hint", kind: "text", default: "", description: "Second line. Empty: the accepted types." },
      { name: "accept", kind: "text", default: "image/*,.pdf" },
      { name: "disabled", kind: "boolean", default: false },
    ],
    nodes: { icon: <CloudUpload {...lucide} /> },
    nodeCode: { icon: "<CloudUpload />" },
    stageClassName: "w-[min(32rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<div ref={region} className="relative">\n  ${tag("FileDropOverlay", ensure(attrs, str("accept", v.accept)), "target={region} onFilesAccepted={attach}")}\n  …\n</div>`,
  },
  "file-input": {
    render: (p) => <FileInput aria-label="Invoice" {...p} accept={text(p.accept) || undefined} />,
    extra: [
      { name: "placeholder", kind: "text", default: "No file chosen" },
      { name: "buttonLabel", kind: "text", default: "Choose file" },
      { name: "accept", kind: "text", default: ".pdf" },
      { name: "multiple", kind: "boolean", default: false },
      { name: "disabled", kind: "boolean", default: false },
    ],
    nodes: { buttonIcon: <Paperclip {...lucide} /> },
    nodeCode: { buttonIcon: "<Paperclip />" },
    skip: ["name"],
    stageClassName: field,
    code: (attrs, v) => tag("FileInput", ensure(attrs, str("accept", v.accept))),
  },
  "file-upload": {
    render: (p) => (
      <FileUpload {...pick(p, "hint", "files", "status")} accept={text(p.accept) || undefined}>
        <FileUploadDropzone hint={text(p.hint) || undefined} />
        {clamp(p.files, 0, 0, uploads.length) > 0 ? (
          <FileUploadList>
            {uploads.slice(0, clamp(p.files, 0, 0, uploads.length)).map((f, i) => {
              const status = (i === 0 ? text(p.status) || "uploading" : i === 1 ? "error" : "queued") as FileUploadStatus;
              return (
                <FileUploadItem
                  key={f.name}
                  name={f.name}
                  size={f.size}
                  loaded={status === "done" ? f.size : status === "queued" ? 0 : f.loaded}
                  status={status}
                  error={status === "error" ? "Connection dropped. Retry resumes from there." : undefined}
                  icon={<FileText {...lucide} />}
                  onRemove={() => {}}
                  onRetry={() => {}}
                />
              );
            })}
          </FileUploadList>
        ) : null}
      </FileUpload>
    ),
    extra: [
      { name: "hint", kind: "text", default: "PDF, Markdown, CSV · up to 50 MB", description: "FileUploadDropzone hint." },
      { name: "files", kind: "number", default: "2", description: "FileUploadItems in the list (0–3)." },
      { name: "status", kind: "select", options: ["queued", "uploading", "done", "error"], default: "uploading", description: "The first item's status." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    override: { accept: { default: ".pdf,.md,.csv" } },
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${join("FileUpload", ensure(drop(attrs, "hint", "files", "status"), str("accept", v.accept)))} onFilesAdded={upload}>\n  <FileUploadDropzone${text(v.hint) ? ` hint=${JSON.stringify(text(v.hint))}` : ""} />${Number(v.files) > 0 ? `\n  <FileUploadList>\n    <FileUploadItem name="q3-board-report.pdf" size={4_800_000} loaded={1_900_000} status="${text(v.status) || "uploading"}" onRemove={cancel} />\n  </FileUploadList>` : ""}\n</FileUpload>`,
  },
  form: {
    render: (p) => (
      <Form aria-label="New agent" {...pick(p, "errors")} onSubmit={(e) => e.preventDefault()}>
        {p.errors ? <FormErrorSummary errors={[{ target: "pg-agent-name", message: "Name the agent so you can find it in the run log." }]} /> : null}
        <FormSection legend="New agent" description="Nothing runs until you start it.">
          <Field invalid={p.errors === true}>
            <FieldLabel>Name</FieldLabel>
            <Input name="pg-agent-name" placeholder="Release notes writer" />
            <FieldError>Name the agent so you can find it in the run log.</FieldError>
          </Field>
          <Field>
            <FieldLabel>Instructions</FieldLabel>
            <Textarea name="pg-agent-instructions" placeholder="Summarise merged pull requests every Friday." />
          </Field>
        </FormSection>
        <FormActions>
          <Button type="button" variant="ghost">
            Cancel
          </Button>
          <Button type="submit">Create agent</Button>
        </FormActions>
      </Form>
    ),
    extra: [{ name: "errors", kind: "boolean", default: false, description: "A FormErrorSummary and an invalid field." }],
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${join("Form", drop(attrs, "errors"))} onSubmit={submit}>${v.errors ? '\n  <FormErrorSummary errors={[{ target: "name", message: "Name the agent so you can find it in the run log." }]} />' : ""}\n  <FormSection legend="New agent" description="Nothing runs until you start it.">\n    <Field${v.errors ? " invalid" : ""}>\n      <FieldLabel>Name</FieldLabel>\n      <Input name="name" />\n      <FieldError>Name the agent so you can find it in the run log.</FieldError>\n    </Field>\n    …\n  </FormSection>\n  <FormActions>\n    <Button type="button" variant="ghost">Cancel</Button>\n    <Button type="submit">Create agent</Button>\n  </FormActions>\n</Form>`,
  },
  "image-upload": {
    render: (p) => <ImageUploadStage {...p} />,
    extra: [
      { name: "images", kind: "number", default: "3", description: "Images already uploaded (0–5)." },
      { name: "ratio", kind: "number", default: "1", description: "Tile aspect ratio (width / height)." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    override: { accept: { default: "image/*" } },
    stageClassName: "w-[min(40rem,calc(100vw-6rem))]",
    code: (attrs) => tag("ImageUpload", drop(attrs, "images"), "value={photos} onChange={setPhotos}"),
  },
  "inline-edit": {
    render: (p) => <InlineEdit {...p} value={text(p.value)} label={text(p.label) || "Project name"} onSave={() => {}} />,
    override: { value: { default: "Spring catalogue" }, label: { default: "Project name" } },
    stageClassName: field,
    code: (attrs, v) => tag("InlineEdit", ensure(attrs, str("label", v.label), str("value", v.value)), "onSave={rename}"),
  },
  "input-group": {
    render: (p) => (
      <InputGroup {...pick(p, "prefix", "button", "placeholder")}>
        {p.prefix ? (
          <InputGroupAddon>
            <Webhook {...lucide} />
            <InputGroupText>https://</InputGroupText>
          </InputGroupAddon>
        ) : null}
        <InputGroupInput placeholder={text(p.placeholder)} />
        {p.button ? (
          <InputGroupAddon align="inline-end">
            <InputGroupButton variant="outline">Send test</InputGroupButton>
          </InputGroupAddon>
        ) : null}
      </InputGroup>
    ),
    extra: [
      { name: "placeholder", kind: "text", default: "hooks.example.com/agent", description: "InputGroupInput placeholder." },
      { name: "prefix", kind: "boolean", default: true, description: "An InputGroupAddon with an icon and text." },
      { name: "button", kind: "boolean", default: true, description: 'An InputGroupAddon align="inline-end" with a button.' },
    ],
    skip: ["align", "variant"],
    stageClassName: field,
    code: (attrs, v) =>
      `<${join("InputGroup", drop(attrs, "placeholder", "prefix", "button"))}>${v.prefix ? "\n  <InputGroupAddon>\n    <Webhook />\n    <InputGroupText>https://</InputGroupText>\n  </InputGroupAddon>" : ""}\n  <InputGroupInput placeholder=${JSON.stringify(text(v.placeholder))} />${v.button ? '\n  <InputGroupAddon align="inline-end">\n    <InputGroupButton variant="outline">Send test</InputGroupButton>\n  </InputGroupAddon>' : ""}\n</InputGroup>`,
  },
  "input-otp": {
    render: (p) => {
      const length = clamp(p.maxLength, 6, 2, 10);
      const half = p.separator ? Math.ceil(length / 2) : length;
      const slots = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => <InputOTPSlot key={from + i} index={from + i} />);
      return (
        <InputOTP aria-label="Pairing code" maxLength={length} disabled={p.disabled === true} aria-invalid={p.invalid === true || undefined}>
          <InputOTPGroup>{slots(0, half)}</InputOTPGroup>
          {half < length ? (
            <>
              <InputOTPSeparator />
              <InputOTPGroup>{slots(half, length)}</InputOTPGroup>
            </>
          ) : null}
        </InputOTP>
      );
    },
    extra: [
      { name: "separator", kind: "boolean", default: true, description: "Two InputOTPGroups with an InputOTPSeparator." },
      { name: "invalid", kind: "boolean", default: false, description: "aria-invalid." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    skip: ["pattern"],
    override: { maxLength: { default: "6", description: "Slots (2–10 here)." } },
    code: (attrs, v) => {
      const length = clamp(Number(v.maxLength), 6, 2, 10);
      const half = v.separator ? Math.ceil(length / 2) : length;
      const slots = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => `\n    <InputOTPSlot index={${from + i}} />`).join("");
      const rest = drop(attrs, "separator", "invalid", "maxLength");
      return `<${join("InputOTP", `maxLength={${length}}${rest ? ` ${rest}` : ""}${v.invalid ? " aria-invalid" : ""}`)}>\n  <InputOTPGroup>${slots(0, half)}\n  </InputOTPGroup>${half < length ? `\n  <InputOTPSeparator />\n  <InputOTPGroup>${slots(half, length)}\n  </InputOTPGroup>` : ""}\n</InputOTP>`;
    },
  },
  "month-picker": {
    render: (p) => (
      <MonthPicker aria-label="Billing month" {...pick(p, "picked")} placeholder={text(p.placeholder) || undefined} defaultValue={p.picked ? { year: 2026, month: 3 } : null} />
    ),
    extra: [
      { name: "picked", kind: "boolean", default: true, description: "defaultValue: March 2026." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    nodes: { icon: <CalendarDays {...lucide} /> },
    nodeCode: { icon: "<CalendarDays />" },
    skip: ["locale", "name"],
    stageClassName: field,
    code: (attrs, v) => tag("MonthPicker", drop(attrs, "picked"), v.picked ? "defaultValue={{ year: 2026, month: 3 }}" : ""),
  },
  "password-requirements": {
    render: (p) => (
      <PasswordRequirements
        {...pick(p, "breached")}
        password={text(p.password)}
        breached={p.breached === "true" ? true : p.breached === "false" ? false : p.breached === "checking" ? "checking" : undefined}
      />
    ),
    extra: [
      {
        name: "breached",
        kind: "select",
        options: ["true", "false", "checking"],
        default: "",
        description: "Result of a breached-password check. Unset leaves the row out.",
      },
    ],
    skip: ["announceChanges"],
    override: { password: { default: "Kairos2026" } },
    stageClassName: field,
    code: (attrs, v) =>
      tag(
        "PasswordRequirements",
        ensure(drop(attrs, "breached"), `password=${JSON.stringify(text(v.password))}`),
        v.breached === "checking" ? 'breached="checking"' : v.breached === "true" ? "breached" : v.breached === "false" ? "breached={false}" : "",
      ),
  },
  "percent-input": {
    render: (p) => {
      const percent = num(p.percent, 15);
      return <PercentInput aria-label="Discount" {...pick(p, "percent")} defaultValue={p.valueMode === "percent" ? percent : percent / 100} />;
    },
    extra: [
      { name: "percent", kind: "number", default: "15", description: "defaultValue, in percent (passed as a ratio in ratio mode)." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    skip: ["locale"],
    stageClassName: field,
    code: (attrs, v) => {
      const percent = Number(v.percent) || 0;
      return tag("PercentInput", drop(attrs, "percent"), `defaultValue={${v.valueMode === "percent" ? percent : percent / 100}}`);
    },
  },
  "radio-group": {
    render: (p) => (
      <RadioGroup aria-label="Command permission" {...p}>
        {[
          ["ask", "Ask every time"],
          ["session", "Allow for this session"],
          ["always", "Always allow"],
        ].map(([value, label]) => (
          <div key={value} className="flex items-center gap-2">
            <RadioGroupItem value={value!} id={`pg-radio-${value}`} />
            <Label htmlFor={`pg-radio-${value}`}>{label}</Label>
          </div>
        ))}
      </RadioGroup>
    ),
    extra: [{ name: "disabled", kind: "boolean", default: false }],
    skip: ["value"],
    override: { defaultValue: { kind: "select", options: ["ask", "session", "always"], default: "ask" } },
    code: (attrs, v) =>
      `<${join("RadioGroup", ensure(attrs, str("defaultValue", v.defaultValue)))} aria-label="Command permission">\n  <div className="flex items-center gap-2">\n    <RadioGroupItem value="ask" id="ask" />\n    <Label htmlFor="ask">Ask every time</Label>\n  </div>\n  …\n</RadioGroup>`,
  },
  "range-slider": {
    render: (p) => (
      <RangeSlider
        aria-label="Latency"
        {...pick(p, "low", "high")}
        defaultValue={[num(p.low, 200), num(p.high, 900)]}
        min={0}
        max={1600}
        step={10}
        formatOptions={{ style: "unit", unit: "millisecond", unitDisplay: "short" }}
      />
    ),
    extra: [
      { name: "low", kind: "number", default: "200", description: "defaultValue[0], 0–1600 ms." },
      { name: "high", kind: "number", default: "900", description: "defaultValue[1]." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    skip: ["locale"],
    override: { minDistance: { default: "50" } },
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      tag(
        "RangeSlider",
        ensure(drop(attrs, "low", "high"), numAttr("minDistance", v.minDistance)),
        `defaultValue={[${Number(v.low) || 0}, ${Number(v.high) || 0}]} min={0} max={1600} step={10} formatOptions={{ style: "unit", unit: "millisecond" }}`,
      ),
  },
  "repeater-field": {
    render: (p) => {
      const guests = [
        { name: "Lena Ortiz", email: "lena@northwind.example" },
        { name: "Kofi Mensah", email: "kofi@northwind.example" },
        { name: "Aiko Sato", email: "aiko@northwind.example" },
        { name: "Marta Ruiz", email: "marta@northwind.example" },
      ];
      return (
        <RepeaterField<{ name: string; email: string }>
          {...pick(p, "rows", "legend", "description", "addLabel")}
          name="guests"
          legend={text(p.legend) || undefined}
          description={text(p.description) || undefined}
          addLabel={text(p.addLabel) || undefined}
          defaultValue={guests.slice(0, clamp(p.rows, 2, 0, guests.length))}
          createRow={() => ({ name: "", email: "" })}
          itemLabel={(_, i) => `Guest ${i + 1}`}
          renderRow={({ row, name, fieldId }) => (
            <>
              <Field>
                <FieldLabel htmlFor={fieldId("name")}>Name</FieldLabel>
                <Input id={fieldId("name")} name={name("name")} defaultValue={row.name} />
              </Field>
              <Field>
                <FieldLabel htmlFor={fieldId("email")}>Email</FieldLabel>
                <Input id={fieldId("email")} name={name("email")} type="email" defaultValue={row.email} />
              </Field>
            </>
          )}
        />
      );
    },
    extra: [
      { name: "legend", kind: "text", default: "Guests" },
      { name: "description", kind: "text", default: "Up to six people. Rows left blank are not sent." },
      { name: "addLabel", kind: "text", default: "Add guest" },
      { name: "rows", kind: "number", default: "2", description: "Rows in defaultValue (0–4)." },
    ],
    skip: ["name"],
    override: { max: { default: "6" } },
    stageClassName: "w-[min(40rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${join("RepeaterField", `name="guests" ${ensure(drop(attrs, "rows"), str("legend", v.legend), str("description", v.description), str("addLabel", v.addLabel), numAttr("max", v.max))}`.trim())}\n  defaultValue={guests}\n  createRow={() => ({ name: "", email: "" })}\n  itemLabel={(_, i) => \`Guest \${i + 1}\`}\n  renderRow={({ row, name, fieldId }) => (\n    <>\n      <Field><FieldLabel htmlFor={fieldId("name")}>Name</FieldLabel><Input id={fieldId("name")} name={name("name")} defaultValue={row.name} /></Field>\n      <Field><FieldLabel htmlFor={fieldId("email")}>Email</FieldLabel><Input id={fieldId("email")} name={name("email")} type="email" defaultValue={row.email} /></Field>\n    </>\n  )}\n/>`,
  },
  "role-select": {
    render: (p) => (
      <RoleSelect aria-label="Role" roles={roles} {...pick(p, "picked")} defaultValue={p.picked ? "editor" : undefined} placeholder={text(p.placeholder) || undefined} />
    ),
    extra: [
      { name: "picked", kind: "boolean", default: true, description: 'defaultValue="editor".' },
      { name: "disabled", kind: "boolean", default: false },
    ],
    stageClassName: field,
    code: (attrs, v) => tag("RoleSelect", drop(attrs, "picked"), `roles={roles}${v.picked ? ' defaultValue="editor"' : ""}`),
  },
  "save-bar": {
    render: (p) => (
      <div className="h-[22rem] overflow-y-auto rounded-2xl border border-border bg-card">
        <div className="grid gap-5 p-5 pb-28">
          <h3 className="font-display text-heading-4">Store details</h3>
          <Field>
            <FieldLabel>Store name</FieldLabel>
            <Input defaultValue="Paper & Pine" />
          </Field>
          <Field>
            <FieldLabel>Contact email</FieldLabel>
            <Input type="email" defaultValue="hello@paperandpine.shop" />
          </Field>
          <label className="flex items-center justify-between gap-4 text-body-sm">
            Show product reviews
            <Switch defaultChecked />
          </label>
        </div>
        <SaveBar
          {...pick(p, "message")}
          open={p.open === true}
          message={text(p.message) || undefined}
          saveLabel={text(p.saveLabel) || undefined}
          discardLabel={text(p.discardLabel) || undefined}
          onSave={() => {}}
          onDiscard={() => {}}
        />
      </div>
    ),
    extra: [
      { name: "message", kind: "text", default: "Unsaved changes" },
      { name: "saveLabel", kind: "text", default: "Save" },
      { name: "discardLabel", kind: "text", default: "Discard" },
    ],
    nodes: { error: "Couldn't save. Check your connection and try again." },
    nodeCode: { error: '"Couldn\'t save. Check your connection and try again."' },
    skip: ["form"],
    override: { open: { default: true }, position: { default: "sticky" }, guard: { default: "none" } },
    stageClassName: "w-[min(32rem,calc(100vw-6rem))]",
    code: (attrs, v) => tag("SaveBar", ensure(attrs, v.open ? "open" : "open={false}", str("position", v.position), str("guard", v.guard)), "onSave={save} onDiscard={reset}"),
  },
  "secret-field": {
    render: (p) => (
      <SecretField
        {...pick(p, "regenerate")}
        value={text(p.value) || "kai_live_demo0000example9f3a"}
        label={text(p.label) || "Secret key"}
        prefix={text(p.prefix) || undefined}
        onRegenerate={p.regenerate ? () => {} : undefined}
      />
    ),
    extra: [
      { name: "prefix", kind: "text", default: "kai_live_", description: "Shown in clear before the mask." },
      { name: "defaultRevealed", kind: "boolean", default: false },
      { name: "once", kind: "boolean", default: false, description: "Shown once: a notice to copy it now." },
      { name: "regenerate", kind: "boolean", default: false, description: "Pass onRegenerate: shows the roll button." },
    ],
    nodes: { description: "Use it on your server only. Never ship it to a browser." },
    nodeCode: { description: '"Use it on your server only. Never ship it to a browser."' },
    override: { value: { default: "kai_live_demo0000example9f3a" }, label: { default: "Secret key" } },
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (attrs, v) => tag("SecretField", ensure(drop(attrs, "regenerate"), str("label", v.label), str("value", v.value), str("prefix", v.prefix)), v.regenerate ? "onRegenerate={roll}" : ""),
  },
  select: {
    render: (p) => (
      <Select defaultValue={p.picked ? "sonnet" : undefined} disabled={p.disabled === true}>
        <SelectTrigger aria-label="Model" className="w-full">
          <SelectValue placeholder={text(p.placeholder)} />
        </SelectTrigger>
        <SelectContent position={p.position as "popper" | "item-aligned" | undefined}>
          <SelectItem value="haiku">Haiku</SelectItem>
          <SelectItem value="sonnet">Sonnet</SelectItem>
          <SelectItem value="opus">Opus</SelectItem>
        </SelectContent>
      </Select>
    ),
    extra: [
      { name: "placeholder", kind: "text", default: "Choose a model", description: "SelectValue placeholder." },
      { name: "picked", kind: "boolean", default: true, description: 'defaultValue="sonnet".' },
      { name: "disabled", kind: "boolean", default: false },
    ],
    stageClassName: field,
    code: (attrs, v) =>
      `<Select${v.picked ? ' defaultValue="sonnet"' : ""}${v.disabled ? " disabled" : ""}>\n  <SelectTrigger><SelectValue placeholder=${JSON.stringify(text(v.placeholder))} /></SelectTrigger>\n  <${join("SelectContent", drop(attrs, "placeholder", "picked", "disabled"))}>\n    <SelectItem value="haiku">Haiku</SelectItem>\n    <SelectItem value="sonnet">Sonnet</SelectItem>\n    <SelectItem value="opus">Opus</SelectItem>\n  </SelectContent>\n</Select>`,
  },
  "sortable-grid": {
    render: (p) => <GridStage {...p} minItemWidth={text(p.minItemWidth) || undefined} />,
    extra: [
      { name: "count", kind: "number", default: "6", description: "Tiles (1–8)." },
      { name: "ratio", kind: "number", default: "0.8", description: "SortableGridItem ratio (width / height). 0 for none." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    override: { minItemWidth: { default: "7rem" } },
    stageClassName: "w-[min(36rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${join("SortableGrid", ensure(drop(attrs, "count", "ratio"), str("minItemWidth", v.minItemWidth)))} items={photos} onReorder={setPhotos} aria-label="Lookbook">\n  {photos.map((p) => (\n    <SortableGridItem key={p.id} id={p.id} label={p.alt}${Number(v.ratio) > 0 ? ` ratio={${Number(v.ratio)}}` : " ratio={null}"}>\n      <SortableGridHandle><img src={p.src} alt="" className="size-full object-cover" /></SortableGridHandle>\n    </SortableGridItem>\n  ))}\n</SortableGrid>`,
  },
  "sortable-list": {
    render: (p) => <ReorderStage {...p} />,
    extra: [
      { name: "count", kind: "number", default: "4", description: "Items (1–5)." },
      { name: "descriptions", kind: "boolean", default: true, description: "ReorderItemDescription." },
      { name: "moveButtons", kind: "boolean", default: true, description: "ReorderItemMoveButtons in ReorderItemActions." },
      { name: "handle", kind: "boolean", default: true, description: "ReorderItem handle." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    stageClassName: "w-[min(34rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${join("ReorderList", drop(attrs, "count", "descriptions", "moveButtons", "handle"))} items={steps} onReorder={setSteps} aria-label="Plan">\n  {steps.map((s) => (\n    <ReorderItem key={s.id} id={s.id} label={s.title}${v.handle === false ? " handle={false}" : ""}>\n      <ReorderItemContent>\n        <ReorderItemTitle>{s.title}</ReorderItemTitle>${v.descriptions ? "\n        <ReorderItemDescription>{s.detail}</ReorderItemDescription>" : ""}\n      </ReorderItemContent>${v.moveButtons ? "\n      <ReorderItemActions><ReorderItemMoveButtons /></ReorderItemActions>" : ""}\n    </ReorderItem>\n  ))}\n</ReorderList>`,
  },
  "sortable-tree": {
    render: (p) => <TreeStage {...p} />,
    extra: [
      { name: "icons", kind: "boolean", default: true, description: "renderItem with an icon on top-level pages." },
      { name: "collapsed", kind: "boolean", default: false, description: 'defaultCollapsed={["about"]}.' },
    ],
    override: { maxDepth: { default: "2" } },
    stageClassName: "w-[min(26rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      tag(
        "SortableTree",
        ensure(drop(attrs, "icons", "collapsed"), numAttr("maxDepth", v.maxDepth)),
        `aria-label="Main navigation" items={menu} onChange={setMenu}${v.collapsed ? ' defaultCollapsed={["about"]}' : ""}${v.icons ? " renderItem={withIcon}" : ""}`,
      ),
  },
  sortable: {
    render: (p) => <SortableStage {...p} />,
    extra: [
      { name: "count", kind: "number", default: "4", description: "Items (2–6)." },
      { name: "dragFrom", kind: "select", options: ["handle", "item"], default: "handle", description: "SortableItem dragFrom." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    skip: ["instructions"],
    override: { columns: { default: "3" } },
    stageClassName: "w-[min(34rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${join("SortableList", ensure(drop(attrs, "count", "dragFrom"), v.strategy === "grid" ? numAttr("columns", v.columns) : ""))} items={tabs} onReorder={setTabs} aria-label="Tab order">\n  {tabs.map((tab) => (\n    <SortableItem key={tab} id={tab} label={tab}${v.dragFrom === "item" ? ' dragFrom="item"' : ""}>\n      <SortableHandle />\n      {tab}\n    </SortableItem>\n  ))}\n</SortableList>`,
  },
  "tag-input": {
    render: (p) => <TagInput aria-label="Allowed domains" defaultValue={["docs.kairos.dev", "api.github.com"]} {...p} />,
    extra: [
      { name: "placeholder", kind: "text", default: "Add a domain" },
      { name: "disabled", kind: "boolean", default: false },
    ],
    nodes: { tagIcon: <Globe {...lucide} /> },
    nodeCode: { tagIcon: "<Globe />" },
    skip: ["name"],
    stageClassName: field,
    code: (attrs, v) => tag("TagInput", ensure(attrs, str("placeholder", v.placeholder)), 'defaultValue={["docs.kairos.dev", "api.github.com"]}'),
  },
  textarea: {
    render: (p) => <Textarea aria-label="Feedback" {...p} />,
    extra: [
      { name: "placeholder", kind: "text", default: "What should change?" },
      { name: "defaultValue", kind: "text", default: "" },
      { name: "rows", kind: "number", default: "" },
      { name: "disabled", kind: "boolean", default: false },
      { name: "aria-invalid", kind: "boolean", default: false, description: "Error state." },
    ],
    stageClassName: field,
    code: (attrs, v) => tag("Textarea", ensure(attrs, str("placeholder", v.placeholder))),
  },
  "time-picker": {
    render: (p) => <TimePicker aria-label="Daily summary at" defaultValue={{ hour: 9, minute: 0 }} {...p} />,
    extra: [{ name: "disabled", kind: "boolean", default: false }],
    nodes: { icon: <Clock {...lucide} /> },
    nodeCode: { icon: "<Clock />" },
    skip: ["locale", "name"],
    override: { step: { default: "15" } },
    stageClassName: field,
    code: (attrs, v) => tag("TimePicker", ensure(attrs, numAttr("step", v.step)), "defaultValue={{ hour: 9, minute: 0 }}"),
  },
  "time-range-picker": {
    render: (p) => <TimeRangePicker aria-label="Quiet hours" defaultValue={{ start: { hour: 22, minute: 0 }, end: { hour: 7, minute: 0 } }} {...p} />,
    extra: [{ name: "disabled", kind: "boolean", default: false }],
    skip: ["name"],
    stageClassName: "w-[min(26rem,calc(100vw-6rem))]",
    code: (attrs) => tag("TimeRangePicker", attrs, "defaultValue={{ start: { hour: 22, minute: 0 }, end: { hour: 7, minute: 0 } }}"),
  },
  "transfer-list": {
    render: (p) => <TransferStage {...p} />,
    extra: [
      { name: "sourceTitle", kind: "text", default: "Available columns" },
      { name: "targetTitle", kind: "text", default: "In the export" },
    ],
    stageClassName: "w-[min(48rem,calc(100vw-6rem))]",
    code: (attrs, v) => tag("TransferList", ensure(attrs, str("sourceTitle", v.sourceTitle), str("targetTitle", v.targetTitle)), "source={available} target={chosen} onChange={(s, t) => { setAvailable(s); setChosen(t); }}"),
  },
  "unit-input": {
    render: (p) => {
      const set = unitSets[text(p.units)] ?? unitSets.storage!;
      return <UnitInput aria-label="Limit" {...pick(p, "units")} units={set.units} defaultValue={set.value} unitLabel={text(p.unitLabel) || undefined} />;
    },
    extra: [
      { name: "units", kind: "select", options: ["storage", "duration", "weight"], default: "storage", description: "Sample units: MB/GB/TB, s/min/h, g/kg." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    skip: ["locale"],
    stageClassName: field,
    code: (attrs, v) => {
      const set = unitSets[text(v.units)] ?? unitSets.storage!;
      return tag("UnitInput", drop(attrs, "units"), `units={${JSON.stringify(set.units).replace(/,/g, ", ")}} defaultValue={{ amount: ${set.value.amount}, unit: "${set.value.unit}" }}`);
    },
  },
  "week-picker": {
    render: (p) => <WeekStage {...p} />,
    extra: [
      { name: "picked", kind: "boolean", default: true, description: "defaultValue: the week of 10 March 2026." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    nodes: { icon: <CalendarDays {...lucide} /> },
    nodeCode: { icon: "<CalendarDays />" },
    skip: ["locale", "name"],
    stageClassName: field,
    code: (attrs, v) => tag("WeekPicker", drop(attrs, "picked"), v.picked ? "defaultValue={getWeekOf(new Date(2026, 2, 10), weekStartsOn)}" : ""),
  },
  "year-picker": {
    render: (p) => (
      <YearPicker
        aria-label="Fiscal year"
        minValue={2015}
        maxValue={2030}
        {...pick(p, "picked")}
        placeholder={text(p.placeholder) || undefined}
        defaultValue={p.picked ? 2026 : null}
      />
    ),
    extra: [
      { name: "picked", kind: "boolean", default: true, description: "defaultValue={2026}." },
      { name: "disabled", kind: "boolean", default: false },
    ],
    nodes: { icon: <CalendarDays {...lucide} /> },
    nodeCode: { icon: "<CalendarDays />" },
    skip: ["locale", "name"],
    stageClassName: field,
    code: (attrs, v) => tag("YearPicker", drop(attrs, "picked"), `minValue={2015} maxValue={2030}${v.picked ? " defaultValue={2026}" : ""}`),
  },
};
