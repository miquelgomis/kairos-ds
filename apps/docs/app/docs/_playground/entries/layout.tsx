"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  AppShell,
  AppShellAside,
  AppShellFooter,
  AppShellHeader,
  AppShellMain,
  AppShellSidebar,
  AspectRatio,
  BackToTop,
  Badge,
  Blockquote,
  Box,
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Center,
  Cluster,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
  Container,
  DividerWithLabel,
  Flex,
  FlexItem,
  Grid,
  HStack,
  Heading,
  Highlight,
  HighlightText,
  InlineCode,
  Input,
  LanguageSwitcher,
  Link,
  Masonry,
  MasonryImage,
  MasonryItem,
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
  MobileNav,
  MobileNavBody,
  MobileNavContent,
  MobileNavFooter,
  MobileNavLink,
  MobileNavSection,
  MobileNavTrigger,
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  PageHeader,
  PageHeaderActions,
  PageHeaderBreadcrumb,
  PageHeaderContent,
  PageHeaderDescription,
  PageHeaderEyebrow,
  PageHeaderMeta,
  PageHeaderTabs,
  PageHeaderTitle,
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  Prose,
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
  ScrollArea,
  SearchAutocomplete,
  Section,
  Separator,
  ShowMore,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  SiteHeader,
  SiteHeaderActions,
  SiteHeaderBrand,
  SiteHeaderLink,
  SiteHeaderMenu,
  SiteHeaderMenuItem,
  SiteHeaderMobile,
  SiteHeaderNav,
  Spacer,
  SplitView,
  SplitViewBack,
  SplitViewDetail,
  SplitViewList,
  Stack,
  Stepper,
  StepperContent,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperSeparator,
  StepperText,
  StepperTitle,
  StepperTrigger,
  Sticky,
  StickySidebarLayout,
  StickySidebarLayoutAside,
  StickySidebarLayoutMain,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Text,
  Toolbar,
  ToolbarButton,
  ToolbarSeparator,
  ToolbarSpacer,
  ToolbarText,
  ToolbarToggleGroup,
  ToolbarToggleItem,
  TreeItem,
  TreeView,
  TypographyList,
  TypographyListItem,
  VisuallyHidden,
  AudioPlayer,
  Video,
  createLocalSuggestions,
  getPaginationRange,
  navigationMenuTriggerStyle,
  type SearchSuggestion,
  type Space,
} from "@kairos-ds/ui";
import {
  Activity,
  ArrowUpToLine,
  Bell,
  BookOpen,
  Bot,
  Braces,
  Check,
  ChevronRight,
  CircleStop,
  Copy,
  Download,
  File,
  FileDiff,
  FileText,
  FlaskConical,
  Folder,
  FolderOpen,
  Globe,
  Hand,
  History,
  House,
  Inbox,
  KeyRound,
  ListChecks,
  ListFilter,
  ListTree,
  MessageSquare,
  Package,
  PanelLeft,
  Pencil,
  Play,
  Plus,
  Rocket,
  ScrollText,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Slash,
  Truck,
  Undo2,
  Upload,
  User,
  Wrench,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { demoAudio, demoSubtitles, demoVideo, photo } from "../../_demos/media";
import { join, text, type Control, type PlaygroundEntry, type Props } from "../types";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

/** A select's value as a literal type, or undefined when left out. */
const lit = <T extends string>(v: unknown) => (typeof v === "string" && v ? (v as T) : undefined);
/** A number field's value, or the fallback. */
const num = (v: unknown, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
/** A whole number between min and max. */
const clamp = (v: unknown, fallback: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(num(v, fallback))));
/** A spacing select ("4", "2rem") as a Space value, or undefined when left out. */
const sp = (v: unknown): Space | undefined => (typeof v === "string" && v ? ((Number.isFinite(Number(v)) ? Number(v) : v) as Space) : undefined);
/** The attributes without the named playground-only ones (`name="…"`, `name={…}` or a bare `name`). */
const strip = (attrs: string, ...names: string[]) =>
  names
    .reduce((a, n) => a.replace(new RegExp(`(^|\\s)${n}(=("[^"]*"|\\{[^}]*\\}))?(?=\\s|$)`, "g"), ""), attrs)
    .trim();
/** Selects whose options are numbers print as numbers: `gap="4"` → `gap={4}`. */
const nums = (attrs: string, ...names: string[]) =>
  names.reduce((a, n) => a.replace(new RegExp(`(^|\\s)${n}="(-?\\d+(?:\\.\\d+)?)"`, "g"), `$1${n}={$2}`), attrs);
/** `Name a b` from parts, dropping the empty ones. */
const tag = (name: string, ...parts: string[]) => join(name, parts.filter(Boolean).join(" "));
/** Indents every line of a block of JSX. */
const indent = (s: string) =>
  s
    .split("\n")
    .map((l) => (l ? `  ${l}` : l))
    .join("\n");

const spaceSteps = ["0", "1", "2", "3", "4", "5", "6", "8", "10", "12", "16"] as const;
const space = (name: string, def: string, description?: string, options: readonly string[] = spaceSteps): Control => ({ name, kind: "select", options, default: def, description });
/** Sticky offsets past 6 (1.5rem) only push the stuck bar over the content in a stage this small. */
const edgeSteps = ["0", "1", "2", "3", "4", "6"] as const;
const count = (def: number, description: string): Control => ({ name: "count", kind: "number", default: String(def), description });

const frame = "rounded-2xl border border-border bg-background";
const wide = "w-[min(56rem,calc(100vw-30rem))] max-lg:w-[calc(100vw-6rem)]";
const medium = "w-[min(40rem,calc(100vw-30rem))] max-lg:w-[calc(100vw-6rem)]";
const noNav = (e: { preventDefault: () => void }) => e.preventDefault();
/** Keeps a preset-open popup open while the panel is used (Escape still closes it). */
const keepOpen = (e: { preventDefault: () => void }) => e.preventDefault();

/* -------------------------------------------------------------------------- */
/* Sample content                                                             */
/* -------------------------------------------------------------------------- */

const faq = [
  { value: "training", icon: <ShieldCheck strokeWidth={1.75} />, q: "Is my workspace data used to train models?", a: "No. Prompts, files and run outputs stay in your workspace and are never used for training." },
  { value: "retention", icon: <History strokeWidth={1.75} />, q: "How long are run logs kept?", a: "30 days on Team, 365 days on Enterprise. Logs of runs that touched production keep their approval record for 7 years." },
  { value: "tools", icon: <Wrench strokeWidth={1.75} />, q: "Which tools can an agent call without asking?", a: "Read-only tools run on their own. Anything that writes, sends or spends waits for an approval." },
  { value: "region", icon: <Globe strokeWidth={1.75} />, q: "Where is data processed?", a: "In the region you chose when creating the workspace: EU (Frankfurt) or US (Oregon)." },
];

const filters = ["Linen", "Oak", "Stoneware", "Under €50", "In stock", "Made in Porto", "Gift wrap", "New this week", "Handmade", "Ships today", "Recycled", "Bestseller"];

const kpis = [
  { label: "Revenue", value: "€48,210", delta: "+12.4%" },
  { label: "Orders", value: "1,284", delta: "+3.1%" },
  { label: "Conversion", value: "3.8%", delta: "−0.2 pt" },
  { label: "Refunds", value: "€1,940", delta: "−8.0%" },
  { label: "Visitors", value: "33,902", delta: "+6.7%" },
  { label: "Avg. order", value: "€37.55", delta: "+1.9%" },
  { label: "Returns", value: "41", delta: "−12" },
  { label: "Reviews", value: "4.8", delta: "+0.1" },
  { label: "Stock alerts", value: "3", delta: "+1" },
  { label: "Subscribers", value: "2,410", delta: "+88" },
  { label: "Gift cards", value: "€1,120", delta: "+€240" },
  { label: "Cart value", value: "€52.10", delta: "+€2.40" },
];

const orders = Array.from({ length: 16 }, (_, i) => ({
  id: `#${1042 - i}`,
  name: ["Marta Ruiz", "Jonas Weber", "Aiko Tanaka", "Sam Okafor", "Lena Fischer", "Tomás Rey"][i % 6]!,
  total: `€${(48 + ((i * 37) % 160)).toFixed(2)}`,
}));

const tickets = [
  { id: "T-318", from: "Marta Ruiz", subject: "Refund for order #1042", body: "The overshirt arrived in the wrong size. Could you exchange it for an M, or refund if that is not possible?" },
  { id: "T-317", from: "Jonas Weber", subject: "Shipping to Switzerland", body: "Do you ship to Zürich, and are customs fees included in the price?" },
  { id: "T-316", from: "Aiko Tanaka", subject: "Mug glaze", body: "Is the matte glaze dishwasher safe?" },
  { id: "T-315", from: "Sam Okafor", subject: "Gift wrap", body: "Can you wrap the oak tray and leave the price off the parcel?" },
];

const languages = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "es", label: "Español", hint: "Spanish", flag: "🇪🇸" },
  { code: "ca", label: "Català", hint: "Catalan", flag: "🏳️" },
  { code: "de", label: "Deutsch", hint: "German", flag: "🇩🇪" },
  { code: "ja", label: "日本語", hint: "Japanese", flag: "🇯🇵" },
];

const masonryTiles = [
  { seed: "harbour-dawn", w: 1200, h: 1500, alt: "Fishing boats against the harbour wall at dawn", title: "Moodboard", note: "Warm light, river blues and terracotta. Three days, two locations, one small crew." },
  { seed: "tiles-blue", w: 1200, h: 1200, alt: "Blue and white azulejo tiles on a stairwell", title: "Saves this week", note: "1,284, up 21%." },
  { seed: "market-oranges", w: 1200, h: 800, alt: "Crates of oranges at the morning market", title: "Art direction", note: "Shoot the river at golden hour and let the shadows go long. Nothing staged." },
  { seed: "tram-28", w: 1000, h: 1500, alt: "A yellow tram climbing a narrow street", title: "Shot list", note: "Boats at first light, the market wide and in detail, the tram on Rua da Bica, the rooftops from the miradouro." },
  { seed: "bridge-iron", w: 1600, h: 900, alt: "The iron bridge from the river bank", title: "Call sheet", note: "Saturday 06:30 at Cais da Ribeira." },
  { seed: "laundry-line", w: 1200, h: 1500, alt: "Laundry drying between two balconies", title: "Cover pick", note: "Rua das Flores, 08:12. Approved by the client on Tuesday." },
  { seed: "cafe-table", w: 1200, h: 1200, alt: "Two espressos and a pastel de nata on a marble table", title: "Retouching", note: "18 of 24 photos done." },
  { seed: "rooftops-dusk", w: 1600, h: 1000, alt: "Terracotta rooftops at dusk from the viewpoint", title: "Client feedback", note: "The market series is exactly the mood we wanted. More of the tram, please." },
  { seed: "door-green", w: 1000, h: 1500, alt: "A green wooden door with a brass knocker", title: "Gear", note: "35 mm, 85 mm, reflector, two spare batteries." },
  { seed: "gulls-pier", w: 1200, h: 900, alt: "Gulls on the pier railing", title: "Weather", note: "Clear, 19 °C, wind from the sea in the afternoon." },
  { seed: "bookshop-stairs", w: 1200, h: 1600, alt: "The red staircase of an old bookshop", title: "Permits", note: "Bookshop interior: before opening only, no flash, no tripod." },
  { seed: "sardines-grill", w: 1200, h: 1000, alt: "Sardines on a street grill", title: "Deadline", note: "Selects by 20 May, finals by 27 May." },
];

const products = ["Linen overshirt", "Linen trousers", "Stoneware mug", "Oak serving tray", "Wool throw", "Linen napkins (set of 4)"];

const productLinks = [
  { title: "Agents", body: "Run multi-step work in the background, with approvals where it matters.", icon: Bot },
  { title: "Chat", body: "One assistant across your docs, tickets and code.", icon: MessageSquare },
  { title: "Evals", body: "Score every prompt change against real cases before it ships.", icon: ListChecks },
  { title: "Knowledge", body: "Connect Drive, Notion and Confluence with permissions intact.", icon: BookOpen },
];

const siteProduct = [
  { href: "#agents", title: "Agent kit", description: "Tool calls, approvals, timelines", icon: <Hand /> },
  { href: "#trust", title: "Trust and control", description: "Interrupt, undo, audit", icon: <Undo2 /> },
  { href: "#inbox", title: "Shared inbox", description: "One queue for people and agents", icon: <Inbox /> },
  { href: "#status", title: "Status", description: "Uptime and incidents", icon: <Activity /> },
];

const onboarding = [
  { title: "Connect data", body: "Pick the sources your assistant can read.", detail: "Google Drive and Zendesk connected · 4,812 documents indexed", icon: <Download strokeWidth={1.75} /> },
  { title: "Choose a model", body: "Balance quality, speed and cost.", detail: "kairos-1 for answers, kairos-1-mini for routing", icon: <FlaskConical strokeWidth={1.75} /> },
  { title: "Set guardrails", body: "Decide what needs a human.", detail: "Replies to customers and refunds over €500 ask first", icon: <ShieldCheck strokeWidth={1.75} /> },
  { title: "Invite team", body: "Who approves and who watches.", detail: "3 approvers, 11 viewers", icon: <User strokeWidth={1.75} /> },
  { title: "Go live", body: "Turn it on for every inbox.", detail: "Starts with 10% of new tickets", icon: <Rocket strokeWidth={1.75} /> },
];

const searchIndex: SearchSuggestion[] = [
  { id: "d1", kind: "doc", label: "Notifications and email settings", description: "Docs › Account", href: "#doc-notifications" },
  { id: "d2", kind: "doc", label: "Import notes from another app", description: "Docs › Getting started", href: "#doc-import" },
  { id: "r1", kind: "product", label: "Notebook, linen cover", description: "A5, 160 dotted pages", href: "#notebook", meta: "€18" },
  { id: "r2", kind: "product", label: "Noise-cancelling headphones", description: "Over-ear, 30 h battery", href: "#headphones", meta: "€149" },
  { id: "u1", kind: "person", label: "Nora Lind", description: "Design lead", href: "#nora" },
  { id: "g1", kind: "page", label: "Pricing", description: "Plans and billing", href: "#pricing", keywords: ["plans", "cost"] },
];
const searchGroups = [
  { kind: "doc", label: "Docs", icon: <BookOpen strokeWidth={1.75} />, limit: 3 },
  { kind: "product", label: "Products", icon: <ShoppingBag strokeWidth={1.75} />, limit: 3 },
  { kind: "person", label: "People", icon: <User strokeWidth={1.75} />, limit: 2 },
  { kind: "page", label: "Pages", icon: <FileText strokeWidth={1.75} />, limit: 2 },
];
const getSuggestions = createLocalSuggestions(() => searchIndex, { limitPerKind: 3 });

const filler = (n: number) =>
  Array.from({ length: n }, (_, i) => (
    <p key={i}>Orders placed before 14:00 leave the studio the same day. Every piece is packed in recycled paper and ships carbon-neutral. Paragraph {i + 1}.</p>
  ));

const alignOptions = ["start", "center", "end", "stretch", "baseline"] as const;
const justifyOptions = ["start", "center", "end", "between", "around", "evenly"] as const;
type Align = (typeof alignOptions)[number];
type Justify = (typeof justifyOptions)[number];

/* -------------------------------------------------------------------------- */
/* Stateful stages                                                            */
/* -------------------------------------------------------------------------- */

/** Scrolls its frame a little on mount, so the button (which waits for scrolling) shows. */
function BackToTopStage({ icon, label, threshold, showProgress }: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    ref.current?.scrollTo({ top: 260 });
  }, []);
  return (
    <div ref={ref} tabIndex={0} role="region" aria-label="Scrolling page" className={`relative h-80 overflow-y-auto ${frame}`}>
      <div className="grid gap-4 p-5 text-body-sm text-muted-foreground">
        <p className="font-display text-heading-4 text-foreground">Shipping and returns</p>
        {filler(10)}
      </div>
      <div className="pointer-events-none sticky bottom-4 flex justify-end px-4">
        <BackToTop
          scrollContainer={ref}
          position="inline"
          className="pointer-events-auto"
          icon={icon as ReactNode}
          label={text(label) || undefined}
          threshold={num(threshold, 160)}
          showProgress={showProgress as boolean | undefined}
        />
      </div>
    </div>
  );
}

function CollapsibleStage({ defaultOpen, disabled, animated, label }: Props) {
  const [open, setOpen] = useState(Boolean(defaultOpen));
  return (
    <div className="rounded-2xl border border-border bg-card">
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="grid gap-0.5">
          <p className="text-label">create_issue</p>
          <p className="text-caption text-muted-foreground">Opened “Checkout fails on Safari 17” in acme/web · 1.4 s</p>
        </div>
        <Badge variant="success">Done</Badge>
      </div>
      <Collapsible open={open} onOpenChange={setOpen} disabled={disabled as boolean} className="border-t border-border">
        <CollapsibleTrigger className="flex w-full items-center gap-1.5 rounded-b-2xl px-4 py-2.5 text-caption font-semibold text-muted-foreground transition-colors motion-hover hover:text-foreground disabled:opacity-50">
          <ChevronRight className={`size-3.5 transition-[rotate] motion-release ${open ? "rotate-90" : ""}`} strokeWidth={1.75} />
          {open ? `Hide ${text(label)}` : `Show ${text(label)}`}
        </CollapsibleTrigger>
        <CollapsibleContent animated={animated as boolean}>
          <pre className="mx-4 mb-4 overflow-x-auto rounded-xl bg-ink p-4 font-mono text-code text-ink-foreground">
            {`{
  "repo": "acme/web",
  "title": "Checkout fails on Safari 17",
  "labels": ["bug", "checkout"],
  "assignee": null
}`}
          </pre>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}

function ClusterStage({ gap, align, justify, count: n }: Props) {
  const [on, setOn] = useState<string[]>(["Linen", "In stock"]);
  return (
    <Cluster as="ul" aria-label="Filters" gap={sp(gap)} align={lit<Align>(align)} justify={lit<Justify>(justify)} className="rounded-2xl border border-dashed border-border p-3">
      {filters.slice(0, clamp(n, 7, 1, filters.length)).map((f) => {
        const pressed = on.includes(f);
        return (
          <li key={f}>
            <Button size="sm" variant={pressed ? "secondary" : "outline"} aria-pressed={pressed} onClick={() => setOn((cur) => (pressed ? cur.filter((x) => x !== f) : [...cur, f]))}>
              {f}
            </Button>
          </li>
        );
      })}
    </Cluster>
  );
}

function PaginationStage({ page, total, siblings, size, edges }: Props) {
  const pages = clamp(total, 65, 1, 999);
  const [current, setCurrent] = useState(clamp(page, 3, 1, pages));
  const go = (p: number) => (e: { preventDefault: () => void }) => {
    e.preventDefault();
    setCurrent(Math.min(Math.max(p, 1), pages));
  };
  const s = lit<"icon" | "default">(size);
  return (
    <div className="grid gap-3">
      <p className="text-center text-caption text-muted-foreground tabular-nums">
        Page {current} of {pages}
      </p>
      <Pagination aria-label="Run history pages">
        <PaginationContent>
          {edges ? (
            <PaginationItem>
              <PaginationPrevious href={`?page=${current - 1}`} onClick={go(current - 1)} aria-disabled={current === 1 || undefined} />
            </PaginationItem>
          ) : null}
          {getPaginationRange(current, pages, clamp(siblings, 1, 0, 3)).map((p) =>
            typeof p === "number" ? (
              <PaginationItem key={p}>
                <PaginationLink href={`?page=${p}`} size={s} isActive={p === current} onClick={go(p)}>
                  {p}
                </PaginationLink>
              </PaginationItem>
            ) : (
              <PaginationItem key={p}>
                <PaginationEllipsis />
              </PaginationItem>
            ),
          )}
          {edges ? (
            <PaginationItem>
              <PaginationNext href={`?page=${current + 1}`} onClick={go(current + 1)} aria-disabled={current === pages || undefined} />
            </PaginationItem>
          ) : null}
        </PaginationContent>
      </Pagination>
    </div>
  );
}

function SiteHeaderStage(p: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState("Pricing");
  return (
    <div ref={ref} tabIndex={0} role="region" aria-label="Scrolling page preview" className={`relative h-[26rem] overflow-y-auto overscroll-contain ${frame}`}>
      <SiteHeader
        scrollContainer={ref}
        variant={lit<"solid" | "transparent">(p.variant)}
        collapseBelow={lit<"sm" | "md" | "lg">(p.collapseBelow)}
        sticky={p.sticky as boolean}
        hideOnScroll={p.hideOnScroll as boolean}
        contained={p.contained as boolean}
      >
        <SiteHeaderBrand href="#home" onClick={noNav} aria-label="Northwind, home">
          <Rocket className="size-5" strokeWidth={1.75} />
          <span>Northwind</span>
        </SiteHeaderBrand>
        <SiteHeaderNav>
          {p.menu ? (
            <SiteHeaderMenu label="Product" columns={2}>
              {siteProduct.map((item) => (
                <SiteHeaderMenuItem key={item.href} href={item.href} title={item.title} description={item.description} icon={item.icon} onClick={noNav} />
              ))}
            </SiteHeaderMenu>
          ) : null}
          {["Pricing", "Customers", "Docs"].map((label) => (
            <SiteHeaderLink
              key={label}
              href={`#${label.toLowerCase()}`}
              active={active === label}
              onClick={(e) => {
                e.preventDefault();
                setActive(label);
              }}
            >
              {label}
            </SiteHeaderLink>
          ))}
        </SiteHeaderNav>
        {p.actions ? (
          <SiteHeaderActions desktopOnly>
            <Button variant="ghost" size="sm">
              Sign in
            </Button>
            <Button size="sm">Start free</Button>
          </SiteHeaderActions>
        ) : null}
        <SiteHeaderMobile>
          <MobileNav>
            <MobileNavTrigger />
            <MobileNavContent variant="sheet" title="Menu">
              <MobileNavBody>
                {["Pricing", "Customers", "Docs"].map((label) => (
                  <MobileNavLink key={label} href={`#${label.toLowerCase()}`} active={label === active} onClick={noNav}>
                    {label}
                  </MobileNavLink>
                ))}
              </MobileNavBody>
            </MobileNavContent>
          </MobileNav>
        </SiteHeaderMobile>
      </SiteHeader>
      <div className="bg-muted px-6 py-14 text-center">
        <p className="font-display text-heading-2">Agents work. People decide.</p>
        <p className="mt-2 text-body-sm text-muted-foreground">Scroll this frame to see the header react.</p>
      </div>
      <div className="mx-auto grid max-w-3xl gap-4 px-6 py-8 text-body-sm text-muted-foreground">{filler(8)}</div>
    </div>
  );
}

function SplitViewStage({ breakpoint, listWidth, defaultDetailOpen }: Props) {
  const [selected, setSelected] = useState(tickets[0]!.id);
  const [open, setOpen] = useState(Boolean(defaultDetailOpen));
  const ticket = tickets.find((t) => t.id === selected)!;
  return (
    <SplitView detailOpen={open} onDetailOpenChange={setOpen} breakpoint={lit<"md" | "lg">(breakpoint)} listWidth={text(listWidth) || undefined} className={`h-80 overflow-hidden ${frame}`}>
      <SplitViewList aria-label="Tickets">
        <ul className="divide-y divide-border">
          {tickets.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                aria-current={t.id === selected || undefined}
                onClick={() => {
                  setSelected(t.id);
                  setOpen(true);
                }}
                className="grid w-full gap-0.5 px-4 py-3 text-left hover:bg-accent aria-[current=true]:bg-accent focus-ring"
              >
                <Text as="span" size="sm" weight="medium" truncate>
                  {t.subject}
                </Text>
                <Text as="span" size="xs" tone="muted">
                  {t.from} · {t.id}
                </Text>
              </button>
            </li>
          ))}
        </ul>
      </SplitViewList>
      <SplitViewDetail aria-label="Ticket" className="gap-3 p-4">
        <SplitViewBack>Tickets</SplitViewBack>
        <Text size="overline" tone="muted">
          {ticket.id} · {ticket.from}
        </Text>
        <Heading level={3} size="h4">
          {ticket.subject}
        </Heading>
        <Text size="sm" tone="subtle">
          {ticket.body}
        </Text>
      </SplitViewDetail>
    </SplitView>
  );
}

function StepperStage({ orientation, defaultValue, count: n, descriptions, status, disabled, icon, forceMount }: Props) {
  const steps = onboarding.slice(0, clamp(n, 4, 2, onboarding.length));
  const [value, setValue] = useState(clamp(Number(defaultValue), 2, 1, steps.length + 1));
  const vertical = orientation === "vertical";
  return (
    <Stepper value={value} onValueChange={setValue} orientation={lit<"horizontal" | "vertical">(orientation)} aria-label="Workspace setup">
      {steps.map((s, i) => (
        <StepperItem
          key={s.title}
          step={i + 1}
          status={i + 1 === value ? lit<"complete" | "current" | "upcoming" | "error">(status) : undefined}
          disabled={disabled ? i + 1 > value : undefined}
        >
          <StepperTrigger>
            <StepperIndicator icon={icon ? s.icon : undefined} />
            <StepperText>
              <StepperTitle>{s.title}</StepperTitle>
              {descriptions ? <StepperDescription>{s.body}</StepperDescription> : null}
            </StepperText>
          </StepperTrigger>
          {i < steps.length - 1 ? <StepperSeparator /> : null}
          {vertical ? (
            <StepperContent forceMount={forceMount ? true : undefined} className="text-muted-foreground">
              {s.detail}
            </StepperContent>
          ) : null}
        </StepperItem>
      ))}
    </Stepper>
  );
}

function StickyStage({ side, offset, top, bottom }: Props) {
  const [filter, setFilter] = useState("All");
  const atBottom = side === "bottom";
  const list = (
    <ul className="mt-3 divide-y divide-border px-4">
      {orders.map((o) => (
        <li key={o.id} className="flex items-center gap-3 py-3 text-body-sm">
          <span className="font-mono text-caption text-muted-foreground">{o.id}</span>
          <span className="min-w-0 flex-1 truncate">{o.name}</span>
          <span className="tabular-nums">{o.total}</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div tabIndex={0} role="region" aria-label="Scrolling orders" className={`relative h-96 overflow-y-auto overscroll-contain ${frame}`}>
      <div className="grid gap-2 px-4 pt-4">
        <Heading level={3} size="h3">
          Orders
        </Heading>
        <Text size="sm" tone="muted">
          Scroll the frame: the bar pins and lifts with a shadow while it is stuck.
        </Text>
      </div>
      {atBottom ? list : null}
      <Sticky
        side={lit<"top" | "bottom">(side)}
        offset={lit<"header" | "none">(offset)}
        top={sp(top)}
        bottom={sp(bottom)}
        className={
          atBottom
            ? "flex items-center justify-between gap-3 border-t border-border bg-background px-4 py-3 data-stuck:shadow-sm"
            : "mx-4 mt-3 flex w-fit max-w-[calc(100%-2rem)] items-center gap-1 overflow-x-auto rounded-full border border-border bg-background p-1 data-stuck:border-input data-stuck:shadow-sm"
        }
      >
        {atBottom ? (
          <>
            <Text size="sm" tabular>
              <strong>3</strong> selected · €212.00
            </Text>
            <Button size="sm" startIcon={<Truck />}>
              Ship 3 orders
            </Button>
          </>
        ) : (
          <>
            <ListFilter className="mx-2 size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
            {["All", "Unpaid", "To ship", "Returned"].map((f) => (
              <Button key={f} size="sm" variant={filter === f ? "secondary" : "ghost"} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                {f}
              </Button>
            ))}
          </>
        )}
      </Sticky>
      {atBottom ? null : list}
    </div>
  );
}

function SidebarStage(p: Props) {
  const [active, setActive] = useState("Runs");
  const size = lit<"sm" | "md" | "lg">(p.size);
  const nav = (label: string) => ({ isActive: active === label, onClick: () => setActive(label), size });
  const items = [
    { label: "Chat", icon: <MessageSquare strokeWidth={1.75} /> },
    { label: "Runs", icon: <ListChecks strokeWidth={1.75} />, badge: "128" },
    { label: "Approvals", icon: <Hand strokeWidth={1.75} />, badge: "2", moment: true },
    { label: "Agents", icon: <Bot strokeWidth={1.75} /> },
    { label: "Knowledge", icon: <BookOpen strokeWidth={1.75} /> },
  ];
  return (
    <SidebarProvider defaultOpen={p.defaultOpen as boolean} keyboardShortcut={false} className="h-[30rem] min-h-0 overflow-hidden rounded-2xl border border-border text-left">
      <Sidebar side={lit<"left" | "right">(p.side)} variant={lit<"sidebar" | "floating" | "inset">(p.variant)} collapsible={lit<"offcanvas" | "icon" | "none">(p.collapsible)} className="h-full" aria-label="App">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" tooltip="Acme">
                <span className="grid size-8 shrink-0 place-content-center rounded-lg bg-foreground font-display text-label text-background" aria-hidden="true">
                  A
                </span>
                <span className="grid min-w-0 flex-1 leading-tight">
                  <span className="truncate text-label">Acme</span>
                  <span className="truncate text-caption text-muted-foreground">Team · 14 seats</span>
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Workspace</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {items.map((it) => (
                  <SidebarMenuItem key={it.label}>
                    <SidebarMenuButton tooltip={it.label} {...nav(it.label)}>
                      {it.icon}
                      <span>{it.label}</span>
                    </SidebarMenuButton>
                    {it.badge ? <SidebarMenuBadge tone={it.moment ? lit<"default" | "moment">(p.tone) : undefined}>{it.badge}</SidebarMenuBadge> : null}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Projects</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {["Checkout revamp", "Q1 board report"].map((label) => (
                  <SidebarMenuItem key={label}>
                    <SidebarMenuButton tooltip={label} {...nav(label)}>
                      <Folder strokeWidth={1.75} />
                      <span>{label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Settings" {...nav("Settings")}>
                <Settings strokeWidth={1.75} />
                <span>Settings</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
      <SidebarInset as="div">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border px-3">
          <SidebarTrigger />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="#ws" onClick={noNav}>
                  Acme
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{active}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>
        <div className="grid min-w-0 content-start gap-2 overflow-auto p-4">
          {[
            ["Support triage", "Labelled 34 tickets", "2 min ago"],
            ["Release notes", "Waiting for you: publish to the blog?", "6 min ago"],
            ["Invoice reconciler", "Matched 212 of 214 invoices", "1 h ago"],
          ].map(([agent, summary, when]) => (
            <div key={summary} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-label">{agent}</p>
                <p className="truncate text-caption text-muted-foreground">{summary}</p>
              </div>
              <span className="shrink-0 text-caption whitespace-nowrap text-muted-foreground tabular-nums">{when}</span>
            </div>
          ))}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

const fileIcon = <File strokeWidth={1.75} />;
const folderIcon = (open: boolean) => (open ? <FolderOpen strokeWidth={1.75} /> : <Folder strokeWidth={1.75} />);

function TreeViewStage({ icon, trailing, expanded, disabled }: Props) {
  const [selected, setSelected] = useState("src/agents/triage.ts");
  const open = expanded === "none" ? [] : expanded === "all" ? ["src", "src/agents", "src/tools", "evals"] : ["src", "src/agents"];
  const f = icon ? fileIcon : undefined;
  const d = icon ? folderIcon : undefined;
  const t = (s: string) => (trailing ? s : undefined);
  return (
    <div className="rounded-2xl border border-border bg-card p-2">
      <p className="px-2 pt-1 pb-2 font-mono text-caption text-muted-foreground">agent-workspace</p>
      <TreeView aria-label="Files the agent changed" defaultExpanded={open} selected={selected} onSelectedChange={setSelected}>
        <TreeItem value="src" label="src" icon={d}>
          <TreeItem value="src/agents" label="agents" icon={d}>
            <TreeItem value="src/agents/triage.ts" label="triage.ts" icon={f} trailing={t("M")} />
            <TreeItem value="src/agents/refunds.ts" label="refunds.ts" icon={f} trailing={t("A")} />
            <TreeItem value="src/agents/index.ts" label="index.ts" icon={f} />
          </TreeItem>
          <TreeItem value="src/tools" label="tools" icon={d}>
            <TreeItem value="src/tools/zendesk.ts" label="zendesk.ts" icon={f} trailing={t("M")} />
            <TreeItem value="src/tools/search.ts" label="search.ts" icon={f} />
          </TreeItem>
        </TreeItem>
        <TreeItem value="evals" label="evals" icon={d}>
          <TreeItem value="evals/refunds.jsonl" label="refunds.jsonl" icon={f} trailing={t("240")} />
        </TreeItem>
        <TreeItem value="package.json" label="package.json" icon={f} />
        <TreeItem value="README.md" label="README.md" icon={f} disabled={Boolean(disabled)} />
      </TreeView>
    </div>
  );
}

/** A preset item stays open while the panel is used (hover-out would close it); "none" restores the usual behaviour. */
function NavigationMenuStage(p: Props) {
  const sticky = p.open !== "none";
  const [value, setValue] = useState(sticky ? text(p.open) : "");
  return (
    <div className="flex h-96 items-start justify-center">
      <NavigationMenu
        aria-label="Site"
        viewport={p.viewport as boolean}
        delayDuration={typeof p.delayDuration === "number" ? p.delayDuration : undefined}
        value={value}
        onValueChange={(v) => setValue(v || (sticky ? value : ""))}
      >
        <NavigationMenuList>
          <NavigationMenuItem value="product">
            <NavigationMenuTrigger>Product</NavigationMenuTrigger>
            <NavigationMenuContent>
              <ul className="grid w-[min(34rem,calc(100vw-4rem))] gap-1 sm:grid-cols-2">
                {productLinks.map(({ title, body, icon: Icon }) => (
                  <li key={title}>
                    <NavigationMenuLink href={`#${title.toLowerCase()}`} onClick={noNav}>
                      <span className="flex items-center gap-2 text-label">
                        <Icon strokeWidth={1.75} />
                        {title}
                      </span>
                      <span className="text-caption text-muted-foreground">{body}</span>
                    </NavigationMenuLink>
                  </li>
                ))}
              </ul>
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem value="developers">
            <NavigationMenuTrigger>Developers</NavigationMenuTrigger>
            <NavigationMenuContent>
              <ul className="grid w-[min(22rem,calc(100vw-4rem))] gap-1">
                {(
                  [
                    ["API reference", "REST and streaming endpoints", Braces],
                    ["SDKs", "TypeScript, Python, Go", Package],
                    ["Changelog", "v2.14 · 3 days ago", History],
                  ] as const
                ).map(([t, d, Icon]) => (
                  <li key={t}>
                    <NavigationMenuLink href={`#${t}`} onClick={noNav}>
                      <span className="flex items-center gap-2 text-label">
                        <Icon strokeWidth={1.75} aria-hidden />
                        {t}
                      </span>
                      <span className="text-caption text-muted-foreground">{d}</span>
                    </NavigationMenuLink>
                  </li>
                ))}
              </ul>
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuLink href="#customers" onClick={noNav} className={navigationMenuTriggerStyle()}>
              Customers
            </NavigationMenuLink>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuLink href="#pricing" onClick={noNav} active={p.active as boolean} className={navigationMenuTriggerStyle()}>
              Pricing
            </NavigationMenuLink>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Entries                                                                    */
/* -------------------------------------------------------------------------- */

/** Playgrounds for the layout area: primitives, page structure, navigation and typography. */
export const layout: Record<string, PlaygroundEntry> = {
  accordion: {
    render: (p) => {
      const items = faq.slice(0, clamp(p.count, 4, 1, faq.length)).map((it) => (
        <AccordionItem key={it.value} value={it.value} disabled={p.disabled ? it.value === "tools" : undefined}>
          <AccordionTrigger startIcon={p.startIcon ? it.icon : undefined} icon={p.icon as ReactNode}>
            {it.q}
          </AccordionTrigger>
          <AccordionContent>{it.a}</AccordionContent>
        </AccordionItem>
      ));
      return p.type === "multiple" ? (
        <Accordion type="multiple" defaultValue={p.defaultOpen ? ["training"] : []}>
          {items}
        </Accordion>
      ) : (
        <Accordion type="single" collapsible={p.collapsible as boolean} defaultValue={p.defaultOpen ? "training" : undefined}>
          {items}
        </Accordion>
      );
    },
    extra: [
      count(4, "Number of AccordionItems (1–4)."),
      { name: "defaultOpen", kind: "boolean", default: true, description: "Open the first item (defaultValue)." },
      { name: "disabled", kind: "boolean", default: false, description: "AccordionItem disabled, on the third item." },
    ],
    nodes: { icon: <Plus />, startIcon: <ShieldCheck /> },
    nodeCode: { icon: "<Plus />", startIcon: "<ShieldCheck />" },
    override: {
      type: { default: "single" },
      collapsible: { default: true, description: "Single only: the open item can be closed again." },
      icon: { description: "AccordionTrigger icon: replaces the chevron (null hides it)." },
      startIcon: { description: "AccordionTrigger startIcon: a leading icon per item." },
    },
    stageClassName: "w-[min(32rem,calc(100vw-6rem))]",
    code: (_a, v) => {
      const single = v.type !== "multiple";
      const root = tag("Accordion", `type="${single ? "single" : "multiple"}"`, single && v.collapsible ? "collapsible" : "", v.defaultOpen ? (single ? 'defaultValue="training"' : 'defaultValue={["training"]}') : "");
      const trig = tag("AccordionTrigger", v.startIcon ? "startIcon={<ShieldCheck />}" : "", v.icon ? "icon={<Plus />}" : "");
      return `<${root}>\n  <AccordionItem value="training">\n    <${trig}>${faq[0]!.q}</AccordionTrigger>\n    <AccordionContent>${faq[0]!.a}</AccordionContent>\n  </AccordionItem>\n  {/* more AccordionItems */}\n</Accordion>`;
    },
  },

  "app-shell": {
    render: (p) => (
      <div className="overflow-hidden rounded-2xl border border-border">
        <AppShell
          header={lit<"full" | "inset">(p.header)}
          breakpoint={lit<"md" | "lg">(p.breakpoint)}
          sidebarWidth={text(p.sidebarWidth) || undefined}
          asideWidth={text(p.asideWidth) || undefined}
          headerHeight={text(p.headerHeight) || undefined}
          height={text(p.height) || undefined}
          className="h-[28rem] overflow-y-auto"
        >
          <AppShellSidebar>
            <div className="flex h-14 items-center px-4 font-display text-heading-4 font-bold">Atelier</div>
            <nav aria-label="Store" className="grid gap-0.5 px-2">
              {["Overview", "Orders", "Products", "Customers", "Settings"].map((item, i) => (
                <a
                  key={item}
                  href="#"
                  onClick={noNav}
                  aria-current={i === 1 ? "page" : undefined}
                  className="rounded-full px-3 py-1.5 text-body-sm text-muted-foreground hover:bg-sidebar-accent hover:text-foreground focus-ring aria-[current=page]:bg-highlight aria-[current=page]:font-semibold aria-[current=page]:text-highlight-foreground"
                >
                  {item}
                </a>
              ))}
            </nav>
          </AppShellSidebar>
          <AppShellHeader>
            <Button size="icon" variant="ghost" aria-label="Open navigation" className="md:hidden">
              <PanelLeft />
            </Button>
            <Text size="sm" weight="medium">
              Orders
            </Text>
            <Spacer />
            <Button size="icon" variant="ghost" aria-label="Search">
              <Search />
            </Button>
            <Button size="icon" variant="ghost" aria-label="Notifications">
              <Bell />
            </Button>
          </AppShellHeader>
          <AppShellMain as="div" className="p-4 md:p-6">
            <Grid cols={{ base: 1, sm: 2 }} gap={3}>
              {kpis.slice(0, 4).map((k) => (
                <div key={k.label} className="rounded-xl border border-border p-3">
                  <Text size="overline" tone="muted">
                    {k.label}
                  </Text>
                  <Text weight="medium" tabular>
                    {k.value}
                  </Text>
                </div>
              ))}
            </Grid>
            <Stack gap={0} divider className="mt-4 rounded-2xl border border-border">
              {orders.slice(0, 8).map((o) => (
                <HStack key={o.id} className="px-3 py-2.5">
                  <Text size="sm">
                    {o.id} · {o.name}
                  </Text>
                  <Spacer />
                  <Text size="xs" tone="muted" tabular>
                    {o.total}
                  </Text>
                </HStack>
              ))}
            </Stack>
          </AppShellMain>
          {p.aside ? (
            <AppShellAside showFrom={lit<"md" | "lg" | "xl" | "2xl">(p.showFrom)} className="p-4">
              <Text size="overline" tone="muted">
                Activity
              </Text>
              <Text size="sm" className="mt-3">
                Order #1042 paid
              </Text>
              <Text size="xs" tone="muted">
                2 min ago
              </Text>
            </AppShellAside>
          ) : null}
          {p.footer ? <AppShellFooter className="border-t border-border px-4 py-3 text-caption text-muted-foreground">© 2026 Atelier · Porto</AppShellFooter> : null}
        </AppShell>
      </div>
    ),
    extra: [
      { name: "aside", kind: "boolean", default: true, description: "An AppShellAside on the right." },
      { name: "showFrom", kind: "select", options: ["md", "lg", "xl", "2xl"], default: "lg", description: "AppShellAside showFrom: the window breakpoint it appears at." },
      { name: "footer", kind: "boolean", default: false, description: "An AppShellFooter under the main column." },
    ],
    override: {
      sidebarWidth: { default: "13rem" },
      asideWidth: { default: "15rem" },
      height: { default: "28rem", description: "The height it fills (default 100dvh). The stage embeds it, so it is fixed here." },
    },
    stageClassName: wide,
    code: (attrs, v) =>
      `<${tag("AppShell", strip(attrs, "aside", "showFrom", "footer"))} className="overflow-y-auto">\n  <AppShellSkipLink />\n  <AppShellSidebar>…</AppShellSidebar>\n  <AppShellHeader>…</AppShellHeader>\n  <AppShellMain>…</AppShellMain>${v.aside ? `\n  <${tag("AppShellAside", v.showFrom && v.showFrom !== "lg" ? `showFrom="${String(v.showFrom)}"` : "")}>…</AppShellAside>` : ""}${v.footer ? "\n  <AppShellFooter>…</AppShellFooter>" : ""}\n</AppShell>`,
  },

  "aspect-ratio": {
    render: (p) => {
      const ratio = text(p.ratio) || "16:9";
      const width = ["3:4", "2:3", "9:16"].includes(ratio) ? "14rem" : ratio === "1:1" || ratio === "square" ? "20rem" : "30rem";
      return (
        <div style={{ width: `min(${width}, calc(100vw - 6rem))` }}>
          <AspectRatio ratio={ratio as "16:9"} rounded={lit<"none" | "sm" | "md" | "lg" | "full">(p.rounded)} placeholder={p.placeholder as boolean} className={p.image ? undefined : "grid place-content-center"}>
            {p.image ? <img src={photo("aspect", 1200, 1200)} alt="Stoneware mugs drying on the glazing table" /> : <span className="text-label tabular-nums text-foreground">{ratio}</span>}
          </AspectRatio>
        </div>
      );
    },
    extra: [{ name: "image", kind: "boolean", default: false, description: "An image inside (it fills the box). Off shows the placeholder tone." }],
    code: (attrs, v) => {
      const a = strip(attrs, "image");
      return v.image ? `<${tag("AspectRatio", a)}>\n  <img src="/mugs.jpg" alt="Stoneware mugs drying on the glazing table" />\n</AspectRatio>` : `<${tag("AspectRatio", a)} />`;
    },
  },

  // position="fixed" would pin it to the window: the stage keeps it inline, at the bottom of a scrolling frame.
  "back-to-top": {
    render: (p) => <BackToTopStage {...p} />,
    nodes: { icon: <ArrowUpToLine /> },
    nodeCode: { icon: "<ArrowUpToLine />" },
    override: { threshold: { default: "160", description: "Pixels scrolled before it shows. The stage frame starts scrolled." } },
    skip: ["position", "scrollContainer", "focusTarget"],
    stageClassName: "w-[min(30rem,calc(100vw-6rem))]",
    code: (attrs) => `<${tag("BackToTop", 'position="inline"', "scrollContainer={frameRef}", attrs)} />`,
  },

  blockquote: {
    render: (p) => (
      <Blockquote variant={lit<"default" | "pull">(p.variant)} cite={text(p.cite) || undefined} attribution={p.attribution as ReactNode}>
        {text(p.children)}
      </Blockquote>
    ),
    extra: [{ name: "children", kind: "text", default: "The mug survived two moves and a toddler. The glaze has not changed.", description: "The quotation." }],
    nodes: {
      attribution: (
        <>
          Marta Ruiz, <cite>Ceramics studio, Porto</cite>
        </>
      ),
    },
    nodeCode: { attribution: "<>Marta Ruiz, <cite>Ceramics studio, Porto</cite></>" },
    override: { cite: { default: "https://example.com/reviews/mug" } },
    stageClassName: "w-[min(32rem,calc(100vw-6rem))]",
  },

  box: {
    render: (p) => (
      <Box p={sp(p.p)} surface={lit<"none" | "background" | "card" | "muted" | "raised">(p.surface)} rounded={lit<"none" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "full">(p.rounded)} border={p.border as boolean}>
        <Text size="sm" weight="medium">
          {text(p.title)}
        </Text>
        <Text size="sm" tone="muted">
          Orders placed before 14:00 leave the studio the same day.
        </Text>
      </Box>
    ),
    extra: [
      { name: "title", kind: "text", default: "Free shipping over €50", description: "Sample content." },
      space("p", "4", "Padding on every side, in spacing steps (px and py set one axis)."),
    ],
    override: { surface: { default: "muted" }, rounded: { default: "lg" } },
    skip: ["asChild"],
    stageClassName: "w-[min(24rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("Box", nums(strip(attrs, "title"), "p"))}>\n  <Text size="sm" weight="medium">${text(v.title)}</Text>\n  <Text size="sm" tone="muted">Orders placed before 14:00 leave the studio the same day.</Text>\n</Box>`,
  },

  breadcrumb: {
    render: (p) => {
      const sep = p.separator === "slash" ? <Slash strokeWidth={1.75} /> : p.separator === "dot" ? <span aria-hidden="true">·</span> : undefined;
      const s = (key: string) => <BreadcrumbSeparator key={key}>{sep}</BreadcrumbSeparator>;
      return (
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="#acme" onClick={noNav}>
                {p.icons ? <House strokeWidth={1.75} aria-hidden /> : null}
                Acme
              </BreadcrumbLink>
            </BreadcrumbItem>
            {s("s1")}
            {p.collapsed ? (
              <BreadcrumbItem>
                <BreadcrumbEllipsis label={text(p.label) || undefined} />
              </BreadcrumbItem>
            ) : (
              <>
                <BreadcrumbItem>
                  <BreadcrumbLink href="#support" onClick={noNav}>
                    Support automation
                  </BreadcrumbLink>
                </BreadcrumbItem>
                {s("s2")}
                <BreadcrumbItem>
                  <BreadcrumbLink href="#agents" onClick={noNav}>
                    Agents
                  </BreadcrumbLink>
                </BreadcrumbItem>
              </>
            )}
            {s("s3")}
            <BreadcrumbItem>
              <BreadcrumbLink href="#agent" onClick={noNav}>
                {p.icons ? <Bot strokeWidth={1.75} aria-hidden /> : null}
                Support triage
              </BreadcrumbLink>
            </BreadcrumbItem>
            {s("s4")}
            <BreadcrumbItem>
              <BreadcrumbPage>
                Run <span className="font-mono text-code">#1042</span>
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      );
    },
    extra: [
      { name: "separator", kind: "select", options: ["chevron", "slash", "dot"], default: "chevron", description: "BreadcrumbSeparator children (default a chevron)." },
      { name: "collapsed", kind: "boolean", default: false, description: "Replace the middle levels with a BreadcrumbEllipsis." },
      { name: "icons", kind: "boolean", default: true, description: "Icons inside the links." },
    ],
    override: { label: { default: "Show 2 more levels", description: "BreadcrumbEllipsis label, for screen readers." } },
    skip: ["asChild", "children"],
    code: (_a, v) => {
      const sep = v.separator === "slash" ? "<BreadcrumbSeparator><Slash /></BreadcrumbSeparator>" : v.separator === "dot" ? '<BreadcrumbSeparator children="·" />' : "<BreadcrumbSeparator />";
      const middle = v.collapsed
        ? `    <BreadcrumbItem><BreadcrumbEllipsis label=${JSON.stringify(text(v.label))} /></BreadcrumbItem>`
        : `    <BreadcrumbItem><BreadcrumbLink href="/support">Support automation</BreadcrumbLink></BreadcrumbItem>\n    ${sep}\n    <BreadcrumbItem><BreadcrumbLink href="/agents">Agents</BreadcrumbLink></BreadcrumbItem>`;
      return `<Breadcrumb>\n  <BreadcrumbList>\n    <BreadcrumbItem><BreadcrumbLink href="/">${v.icons ? "<House /> " : ""}Acme</BreadcrumbLink></BreadcrumbItem>\n    ${sep}\n${middle}\n    ${sep}\n    <BreadcrumbItem><BreadcrumbLink href="/agents/triage">${v.icons ? "<Bot /> " : ""}Support triage</BreadcrumbLink></BreadcrumbItem>\n    ${sep}\n    <BreadcrumbItem><BreadcrumbPage>Run #1042</BreadcrumbPage></BreadcrumbItem>\n  </BreadcrumbList>\n</Breadcrumb>`;
    },
  },

  center: {
    render: (p) => (
      <div className={p.minHeight === "screen" ? "h-[calc(100svh-14rem)] overflow-hidden rounded-lg" : "h-72"}>
        <Center
          axis={lit<"both" | "horizontal" | "vertical">(p.axis)}
          minHeight={lit<"none" | "full" | "screen">(p.minHeight)}
          text={p.text as boolean}
          inline={p.inline as boolean}
          className="rounded-lg border border-dashed border-border p-6"
        >
          <Stack gap={2} align={p.text ? "center" : "start"}>
            <Inbox className="size-8 text-muted-foreground" strokeWidth={1.25} />
            <Heading level={3} size="h4">
              No orders yet
            </Heading>
            <Text size="sm" tone="muted" wrap="balance" className="max-w-xs">
              When someone checks out, the order appears here with its payment and shipping status.
            </Text>
          </Stack>
        </Center>
      </div>
    ),
    override: { minHeight: { default: "full", description: "full fills the parent's height (here an 18rem box); screen fills the window." }, text: { default: true } },
    stageClassName: "w-[min(32rem,calc(100vw-6rem))]",
    code: (attrs) => `<${tag("Center", attrs)}>\n  <Stack gap={2} align="center">\n    <InboxIcon />\n    <Heading level={3} size="h4">No orders yet</Heading>\n    <Text size="sm" tone="muted">When someone checks out, the order appears here.</Text>\n  </Stack>\n</Center>`,
  },

  cluster: {
    render: (p) => <ClusterStage {...p} />,
    extra: [
      count(7, "Number of filter buttons (1–12)."),
      space("gap", "2", "Space between items on both axes (gapX and gapY set one)."),
      { name: "align", kind: "select", options: alignOptions, default: "center", description: "Cross-axis alignment." },
      { name: "justify", kind: "select", options: justifyOptions, default: "", description: "Main-axis distribution." },
    ],
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (attrs) => `<${tag("Cluster", 'as="ul"', nums(strip(attrs, "count"), "gap"))}>\n  <li><Button size="sm" variant="secondary">Linen</Button></li>\n  <li><Button size="sm" variant="outline">Oak</Button></li>\n  {/* … */}\n</Cluster>`,
  },

  collapsible: {
    render: (p) => <CollapsibleStage {...p} />,
    extra: [
      { name: "defaultOpen", kind: "boolean", default: false, description: "Open on mount." },
      { name: "label", kind: "text", default: "request", description: "Trigger text: “Show …” and “Hide …”." },
    ],
    override: { animated: { default: true, description: "CollapsibleContent animated: the height animation." } },
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (_a, v) =>
      `<${tag("Collapsible", v.defaultOpen ? "defaultOpen" : "", v.disabled ? "disabled" : "")}>\n  <CollapsibleTrigger>Show ${text(v.label)}</CollapsibleTrigger>\n  <${tag("CollapsibleContent", v.animated ? "" : "animated={false}")}>\n    <pre>{json}</pre>\n  </CollapsibleContent>\n</Collapsible>`,
  },

  // Only switches and fields: the stage's items are options too, and a select in the panel would count them.
  command: {
    render: (p) => (
      <Command loop={p.loop as boolean} label="Commands" className={frame}>
        <CommandInput placeholder={text(p.placeholder) || undefined} />
        <CommandList className="max-h-72">
          <CommandEmpty>No commands match. Try “run” or “settings”.</CommandEmpty>
          <CommandGroup heading="Suggested">
            <CommandItem>
              <MessageSquare strokeWidth={1.75} />
              New chat
              {p.shortcuts ? <CommandShortcut>⌘N</CommandShortcut> : null}
            </CommandItem>
            <CommandItem keywords={["approve", "pending"]}>
              <Hand strokeWidth={1.75} />
              Review 2 pending approvals
              <Badge variant="moment" className="ml-auto">
                2
              </Badge>
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Agents">
            <CommandItem>
              <Bot strokeWidth={1.75} />
              Start “Support triage”
            </CommandItem>
            <CommandItem disabled={p.disabled as boolean}>
              <Bot strokeWidth={1.75} />
              Start “Invoice reconciler” (paused)
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Settings">
            <CommandItem>
              <KeyRound strokeWidth={1.75} />
              API keys
              {p.shortcuts ? <CommandShortcut>⌘⇧K</CommandShortcut> : null}
            </CommandItem>
            <CommandItem>
              <Settings strokeWidth={1.75} />
              Preferences
              {p.shortcuts ? <CommandShortcut>⌘,</CommandShortcut> : null}
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    ),
    extra: [
      { name: "placeholder", kind: "text", default: "Search commands, agents, settings…", description: "CommandInput placeholder." },
      { name: "shortcuts", kind: "boolean", default: true, description: "CommandShortcut hints." },
      { name: "disabled", kind: "boolean", default: true, description: "CommandItem disabled, on the paused agent." },
    ],
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (_a, v) =>
      `<${tag("Command", 'label="Commands"', v.loop ? "loop" : "")}>\n  <CommandInput placeholder=${JSON.stringify(text(v.placeholder))} />\n  <CommandList>\n    <CommandEmpty>No commands match.</CommandEmpty>\n    <CommandGroup heading="Suggested">\n      <CommandItem><MessageSquare /> New chat${v.shortcuts ? "<CommandShortcut>⌘N</CommandShortcut>" : ""}</CommandItem>\n    </CommandGroup>\n    <CommandSeparator />\n    <CommandGroup heading="Agents">\n      <CommandItem${v.disabled ? " disabled" : ""}><Bot /> Start “Invoice reconciler”</CommandItem>\n    </CommandGroup>\n  </CommandList>\n</Command>`,
  },

  container: {
    render: (p) => (
      <div className="overflow-hidden rounded-2xl border border-border bg-muted py-4">
        <Container size={lit<"xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "prose" | "full">(p.size)} gutter={lit<"none" | "sm" | "md" | "lg">(p.gutter)} query={p.query as boolean}>
          <div className="grid gap-1 rounded-xl border border-dashed border-foreground/30 bg-background p-4">
            <Text size="overline" tone="muted">
              size “{text(p.size) || "xl"}” · gutter “{text(p.gutter) || "md"}”
            </Text>
            <Text size="sm">Centred at a maximum width, with side gutters that grow with the window.</Text>
          </div>
        </Container>
      </div>
    ),
    override: { size: { default: "md" } },
    skip: ["asChild"],
    stageClassName: wide,
    code: (attrs) => `<${tag("Container", attrs)}>\n  {/* page content */}\n</Container>`,
  },

  "divider-with-label": {
    render: (p) => {
      const divider = (
        <DividerWithLabel orientation={lit<"horizontal" | "vertical">(p.orientation)} align={lit<"start" | "center" | "end">(p.align)} variant={lit<"default" | "mono">(p.variant)}>
          {text(p.children)}
        </DividerWithLabel>
      );
      return p.orientation === "vertical" ? (
        <div className="flex h-40 items-stretch gap-4">
          <Button variant="outline" className="self-center">
            Continue with Google
          </Button>
          {divider}
          <Input type="email" placeholder="you@studio.com" aria-label="Email" className="w-48 self-center" />
        </div>
      ) : (
        <Stack gap={3}>
          <Button variant="outline">Continue with Google</Button>
          {divider}
          <Input type="email" placeholder="you@studio.com" aria-label="Email" />
        </Stack>
      );
    },
    extra: [{ name: "children", kind: "text", default: "or", description: "The label." }],
    stageClassName: "min-w-[min(22rem,calc(100vw-6rem))]",
  },

  flex: {
    render: (p) => (
      <Flex
        direction={lit<"row" | "column" | "row-reverse" | "column-reverse">(p.direction)}
        align={lit<Align>(p.align)}
        justify={lit<Justify>(p.justify)}
        wrap={p.wrap as boolean}
        gap={sp(p.gap)}
        p={sp(p.p)}
        inline={p.inline as boolean}
        className="rounded-2xl border border-border"
      >
        <FlexItem shrink={false}>
          <img src={photo("mug", 160, 160)} alt="Stoneware mug, matte glaze" className="size-16 rounded-xl object-cover" />
        </FlexItem>
        <FlexItem grow>
          <Text weight="medium">Stoneware mug, matte glaze, 350 ml</Text>
          <Text size="sm" tone="muted">
            Qty 2 · ships in 2 days
          </Text>
        </FlexItem>
        <FlexItem shrink={false}>
          <Text weight="medium" tabular>
            €48.00
          </Text>
        </FlexItem>
      </Flex>
    ),
    extra: [
      { name: "direction", kind: "select", options: ["row", "column", "row-reverse", "column-reverse"], default: "row", description: "Main axis." },
      { name: "align", kind: "select", options: alignOptions, default: "center", description: "Cross-axis alignment." },
      { name: "justify", kind: "select", options: justifyOptions, default: "", description: "Main-axis distribution." },
      { name: "wrap", kind: "boolean", default: false, description: "Let items wrap onto new lines." },
      space("gap", "4", "Space between items."),
      space("p", "4", "Padding."),
    ],
    skip: ["asChild"],
    stageClassName: "w-[min(36rem,calc(100vw-6rem))]",
    code: (attrs) =>
      `<${tag("Flex", nums(attrs, "gap", "p"))}>\n  <FlexItem shrink={false}><Image … /></FlexItem>\n  <FlexItem grow>\n    <Text weight="medium">Stoneware mug, matte glaze, 350 ml</Text>\n    <Text size="sm" tone="muted">Qty 2 · ships in 2 days</Text>\n  </FlexItem>\n  <FlexItem shrink={false}><Text weight="medium" tabular>€48.00</Text></FlexItem>\n</Flex>`,
  },

  grid: {
    render: (p) => {
      const min = text(p.minItemWidth);
      return (
        <Grid
          as="ul"
          aria-label="Last 30 days"
          cols={p.cols ? (Number(p.cols) as 3) : undefined}
          minItemWidth={min ? (min as Space) : undefined}
          autoFit={lit<"fill" | "fit">(p.autoFit)}
          flow={lit<"row" | "column" | "dense" | "row-dense" | "column-dense">(p.flow)}
          gap={sp(p.gap)}
        >
          {kpis.slice(0, clamp(p.count, 6, 1, kpis.length)).map((k, i) => (
            <li key={k.label} className={`rounded-2xl border border-border p-4 ${p.wideFirst && i === 0 ? "col-span-2" : ""}`}>
              <Text size="overline" tone="muted">
                {k.label}
              </Text>
              <Text className="mt-2 text-heading-3" tabular>
                {k.value}
              </Text>
              <Text size="xs" tone="muted" tabular>
                {k.delta} vs previous 30 days
              </Text>
            </li>
          ))}
        </Grid>
      );
    },
    extra: [
      count(6, "Number of cells (1–12)."),
      { name: "cols", kind: "select", options: ["1", "2", "3", "4", "6"], default: "3", description: "Columns (responsive too: { base: 1, md: 3 })." },
      { name: "minItemWidth", kind: "text", default: "", description: "Auto tracks at least this wide (“12rem”). Wins over cols." },
      space("gap", "4", "Space between cells.", ["0", "1", "2", "3", "4", "5", "6", "8"]),
      { name: "wideFirst", kind: "boolean", default: false, description: "The first cell spans two columns (shows how flow fills the gaps)." },
    ],
    stageClassName: wide,
    code: (attrs) => `<${tag("Grid", 'as="ul"', nums(strip(attrs, "count", "wideFirst"), "gap", "cols"))}>\n  <li>…</li>\n  {/* one item per cell */}\n</Grid>`,
  },

  heading: {
    render: (p) => (
      <Heading
        level={Number(p.level || 2) as 2}
        size={lit<"display" | "statement" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6">(p.size)}
        tone={lit<"default" | "muted">(p.tone)}
        wrap={lit<"balance" | "pretty" | "none">(p.wrap)}
        truncate={p.truncate as boolean}
      >
        {text(p.children)}
      </Heading>
    ),
    extra: [
      { name: "children", kind: "text", default: "Linen that softens with every wash", description: "The heading text." },
      { name: "level", kind: "select", options: ["1", "2", "3", "4", "5", "6"], default: "2", description: "The element, h1 to h6. size changes only the look." },
    ],
    skip: ["asChild"],
    stageClassName: "w-[min(40rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("Heading", nums(strip(attrs, "children"), "level"))}>${text(v.children)}</Heading>`,
  },

  highlight: {
    render: (p) => {
      const q = text(p.query);
      const matches = products.filter((x) => (p.caseSensitive ? x.includes(q.trim()) : x.toLowerCase().includes(q.trim().toLowerCase())));
      const tone = lit<"default" | "ai" | "muted">(p.tone);
      return (
        <Stack gap={3}>
          <ul className="grid gap-1.5 text-body-sm">
            {(q.trim() && matches.length ? matches : products).map((x) => (
              <li key={x}>
                <HighlightText text={x} query={q} tone={tone} caseSensitive={p.caseSensitive as boolean} />
              </li>
            ))}
          </ul>
          <Text size="sm" tone="subtle">
            The agent changed <Highlight tone={tone}>the return window to 30 days</Highlight>.
          </Text>
        </Stack>
      );
    },
    extra: [
      { name: "query", kind: "text", default: "linen", description: "HighlightText query: the matches get marked." },
      { name: "caseSensitive", kind: "boolean", default: false, description: "HighlightText caseSensitive." },
    ],
    stageClassName: "w-[min(22rem,calc(100vw-6rem))]",
    code: (attrs, v) => {
      const a = strip(attrs, "query", "caseSensitive");
      return `<${tag("HighlightText", 'text="Linen overshirt"', `query=${JSON.stringify(text(v.query))}`, v.caseSensitive ? "caseSensitive" : "", a)} />\n\n<Text>The agent changed <${tag("Highlight", a)}>the return window to 30 days</Highlight>.</Text>`;
    },
  },

  "inline-code": {
    render: (p) => (
      <Text>
        Run <InlineCode variant={lit<"default" | "plain">(p.variant)}>{text(p.children)}</InlineCode>, then import it from{" "}
        <InlineCode variant={lit<"default" | "plain">(p.variant)}>@/components/ui/grid</InlineCode>.
      </Text>
    ),
    extra: [{ name: "children", kind: "text", default: "pnpm dlx kairos-ds add grid", description: "The code." }],
    stageClassName: "w-[min(30rem,calc(100vw-6rem))]",
  },

  // The menu variant opens on click only (no open prop): the stage shows the trigger.
  "language-switcher": {
    render: (p) => (
      <LanguageSwitcher
        languages={languages.map((l) => ({ code: l.code, label: l.label, hint: p.hints ? l.hint : undefined, flag: p.flags ? <span className="text-body leading-none">{l.flag}</span> : undefined }))}
        defaultValue={text(p.defaultValue) || undefined}
        variant={lit<"menu" | "list">(p.variant)}
        display={lit<"code" | "name">(p.display)}
        label={text(p.label) || undefined}
        align={lit<"start" | "center" | "end">(p.align)}
        triggerVariant={lit<"ghost" | "outline" | "secondary">(p.triggerVariant)}
      />
    ),
    extra: [
      { name: "defaultValue", kind: "select", options: languages.map((l) => l.code), default: "en", description: "The selected language." },
      { name: "triggerVariant", kind: "select", options: ["ghost", "outline", "secondary"], default: "outline", description: "Menu variant: the trigger button's variant." },
      { name: "hints", kind: "boolean", default: true, description: "Each language's English name beside its own (menu only)." },
      { name: "flags", kind: "boolean", default: false, description: "A flag per language. Languages are not countries: use with care." },
    ],
    code: (attrs, v) =>
      `const languages = [\n  { code: "en", label: "English"${v.flags ? ', flag: "🇬🇧"' : ""} },\n  { code: "es", label: "Español"${v.hints ? ', hint: "Spanish"' : ""}${v.flags ? ', flag: "🇪🇸"' : ""} },\n  // …\n];\n\n<${tag("LanguageSwitcher", "languages={languages}", strip(attrs, "hints", "flags"))} />`,
  },

  link: {
    render: (p) => (
      <Text>
        Read the{" "}
        <Link
          href={text(p.href) || "#"}
          onClick={noNav}
          variant={lit<"inline" | "standalone" | "muted">(p.variant)}
          underline={lit<"always" | "hover" | "none">(p.underline)}
          external={p.external ? true : undefined}
          showExternalIcon={p.showExternalIcon as boolean}
        >
          {text(p.children)}
        </Link>{" "}
        before sending anything back.
      </Text>
    ),
    extra: [
      { name: "children", kind: "text", default: "returns policy", description: "The link text." },
      { name: "href", kind: "text", default: "/help/returns", description: "An absolute http(s) URL counts as external on its own." },
    ],
    override: { external: { description: "Opens in a new tab, with an icon and a note for screen readers. Off: detected from href." } },
    skip: ["asChild", "labels"],
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("Link", `href=${JSON.stringify(text(v.href))}`, strip(attrs, "children", "href"))}>${text(v.children)}</Link>`,
  },

  menubar: {
    render: (p) => (
      <div className="grid h-80 content-start">
        <Menubar loop={p.loop as boolean} defaultValue={p.open === "none" ? undefined : text(p.open)}>
          <MenubarMenu value="file">
            <MenubarTrigger>File</MenubarTrigger>
            <MenubarContent onInteractOutside={p.open === "none" ? undefined : keepOpen}>
              <MenubarItem>
                <Plus strokeWidth={1.75} />
                New eval<MenubarShortcut>⌘N</MenubarShortcut>
              </MenubarItem>
              <MenubarItem>
                <FolderOpen strokeWidth={1.75} />
                Open dataset…<MenubarShortcut>⌘O</MenubarShortcut>
              </MenubarItem>
              <MenubarSub>
                <MenubarSubTrigger>
                  <Download strokeWidth={1.75} />
                  Export results
                </MenubarSubTrigger>
                <MenubarSubContent>
                  <MenubarItem>CSV</MenubarItem>
                  <MenubarItem>JSONL</MenubarItem>
                </MenubarSubContent>
              </MenubarSub>
              <MenubarSeparator />
              <MenubarItem>
                <Share2 strokeWidth={1.75} />
                Share<MenubarShortcut>⇧⌘S</MenubarShortcut>
              </MenubarItem>
              <MenubarItem variant={lit<"default" | "destructive">(p.variant)}>
                <CircleStop strokeWidth={1.75} />
                Delete eval
              </MenubarItem>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu value="run">
            <MenubarTrigger>
              <Play strokeWidth={1.75} />
              Run
            </MenubarTrigger>
            <MenubarContent onInteractOutside={p.open === "none" ? undefined : keepOpen}>
              <MenubarItem>
                Run all cases<MenubarShortcut>⌘↵</MenubarShortcut>
              </MenubarItem>
              <MenubarItem>Run failed only</MenubarItem>
              <MenubarItem disabled>Resume</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu value="model">
            <MenubarTrigger>Model</MenubarTrigger>
            <MenubarContent onInteractOutside={p.open === "none" ? undefined : keepOpen}>
              <MenubarLabel>Grader</MenubarLabel>
              <MenubarRadioGroup defaultValue="kairos-1">
                <MenubarRadioItem value="kairos-1">kairos-1</MenubarRadioItem>
                <MenubarRadioItem value="kairos-1-mini">kairos-1-mini</MenubarRadioItem>
                <MenubarRadioItem value="human">Human review</MenubarRadioItem>
              </MenubarRadioGroup>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu value="view">
            <MenubarTrigger>View</MenubarTrigger>
            <MenubarContent onInteractOutside={p.open === "none" ? undefined : keepOpen}>
              <MenubarCheckboxItem defaultChecked>Token counts</MenubarCheckboxItem>
              <MenubarCheckboxItem>Reasoning traces</MenubarCheckboxItem>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>
      </div>
    ),
    extra: [{ name: "open", kind: "select", options: ["none", "file", "run", "model", "view"], default: "file", description: "The menu open on the stage (defaultValue)." }],
    override: { variant: { description: "MenubarItem variant, on “Delete eval”." } },
    code: (_a, v) =>
      `<${tag("Menubar", v.open && v.open !== "none" ? `defaultValue="${String(v.open)}"` : "", v.loop ? "" : "loop={false}")}>\n  <MenubarMenu value="file">\n    <MenubarTrigger>File</MenubarTrigger>\n    <MenubarContent>\n      <MenubarItem>New eval<MenubarShortcut>⌘N</MenubarShortcut></MenubarItem>\n      <MenubarSeparator />\n      <${tag("MenubarItem", v.variant && v.variant !== "default" ? `variant="${String(v.variant)}"` : "")}>Delete eval</MenubarItem>\n    </MenubarContent>\n  </MenubarMenu>\n  {/* Run, Model, View */}\n</Menubar>`,
  },

  // MobileNavContent is a modal sheet: the stage shows the bar with its trigger.
  masonry: {
    render: (p) => {
      const n = clamp(p.count, 10, 1, masonryTiles.length);
      const photos = p.content !== "cards";
      return (
        <Masonry
          aria-label={photos ? "Porto, spring week" : "Spring shoot board"}
          minColumnWidth={sp(p.minColumnWidth)}
          columns={p.columns ? Number(p.columns) : undefined}
          gap={sp(p.gap)}
          dense={p.dense as boolean}
        >
          {masonryTiles.slice(0, n).map((t, i) => (
            <MasonryItem key={t.seed} featured={p.featured ? i === 0 || i === 5 : false}>
              {photos ? (
                <MasonryImage src={photo(t.seed, t.w / 2, t.h / 2)} width={t.w} height={t.h} alt={t.alt} />
              ) : (
                <div className="grid gap-1.5 rounded-2xl border border-border bg-card p-4">
                  <Text size="sm" weight="semibold">
                    {t.title}
                  </Text>
                  <Text size="sm" tone="muted">
                    {t.note}
                  </Text>
                </div>
              )}
            </MasonryItem>
          ))}
        </Masonry>
      );
    },
    extra: [
      count(10, "Number of tiles (1–12)."),
      { name: "content", kind: "select", options: ["photos", "cards"], default: "photos", description: "What the tiles hold (playground only)." },
      { name: "featured", kind: "boolean", default: true, description: "Feature the 1st and 6th tiles: two columns wide." },
      { name: "minColumnWidth", kind: "select", options: ["8rem", "10rem", "12rem", "14rem", "18rem"], default: "10rem", description: "Columns as many as fit, none narrower than this." },
      { name: "columns", kind: "select", options: ["1", "2", "3", "4", "5"], default: "", description: "Force a column count. Wins over minColumnWidth." },
      space("gap", "3", "Space between tiles.", ["0", "1", "2", "3", "4", "5", "6", "8"]),
    ],
    skip: ["as / asChild"],
    stageClassName: wide,
    code: (attrs, v) =>
      `<${tag("Masonry", 'aria-label="Porto, spring week"', nums(strip(attrs, "count", "content", "featured"), "gap", "columns"))}>\n  <MasonryItem${v.featured ? " featured" : ""}>\n    <MasonryImage src="/photos/harbour.jpg" width={1200} height={1500} alt="Fishing boats at dawn" />\n  </MasonryItem>\n  <MasonryItem>\n    <MasonryImage src="/photos/tiles.jpg" width={1200} height={1200} alt="Azulejo tiles" />\n  </MasonryItem>\n  {/* … */}\n</Masonry>`,
  },

  "mobile-nav": {
    render: (p) => (
      <div className="flex h-16 items-center justify-between rounded-2xl border border-border bg-background px-4">
        <span className="inline-flex items-center gap-2 font-display text-heading-4 font-bold">
          <Rocket className="size-5" strokeWidth={1.75} />
          Northwind
        </span>
        <MobileNav>
          <MobileNavTrigger label={text(p.label) || undefined} showLabel={p.showLabel as boolean} />
          <MobileNavContent variant={lit<"fullscreen" | "sheet">(p.variant)} side={lit<"left" | "right">(p.side)} brand={p.brand ? <span className="font-display text-heading-4 font-bold">Northwind</span> : undefined}>
            <MobileNavBody>
              <MobileNavSection title="Product">
                {siteProduct.map((item) => (
                  <MobileNavLink key={item.href} nested href={item.href} onClick={noNav}>
                    {item.icon}
                    {item.title}
                  </MobileNavLink>
                ))}
              </MobileNavSection>
              {["Pricing", "Customers", "Docs"].map((label) => (
                <MobileNavLink key={label} href={`#${label.toLowerCase()}`} active={label === "Pricing"} onClick={noNav}>
                  {label}
                </MobileNavLink>
              ))}
            </MobileNavBody>
            <MobileNavFooter>
              <Button variant="outline" size="lg">
                Sign in
              </Button>
              <Button size="lg">Start free</Button>
            </MobileNavFooter>
          </MobileNavContent>
        </MobileNav>
      </div>
    ),
    extra: [
      { name: "label", kind: "text", default: "Menu", description: "MobileNavTrigger label (its accessible name)." },
      { name: "showLabel", kind: "boolean", default: false, description: "MobileNavTrigger showLabel: the label beside the icon." },
      { name: "brand", kind: "boolean", default: true, description: "MobileNavContent brand, at the top of the panel." },
    ],
    override: { variant: { description: "MobileNavContent variant. Press the trigger to open it." }, side: { description: "MobileNavContent side (sheet variant)." } },
    stageClassName: "w-[min(23.5rem,calc(100vw-6rem))]",
    code: (_a, v) => {
      const content = tag(
        "MobileNavContent",
        v.variant && v.variant !== "fullscreen" ? `variant="${String(v.variant)}"` : "",
        v.side && v.side !== "right" ? `side="${String(v.side)}"` : "",
        v.brand ? "brand={<Logo />}" : "",
      );
      const trigger = tag("MobileNavTrigger", text(v.label) && v.label !== "Menu" ? `label=${JSON.stringify(text(v.label))}` : "", v.showLabel ? "showLabel" : "");
      return `<MobileNav>\n  <${trigger} />\n  <${content}>\n    <MobileNavBody>\n      <MobileNavSection title="Product">\n        <MobileNavLink nested href="/agents">Agent kit</MobileNavLink>\n      </MobileNavSection>\n      <MobileNavLink href="/pricing" active>Pricing</MobileNavLink>\n    </MobileNavBody>\n    <MobileNavFooter>\n      <Button variant="outline" size="lg">Sign in</Button>\n      <Button size="lg">Start free</Button>\n    </MobileNavFooter>\n  </MobileNavContent>\n</MobileNav>`;
    },
  },

  "navigation-menu": {
    render: (p) => <NavigationMenuStage {...p} />,
    extra: [{ name: "open", kind: "select", options: ["none", "product", "developers"], default: "product", description: "The item open on the stage (defaultValue)." }],
    override: { active: { default: true, description: "NavigationMenuLink active, on “Pricing” (the current page)." } },
    stageClassName: medium,
    code: (_a, v) =>
      `<${tag("NavigationMenu", v.open && v.open !== "none" ? `defaultValue="${String(v.open)}"` : "", v.viewport ? "" : "viewport={false}", v.delayDuration && v.delayDuration !== "200" ? `delayDuration={${String(v.delayDuration)}}` : "")}>\n  <NavigationMenuList>\n    <NavigationMenuItem value="product">\n      <NavigationMenuTrigger>Product</NavigationMenuTrigger>\n      <NavigationMenuContent>\n        <NavigationMenuLink href="/agents">Agents</NavigationMenuLink>\n      </NavigationMenuContent>\n    </NavigationMenuItem>\n    <NavigationMenuItem>\n      <${tag("NavigationMenuLink", 'href="/pricing"', v.active ? "active" : "", "className={navigationMenuTriggerStyle()}")}>Pricing</NavigationMenuLink>\n    </NavigationMenuItem>\n  </NavigationMenuList>\n</NavigationMenu>`,
  },

  "page-header": {
    render: (p) => {
      const header = (
        <PageHeader size={lit<"default" | "large">(p.size)} bordered={p.bordered as boolean}>
          {p.breadcrumb ? (
            <PageHeaderBreadcrumb>
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem>
                    <BreadcrumbLink href="#" onClick={noNav}>
                      Store
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbLink href="#" onClick={noNav}>
                      Orders
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbPage>#1042</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
            </PageHeaderBreadcrumb>
          ) : null}
          <PageHeaderContent>
            {p.eyebrow ? <PageHeaderEyebrow>Order · placed 14 Dec, 09:41</PageHeaderEyebrow> : null}
            <PageHeaderTitle as="h2">{text(p.title)}</PageHeaderTitle>
            {text(p.description) ? <PageHeaderDescription>{text(p.description)}</PageHeaderDescription> : null}
            {p.meta ? (
              <PageHeaderMeta>
                <Badge variant="success">Paid</Badge>
                <Badge variant="outline">Unfulfilled</Badge>
                <span className="tabular-nums">€128.00</span>
              </PageHeaderMeta>
            ) : null}
          </PageHeaderContent>
          {p.actions ? (
            <PageHeaderActions>
              <Button variant="outline" size="sm">
                Refund
              </Button>
              <Button size="sm">Fulfil order</Button>
            </PageHeaderActions>
          ) : null}
          {p.tabs ? (
            <PageHeaderTabs>
              <TabsList aria-label="Order sections">
                <TabsTrigger value="details">Details</TabsTrigger>
                <TabsTrigger value="timeline">Timeline</TabsTrigger>
                <TabsTrigger value="notes">Notes</TabsTrigger>
              </TabsList>
            </PageHeaderTabs>
          ) : null}
        </PageHeader>
      );
      return p.tabs ? <Tabs defaultValue="details">{header}</Tabs> : header;
    },
    extra: [
      { name: "title", kind: "text", default: "Order #1042", description: "PageHeaderTitle." },
      { name: "description", kind: "text", default: "Two items for Marta Ruiz, shipping to Porto.", description: "PageHeaderDescription (empty hides it)." },
      { name: "breadcrumb", kind: "boolean", default: true, description: "PageHeaderBreadcrumb." },
      { name: "eyebrow", kind: "boolean", default: true, description: "PageHeaderEyebrow." },
      { name: "meta", kind: "boolean", default: true, description: "PageHeaderMeta: badges and figures." },
      { name: "actions", kind: "boolean", default: true, description: "PageHeaderActions." },
      { name: "tabs", kind: "boolean", default: false, description: "PageHeaderTabs (inside a Tabs)." },
    ],
    stageClassName: wide,
    code: (attrs, v) => {
      const lines = [
        v.breadcrumb ? "  <PageHeaderBreadcrumb><Breadcrumb>…</Breadcrumb></PageHeaderBreadcrumb>" : "",
        "  <PageHeaderContent>",
        v.eyebrow ? "    <PageHeaderEyebrow>Order · placed 14 Dec, 09:41</PageHeaderEyebrow>" : "",
        `    <PageHeaderTitle>${text(v.title)}</PageHeaderTitle>`,
        text(v.description) ? `    <PageHeaderDescription>${text(v.description)}</PageHeaderDescription>` : "",
        v.meta ? '    <PageHeaderMeta><Badge variant="success">Paid</Badge> €128.00</PageHeaderMeta>' : "",
        "  </PageHeaderContent>",
        v.actions ? '  <PageHeaderActions>\n    <Button variant="outline" size="sm">Refund</Button>\n    <Button size="sm">Fulfil order</Button>\n  </PageHeaderActions>' : "",
        v.tabs ? "  <PageHeaderTabs><TabsList>…</TabsList></PageHeaderTabs>" : "",
      ].filter(Boolean);
      const out = `<${tag("PageHeader", strip(attrs, "title", "description", "breadcrumb", "eyebrow", "meta", "actions", "tabs"))}>\n${lines.join("\n")}\n</PageHeader>`;
      return v.tabs ? `<Tabs defaultValue="details">\n${indent(out)}\n</Tabs>` : out;
    },
  },

  pagination: {
    render: (p) => <PaginationStage {...p} />,
    extra: [
      { name: "page", kind: "number", default: "3", description: "The current page." },
      { name: "total", kind: "number", default: "65", description: "Number of pages." },
      { name: "siblings", kind: "number", default: "1", description: "getPaginationRange siblings: pages shown either side of the current one." },
      { name: "edges", kind: "boolean", default: true, description: "PaginationPrevious and PaginationNext." },
    ],
    override: { size: { description: "PaginationLink size, for the numbered links." } },
    skip: ["isActive", "asChild", "labels"],
    code: (_a, v) =>
      `const range = getPaginationRange(page, ${String(v.total || 1)}${v.siblings && v.siblings !== "1" ? `, ${String(v.siblings)}` : ""});\n\n<Pagination>\n  <PaginationContent>${v.edges ? '\n    <PaginationItem><PaginationPrevious href={`?page=${page - 1}`} /></PaginationItem>' : ""}\n    {range.map((p) =>\n      typeof p === "number" ? (\n        <PaginationItem key={p}>\n          <${tag("PaginationLink", "href={`?page=${p}`}", v.size && v.size !== "icon" ? `size="${String(v.size)}"` : "", "isActive={p === page}")}>{p}</PaginationLink>\n        </PaginationItem>\n      ) : (\n        <PaginationItem key={p}><PaginationEllipsis /></PaginationItem>\n      ),\n    )}${v.edges ? '\n    <PaginationItem><PaginationNext href={`?page=${page + 1}`} /></PaginationItem>' : ""}\n  </PaginationContent>\n</Pagination>`,
  },

  prose: {
    render: (p) => (
      <Prose as="article" size={lit<"sm" | "md" | "lg">(p.size)} measure={p.measure as boolean}>
        <h2>Caring for linen</h2>
        <p>
          Linen gets better with use. Wash it at <strong>40°C</strong> with a mild detergent, skip the softener, and dry it on a line rather than in a machine. Read the{" "}
          <a href="#care" onClick={noNav}>
            full care guide
          </a>{" "}
          for stains.
        </p>
        <ul>
          <li>Turn garments inside out to protect the colour.</li>
          <li>Iron while slightly damp, or not at all.</li>
        </ul>
        <blockquote>We stopped ironing. The creases are the point.</blockquote>
        <h3>Sizes</h3>
        <table>
          <thead>
            <tr>
              <th>Size</th>
              <th>Chest</th>
              <th>Length</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>S</td>
              <td>104 cm</td>
              <td>72 cm</td>
            </tr>
            <tr>
              <td>M</td>
              <td>110 cm</td>
              <td>74 cm</td>
            </tr>
          </tbody>
        </table>
        <p>
          Order codes look like <code>ATL-1042</code>; quote yours when you write to us.
        </p>
      </Prose>
    ),
    skip: ["asChild"],
    stageClassName: wide,
    code: (attrs) => `<${tag("Prose", 'as="article"', attrs)}>\n  <h2>Caring for linen</h2>\n  <p>Linen gets better with use…</p>\n  <ul>…</ul>\n  <blockquote>We stopped ironing. The creases are the point.</blockquote>\n</Prose>`,
  },

  resizable: {
    render: (p) => {
      const three = p.panels === "3";
      const withHandle = p.withHandle as boolean;
      return (
        <div className="h-80 overflow-hidden rounded-2xl border border-border bg-card">
          <ResizablePanelGroup orientation={lit<"horizontal" | "vertical">(p.orientation)}>
            <ResizablePanel defaultSize={three ? "30" : "38"} minSize="20">
              <div className="grid h-full content-start gap-3 overflow-hidden p-4 text-body-sm">
                <span className="font-display text-heading-4">Chat</span>
                <p>Make the hero headline shorter and keep the price visible.</p>
                <p className="text-muted-foreground">Done. Headline is now 6 words; price moved above the fold.</p>
              </div>
            </ResizablePanel>
            <ResizableHandle withHandle={withHandle} aria-label="Resize chat and preview" />
            <ResizablePanel minSize="20">
              <div className="grid h-full place-content-center gap-1 bg-background p-4 text-center">
                <span className="font-display text-heading-3 text-balance">Ship calmer software.</span>
                <span className="text-caption text-muted-foreground">Preview · from $12/mo</span>
              </div>
            </ResizablePanel>
            {three ? <ResizableHandle withHandle={withHandle} aria-label="Resize preview and terminal" /> : null}
            {three ? (
              <ResizablePanel defaultSize="25" minSize="15">
                <pre className="h-full overflow-auto bg-ink p-3 font-mono text-code text-ink-foreground">$ pnpm build{"\n"}✓ Compiled in 4.1 s</pre>
              </ResizablePanel>
            ) : null}
          </ResizablePanelGroup>
        </div>
      );
    },
    extra: [{ name: "panels", kind: "select", options: ["2", "3"], default: "2", description: "Number of panels." }],
    override: { withHandle: { default: true, description: "ResizableHandle withHandle: a visible grip." }, orientation: { description: "ResizablePanelGroup orientation." } },
    stageClassName: medium,
    code: (_a, v) => {
      const handle = `<${tag("ResizableHandle", v.withHandle ? "withHandle" : "")} />`;
      return `<${tag("ResizablePanelGroup", v.orientation && v.orientation !== "horizontal" ? `orientation="${String(v.orientation)}"` : "")}>\n  <ResizablePanel defaultSize="${v.panels === "3" ? "30" : "38"}" minSize="20">Chat</ResizablePanel>\n  ${handle}\n  <ResizablePanel minSize="20">Preview</ResizablePanel>${v.panels === "3" ? `\n  ${handle}\n  <ResizablePanel defaultSize="25" minSize="15">Terminal</ResizablePanel>` : ""}\n</ResizablePanelGroup>`;
    },
  },

  "scroll-area": {
    render: (p) => {
      const o = lit<"vertical" | "horizontal" | "both">(p.orientation) ?? "vertical";
      const msgs = ["read_file src/auth/session.ts", 'grep "getSession" src/ --include=*.ts --line-number --context=2', "edit src/auth/session.ts (+12 −30)", "run pnpm test auth", "tests passed (48)"];
      const lines = Array.from({ length: clamp(p.count, 40, 1, 200) }, (_, i) => `T+00:${String(i % 60).padStart(2, "0")}.${i % 10}  ${msgs[i % msgs.length]}`);
      return (
        <ScrollArea
          orientation={o}
          type={lit<"auto" | "always" | "scroll" | "hover">(p.type)}
          className={`rounded-xl bg-ink text-ink-foreground ${o === "horizontal" ? "" : "h-64"}`}
          viewportProps={{ "aria-label": "Run log" }}
        >
          <pre className={`p-4 font-mono text-code leading-relaxed ${o === "vertical" ? "whitespace-pre-wrap" : "w-max"}`}>{(o === "horizontal" ? lines.slice(0, 6) : lines).join("\n")}</pre>
        </ScrollArea>
      );
    },
    extra: [count(40, "Number of log lines.")],
    override: { type: { description: "When the scrollbars show." } },
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (attrs) => `<${tag("ScrollArea", strip(attrs, "count"), 'className="h-64"', 'viewportProps={{ "aria-label": "Run log" }}')}>\n  <pre>{log}</pre>\n</ScrollArea>`,
  },

  "search-autocomplete": {
    render: (p) => (
      <SearchAutocomplete
        aria-label="Search the workspace"
        groups={searchGroups}
        getSuggestions={getSuggestions}
        recentKey={null}
        defaultValue={text(p.defaultValue) || undefined}
        placeholder={text(p.placeholder) || undefined}
        size={lit<"md" | "lg">(p.size)}
        icon={p.icon as ReactNode}
        highlightTone={lit<"muted" | "default" | "ai">(p.highlightTone)}
        onSearch={() => {}}
        onNavigate={() => {}}
      />
    ),
    extra: [
      { name: "placeholder", kind: "text", default: "Search docs, products, people", description: "The field's placeholder. Type “no” or “ne” for suggestions." },
      { name: "defaultValue", kind: "text", default: "", description: "The query it starts with." },
    ],
    nodes: { icon: <Search /> },
    nodeCode: { icon: "<Search />" },
    override: { icon: { description: "Replace the leading search icon (off: the default one)." } },
    stageClassName: "w-[min(32rem,calc(100vw-6rem))]",
    code: (attrs) => `<${tag("SearchAutocomplete", 'aria-label="Search the workspace"', "groups={groups}", "getSuggestions={search}", attrs)} />`,
  },

  section: {
    render: (p) => {
      const c = text(p.container);
      return (
        <div className="overflow-hidden rounded-2xl border border-border">
          <Section
            aria-labelledby="pg-section-title"
            spacing={lit<"none" | "sm" | "md" | "lg" | "xl">(p.spacing)}
            tone={lit<"default" | "muted" | "card" | "ink">(p.tone)}
            rule={lit<"none" | "top" | "bottom" | "both">(p.rule)}
            gutter={lit<"none" | "sm" | "md" | "lg">(p.gutter)}
            container={c === "false" ? false : lit<"xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "prose" | "full">(c)}
          >
            <Stack gap={3} align="start">
              <Text size="overline" tone={p.tone === "ink" ? "inherit" : "muted"}>
                Spring collection
              </Text>
              <Heading id="pg-section-title" level={2} size="statement">
                Linen that softens with every wash.
              </Heading>
              <Button size="sm">Shop the collection</Button>
            </Stack>
          </Section>
        </div>
      );
    },
    extra: [{ name: "container", kind: "select", options: ["xs", "sm", "md", "lg", "xl", "2xl", "prose", "full", "false"], default: "md", description: "The inner Container size; false leaves it out." }],
    skip: ["asChild"],
    stageClassName: wide,
    code: (attrs, v) =>
      `<${tag("Section", strip(attrs, "container"), v.container === "false" ? "container={false}" : v.container && v.container !== "xl" ? `container="${String(v.container)}"` : "")}>\n  <Text size="overline" tone="muted">Spring collection</Text>\n  <Heading level={2} size="statement">Linen that softens with every wash.</Heading>\n  <Button size="sm">Shop the collection</Button>\n</Section>`,
  },

  separator: {
    render: (p) => {
      const decorative = p.decorative as boolean;
      return p.orientation === "vertical" ? (
        <div className="flex h-5 items-center justify-center gap-3 text-body-sm text-muted-foreground">
          <span>3 files</span>
          <Separator orientation="vertical" decorative={decorative} />
          <span>38 s</span>
          <Separator orientation="vertical" decorative={decorative} />
          <span>passing</span>
        </div>
      ) : (
        <div className="text-body-sm">
          <p>Run 42</p>
          <Separator className="my-3" decorative={decorative} />
          <p className="text-muted-foreground">3 files changed, tests passing.</p>
        </div>
      );
    },
    stageClassName: "w-[min(20rem,calc(100vw-6rem))]",
  },

  "show-more": {
    render: (p) => (
      <div className="grid gap-2">
        <h3 className="font-display text-heading-4">About this place</h3>
        <ShowMore
          lines={typeof p.lines === "number" ? p.lines : undefined}
          moreLabel={text(p.moreLabel) || undefined}
          lessLabel={text(p.lessLabel) || undefined}
          defaultExpanded={p.defaultExpanded as boolean}
          className="text-body text-muted-foreground"
        >
          A bright two-bedroom flat on the third floor of a 1920s building, five minutes from the market and the beach. The kitchen has everything you need for long dinners, the balcony catches the evening sun, and the street is
          quiet after ten. Bikes are in the courtyard, the Wi-Fi reaches every room, and we leave a map of our favourite bakeries on the table.
        </ShowMore>
      </div>
    ),
    extra: [
      { name: "moreLabel", kind: "text", default: "Read more", description: "The button while collapsed." },
      { name: "lessLabel", kind: "text", default: "Show less", description: "The button while expanded." },
      { name: "defaultExpanded", kind: "boolean", default: false, description: "Start expanded." },
    ],
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (attrs) => `<${tag("ShowMore", attrs)}>\n  A bright two-bedroom flat on the third floor of a 1920s building…\n</ShowMore>`,
  },

  sidebar: {
    render: (p) => <SidebarStage {...p} />,
    extra: [{ name: "defaultOpen", kind: "boolean", default: true, description: "SidebarProvider defaultOpen: expanded on mount." }],
    override: {
      size: { description: "SidebarMenuButton size, for the menu items." },
      tone: { default: "moment", description: "SidebarMenuBadge tone, on “Approvals”." },
    },
    skip: ["storageKey", "isActive", "mobileTitle"],
    stageClassName: wide,
    code: (_a, v) => {
      const side = tag(
        "Sidebar",
        v.side && v.side !== "left" ? `side="${String(v.side)}"` : "",
        v.variant && v.variant !== "sidebar" ? `variant="${String(v.variant)}"` : "",
        v.collapsible && v.collapsible !== "offcanvas" ? `collapsible="${String(v.collapsible)}"` : "",
      );
      const btn = tag("SidebarMenuButton", v.size && v.size !== "md" ? `size="${String(v.size)}"` : "", 'tooltip="Runs"', "isActive");
      return `<${tag("SidebarProvider", v.defaultOpen ? "" : "defaultOpen={false}")}>\n  <${side}>\n    <SidebarHeader>…</SidebarHeader>\n    <SidebarContent>\n      <SidebarGroup>\n        <SidebarGroupLabel>Workspace</SidebarGroupLabel>\n        <SidebarMenu>\n          <SidebarMenuItem>\n            <${btn}><ListChecks /><span>Runs</span></SidebarMenuButton>\n            <SidebarMenuBadge>128</SidebarMenuBadge>\n          </SidebarMenuItem>\n          <SidebarMenuItem>\n            <SidebarMenuButton tooltip="Approvals"><Hand /><span>Approvals</span></SidebarMenuButton>\n            <${tag("SidebarMenuBadge", v.tone && v.tone !== "default" ? `tone="${String(v.tone)}"` : "")}>2</SidebarMenuBadge>\n          </SidebarMenuItem>\n        </SidebarMenu>\n      </SidebarGroup>\n    </SidebarContent>\n    <SidebarFooter>…</SidebarFooter>\n    <SidebarRail />\n  </Sidebar>\n  <SidebarInset>\n    <SidebarTrigger />\n    {/* page */}\n  </SidebarInset>\n</SidebarProvider>`;
    },
  },

  "site-header": {
    render: (p) => <SiteHeaderStage {...p} />,
    extra: [
      { name: "menu", kind: "boolean", default: true, description: "A SiteHeaderMenu (“Product”) in the nav." },
      { name: "actions", kind: "boolean", default: true, description: "SiteHeaderActions: sign in and start free." },
    ],
    stageClassName: wide,
    code: (attrs, v) =>
      `<${tag("SiteHeader", strip(attrs, "menu", "actions"))}>\n  <SiteHeaderBrand href="/"><Logo /> Northwind</SiteHeaderBrand>\n  <SiteHeaderNav>${v.menu ? '\n    <SiteHeaderMenu label="Product" columns={2}>\n      <SiteHeaderMenuItem href="/agents" title="Agent kit" description="Tool calls, approvals, timelines" icon={<Hand />} />\n    </SiteHeaderMenu>' : ""}\n    <SiteHeaderLink href="/pricing" active>Pricing</SiteHeaderLink>\n    <SiteHeaderLink href="/customers">Customers</SiteHeaderLink>\n  </SiteHeaderNav>${v.actions ? '\n  <SiteHeaderActions desktopOnly>\n    <Button variant="ghost" size="sm">Sign in</Button>\n    <Button size="sm">Start free</Button>\n  </SiteHeaderActions>' : ""}\n  <SiteHeaderMobile>\n    <MobileNav>…</MobileNav>\n  </SiteHeaderMobile>\n</SiteHeader>`,
  },

  spacer: {
    render: (p) => (
      <HStack gap={2} className="rounded-2xl border border-border px-3 py-2">
        <Text size="sm" weight="medium">
          Cart
        </Text>
        <Badge variant="outline">3</Badge>
        <Spacer size={sp(p.size)} className={p.show ? "rounded-sm bg-highlight/40" : undefined} />
        <Text size="sm" tabular>
          €86.00
        </Text>
        <Button size="sm">Checkout</Button>
      </HStack>
    ),
    extra: [
      { name: "size", kind: "select", options: spaceSteps, default: "", description: "Fixed space. Left out, it takes all the free space and pushes the rest to the end." },
      { name: "show", kind: "boolean", default: true, description: "Tint the spacer so you can see it (playground only)." },
    ],
    stageClassName: "w-[min(30rem,calc(100vw-6rem))]",
    code: (attrs) =>
      `<HStack gap={2}>\n  <Text size="sm" weight="medium">Cart</Text>\n  <Badge variant="outline">3</Badge>\n  <${tag("Spacer", nums(strip(attrs, "show"), "size"))} />\n  <Text size="sm" tabular>€86.00</Text>\n  <Button size="sm">Checkout</Button>\n</HStack>`,
  },

  "split-view": {
    render: (p) => <SplitViewStage {...p} />,
    extra: [{ name: "defaultDetailOpen", kind: "boolean", default: false, description: "Below the breakpoint, start on the detail pane." }],
    override: { listWidth: { default: "16rem" } },
    stageClassName: medium,
    code: (attrs) =>
      `<${tag("SplitView", attrs)}>\n  <SplitViewList aria-label="Tickets">…</SplitViewList>\n  <SplitViewDetail aria-label="Ticket">\n    <SplitViewBack>Tickets</SplitViewBack>\n    …\n  </SplitViewDetail>\n</SplitView>`,
  },

  stack: {
    render: (p) => {
      const rows = [
        { label: "Email notifications", value: "Daily digest" },
        { label: "Approval requests", value: "Push and email" },
        { label: "Weekly report", value: "Off" },
        { label: "Product news", value: "Monthly" },
        { label: "Security alerts", value: "Always" },
        { label: "Billing", value: "Email" },
      ];
      return (
        <Stack
          direction={lit<"column" | "row" | "column-reverse" | "row-reverse">(p.direction)}
          gap={sp(p.gap)}
          align={lit<Align>(p.align)}
          justify={lit<Justify>(p.justify)}
          divider={p.divider as boolean}
          className="rounded-2xl border border-border p-4"
        >
          {rows.slice(0, clamp(p.count, 3, 1, rows.length)).map((row) => (
            <HStack key={row.label} gap={3}>
              <Text size="sm">{row.label}</Text>
              <Spacer />
              <Text size="sm" tone="muted">
                {row.value}
              </Text>
            </HStack>
          ))}
        </Stack>
      );
    },
    extra: [
      count(3, "Number of rows (1–6)."),
      { name: "direction", kind: "select", options: ["column", "row", "column-reverse", "row-reverse"], default: "column", description: "Main axis." },
      space("gap", "4", "Space between children."),
      { name: "align", kind: "select", options: alignOptions, default: "", description: "Cross-axis alignment." },
      { name: "justify", kind: "select", options: justifyOptions, default: "", description: "Main-axis distribution." },
      { name: "divider", kind: "boolean", default: true, description: "A hairline between children (or pass your own node)." },
    ],
    skip: ["asChild"],
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (attrs) => `<${tag("Stack", nums(strip(attrs, "count"), "gap"))}>\n  <HStack gap={3}><Text size="sm">Email notifications</Text><Spacer /><Text size="sm" tone="muted">Daily digest</Text></HStack>\n  {/* … */}\n</Stack>`,
  },

  stepper: {
    render: (p) => <StepperStage {...p} />,
    extra: [
      count(4, "Number of steps (2–5)."),
      { name: "defaultValue", kind: "select", options: ["1", "2", "3", "4", "5", "6"], default: "2", description: "The current step (one past the last: all complete)." },
      { name: "descriptions", kind: "boolean", default: true, description: "StepperDescription under each title." },
    ],
    nodes: { icon: <Rocket /> },
    nodeCode: { icon: "<Download />" },
    override: {
      status: { description: "StepperItem status of the current step (overrides the derived one)." },
      disabled: { description: "StepperItem disabled, on the steps after the current one." },
      icon: { description: "StepperIndicator icon instead of the number (one per step)." },
      forceMount: { description: "Vertical: StepperContent forceMount keeps every step's detail shown." },
    },
    skip: ["step"],
    stageClassName: medium,
    code: (_a, v) => {
      const vertical = v.orientation === "vertical";
      return `<${tag("Stepper", `defaultValue={${String(v.defaultValue || 1)}}`, vertical ? 'orientation="vertical"' : "", "onValueChange={setStep}")}>\n  <${tag("StepperItem", "step={1}", v.status ? `status="${String(v.status)}"` : "", v.disabled ? "disabled" : "")}>\n    <StepperTrigger>\n      <${tag("StepperIndicator", v.icon ? "icon={<Download />}" : "")} />\n      <StepperText>\n        <StepperTitle>Connect data</StepperTitle>${v.descriptions ? "\n        <StepperDescription>Pick the sources your assistant can read.</StepperDescription>" : ""}\n      </StepperText>\n    </StepperTrigger>\n    <StepperSeparator />${vertical ? `\n    <${tag("StepperContent", v.forceMount ? "forceMount" : "")}>Google Drive and Zendesk connected</StepperContent>` : ""}\n  </StepperItem>\n  {/* one StepperItem per step */}\n</Stepper>`;
    },
  },

  "sticky-sidebar-layout": {
    render: (p) => (
      <div tabIndex={0} role="region" aria-label="Scrolling page" className={`relative h-[28rem] overflow-y-auto overscroll-contain p-4 sm:p-6 ${frame}`}>
        <StickySidebarLayout
          side={lit<"left" | "right">(p.side)}
          collapse={lit<"above" | "below" | "sheet">(p.collapse)}
          breakpoint={lit<"sm" | "md" | "lg">(p.breakpoint)}
          offset={lit<"header" | "none">(p.offset)}
          asideSpan={Number(p.asideSpan || 4) as 4}
          asideWidth={text(p.asideWidth) || undefined}
          gap={sp(p.gap)}
          top={sp(p.top)}
          label={text(p.label) || undefined}
        >
          <StickySidebarLayoutAside triggerIcon={<ListTree strokeWidth={1.75} />}>
            <nav aria-label="Sections" className="grid gap-0.5 border-s-2 border-border">
              {["Sizes and fit", "Care", "Shipping", "Returns", "Repairs"].map((s, i) => (
                <a
                  key={s}
                  href={`#pg-ssl-${i}`}
                  aria-current={i === 0 ? "location" : undefined}
                  className="-ms-0.5 border-s-2 border-transparent py-1 ps-3 text-body-sm text-muted-foreground hover:text-foreground focus-ring aria-[current=location]:border-highlight aria-[current=location]:font-semibold aria-[current=location]:text-foreground"
                >
                  {s}
                </a>
              ))}
            </nav>
            <div className="mt-6 grid gap-2 rounded-2xl bg-raised p-4">
              <Text size="sm" weight="semibold">
                Linen overshirt
              </Text>
              <Text className="font-display text-heading-3" tabular>
                €128.00
              </Text>
              <Button size="sm">Add to bag</Button>
            </div>
          </StickySidebarLayoutAside>
          <StickySidebarLayoutMain as="article">
            <Heading level={3} size="h2">
              Linen overshirt
            </Heading>
            <Text tone="muted" className="mt-2 max-w-[60ch]">
              Washed oak, horn buttons, a box pleat at the back. Everything you need to know before it arrives.
            </Text>
            {["Sizes and fit", "Care", "Shipping", "Returns", "Repairs"].map((s, i) => (
              <section key={s} id={`pg-ssl-${i}`} className="mt-8">
                <Heading level={4} size="h4">
                  {s}
                </Heading>
                <Text size="sm" tone="subtle" className="mt-2 max-w-[60ch]">
                  Orders placed before 14:00 leave the studio the same day. Thirty days to return it, free, from any post office. We mend anything we made, for life.
                </Text>
              </section>
            ))}
          </StickySidebarLayoutMain>
        </StickySidebarLayout>
      </div>
    ),
    extra: [
      { name: "asideSpan", kind: "select", options: ["2", "3", "4", "5", "6"], default: "4", description: "Aside columns out of 12 (ignored when asideWidth is set)." },
      space("gap", "8", "Space between the columns."),
      space("top", "0", "Where the aside sticks, below the offset.", edgeSteps),
    ],
    override: {
      breakpoint: { default: "sm", description: "Width of the layout (a container query) where the two columns start." },
      offset: { default: "none", description: "header: stick below the site header. The stage has none." },
      label: { default: "On this page" },
    },
    stageClassName: wide,
    code: (attrs) =>
      `<${tag("StickySidebarLayout", nums(attrs, "asideSpan", "gap", "top"))}>\n  <StickySidebarLayoutAside triggerIcon={<ListTree />}>\n    <nav aria-label="Sections">…</nav>\n  </StickySidebarLayoutAside>\n  <StickySidebarLayoutMain as="article">…</StickySidebarLayoutMain>\n</StickySidebarLayout>`,
  },

  sticky: {
    render: (p) => <StickyStage {...p} />,
    extra: [space("top", "2", "Distance from the top edge (side top).", edgeSteps), space("bottom", "0", "Distance from the bottom edge (side bottom).", edgeSteps)],
    override: { offset: { default: "none", description: "header: stick below the site header (--kairos-header-height). The stage has none." } },
    skip: ["asChild"],
    stageClassName: "w-[min(32rem,calc(100vw-6rem))]",
    code: (attrs) => `<${tag("Sticky", nums(attrs, "top", "bottom"), 'className="data-stuck:shadow-sm"')}>\n  {/* filter bar */}\n</Sticky>`,
  },

  tabs: {
    render: (p) => (
      <Tabs defaultValue="summary" orientation={lit<"horizontal" | "vertical">(p.orientation)} activationMode={lit<"automatic" | "manual">(p.activationMode)}>
        <TabsList aria-label="Run views">
          <TabsTrigger value="summary">Summary</TabsTrigger>
          <TabsTrigger value="diff" startIcon={p.icons ? <FileDiff /> : undefined}>
            Diff
          </TabsTrigger>
          <TabsTrigger value="log" startIcon={p.icons ? <ScrollText /> : undefined} disabled={p.disabled as boolean}>
            Log
          </TabsTrigger>
        </TabsList>
        <TabsContent value="summary" className="text-body-sm text-muted-foreground">
          Moved session handling into one helper.
        </TabsContent>
        <TabsContent value="diff" className="font-mono text-code text-muted-foreground">
          3 files · +42 −17
        </TabsContent>
        <TabsContent value="log" className="font-mono text-code text-muted-foreground">
          14 tool calls in 38 s
        </TabsContent>
      </Tabs>
    ),
    extra: [
      { name: "icons", kind: "boolean", default: true, description: "TabsTrigger startIcon." },
      { name: "disabled", kind: "boolean", default: false, description: "Disable the last tab." },
    ],
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${tag("Tabs", 'defaultValue="summary"', strip(attrs, "icons", "disabled"))}>\n  <TabsList aria-label="Run views">\n    <TabsTrigger value="summary">Summary</TabsTrigger>\n    <${tag("TabsTrigger", 'value="diff"', v.icons ? "startIcon={<FileDiff />}" : "")}>Diff</TabsTrigger>\n    <${tag("TabsTrigger", 'value="log"', v.icons ? "startIcon={<ScrollText />}" : "", v.disabled ? "disabled" : "")}>Log</TabsTrigger>\n  </TabsList>\n  <TabsContent value="summary">Moved session handling into one helper.</TabsContent>\n  {/* … */}\n</Tabs>`,
  },

  text: {
    render: (p) => (
      <Text
        size={lit<"lg" | "md" | "sm" | "xs" | "label" | "overline" | "inherit">(p.size)}
        tone={lit<"default" | "subtle" | "muted" | "danger" | "success" | "info" | "inherit">(p.tone)}
        weight={lit<"regular" | "medium" | "semibold" | "bold">(p.weight)}
        font={lit<"sans" | "display" | "mono" | "serif">(p.font)}
        align={lit<"start" | "center" | "end">(p.align)}
        wrap={lit<"balance" | "pretty" | "nowrap">(p.wrap)}
        truncate={p.truncate as boolean}
        tabular={p.tabular as boolean}
        lineClamp={p.lineClamp ? (Number(p.lineClamp) as 2) : undefined}
      >
        {text(p.children)}
      </Text>
    ),
    extra: [
      {
        name: "children",
        kind: "text",
        default: "Stone-washed in Porto, so the linen is soft from the first wear and softer every wash after. 2 sizes left at €128.00, ships in 1–2 days.",
        description: "The text.",
      },
      { name: "lineClamp", kind: "select", options: ["1", "2", "3", "4", "5", "6"], default: "", description: "Cut after this many lines, with an ellipsis." },
    ],
    skip: ["asChild"],
    stageClassName: "w-[min(26rem,calc(100vw-6rem))]",
    code: (attrs, v) => `<${tag("Text", nums(strip(attrs, "children"), "lineClamp"))}>${text(v.children)}</Text>`,
  },

  toolbar: {
    render: (p) => {
      const vertical = p.orientation === "vertical";
      return (
        <Toolbar aria-label="Formatting" className={vertical ? undefined : "w-[min(34rem,calc(100vw-6rem))]"} variant={lit<"plain" | "outline" | "raised">(p.variant)} size={lit<"sm" | "md">(p.size)} orientation={lit<"horizontal" | "vertical">(p.orientation)} loop={p.loop as boolean}>
          <ToolbarToggleGroup type="multiple" aria-label="Text style" defaultValue={["bold"]}>
            <ToolbarToggleItem value="bold" icon aria-label="Bold">
              <span className="font-bold">B</span>
            </ToolbarToggleItem>
            <ToolbarToggleItem value="italic" icon aria-label="Italic">
              <span className="italic">I</span>
            </ToolbarToggleItem>
            <ToolbarToggleItem value="code" icon aria-label="Code">
              <span className="font-mono text-caption">{"</>"}</span>
            </ToolbarToggleItem>
          </ToolbarToggleGroup>
          <ToolbarSeparator />
          <ToolbarButton icon aria-label="Edit">
            <Pencil />
          </ToolbarButton>
          <ToolbarButton icon aria-label="Copy">
            <Copy />
          </ToolbarButton>
          {vertical ? null : <ToolbarSpacer />}
          {p.status && !vertical ? <ToolbarText>Saved 12 s ago</ToolbarText> : null}
          {p.publish ? (
            vertical ? (
              <ToolbarButton variant="primary" icon aria-label="Publish">
                <Upload />
              </ToolbarButton>
            ) : (
              <ToolbarButton variant="primary">Publish</ToolbarButton>
            )
          ) : null}
        </Toolbar>
      );
    },
    extra: [
      { name: "status", kind: "boolean", default: true, description: "A ToolbarText (horizontal only)." },
      { name: "publish", kind: "boolean", default: true, description: "A primary ToolbarButton." },
    ],
    override: { variant: { default: "outline" } },
    code: (attrs, v) =>
      `<${tag("Toolbar", 'aria-label="Formatting"', strip(attrs, "status", "publish"))}>\n  <ToolbarToggleGroup type="multiple" aria-label="Text style">\n    <ToolbarToggleItem value="bold" icon aria-label="Bold">B</ToolbarToggleItem>\n    <ToolbarToggleItem value="italic" icon aria-label="Italic">I</ToolbarToggleItem>\n  </ToolbarToggleGroup>\n  <ToolbarSeparator />\n  <ToolbarButton icon aria-label="Edit"><Pencil /></ToolbarButton>\n  <ToolbarSpacer />${v.status ? "\n  <ToolbarText>Saved 12 s ago</ToolbarText>" : ""}${v.publish ? '\n  <ToolbarButton variant="primary">Publish</ToolbarButton>' : ""}\n</Toolbar>`,
  },

  "tree-view": {
    render: (p) => <TreeViewStage {...p} />,
    extra: [
      { name: "expanded", kind: "select", options: ["none", "some", "all"], default: "some", description: "Folders open on mount (defaultExpanded)." },
      { name: "disabled", kind: "boolean", default: false, description: "TreeItem disabled, on README.md." },
    ],
    nodes: { icon: <File />, trailing: "M" },
    nodeCode: { icon: "<File />", trailing: '"M"' },
    override: {
      icon: { default: true, description: "TreeItem icon: a node, or a function of open (folders)." },
      trailing: { default: true, description: "TreeItem trailing: a status letter or count at the end." },
    },
    skip: ["value", "label", "textValue"],
    stageClassName: "w-[min(20rem,calc(100vw-6rem))]",
    code: (_a, v) => {
      const exp = v.expanded === "none" ? "" : v.expanded === "all" ? ' defaultExpanded={["src", "src/agents", "src/tools", "evals"]}' : ' defaultExpanded={["src", "src/agents"]}';
      const folder = v.icon ? " icon={(open) => (open ? <FolderOpen /> : <Folder />)}" : "";
      const file = v.icon ? " icon={<File />}" : "";
      return `<TreeView aria-label="Files"${exp}>\n  <TreeItem value="src" label="src"${folder}>\n    <TreeItem value="src/agents" label="agents"${folder}>\n      <TreeItem value="src/agents/triage.ts" label="triage.ts"${file}${v.trailing ? ' trailing="M"' : ""} />\n    </TreeItem>\n  </TreeItem>\n  <TreeItem value="README.md" label="README.md"${file}${v.disabled ? " disabled" : ""} />\n</TreeView>`;
    },
  },

  "typography-list": {
    render: (p) => {
      const items = ["Free returns for 30 days", "Ships in 2 days from Porto", "Repairs for life, postage paid both ways", "Gift wrap on request", "Carbon-neutral delivery"];
      const icon = p.variant === "icon";
      return (
        <TypographyList variant={lit<"disc" | "decimal" | "dash" | "icon" | "none">(p.variant)} spacing={lit<"sm" | "md" | "lg">(p.spacing)} size={lit<"sm" | "md" | "lg">(p.size)} as={lit<"ul" | "ol">(p.as)}>
          {items.slice(0, clamp(p.count, 3, 1, items.length)).map((it) => (
            <TypographyListItem key={it} icon={icon ? <Check /> : undefined}>
              {it}
            </TypographyListItem>
          ))}
        </TypographyList>
      );
    },
    extra: [count(3, "Number of items (1–5).")],
    override: { as: { description: "ul or ol (decimal renders an ol on its own)." } },
    stageClassName: "w-[min(24rem,calc(100vw-6rem))]",
    code: (attrs, v) =>
      `<${tag("TypographyList", strip(attrs, "count"))}>\n  <${tag("TypographyListItem", v.variant === "icon" ? "icon={<Check />}" : "")}>Free returns for 30 days</TypographyListItem>\n  <${tag("TypographyListItem", v.variant === "icon" ? "icon={<Check />}" : "")}>Ships in 2 days from Porto</TypographyListItem>\n</TypographyList>`,
  },

  "visually-hidden": {
    render: (p) => (
      <Stack gap={4} align="center">
        {p.focusable ? (
          <VisuallyHidden focusable>
            <a href="#pg-vh-main" className="rounded-full bg-primary px-4 py-2 text-label text-primary-foreground focus-ring">
              Skip to content
            </a>
          </VisuallyHidden>
        ) : null}
        <HStack gap={1}>
          <Button size="icon" variant="outline">
            <Download />
            <VisuallyHidden>{text(p.children)}</VisuallyHidden>
          </Button>
          <Button size="icon" variant="outline">
            <Upload />
            <VisuallyHidden>Upload a receipt</VisuallyHidden>
          </Button>
        </HStack>
        <Text id="pg-vh-main" size="xs" tone="muted" className="max-w-[30ch] text-center">
          Screen readers and agents hear “{text(p.children)}”.{p.focusable ? " Press Tab to reveal the skip link." : ""}
        </Text>
      </Stack>
    ),
    extra: [{ name: "children", kind: "text", default: "Download invoice for order #1042", description: "The hidden label of the first button." }],
    override: { focusable: { description: "Visible while focused: here a skip link above the buttons. Press Tab on the stage." } },
    skip: ["asChild"],
    code: (_a, v) =>
      `${v.focusable ? '<VisuallyHidden focusable>\n  <a href="#main">Skip to content</a>\n</VisuallyHidden>\n\n' : ""}<Button size="icon" variant="outline">\n  <Download />\n  <VisuallyHidden>${text(v.children)}</VisuallyHidden>\n</Button>`,
  },
  "audio-player": {
    render: (p) => {
      const n = clamp(p.tracks, 3, 0, demoAudio.length);
      const list = demoAudio.slice(0, n).map((t) => ({ ...t, cover: p.cover ? t.cover : undefined, lyrics: p.lyrics ? t.lyrics : undefined }));
      return (
        <AudioPlayer
          key={`${n}-${String(p.defaultRepeat)}-${String(p.speed)}-${String(p.defaultShowLyrics)}`}
          playlist={list}
          layout={(text(p.layout) || "full") as "full" | "compact" | "minimal"}
          showSkip={p.showSkip as boolean}
          showRepeat={p.showRepeat as boolean}
          showShuffle={p.showShuffle as boolean}
          showPlaylist={p.showPlaylist as boolean}
          showVolume={p.showVolume as boolean}
          showLyricsButton={p.showLyricsButton as boolean}
          defaultShowLyrics={p.defaultShowLyrics as boolean}
          defaultRepeat={(text(p.defaultRepeat) || "off") as "off" | "all" | "one"}
          playbackRates={p.speed ? [1, 1.25, 1.5, 2] : undefined}
        />
      );
    },
    extra: [
      { name: "tracks", kind: "number", default: "3", description: "Tracks in the playlist (0–3). 0 shows the empty state." },
      { name: "cover", kind: "boolean", default: true, description: "Tracks with cover art (playground only: leave cover out of the tracks)." },
      { name: "defaultRepeat", kind: "select", options: ["off", "all", "one"], default: "off", description: "Repeat mode at start." },
      { name: "speed", kind: "boolean", default: false, description: "A speed button: playbackRates={[1, 1.25, 1.5, 2]}." },
      { name: "lyrics", kind: "boolean", default: true, description: "Tracks with synced lyrics (two inline LRC, one .lrc file fetched when shown). Playground only: leave lyrics out of the tracks." },
    ],
    override: {
      showSkip: { default: true },
      showRepeat: { default: true },
      showVolume: { default: true },
      showPlaylist: { default: true },
      showLyricsButton: { default: true },
    },
    skip: ["preload"],
    stageClassName: "w-[min(28rem,calc(100vw-6rem))]",
    code: (attrs, v) => {
      const rest = strip(attrs, "tracks", "cover", "speed", "lyrics");
      const speed = v.speed ? " playbackRates={[1, 1.25, 1.5, 2]}" : "";
      return `<AudioPlayer\n  playlist={tracks} ${rest}${speed}\n/>\n\n// const tracks = [{ src: "/audio/pine-morning.m4a", title: "Pine morning", artist: "Kairos ensemble"${v.cover ? ', cover: "/covers/pine.jpg"' : ""}${v.lyrics ? ', lyrics: "[00:00.50]Light comes slow through the pines\\n…"' : ""} }, …]`;
    },
  },

  video: {
    render: (p) => {
      const n = clamp(p.videos, 1, 1, 3);
      const captions = demoSubtitles;
      const subtitle = text(p.defaultSubtitle) || "off";
      const playlist =
        n > 1
          ? [
              { src: demoVideo.src, title: "1. The agent asks before it refunds", poster: demoVideo.poster, tracks: captions, duration: 5 },
              { src: demoVideo.src, title: "2. Approving from your phone", poster: photo("course-2", 1280, 720), tracks: captions, duration: 5 },
              { src: demoVideo.src, title: "3. Reading the audit log", poster: photo("course-3", 1280, 720), tracks: captions, duration: 5 },
            ].slice(0, n)
          : undefined;
      return (
        <Video
          key={`${n}-${String(p.defaultRepeat)}-${subtitle}`}
          frameClassName="w-full"
          crossOrigin="anonymous"
          src={demoVideo.src}
          poster={demoVideo.poster}
          tracks={captions}
          defaultSubtitle={subtitle === "off" ? null : subtitle}
          title={text(p.title) || undefined}
          caption={p.caption ? "Six seconds: the agent works, stops at a refund, a person approves." : undefined}
          controls={(text(p.controls) || "custom") as "custom" | "native" | "none"}
          rounded={(text(p.rounded) || "2xl") as "2xl"}
          autoPlay={p.autoPlay as boolean}
          playlist={playlist}
          showSkip={p.showSkip as boolean}
          showRepeat={p.showRepeat as boolean}
          showShuffle={p.showShuffle as boolean}
          showPlaylist={p.showPlaylist as boolean}
          defaultRepeat={(text(p.defaultRepeat) || "off") as "off" | "all" | "one"}
        />
      );
    },
    extra: [
      { name: "videos", kind: "number", default: "1", description: "1 plays one src; 2–3 make a playlist (the same clip with different titles and posters)." },
      { name: "defaultRepeat", kind: "select", options: ["off", "all", "one"], default: "off", description: "Repeat mode at start (playlist only)." },
      { name: "defaultSubtitle", kind: "select", options: ["off", "en", "es"], default: "en", description: "Subtitle language at start: English (WebVTT file) or Spanish (SRT file, converted in the browser). null turns them off." },
    ],
    nodes: { caption: "Six seconds: the agent works, stops at a refund, a person approves." },
    nodeCode: { caption: '"Six seconds: the agent works…"' },
    override: {
      title: { default: "Refund approval, start to finish" },
      showSkip: { default: true },
      showPlaylist: { default: true },
    },
    skip: ["frameClassName", "poster", "ratio"],
    stageClassName: wide,
    code: (attrs, v) => {
      const rest = strip(attrs, "videos").replace('defaultSubtitle="off"', "defaultSubtitle={null}");
      const subs = '[\n    { src: "/media/tour.en.vtt", srclang: "en", label: "English" },\n    { src: "/media/tour.es.srt", srclang: "es", label: "Español" },\n  ]';
      return Number(v.videos) > 1
        ? `<Video\n  playlist={videos} ${rest}\n/>\n\n// const videos = [{ src: "/media/intro.webm", title: "The agent asks before it refunds", poster: "/media/intro.jpg", tracks: subtitles }, …]\n// const subtitles = ${subs.replace(/\n/g, "\n// ")}`
        : `<Video\n  src="/media/tour.webm"\n  poster="/media/tour.webp"\n  tracks={${subs}} ${strip(rest, "showSkip", "showRepeat", "showShuffle", "showPlaylist", "defaultRepeat")}\n/>`;
    },
  },
};
