"use client";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  Button,
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  DirectoryListing,
  DirectoryListingActions,
  DirectoryListingAside,
  DirectoryListingBadges,
  DirectoryListingBody,
  DirectoryListingCard,
  DirectoryListingExcerpt,
  DirectoryListingFeatures,
  DirectoryListingHeader,
  DirectoryListingList,
  DirectoryListingLogo,
  DirectoryListingMeta,
  DirectoryListingMetaItem,
  DirectoryListingPrice,
  DirectoryListingTagline,
  DirectoryListingTitle,
  FilterBar,
  FilterBarEmpty,
  filterItems,
  monogramOf,
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  VerificationBadge,
  VoteButton,
  WishlistButton,
  withFacetCounts,
  type DirectoryListingData,
  type FilterFacet,
  type FilterValues,
} from "@kairos-ds/ui";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Briefcase,
  CalendarDays,
  ChartLine,
  Code2,
  ExternalLink,
  Flame,
  Globe,
  Leaf,
  MapPin,
  MessagesSquare,
  Plus,
  Search,
  ShieldCheck,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { useMemo, useState, type ComponentType, type ReactNode } from "react";

/* ------------------------------------------------------------------------ */
/* Demo data: fictional products, places and agencies                       */
/* ------------------------------------------------------------------------ */

const marks = [
  { bg: "#0E2A21", fg: "#FF7AB8" },
  { bg: "#F1F5F0", fg: "#1D6B4F" },
  { bg: "#FFD45C", fg: "#0E2A21" },
  { bg: "#1F4A3A", fg: "#E6F0E9" },
] as const;

/** A tiny fictional logo mark as an SVG data URI (local, never hotlinked). */
function logo(seed: number, shape: "circle" | "wedge" | "bars" | "ring" = "circle"): string {
  const m = marks[seed % marks.length]!;
  const body =
    shape === "circle"
      ? `<circle cx="32" cy="32" r="18" fill="${m.fg}"/>`
      : shape === "wedge"
        ? `<path d="M14 50 32 14 50 50Z" fill="${m.fg}"/>`
        : shape === "bars"
          ? `<rect x="14" y="16" width="9" height="32" rx="3" fill="${m.fg}"/><rect x="28" y="24" width="9" height="24" rx="3" fill="${m.fg}"/><rect x="42" y="30" width="9" height="18" rx="3" fill="${m.fg}"/>`
          : `<circle cx="32" cy="32" r="16" fill="none" stroke="${m.fg}" stroke-width="8"/>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${m.bg}"/>${body}</svg>`)}`;
}

interface Tool {
  id: string;
  name: string;
  tagline: string;
  description: string;
  city: string;
  country: string;
  countryName: string;
  pricing: "free" | "freemium" | "paid";
  openSource: boolean;
  verified: boolean;
  votes: number;
  price: string;
  features: string[];
  logo?: string;
  sponsored?: boolean;
}

const tools: Tool[] = [
  {
    id: "northwind",
    name: "Northwind",
    tagline: "Plan sprints and client work on one shared board.",
    description: "Boards, a timeline and time tracking in one place. Clients get read-only guest access to the boards you choose. Exports to CSV and your accounting tool.",
    city: "Lisbon",
    country: "PT",
    countryName: "Portugal",
    pricing: "freemium",
    openSource: false,
    verified: true,
    votes: 412,
    price: "From €8 / user / month",
    features: ["Boards and timeline", "Time tracking", "Client guest access", "CSV export"],
    logo: logo(0, "wedge"),
  },
  {
    id: "tidewater",
    name: "Tidewater",
    tagline: "Self-hosted issue tracker with a fast keyboard-first interface.",
    description: "Runs on a single server or in your own cloud. Keyboard shortcuts for every action, Git integration and a public roadmap page.",
    city: "Rotterdam",
    country: "NL",
    countryName: "Netherlands",
    pricing: "free",
    openSource: true,
    verified: false,
    votes: 268,
    price: "Free",
    features: ["Self-hosted", "Git integration", "Public roadmap"],
    logo: logo(1, "bars"),
  },
  {
    id: "kestrel",
    name: "Kestrel Docs",
    tagline: "Team wiki and meeting notes that link to your tasks.",
    description: "Write specs and meeting notes, then turn any line into a task. Pages keep a full history and can be shared publicly.",
    city: "Tallinn",
    country: "EE",
    countryName: "Estonia",
    pricing: "freemium",
    openSource: false,
    verified: true,
    votes: 97,
    price: "From €5 / user / month",
    features: ["Wiki and notes", "Tasks from text", "Page history"],
  },
  {
    id: "brightloop",
    name: "Brightloop",
    tagline: "Resource planning for agencies: who works on what, and when.",
    description: "See capacity per person and per week. Drag work between people, plan holidays and compare planned with tracked hours.",
    city: "Lyon",
    country: "FR",
    countryName: "France",
    pricing: "paid",
    openSource: false,
    verified: false,
    votes: 2,
    price: "From €12 / user / month",
    features: ["Capacity planning", "Holiday planner", "Planned vs tracked"],
    logo: logo(2, "ring"),
  },
  {
    id: "ferngrove",
    name: "Ferngrove",
    tagline: "Kanban for hardware teams, with parts lists on every card.",
    description: "Track builds from prototype to batch. Every card holds a parts list with suppliers and lead times.",
    city: "Munich",
    country: "DE",
    countryName: "Germany",
    pricing: "paid",
    openSource: false,
    verified: false,
    votes: 51,
    price: "From €15 / user / month",
    features: ["Parts lists", "Supplier lead times"],
  },
  {
    id: "quillmate",
    name: "Quillmate",
    tagline: "Open-source time tracker you can host yourself.",
    description: "Start and stop timers from the browser, the desktop or the command line. Reports by project, client and person.",
    city: "Gdańsk",
    country: "PL",
    countryName: "Poland",
    pricing: "free",
    openSource: true,
    verified: false,
    votes: 133,
    price: "Free",
    features: ["Timers everywhere", "Client reports", "Self-hosted"],
    logo: logo(3, "circle"),
  },
];

const sponsoredTool: Tool = {
  id: "harbourline",
  name: "Harbourline",
  tagline: "Client portals with files, approvals and invoices in one link.",
  description: "Give each client one link with everything they need.",
  city: "Dublin",
  country: "IE",
  countryName: "Ireland",
  pricing: "paid",
  openSource: false,
  verified: false,
  votes: 0,
  price: "From €29 / month",
  features: [],
  logo: logo(1, "circle"),
  sponsored: true,
};

function nf(n: number) {
  return new Intl.NumberFormat("en").format(n);
}

/** A seal only on items that were actually checked: unchecked listings get nothing, not a look-alike badge. */
function seal(tool: Tool) {
  return tool.verified ? (
    <VerificationBadge kind="business" size="sm" label="Checked" details="Company register and domain ownership were checked by the editors." verifiedAt={new Date(Date.UTC(2026, 9, 2, 12))} />
  ) : undefined;
}

function toolBadges(tool: Tool) {
  const items: ReactNode[] = [];
  if (tool.openSource) items.push(<Badge key="oss" variant="outline" startIcon={<Code2 />}>Open source</Badge>);
  if (tool.pricing === "free") items.push(<Badge key="free" variant="outline">Free</Badge>);
  if (tool.pricing === "freemium") items.push(<Badge key="fp" variant="outline">Free plan</Badge>);
  return items.length ? items : undefined;
}

function toListing(tool: Tool, opts: { rank?: number; actions?: ReactNode } = {}): DirectoryListingData {
  return {
    id: tool.id,
    name: tool.name,
    href: `#${tool.id}`,
    logo: tool.logo,
    tagline: tool.tagline,
    description: tool.description,
    mark: seal(tool),
    badges: toolBadges(tool),
    meta: [
      { label: `${tool.city}, ${tool.countryName}`, icon: <MapPin strokeWidth={1.75} /> },
      { label: tool.pricing === "free" ? "Free" : tool.pricing === "freemium" ? "Free plan" : "Paid only" },
    ],
    features: tool.features,
    price: tool.price,
    rank: opts.rank,
    sponsored: tool.sponsored,
    actions: opts.actions,
  };
}

/* ------------------------------------------------------------------------ */
/* vote-button                                                              */
/* ------------------------------------------------------------------------ */

function VoteButtonDemo() {
  const [live, setLive] = useState(128);
  return (
    <div className="grid w-full gap-8">
      <div className="flex flex-wrap items-end gap-6">
        <figure className="grid justify-items-center gap-2">
          <VoteButton count={128} itemName="Northwind" />
          <figcaption className="text-caption text-muted-foreground">Box</figcaption>
        </figure>
        <figure className="grid justify-items-center gap-2">
          <VoteButton count={129} defaultPressed itemName="Tidewater" />
          <figcaption className="text-caption text-muted-foreground">Your vote</figcaption>
        </figure>
        <figure className="grid justify-items-center gap-2">
          <VoteButton count={2} minVisible={5} itemName="Brightloop" />
          <figcaption className="text-caption text-muted-foreground">Below 5: hidden</figcaption>
        </figure>
        <figure className="grid justify-items-center gap-2">
          <VoteButton count={56} readOnly />
          <figcaption className="text-caption text-muted-foreground">Read-only</figcaption>
        </figure>
        <figure className="grid justify-items-center gap-2">
          <VoteButton count={12480} itemName="Quillmate" icon={<Flame strokeWidth={1.75} />} />
          <figcaption className="text-caption text-muted-foreground">Any icon, 12K</figcaption>
        </figure>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <VoteButton size="compact" count={97} itemName="Kestrel Docs" />
        <VoteButton size="compact" count={98} defaultPressed itemName="Ferngrove" />
        <VoteButton
          size="compact"
          count={41}
          itemName="a vote that fails"
          onPressedChange={() => new Promise((_, reject) => setTimeout(() => reject(new Error("offline")), 900))}
        />
        <span className="text-caption text-muted-foreground">The third one fails on purpose: it rolls back and says so.</span>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <VoteButton size="inline" count={live} itemName="Northwind" onPressedChange={() => new Promise((r) => setTimeout(r, 500))} />
        <Button variant="ghost" size="sm" startIcon={<Plus />} onClick={() => setLive((n) => n + 3)}>
          Simulate 3 live votes
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* directory-listing-card                                                   */
/* ------------------------------------------------------------------------ */

function rowActions(tool: Tool) {
  return (
    <>
      <WishlistButton productName={tool.name} onMedia={false} />
      <VoteButton size="compact" count={tool.votes} minVisible={3} itemName={tool.name} />
    </>
  );
}

function DirectoryListingCardDemo() {
  const [layout, setLayout] = useState<"row" | "compact" | "card" | "mini">("row");
  return (
    <div className="grid w-full gap-5">
      <div role="radiogroup" aria-label="Layout" className="flex flex-wrap gap-1.5">
        {(["row", "compact", "card", "mini"] as const).map((l) => (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={layout === l}
            onClick={() => setLayout(l)}
            className="pressable focus-ring h-8 rounded-full border border-input px-3 text-body-sm font-medium aria-checked:border-transparent aria-checked:bg-highlight aria-checked:text-highlight-foreground"
          >
            {l[0]!.toUpperCase() + l.slice(1)}
          </button>
        ))}
      </div>

      {layout === "row" ? (
        <DirectoryListingList ordered aria-label="Project management tools">
          {/* Composed by hand: every part in its place */}
          <DirectoryListingCard href="#northwind" rank={1}>
            <DirectoryListingLogo name="Northwind" src={tools[0]!.logo} />
            <DirectoryListingBody>
              <DirectoryListingHeader>
                <DirectoryListingTitle mark={seal(tools[0]!)}>Northwind</DirectoryListingTitle>
                <DirectoryListingBadges>
                  <Badge variant="outline">Free plan</Badge>
                </DirectoryListingBadges>
              </DirectoryListingHeader>
              <DirectoryListingTagline>{tools[0]!.tagline}</DirectoryListingTagline>
              <DirectoryListingMeta>
                <DirectoryListingMetaItem icon={<MapPin strokeWidth={1.75} />}>Lisbon, Portugal</DirectoryListingMetaItem>
                <DirectoryListingMetaItem icon={<Users strokeWidth={1.75} />}>Teams of 2–50</DirectoryListingMetaItem>
                <DirectoryListingMetaItem>Since 2019</DirectoryListingMetaItem>
              </DirectoryListingMeta>
              <DirectoryListingExcerpt text={tools[0]!.description} />
              <DirectoryListingFeatures items={tools[0]!.features} />
            </DirectoryListingBody>
            <DirectoryListingAside>
              <DirectoryListingPrice>{tools[0]!.price}</DirectoryListingPrice>
              <DirectoryListingActions>{rowActions(tools[0]!)}</DirectoryListingActions>
            </DirectoryListingAside>
          </DirectoryListingCard>
          {tools.slice(1, 4).map((t, i) => (
            <DirectoryListing key={t.id} item={toListing(t, { rank: i + 2, actions: rowActions(t) })} />
          ))}
          <DirectoryListing item={toListing(sponsoredTool, { actions: rowActions(sponsoredTool) })} sponsoredLabel={<a href="#ads-policy">Sponsored</a>} />
        </DirectoryListingList>
      ) : layout === "card" ? (
        <DirectoryListingList layout="card" columns={3} aria-label="Top picks">
          {[tools[0]!, tools[1]!, sponsoredTool].map((t, i) => (
            <DirectoryListing key={t.id} item={toListing(t, { rank: t.sponsored ? undefined : i + 1, actions: <VoteButton size="compact" count={t.votes} minVisible={3} itemName={t.name} /> })} />
          ))}
        </DirectoryListingList>
      ) : layout === "compact" ? (
        <DirectoryListingList layout="compact" aria-label="Search results">
          {tools.slice(0, 5).map((t) => (
            <DirectoryListing key={t.id} item={toListing(t, { actions: <VoteButton size="compact" count={t.votes} minVisible={3} itemName={t.name} /> })} />
          ))}
        </DirectoryListingList>
      ) : (
        <div className="max-w-xs rounded-2xl border border-border bg-card p-3">
          <h3 className="px-2 pb-2 font-display text-heading-4">Recently added</h3>
          <DirectoryListingList layout="mini" ordered aria-label="Recently added">
            {tools.slice(0, 5).map((t, i) => (
              <DirectoryListing
                key={t.id}
                titleAs="p"
                item={{ ...toListing(t, { rank: i + 1 }), meta: [{ label: t.countryName }], actions: <VoteButton size="compact" readOnly count={t.votes} minVisible={3} className="h-6 min-w-0 border-0 px-0" /> }}
              />
            ))}
          </DirectoryListingList>
        </div>
      )}

      <section aria-label="Other kinds of directory" className="grid gap-3 pt-4">
        <h3 className="font-display text-heading-4">Same parts, other directories</h3>
        <DirectoryListingList aria-label="A restaurant, a job and an agency">
          <DirectoryListingCard href="#casa-verde">
            <DirectoryListingLogo name="Casa Verde" seed="casa-verde">
              <Avatar kind="brand" size="lg" shape="circle">
                <AvatarFallback seed="casa-verde"><UtensilsCrossed className="size-5" strokeWidth={1.75} /></AvatarFallback>
              </Avatar>
            </DirectoryListingLogo>
            <DirectoryListingBody>
              <DirectoryListingHeader>
                <DirectoryListingTitle>Casa Verde</DirectoryListingTitle>
                <DirectoryListingBadges>
                  <Badge variant="outline" startIcon={<Leaf />}>Vegetarian</Badge>
                </DirectoryListingBadges>
              </DirectoryListingHeader>
              <DirectoryListingTagline>Seasonal plates and natural wine in a former bakery.</DirectoryListingTagline>
              <DirectoryListingMeta>
                <DirectoryListingMetaItem icon={<MapPin strokeWidth={1.75} />}>Gràcia, Barcelona</DirectoryListingMetaItem>
                <DirectoryListingMetaItem>Open until 23:00</DirectoryListingMetaItem>
              </DirectoryListingMeta>
            </DirectoryListingBody>
            <DirectoryListingAside>
              <DirectoryListingPrice>€€</DirectoryListingPrice>
              <DirectoryListingActions>
                <WishlistButton productName="Casa Verde" onMedia={false} />
              </DirectoryListingActions>
            </DirectoryListingAside>
          </DirectoryListingCard>
          <DirectoryListingCard href="#product-designer">
            <DirectoryListingLogo name="Oakleaf Health" seed="oakleaf" />
            <DirectoryListingBody>
              <DirectoryListingHeader>
                <DirectoryListingTitle>Senior product designer</DirectoryListingTitle>
                <DirectoryListingBadges>
                  <Badge variant="outline">Remote within 2 hours of CET</Badge>
                </DirectoryListingBadges>
              </DirectoryListingHeader>
              <DirectoryListingTagline>Oakleaf Health · Design the booking flow for 300 clinics.</DirectoryListingTagline>
              <DirectoryListingMeta>
                <DirectoryListingMetaItem icon={<Briefcase strokeWidth={1.75} />}>Full time</DirectoryListingMetaItem>
                <DirectoryListingMetaItem>Posted 3 days ago</DirectoryListingMetaItem>
              </DirectoryListingMeta>
            </DirectoryListingBody>
            <DirectoryListingAside>
              <DirectoryListingPrice>€62,000–€74,000</DirectoryListingPrice>
            </DirectoryListingAside>
          </DirectoryListingCard>
          <DirectoryListingCard href="#fold-studio">
            <DirectoryListingLogo name="Fold Studio" seed="fold" />
            <DirectoryListingBody>
              <DirectoryListingHeader>
                <DirectoryListingTitle>Fold Studio</DirectoryListingTitle>
              </DirectoryListingHeader>
              <DirectoryListingTagline>Brand identity and websites for cultural institutions.</DirectoryListingTagline>
              <DirectoryListingMeta>
                <DirectoryListingMetaItem icon={<Briefcase strokeWidth={1.75} />}>12 people</DirectoryListingMetaItem>
                <DirectoryListingMetaItem>Porto, Portugal</DirectoryListingMetaItem>
              </DirectoryListingMeta>
            </DirectoryListingBody>
            <DirectoryListingAside>
              <DirectoryListingPrice>From €6,000 a project</DirectoryListingPrice>
            </DirectoryListingAside>
          </DirectoryListingCard>
        </DirectoryListingList>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Block: directory results page                                           */
/* ------------------------------------------------------------------------ */

const facets: FilterFacet[] = [
  { key: "openSource", label: "Open source", type: "toggle", icon: <Code2 strokeWidth={1.75} /> },
  { key: "verified", label: "Checked by editors", type: "toggle", icon: <ShieldCheck strokeWidth={1.75} /> },
  {
    key: "country",
    label: "Country",
    type: "select",
    anyLabel: "Any country",
    icon: <Globe strokeWidth={1.75} />,
    options: [
      { value: "PT", label: "Portugal" },
      { value: "NL", label: "Netherlands" },
      { value: "EE", label: "Estonia" },
      { value: "FR", label: "France" },
      { value: "DE", label: "Germany" },
      { value: "PL", label: "Poland" },
    ],
  },
  {
    key: "pricing",
    label: "Pricing",
    type: "chips",
    multiple: false,
    options: [
      { value: "free", label: "Free" },
      { value: "freemium", label: "Free plan" },
      { value: "paid", label: "Paid only" },
    ],
  },
];

const sortOptions = [
  { value: "editors", label: "Editors' order" },
  { value: "votes", label: "Most upvoted" },
  { value: "name", label: "Name, A to Z" },
];

function readField(tool: Tool, key: string): unknown {
  return (tool as unknown as Record<string, unknown>)[key];
}

function DirectoryResultsBlock() {
  const [value, setValue] = useState<FilterValues>({ openSource: true });
  const [sort, setSort] = useState("editors");
  const counted = useMemo(() => withFacetCounts(tools, value, facets, readField), [value]);
  const results = useMemo(() => {
    const list = filterItems(tools, value, facets, readField);
    if (sort === "votes") return [...list].sort((a, b) => b.votes - a.votes);
    if (sort === "name") return [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [value, sort]);

  return (
    <div className="@container grid w-full gap-6">
      <nav aria-label="Breadcrumb" className="text-body-sm text-muted-foreground">
        <a href="#software" className="rounded-xs underline decoration-foreground/30 underline-offset-4 focus-ring hover:text-foreground">Software</a>
        <span aria-hidden="true"> / </span>
        <a href="#productivity" className="rounded-xs underline decoration-foreground/30 underline-offset-4 focus-ring hover:text-foreground">Productivity</a>
        <span aria-hidden="true"> / </span>
        <span aria-current="page" className="text-foreground">Project management</span>
      </nav>
      <header className="grid gap-2">
        <h2 className="font-display text-heading-2 text-balance @3xl:text-heading-1">Project management tools</h2>
        <p className="max-w-[60ch] text-body-lg text-pretty text-muted-foreground">
          {nf(tools.length)} tools for planning work with a team. 2 of them were checked by our editors; the rest are listed as their makers describe them.
        </p>
      </header>

      <FilterBar
        facets={counted}
        value={value}
        onValueChange={setValue}
        total={tools.length}
        shown={results.length}
        sort={{ options: sortOptions, value: sort, onValueChange: setSort }}
        disclosure={
          sort === "editors" ? (
            <span>
              Ordered by our editors. Payment never changes this order.{" "}
              <a href="#how-we-rank" className="rounded-xs text-foreground underline decoration-foreground/30 underline-offset-4 focus-ring">How we rank</a>
            </span>
          ) : (
            <span>Sorted by your choice.</span>
          )
        }
      />

      {results.length ? (
        <DirectoryListingList ordered={sort === "editors"} aria-label="Results">
          {results.map((t, i) => (
            <DirectoryListing key={t.id} item={toListing(t, { rank: sort === "editors" ? i + 1 : undefined, actions: rowActions(t) })} titleAs="h3" />
          ))}
        </DirectoryListingList>
      ) : (
        <FilterBarEmpty
          facets={facets}
          value={value}
          onReset={() => setValue({})}
          action={
            <Button variant="ghost" startIcon={<Plus />}>
              Suggest a tool
            </Button>
          }
        />
      )}

      <aside aria-label="Sponsored" className="grid gap-2 rounded-2xl border border-border p-2">
        <DirectoryListing item={toListing(sponsoredTool)} layout="compact" sponsoredLabel={<a href="#ads-policy">Sponsored</a>} />
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Block: listing detail (hero + alternatives)                             */
/* ------------------------------------------------------------------------ */

function DirectoryListingDetailBlock() {
  const tool = tools[0]!;
  const alternatives = tools.slice(1, 5).map((t) => toListing(t, { actions: <VoteButton size="compact" count={t.votes} minVisible={3} itemName={t.name} /> }));
  return (
    <div className="@container grid w-full gap-12">
      {/* Listing hero: composed from Avatar, VerificationBadge, Badge, Button, VoteButton, WishlistButton and DescriptionList */}
      <section aria-labelledby="hero-title" className="grid gap-6">
        <div className="grid gap-5 @3xl:grid-cols-[minmax(0,1fr)_auto] @3xl:items-end">
          <div className="flex min-w-0 flex-col gap-4 @lg:flex-row @lg:items-start @lg:gap-5">
            <Avatar kind="brand" size="2xl" className="shrink-0">
              <AvatarImage src={tool.logo} alt="" />
              <AvatarFallback seed={tool.id} aria-hidden>{monogramOf(tool.name)}</AvatarFallback>
            </Avatar>
            <div className="grid min-w-0 gap-2.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <h2 id="hero-title" className="font-display text-heading-2 text-balance @2xl:text-heading-1">{tool.name}</h2>
                {seal(tool)}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="outline">Free plan</Badge>
                <Badge variant="outline" startIcon={<CalendarDays />}>Listed March 2026</Badge>
              </div>
              <p className="max-w-[60ch] text-body-lg text-pretty text-muted-foreground">{tool.tagline}</p>
              <p className="flex flex-wrap items-center gap-x-2 text-body-sm text-muted-foreground [&_svg]:size-3.5">
                <MapPin aria-hidden strokeWidth={1.75} /> Lisbon, Portugal <span aria-hidden="true">·</span> Founded 2019 <span aria-hidden="true">·</span> Project management
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 @3xl:justify-end">
            <Button asChild size="lg" endIcon={<ExternalLink />} className="basis-full @sm:basis-auto @3xl:order-last">
              <a href="#visit" rel="noopener">Visit website</a>
            </Button>
            <VoteButton size="inline" count={tool.votes} itemName={tool.name} />
            <WishlistButton variant="button" productName={tool.name} className="h-11" />
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <DescriptionList layout="stacked">
            <DescriptionItem>
              <DescriptionTerm><Banknote aria-hidden />Price</DescriptionTerm>
              <DescriptionDetails>From €8 / user / month</DescriptionDetails>
            </DescriptionItem>
            <DescriptionItem>
              <DescriptionTerm><Users aria-hidden />Made for</DescriptionTerm>
              <DescriptionDetails>Teams of 2–50</DescriptionDetails>
            </DescriptionItem>
            <DescriptionItem>
              <DescriptionTerm><Globe aria-hidden />Languages</DescriptionTerm>
              <DescriptionDetails>English, Portuguese, Spanish</DescriptionDetails>
            </DescriptionItem>
            <DescriptionItem>
              <DescriptionTerm><BadgeCheck aria-hidden />Checked</DescriptionTerm>
              <DescriptionDetails>Company and domain, 2 Oct 2026</DescriptionDetails>
            </DescriptionItem>
          </DescriptionList>
        </div>
      </section>

      {/* Alternatives block: heading, "All N" link, compact listing rows */}
      <section aria-labelledby="alt-title" className="grid gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="alt-title" className="font-display text-heading-3">Alternatives to {tool.name}</h2>
          <a href="#all-alternatives" className="inline-flex items-center gap-1 rounded-xs text-body-sm font-medium underline decoration-foreground/30 underline-offset-4 focus-ring hover:decoration-foreground [&_svg]:size-3.5">
            All 12 alternatives <ArrowRight aria-hidden className="rtl:-scale-x-100" />
          </a>
        </div>
        <DirectoryListingList layout="compact" aria-labelledby="alt-title">
          {alternatives.map((item) => (
            <DirectoryListing key={item.id} item={item} />
          ))}
        </DirectoryListingList>
      </section>

      {/* Switch-from chips */}
      <section aria-labelledby="switch-title" className="grid gap-3">
        <h2 id="switch-title" className="font-display text-heading-4">People switching to {tool.name} came from</h2>
        <ul className="flex flex-wrap gap-2">
          {["Boardly", "Taskforge", "Plannery", "Sprintbase"].map((name) => (
            <li key={name}>
              <a
                href={`#from-${name}`}
                className="pressable focus-ring inline-flex h-9 items-center gap-2 rounded-full border border-input bg-card ps-1.5 pe-3.5 text-body-sm font-medium transition-colors motion-hover hover:border-foreground hover:bg-accent"
              >
                <Avatar kind="brand" size="xs" shape="circle" aria-hidden>
                  <AvatarFallback seed={name} muted>{monogramOf(name, 1)}</AvatarFallback>
                </Avatar>
                {name}
              </a>
            </li>
          ))}
        </ul>
      </section>

      {/* An empty alternatives section that still reads as designed */}
      <section aria-labelledby="empty-alt" className="grid gap-4">
        <h2 id="empty-alt" className="font-display text-heading-3">Alternatives to Ferngrove</h2>
        <div className="flex flex-col items-start gap-3 rounded-2xl border-2 border-dashed border-border p-5 @md:flex-row @md:items-center @md:justify-between">
          <div className="grid gap-1">
            <p className="text-label">No alternatives listed yet</p>
            <p className="text-body-sm text-pretty text-muted-foreground">When another listing names Ferngrove as a competitor, it shows up here.</p>
          </div>
          <Button variant="outline" startIcon={<Plus />}>Suggest an alternative</Button>
        </div>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Block: category index + the same data as a mega-menu panel               */
/* ------------------------------------------------------------------------ */

interface CategoryGroup {
  id: string;
  name: string;
  icon: ReactNode;
  items: { name: string; count: number }[];
}

const categories: CategoryGroup[] = [
  { id: "eat", name: "Eat and drink", icon: <UtensilsCrossed strokeWidth={1.75} />, items: [{ name: "Restaurants", count: 214 }, { name: "Cafés", count: 96 }, { name: "Bakeries", count: 41 }, { name: "Wine bars", count: 28 }, { name: "Food trucks", count: 0 }, { name: "Cooking classes", count: 7 }] },
  { id: "work", name: "Jobs and work", icon: <Briefcase strokeWidth={1.75} />, items: [{ name: "Design jobs", count: 38 }, { name: "Engineering jobs", count: 72 }, { name: "Coworking spaces", count: 19 }] },
  { id: "software", name: "Software", icon: <Code2 strokeWidth={1.75} />, items: [{ name: "Project management", count: 64 }, { name: "Time tracking", count: 31 }, { name: "Help desks", count: 19 }, { name: "Web analytics", count: 26 }, { name: "Hosting", count: 52 }] },
  { id: "services", name: "Local services", icon: <Users strokeWidth={1.75} />, items: [{ name: "Design agencies", count: 23 }, { name: "Accountants", count: 17 }, { name: "Photographers", count: 12 }] },
  { id: "stay", name: "Places to stay", icon: <MapPin strokeWidth={1.75} />, items: [] },
];

const MAX_PER_GROUP = 4;

function CategoryColumns({ dense = false }: { dense?: boolean }) {
  // Empty categories and empty groups are left out: no "0" rows, no headings over nothing.
  const groups = categories.map((g) => ({ ...g, items: g.items.filter((i) => i.count > 0) })).filter((g) => g.items.length > 0);
  return (
    <div className={dense ? "grid gap-x-8 gap-y-6 sm:grid-cols-2" : "grid gap-x-10 gap-y-10 @xl:grid-cols-2 @4xl:grid-cols-3"}>
      {groups.map((g) => {
        const total = g.items.reduce((n, i) => n + i.count, 0);
        const shown = g.items.slice(0, MAX_PER_GROUP);
        const Heading = dense ? "p" : "h3";
        return (
          <section key={g.id} aria-labelledby={`cat-${g.id}${dense ? "-m" : ""}`} className="grid content-start gap-3">
            <Heading id={`cat-${g.id}${dense ? "-m" : ""}`} className={dense ? "flex items-center gap-2 text-label" : "flex items-center gap-2.5 font-display text-heading-4"}>
              <span aria-hidden="true" className={dense ? "grid size-6 place-content-center rounded-md bg-raised [&_svg]:size-3.5" : "grid size-8 place-content-center rounded-lg bg-raised [&_svg]:size-4"}>
                {g.icon}
              </span>
              <a href={`#${g.id}`} className="rounded-xs focus-ring hover:underline hover:decoration-foreground/40 hover:underline-offset-4">{g.name}</a>
            </Heading>
            <ul className="grid gap-0.5">
              {shown.map((item) => (
                <li key={item.name}>
                  <a
                    href={`#${item.name}`}
                    className="flex items-baseline justify-between gap-3 rounded-md px-2 py-1.5 text-body-sm transition-colors motion-hover focus-ring hover:bg-accent hover:text-accent-foreground"
                  >
                    <span className="min-w-0">{item.name}</span>
                    <span className="shrink-0 text-caption text-muted-foreground tabular-nums">
                      <span className="sr-only">, </span>
                      {nf(item.count)}
                      <span className="sr-only"> listings</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            {g.items.length > MAX_PER_GROUP ? (
              <a href={`#${g.id}`} className="inline-flex w-fit items-center gap-1 rounded-xs px-2 text-body-sm font-medium text-muted-foreground focus-ring hover:text-foreground [&_svg]:size-3.5">
                All {nf(total)} in {g.name.toLowerCase()} <ArrowRight aria-hidden className="rtl:-scale-x-100" />
              </a>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}

function DirectoryCategoriesBlock() {
  return (
    <div className="@container grid w-full gap-12">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-2">
        <span className="font-display text-heading-4">City guide</span>
        <NavigationMenu viewport={false} className="flex-none justify-end">
          <NavigationMenuList>
            <NavigationMenuItem>
              <NavigationMenuTrigger>Categories</NavigationMenuTrigger>
              <NavigationMenuContent className="right-0 left-auto w-[min(32rem,calc(100vw-3rem))] p-5 md:w-[min(32rem,calc(100vw-3rem))]">
                <CategoryColumns dense />
              </NavigationMenuContent>
            </NavigationMenuItem>
            <NavigationMenuItem className="hidden sm:block">
              <NavigationMenuLink href="#search" className="flex-row items-center gap-1.5">
                <Search aria-hidden className="size-4" /> Search
              </NavigationMenuLink>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
      </div>
      <section aria-labelledby="all-cats" className="grid gap-6">
        <h2 id="all-cats" className="font-display text-heading-2">All categories</h2>
        <CategoryColumns />
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Block: alternatives index                                                */
/* ------------------------------------------------------------------------ */

const altIndex = [
  { target: "Boardly", alts: ["Northwind", "Tidewater", "Ferngrove"], total: 12 },
  { target: "Taskforge", alts: ["Tidewater", "Quillmate"], total: 2 },
  { target: "Pagewise", alts: ["Kestrel Docs", "Northwind", "Brightloop"], total: 7 },
  { target: "Clockwork Pro", alts: ["Quillmate", "Brightloop", "Northwind"], total: 5 },
];

function AlternativesIndexBlock() {
  const [query, setQuery] = useState("");
  const rows = altIndex.filter((r) => r.target.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="grid w-full gap-6">
      <header className="grid gap-2">
        <h2 className="font-display text-heading-2">Alternatives</h2>
        <p className="max-w-[60ch] text-body text-pretty text-muted-foreground">Leaving a tool? Find what people use instead.</p>
      </header>
      <label className="relative block max-w-sm">
        <span className="sr-only">Filter by product name</span>
        <Search aria-hidden className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Boardly"
          className="h-9 w-full rounded-lg border border-input bg-transparent ps-9 pe-3 text-body-sm focus-ring"
        />
      </label>
      {rows.length ? (
        <ul className="grid divide-y divide-border">
          {rows.map((r) => (
            <li key={r.target} className="py-3 text-body-sm text-pretty">
              <h3 className="inline text-label">Alternatives to {r.target}</h3>
              <span aria-hidden="true">: </span>
              {r.alts.map((a, i) => (
                <span key={a}>
                  {i > 0 ? ", " : null}
                  <a href={`#${a}`} className="rounded-xs underline decoration-foreground/30 underline-offset-4 focus-ring hover:decoration-foreground">{a}</a>
                </span>
              ))}
              {r.total > r.alts.length ? (
                <>
                  <span aria-hidden="true" className="text-muted-foreground"> · </span>
                  <a href={`#alt-${r.target}`} className="inline-flex items-center gap-1 rounded-xs font-medium whitespace-nowrap text-muted-foreground focus-ring hover:text-foreground [&_svg]:size-3.5">
                    All {r.total} <ArrowRight aria-hidden className="rtl:-scale-x-100" />
                  </a>
                </>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid justify-items-start gap-2 rounded-2xl border-2 border-dashed border-border p-5">
          <p className="text-label">Nothing listed for “{query.trim()}”</p>
          <p className="text-body-sm text-muted-foreground">Check the spelling, or tell us which tool you are leaving.</p>
          <Button variant="outline" size="sm" startIcon={<Plus />}>Suggest it</Button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------------ */
/* Brand avatars (logo tiles), shown with the listing card                  */
/* ------------------------------------------------------------------------ */

function BrandLogosBlock() {
  const names = ["Northwind", "Tidewater", "Kestrel Docs", "Brightloop", "Ferngrove", "Quillmate"];
  return (
    <div className="grid w-full gap-6">
      <div className="flex flex-wrap items-end gap-4">
        {(["xs", "sm", "md", "lg", "xl", "2xl"] as const).map((size, i) => (
          <Avatar key={size} kind="brand" size={size}>
            <AvatarImage src={logo(i, "wedge")} alt="" />
            <AvatarFallback seed="northwind">{monogramOf("Northwind", size === "xs" || size === "sm" ? 1 : 2)}</AvatarFallback>
          </Avatar>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {names.map((name, i) => (
          <Avatar key={name} kind="brand" size="xl">
            {i % 2 === 0 ? <AvatarImage src={logo(i, (["circle", "bars", "ring"] as const)[i % 3])} alt="" /> : null}
            <AvatarFallback seed={name.toLowerCase()}>{monogramOf(name)}</AvatarFallback>
          </Avatar>
        ))}
        <Avatar kind="brand" size="xl">
          <AvatarFallback muted>{monogramOf("Unlisted Corp")}</AvatarFallback>
        </Avatar>
      </div>
      <p className="max-w-[60ch] text-body-sm text-muted-foreground">
        Logos and monograms share one frame. Monogram tones come from the slug, so a brand keeps its tone everywhere. The grey tile is for a brand you may name but not show.
      </p>
    </div>
  );
}

/** Full-page blocks, for the integrator to place on a blocks page. */
export const blocks: Record<string, { Demo: ComponentType; title: string }> = {
  "block-directory-results": { Demo: DirectoryResultsBlock, title: "Directory results page" },
  "block-directory-listing-detail": { Demo: DirectoryListingDetailBlock, title: "Directory listing detail with alternatives" },
  "block-directory-categories": { Demo: DirectoryCategoriesBlock, title: "Category index and mega-menu" },
  "block-alternatives-index": { Demo: AlternativesIndexBlock, title: "Alternatives index" },
  "block-brand-logos": { Demo: BrandLogosBlock, title: "Brand logo tiles" },
};

/** slug → demo for the directory area. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  "vote-button": { Demo: VoteButtonDemo },
  "directory-listing-card": { Demo: DirectoryListingCardDemo },
  ...Object.fromEntries(Object.entries(blocks).map(([k, v]) => [k, { Demo: v.Demo }])),
};
