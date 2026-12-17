"use client";

import {
  AppShell,
  AppShellAside,
  AppShellHeader,
  AppShellMain,
  AppShellSidebar,
  AppShellSkipLink,
  Badge,
  Blockquote,
  Box,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Center,
  Cluster,
  Container,
  DividerWithLabel,
  Figure,
  FigureCaption,
  Flex,
  FlexItem,
  Gallery,
  Grid,
  GridItem,
  Heading,
  Highlight,
  HighlightText,
  HStack,
  Icon,
  Image,
  InlineCode,
  Input,
  Link,
  PageHeader,
  PageHeaderActions,
  PageHeaderBreadcrumb,
  PageHeaderContent,
  PageHeaderDescription,
  PageHeaderEyebrow,
  PageHeaderMeta,
  PageHeaderTabs,
  PageHeaderTitle,
  Prose,
  Section,
  SiteHeader,
  SiteHeaderActions,
  SiteHeaderBrand,
  Spacer,
  SplitView,
  SplitViewBack,
  SplitViewDetail,
  SplitViewList,
  Stack,
  Sticky,
  StickySidebarLayout,
  StickySidebarLayoutAside,
  StickySidebarLayoutMain,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Text,
  ThemeToggle,
  Toolbar,
  ToolbarButton,
  ToolbarSeparator,
  ToolbarSpacer,
  ToolbarText,
  ToolbarToggleGroup,
  ToolbarToggleItem,
  TypographyDescriptionDetails,
  TypographyDescriptionItem,
  TypographyDescriptionList,
  TypographyDescriptionTerm,
  TypographyList,
  TypographyListItem,
  Video,
  VisuallyHidden,
  AudioPlayer,
} from "@kairos-ds/ui";
import {
  ArrowRightIcon,
  BellIcon,
  CheckIcon,
  ChevronRightIcon,
  CopyIcon,
  DownloadIcon,
  InboxIcon,
  PanelLeftIcon,
  PencilIcon,
  SearchIcon,
  SlidersIcon,
  UploadIcon,
} from "@kairos-ds/ui/lib/icons";
import { useRef, useState, type ComponentType, type ReactNode, type SVGProps } from "react";

/*
 * Icons from lucide (ISC), inlined at lucide's own 24px paths and stroke: the
 * docs app does not depend on lucide-react. In your app,
 * `import { Sun } from "lucide-react"` drops in unchanged.
 */
function lucide(children: ReactNode) {
  return function LucideIcon(props: SVGProps<SVGSVGElement>) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
        {children}
      </svg>
    );
  };
}
const Sun = lucide(<><circle cx="12" cy="12" r="4" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" /></>);
const Moon = lucide(<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />);
const Laptop = lucide(<><path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16" /></>);
const ListFilter = lucide(<><path d="M3 6h18" /><path d="M7 12h10" /><path d="M10 18h4" /></>);
const Tag = lucide(<><path d="M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.42l8.7 8.7a2.43 2.43 0 0 0 3.42 0l6.58-6.58a2.43 2.43 0 0 0 0-3.42z" /><circle cx="7.5" cy="7.5" r=".5" fill="currentColor" /></>);
const ListTree = lucide(<><path d="M21 12h-8" /><path d="M21 6H8" /><path d="M21 18h-8" /><path d="M3 6v4c0 1.1.9 2 2 2h3" /><path d="M3 10v6c0 1.1.9 2 2 2h3" /></>);
const Truck = lucide(<><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" /><path d="M15 18H9" /><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" /><circle cx="17" cy="18" r="2" /><circle cx="7" cy="18" r="2" /></>);
import { demoAudio, demoSubtitles, demoVideo, missingImage, photo } from "./media";
import { MasonryDemo } from "./masonry";


/* -------------------------------------------------------------------------- */
/* Layout                                                                      */
/* -------------------------------------------------------------------------- */

function BoxDemo() {
  return (
    <Stack gap={3} className="max-w-md">
      <Box as="aside" p={{ base: 4, md: 5 }} surface="muted" rounded="lg">
        <Text size="sm" weight="medium">Free shipping over €50</Text>
        <Text size="sm" tone="muted">Orders placed before 14:00 leave the studio the same day.</Text>
      </Box>
      <Box p={4} border rounded="lg">
        <Text size="sm" tone="muted">A bordered Box with padding 4 (16px). Change the density and it follows.</Text>
      </Box>
    </Stack>
  );
}

function ContainerDemo() {
  const sizes = ["xs", "sm", "md", "lg", "prose"] as const;
  const width: Record<(typeof sizes)[number], string> = { xs: "32rem", sm: "40rem · sm", md: "48rem · md", lg: "64rem · lg", prose: "68ch" };
  return (
    <Stack gap={2} className="w-full">
      {sizes.map((size) => (
        <Container key={size} size={size} gutter="none">
          <HStack gap={3} className="border-t border-rule pt-1.5">
            <Text size="overline" tone="muted">size="{size}"</Text>
            <Spacer />
            <Text size="overline" tone="muted" tabular>{width[size]}</Text>
          </HStack>
        </Container>
      ))}
    </Stack>
  );
}

function FlexDemo() {
  return (
    <Flex direction={{ base: "column", sm: "row" }} align={{ sm: "center" }} gap={4} p={4} className="w-full max-w-xl rounded-2xl border border-border">
      <FlexItem shrink={false}>
        <Image src={photo("mug", 160, 160)} alt="Stoneware mug, matte glaze" ratio="1:1" className="w-16" frameClassName="w-16" />
      </FlexItem>
      <FlexItem grow>
        <Text weight="medium" truncate>Stoneware mug, matte glaze, 350 ml</Text>
        <Text size="sm" tone="muted">Qty 2 · ships in 2 days</Text>
      </FlexItem>
      <FlexItem shrink={false}>
        <Text weight="medium" tabular>€48.00</Text>
      </FlexItem>
    </Flex>
  );
}

function StackDemo() {
  const rows = [
    { label: "Email notifications", value: "Daily digest" },
    { label: "Approval requests", value: "Push and email" },
    { label: "Weekly report", value: "Off" },
  ];
  return (
    <Stack gap={4} divider className="w-full max-w-md rounded-2xl border border-border p-4">
      {rows.map((row) => (
        <HStack key={row.label} gap={3}>
          <Text size="sm">{row.label}</Text>
          <Spacer />
          <Text size="sm" tone="muted">{row.value}</Text>
        </HStack>
      ))}
    </Stack>
  );
}

function ClusterDemo() {
  const filters = ["Linen", "Oak", "Stoneware", "Under €50", "In stock", "Made in Porto", "Gift wrap"];
  const [on, setOn] = useState<string[]>(["Linen", "In stock"]);
  return (
    <Cluster as="ul" gap={2} aria-label="Filters" className="max-w-md">
      {filters.map((f) => {
        const pressed = on.includes(f);
        return (
          <li key={f}>
            <Button
              size="sm"
              variant={pressed ? "secondary" : "outline"}
              aria-pressed={pressed}
              onClick={() => setOn((cur) => (pressed ? cur.filter((x) => x !== f) : [...cur, f]))}
            >
              {f}
            </Button>
          </li>
        );
      })}
    </Cluster>
  );
}

const kpis = [
  { label: "Revenue", value: "€48,210", delta: "+12.4%" },
  { label: "Orders", value: "1,284", delta: "+3.1%" },
  { label: "Conversion", value: "3.8%", delta: "−0.2 pt" },
  { label: "Refunds", value: "€1,940", delta: "−8.0%" },
];

function GridDemo() {
  return (
    <Stack gap={4} className="w-full">
      <Grid as="ul" cols={{ base: 1, sm: 2, lg: 4 }} gap={3} aria-label="Last 30 days">
        {kpis.map((k) => (
          <li key={k.label} className="rounded-2xl border border-border p-4">
            <Text size="overline" tone="muted">{k.label}</Text>
            <Text className="mt-2 text-heading-3" tabular>{k.value}</Text>
            <Text size="xs" tone="muted" tabular>{k.delta} vs previous 30 days</Text>
          </li>
        ))}
      </Grid>
      <Grid cols={12} gap={3}>
        <GridItem span={{ base: "full", lg: 8 }} className="rounded-2xl border border-border p-4">
          <Text size="sm" weight="medium">Revenue by day</Text>
          <div aria-hidden="true" className="mt-4 flex h-32 items-end gap-1">
            {[42, 55, 38, 61, 70, 48, 66, 74, 58, 81, 77, 64, 88, 92].map((h, i) => (
              <span key={i} className={`flex-1 rounded-t-xs ${i === 13 ? "bg-foreground" : "bg-foreground/25"}`} style={{ height: `${h}%` }} />
            ))}
          </div>
        </GridItem>
        <GridItem span={{ base: "full", lg: 4 }} className="rounded-2xl border border-border p-4">
          <Text size="sm" weight="medium">Top products</Text>
          <TypographyDescriptionList layout="leader" className="mt-4">
            {[["Linen overshirt", "312"], ["Stoneware mug", "248"], ["Oak tray", "131"]].map(([name, n]) => (
              <TypographyDescriptionItem key={name}>
                <TypographyDescriptionTerm>{name}</TypographyDescriptionTerm>
                <TypographyDescriptionDetails>{n}</TypographyDescriptionDetails>
              </TypographyDescriptionItem>
            ))}
          </TypographyDescriptionList>
        </GridItem>
      </Grid>
      {/* a sticky side column: it sticks only where it sits beside the main column (@lg of this frame) */}
      <div tabIndex={0} role="region" aria-label="Sticky side column preview" className="@container h-72 overflow-y-auto overscroll-contain rounded-2xl border border-border bg-background p-4 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring">
        <Grid cols={{ base: 1, "@lg": 12 }} gap={4}>
          <GridItem span={{ base: "full", "@lg": 8 }} className="grid gap-3">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="rounded-xl border border-border p-3">
                <Text size="sm" weight="medium">Order #{1042 - i}</Text>
                <Text size="xs" tone="muted">2 items · ships in 2 days</Text>
              </div>
            ))}
          </GridItem>
          <GridItem span={{ base: "full", "@lg": 4 }} sticky={{ base: false, "@lg": true }} top={0} offset="none" className="order-first rounded-2xl bg-raised p-4 @lg:order-none">
            <Text size="sm" weight="semibold">Today</Text>
            <Text className="mt-1 font-display text-heading-2" tabular>€1,204</Text>
            <Text size="xs" tone="muted">Sticky while the orders scroll</Text>
          </GridItem>
        </Grid>
      </div>
    </Stack>
  );
}

function CenterDemo() {
  return (
    <Center text className="h-64 w-full max-w-lg rounded-lg border border-dashed border-border p-6">
      <Stack gap={3} align="center">
        <Icon asChild size="xl" stroke="thin" tone="muted">
          <InboxIcon />
        </Icon>
        <Heading level={3} size="h4">No orders yet</Heading>
        <Text size="sm" tone="muted" wrap="balance" className="max-w-xs">When someone checks out, the order appears here with its payment and shipping status.</Text>
        <Button size="sm" variant="outline">Share your store</Button>
      </Stack>
    </Center>
  );
}

function SectionDemo() {
  return (
    <div className="w-full overflow-hidden rounded-2xl border border-border">
      <Section aria-labelledby="demo-hero" spacing="md" container="md">
        <Stack gap={3} align="start">
          <Text size="overline" tone="muted">Spring collection</Text>
          <Heading id="demo-hero" level={2} size="statement">Linen that softens with every wash.</Heading>
          <Button size="sm">Shop the collection</Button>
        </Stack>
      </Section>
      <Section aria-labelledby="demo-features" spacing="md" tone="muted" container="md">
        <Heading id="demo-features" level={3} size="h4">Made to last</Heading>
        <Grid cols={{ base: 1, sm: 3 }} gap={4} className="mt-4">
          {["Stone-washed in Porto", "Repairs for life", "Carbon-neutral shipping"].map((f) => (
            <Text key={f} size="sm" tone="muted">{f}</Text>
          ))}
        </Grid>
      </Section>
    </div>
  );
}

function SpacerDemo() {
  return (
    <HStack gap={2} className="w-full max-w-lg rounded-2xl border border-border px-3 py-2">
      <Text size="sm" weight="medium">Cart</Text>
      <Badge variant="outline">3</Badge>
      <Spacer />
      <Text size="sm" tabular>€86.00</Text>
      <Spacer size={2} />
      <Button size="sm">Checkout</Button>
    </HStack>
  );
}

function DividerWithLabelDemo() {
  return (
    <Stack gap={6} className="w-full max-w-sm">
      <Stack gap={3}>
        <Button variant="outline">Continue with Google</Button>
        <DividerWithLabel>or</DividerWithLabel>
        <Input type="email" placeholder="you@studio.com" aria-label="Email" />
      </Stack>
      <DividerWithLabel variant="mono" align="start">Today · 14:02</DividerWithLabel>
    </Stack>
  );
}

function PageHeaderDemo() {
  return (
    <Tabs defaultValue="details" className="w-full gap-4">
      <PageHeader bordered className="w-full">
        <PageHeaderBreadcrumb>
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem><BreadcrumbLink href="#">Store</BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem><BreadcrumbLink href="#">Orders</BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem><BreadcrumbPage>#1042</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </PageHeaderBreadcrumb>
        <PageHeaderContent>
          <PageHeaderEyebrow>Order · placed 14 Dec, 09:41</PageHeaderEyebrow>
          <PageHeaderTitle as="h2">Order #1042</PageHeaderTitle>
          <PageHeaderDescription>Two items for Marta Ruiz, shipping to Porto.</PageHeaderDescription>
          <PageHeaderMeta>
            <Badge variant="success">Paid</Badge>
            <Badge variant="outline">Unfulfilled</Badge>
            <span className="tabular-nums">€128.00</span>
          </PageHeaderMeta>
        </PageHeaderContent>
        <PageHeaderActions>
          <Button variant="outline" size="sm">Refund</Button>
          <Button size="sm">Fulfil order</Button>
        </PageHeaderActions>
        <PageHeaderTabs>
          <TabsList aria-label="Order sections">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
          </TabsList>
        </PageHeaderTabs>
      </PageHeader>
      <TabsContent value="details" className="text-body-sm text-muted-foreground">Two field notebooks · ships to Porto in 1–2 days.</TabsContent>
      <TabsContent value="timeline" className="text-body-sm text-muted-foreground">Paid 14 Dec, 09:41 · awaiting fulfilment.</TabsContent>
      <TabsContent value="notes" className="text-body-sm text-muted-foreground">Gift wrap requested. No note for the courier.</TabsContent>
    </Tabs>
  );
}

function ToolbarDemo() {
  return (
    <Toolbar aria-label="Formatting" variant="outline" className="w-full max-w-xl">
      <ToolbarToggleGroup type="multiple" aria-label="Text style" defaultValue={["bold"]}>
        <ToolbarToggleItem value="bold" icon aria-label="Bold"><span className="font-bold">B</span></ToolbarToggleItem>
        <ToolbarToggleItem value="italic" icon aria-label="Italic"><span className="italic">I</span></ToolbarToggleItem>
        <ToolbarToggleItem value="code" icon aria-label="Code"><span className="font-mono text-caption">{"</>"}</span></ToolbarToggleItem>
      </ToolbarToggleGroup>
      <ToolbarSeparator />
      <ToolbarButton icon aria-label="Edit"><PencilIcon /></ToolbarButton>
      <ToolbarButton icon aria-label="Copy"><CopyIcon /></ToolbarButton>
      <ToolbarSpacer />
      <ToolbarText>Saved 12 s ago</ToolbarText>
      <ToolbarButton variant="primary">Publish</ToolbarButton>
    </Toolbar>
  );
}

function AppShellDemo() {
  const nav = ["Overview", "Orders", "Products", "Customers", "Settings"];
  return (
    <div className="w-full overflow-hidden rounded-2xl border border-border">
      <AppShell header="inset" height="28rem" sidebarWidth="13rem" asideWidth="15rem" className="h-[28rem] overflow-y-auto">
        <AppShellSkipLink href="#demo-shell-main" />
        <AppShellSidebar>
          <div className="flex h-14 items-center px-4 font-display text-heading-4 font-bold">Atelier</div>
          <nav aria-label="Store" className="grid gap-0.5 px-2">
            {nav.map((item, i) => (
              <a
                key={item}
                href="#"
                aria-current={i === 1 ? "page" : undefined}
                className="rounded-full px-3 py-1.5 text-body-sm text-muted-foreground hover:bg-sidebar-accent hover:text-foreground focus-ring aria-[current=page]:bg-highlight aria-[current=page]:font-semibold aria-[current=page]:text-highlight-foreground"
              >
                {item}
              </a>
            ))}
          </nav>
        </AppShellSidebar>
        <AppShellHeader>
          <Button size="icon" variant="ghost" aria-label="Open navigation" className="md:hidden"><PanelLeftIcon /></Button>
          <Text size="sm" weight="medium">Orders</Text>
          <Spacer />
          <Button size="icon" variant="ghost" aria-label="Search"><SearchIcon /></Button>
          <Button size="icon" variant="ghost" aria-label="Notifications"><BellIcon /></Button>
        </AppShellHeader>
        <AppShellMain as="div" id="demo-shell-main" className="p-4 md:p-6">
          {/* sits under the shell header on its own: AppShell publishes --kairos-header-height */}
          <Sticky top={2} className="mb-4 flex w-fit items-center gap-1 rounded-full border border-border bg-background p-1 data-stuck:shadow-sm">
            {["All", "Unpaid", "To ship"].map((f, i) => (
              <Button key={f} size="sm" variant={i === 0 ? "secondary" : "ghost"} aria-pressed={i === 0}>{f}</Button>
            ))}
          </Sticky>
          <Grid cols={{ base: 1, sm: 2 }} gap={3}>
            {kpis.map((k) => (
              <div key={k.label} className="rounded-xl border border-border p-3">
                <Text size="overline" tone="muted">{k.label}</Text>
                <Text weight="medium" tabular>{k.value}</Text>
              </div>
            ))}
          </Grid>
          <Stack gap={0} divider className="mt-4 rounded-2xl border border-border">
            {["#1042 · Marta Ruiz", "#1041 · Jonas Weber", "#1040 · Aiko Tanaka", "#1039 · Sam Okafor", "#1038 · Lena Fischer", "#1037 · Tomás Rey", "#1036 · Ana López", "#1035 · Priya Natarajan"].map((o) => (
              <HStack key={o} className="px-3 py-2.5">
                <Text size="sm">{o}</Text>
                <Spacer />
                <Text size="xs" tone="muted">2 items</Text>
              </HStack>
            ))}
          </Stack>
        </AppShellMain>
        <AppShellAside showFrom="2xl" className="p-4">
          <Text size="overline" tone="muted">Activity</Text>
          <Text size="sm" className="mt-3">Order #1042 paid</Text>
          <Text size="xs" tone="muted">2 min ago</Text>
        </AppShellAside>
      </AppShell>
    </div>
  );
}

const tickets = [
  { id: "T-318", from: "Marta Ruiz", subject: "Refund for order #1042", body: "The overshirt arrived in the wrong size. Could you exchange it for an M, or refund if that is not possible?" },
  { id: "T-317", from: "Jonas Weber", subject: "Shipping to Switzerland", body: "Do you ship to Zürich, and are customs fees included in the price?" },
  { id: "T-316", from: "Aiko Tanaka", subject: "Mug glaze", body: "Is the matte glaze dishwasher safe?" },
];

function SplitViewDemo() {
  const [selected, setSelected] = useState(tickets[0]!.id);
  const [open, setOpen] = useState(false);
  const ticket = tickets.find((t) => t.id === selected)!;
  return (
    <SplitView detailOpen={open} onDetailOpenChange={setOpen} listWidth="16rem" className="h-80 w-full overflow-hidden rounded-2xl border border-border">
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
                <Text as="span" size="sm" weight="medium" truncate>{t.subject}</Text>
                <Text as="span" size="xs" tone="muted">{t.from} · {t.id}</Text>
              </button>
            </li>
          ))}
        </ul>
      </SplitViewList>
      <SplitViewDetail aria-label="Ticket" className="gap-3 p-4">
        <SplitViewBack>Tickets</SplitViewBack>
        <Text size="overline" tone="muted">{ticket.id} · {ticket.from}</Text>
        <Heading level={3} size="h4">{ticket.subject}</Heading>
        <Text size="sm" tone="subtle">{ticket.body}</Text>
      </SplitViewDetail>
    </SplitView>
  );
}

/* -------------------------------------------------------------------------- */
/* Typography                                                                  */
/* -------------------------------------------------------------------------- */

function HeadingDemo() {
  return (
    <Stack gap={4} className="w-full max-w-xl">
      <Heading level={2} size="display">The moment that matters.</Heading>
      <Heading level={3} size="statement">Apply 3 changes to session.ts?</Heading>
      <Heading level={3} size="h1">Orders</Heading>
      <Heading level={4} size="h3">Shipping and returns</Heading>
      <Heading level={5} size="h5" tone="muted">Billing details</Heading>
    </Stack>
  );
}

function TextDemo() {
  return (
    <Stack gap={3} className="w-full max-w-sm">
      <Text size="overline" tone="muted">Linen · new</Text>
      <Text size="lg" weight="medium" lineClamp={2}>Linen overshirt in washed oak with horn buttons and a relaxed, boxy fit</Text>
      <Text size="sm" tone="subtle">Stone-washed in Porto, so it is soft from the first wear and softer every wash after.</Text>
      <HStack gap={2}>
        <Text weight="semibold" tabular>€128.00</Text>
        <Text as="s" size="sm" tone="muted" tabular>€160.00</Text>
        <Spacer />
        <Text size="xs" tone="success">In stock</Text>
      </HStack>
    </Stack>
  );
}

function LinkDemo() {
  return (
    <Stack gap={4} className="max-w-md">
      <Text>
        Read the <Link href="#">returns policy</Link> before sending anything back, or ask us on{" "}
        <Link href="https://github.com/miquelgomis/kairos-ds">GitHub</Link>.
      </Text>
      <HStack gap={5}>
        <Link href="#" variant="standalone">
          View all orders <ArrowRightIcon className="size-3.5" />
        </Link>
        <Link href="#" variant="muted" underline="hover">Privacy</Link>
        <Link href="#" variant="muted" underline="hover">Terms</Link>
      </HStack>
    </Stack>
  );
}

function ProseDemo() {
  return (
    <Prose as="article" className="mx-auto">
      <h2>Caring for linen</h2>
      <p>
        Linen gets better with use. Wash it at <strong>40°C</strong> with a mild detergent, skip the softener, and dry it on a
        line rather than in a machine. Read the <a href="#">full care guide</a> for stains.
      </p>
      <ul>
        <li>Turn garments inside out to protect the colour.</li>
        <li>Iron while slightly damp, or not at all.</li>
      </ul>
      <blockquote>We stopped ironing. The creases are the point.</blockquote>
      <h3>Sizes</h3>
      <table>
        <thead>
          <tr><th>Size</th><th>Chest</th><th>Length</th></tr>
        </thead>
        <tbody>
          <tr><td>S</td><td>104 cm</td><td>72 cm</td></tr>
          <tr><td>M</td><td>110 cm</td><td>74 cm</td></tr>
        </tbody>
      </table>
      <p>
        Order codes look like <code>ATL-1042</code>; quote yours when you write to us.
      </p>
    </Prose>
  );
}

function BlockquoteDemo() {
  return (
    <Stack gap={8} className="max-w-lg">
      <Blockquote cite="https://example.com/review">The mug survived two moves and a toddler. The glaze has not changed.</Blockquote>
      <Blockquote variant="pull" attribution={<>Marta Ruiz, <cite>Ceramics studio, Porto</cite></>}>
        We stopped reading logs. We read decisions.
      </Blockquote>
    </Stack>
  );
}

function TypographyListDemo() {
  return (
    <Grid cols={{ base: 1, md: 3 }} gap={8} className="w-full">
      <TypographyList variant="icon" size="sm">
        <TypographyListItem icon={<CheckIcon />}>Free returns for 30 days</TypographyListItem>
        <TypographyListItem icon={<CheckIcon />}>Ships in 2 days</TypographyListItem>
        <TypographyListItem icon={<CheckIcon />}>Repairs for life</TypographyListItem>
      </TypographyList>
      <TypographyList variant="decimal" size="sm">
        <TypographyListItem>Pack the item in its box.</TypographyListItem>
        <TypographyListItem>Print the label from your order page.</TypographyListItem>
        <TypographyListItem>Drop it at any post office.</TypographyListItem>
      </TypographyList>
      <TypographyDescriptionList layout="leader">
        <TypographyDescriptionItem>
          <TypographyDescriptionTerm>Subtotal</TypographyDescriptionTerm>
          <TypographyDescriptionDetails>€128.00</TypographyDescriptionDetails>
        </TypographyDescriptionItem>
        <TypographyDescriptionItem>
          <TypographyDescriptionTerm>Shipping</TypographyDescriptionTerm>
          <TypographyDescriptionDetails>€0.00</TypographyDescriptionDetails>
        </TypographyDescriptionItem>
        <TypographyDescriptionItem>
          <TypographyDescriptionTerm>VAT (23%)</TypographyDescriptionTerm>
          <TypographyDescriptionDetails>€23.93</TypographyDescriptionDetails>
        </TypographyDescriptionItem>
      </TypographyDescriptionList>
    </Grid>
  );
}

function InlineCodeDemo() {
  return (
    <Text className="max-w-md">
      Run <InlineCode>pnpm dlx kairos-ds add grid</InlineCode>, then import <InlineCode>Grid</InlineCode> from{" "}
      <InlineCode>@/components/ui/grid</InlineCode>.
    </Text>
  );
}

const products = ["Linen overshirt", "Linen trousers", "Stoneware mug", "Oak serving tray", "Wool throw", "Linen napkins (set of 4)"];

function HighlightDemo() {
  const [query, setQuery] = useState("linen");
  const matches = products.filter((p) => p.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <Stack gap={3} className="w-full max-w-sm">
      <Input value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search products" placeholder="Search products" />
      <Text size="xs" tone="muted" aria-live="polite">{query.trim() ? `${matches.length} matches` : `${products.length} products`}</Text>
      <ul className="grid gap-1.5 text-body-sm">
        {(query.trim() ? matches : products).map((p) => (
          <li key={p}><HighlightText text={p} query={query} /></li>
        ))}
      </ul>
      <Text size="sm" tone="subtle">
        The agent changed <Highlight tone="ai">the return window to 30 days</Highlight>.
      </Text>
    </Stack>
  );
}

function VisuallyHiddenDemo() {
  return (
    <Stack gap={3} align="center">
      <HStack gap={1}>
        <Button size="icon" variant="outline">
          <DownloadIcon />
          <VisuallyHidden>Download invoice for order #1042</VisuallyHidden>
        </Button>
        <Button size="icon" variant="outline">
          <UploadIcon />
          <VisuallyHidden>Upload a receipt</VisuallyHidden>
        </Button>
      </HStack>
      <Text size="xs" tone="muted">Screen readers and agents hear “Download invoice for order #1042”.</Text>
    </Stack>
  );
}

/* -------------------------------------------------------------------------- */
/* Media                                                                       */
/* -------------------------------------------------------------------------- */

function FigureDemo() {
  return (
    <Figure className="max-w-md">
      <Image src={photo("studio", 1200, 800)} alt="The glazing table in the studio, with twelve mugs drying" ratio="3:2" />
      <FigureCaption label="The studio">Mugs dry for two days before the second firing.</FigureCaption>
    </Figure>
  );
}

/** A print shop: the photographs are the products. The last one fails on purpose to show the fallback. */
const catalogue = [
  { name: "Pier at dawn, 30 × 40", price: "€90", seed: "shirt" },
  { name: "Field at dusk, 30 × 40", price: "€90", seed: "mug" },
  { name: "Bridge at night, 50 × 70", price: "€140", seed: "tray" },
  { name: "Liberty, 30 × 40", price: "€90", seed: "throw" },
  { name: "Wheat, 50 × 70", price: "€140", seed: "napkin" },
  { name: "Harbour, 30 × 40", price: "€90", seed: "missing", broken: true },
];

function ImageDemo() {
  return (
    <Grid as="ul" aria-label="Prints" cols={{ base: 2, md: 3 }} gap={{ base: 3, md: 5 }} className="w-full">
      {catalogue.map((p) => (
        <li key={p.name}>
          <a href="#" className="group grid gap-2 rounded-md focus-ring">
            <Image
              src={p.broken ? missingImage : photo(p.seed)}
              alt={p.name}
              ratio="4:5"
              className="transition-[scale] motion-hover group-hover:scale-[1.02]"
            />
            <HStack gap={2} align="baseline">
              <Text size="sm" truncate>{p.name}</Text>
              <Spacer />
              <Text size="sm" tone="muted" tabular>{p.price}</Text>
            </HStack>
          </a>
        </li>
      ))}
    </Grid>
  );
}

function GalleryDemo() {
  return (
    <Gallery
      className="w-full max-w-xl"
      label="Linen overshirt photos"
      cols={{ base: 3, md: 4 }}
      ratio="4:5"
      images={[
        { src: photo("g1", 1200, 1500), thumbnailSrc: photo("g1", 400, 500), alt: "Overshirt, front", caption: "Washed oak, front" },
        { src: photo("g2", 1200, 1500), thumbnailSrc: photo("g2", 400, 500), alt: "Overshirt, back", caption: "Box pleat at the back" },
        { src: photo("g3", 1200, 1500), thumbnailSrc: photo("g3", 400, 500), alt: "Horn button detail", caption: "Horn buttons, sewn by hand" },
        { src: photo("g4", 1200, 1500), thumbnailSrc: photo("g4", 400, 500), alt: "Overshirt worn open over a white tee" },
      ]}
    />
  );
}

function VideoDemo() {
  const captions = demoSubtitles;
  return (
    <Stack gap={12} className="w-full items-center">
      <Video
        frameClassName="w-full max-w-xl"
        src={demoVideo.src}
        poster={demoVideo.poster}
        crossOrigin="anonymous"
        title="Refund approval, start to finish"
        tracks={captions}
        defaultSubtitle="en"
        caption="Six seconds: the agent works, stops at a refund, a person approves. Subtitles in English (WebVTT) and Spanish (SRT, converted in the browser): pick one from the subtitles menu. Try Space, M, C and the arrow keys."
      />
      <Video
        frameClassName="w-full max-w-4xl"
        crossOrigin="anonymous"
        showPlaylist
        showRepeat
        playlist={[
          { src: demoVideo.src, title: "1. The agent asks before it refunds", poster: demoVideo.poster, tracks: captions, duration: 5 },
          { src: demoVideo.src, title: "2. Approving from your phone", poster: photo("course-2", 1280, 720), tracks: captions, duration: 5 },
          { src: demoVideo.src, title: "3. Reading the audit log", poster: photo("course-3", 1280, 720), tracks: captions, duration: 5 },
        ]}
        caption="A playlist: previous and next, repeat, and the list beside the player (under it on phones). The end of a video plays the next one, in the subtitle language you chose."
      />
    </Stack>
  );
}

function AudioPlayerDemo() {
  return (
    <Stack gap={10} className="w-full items-center">
      <AudioPlayer className="w-full max-w-md" playlist={demoAudio} showShuffle showPlaylist />
      <AudioPlayer className="w-full max-w-md" layout="compact" playlist={demoAudio} defaultTrackIndex={1} showRepeat defaultShowLyrics />
      <AudioPlayer
        className="w-full max-w-md"
        layout="minimal"
        src={demoAudio[2].src}
        title="Sketch for the shop window, take 2"
        playbackRates={[1, 1.25, 1.5, 2]}
      />
    </Stack>
  );
}

function IconDemo() {
  const rows = [
    { size: "xs", text: "text-caption", label: "xs · caption" },
    { size: "sm", text: "text-body-sm", label: "sm · body-sm" },
    { size: "md", text: "text-body", label: "md · body" },
    { size: "lg", text: "text-heading-4", label: "lg · heading-4" },
    { size: "xl", text: "text-heading-2", label: "xl · heading-2" },
  ] as const;
  return (
    <Grid cols={{ base: 1, sm: 2 }} gap={8} className="w-full max-w-2xl">
      <Stack gap={3}>
        {rows.map((r) => (
          <HStack key={r.size} gap={2} className={r.text}>
            <Icon icon={SlidersIcon} size={r.size} />
            <span>Filters</span>
            <Text as="span" size="overline" tone="muted" className="ml-auto">{r.label}</Text>
          </HStack>
        ))}
      </Stack>
      <Stack gap={3}>
        <HStack gap={3}>
          {(["thin", "regular", "bold"] as const).map((s) => (
            <Icon key={s} icon={ChevronRightIcon} size="xl" stroke={s} />
          ))}
          <Text as="span" size="overline" tone="muted">stroke</Text>
        </HStack>
        <HStack gap={3}>
          <Icon icon={CheckIcon} size="lg" tone="success" label="Delivered" />
          <Icon icon={BellIcon} size="lg" tone="muted" />
          <Icon icon={InboxIcon} size="lg" tone="ai" />
          <Text as="span" size="overline" tone="muted">tone</Text>
        </HStack>
        <Text size="sm">
          Inline at <Icon icon={ArrowRightIcon} size="em" /> text size with size="em".
        </Text>
      </Stack>
    </Grid>
  );
}

function ThemeToggleDemo() {
  // these docs keep the theme inside a JSON settings object: storageField writes just that field
  return (
    <Stack gap={4} align="center">
      <ThemeToggle storageKey="kairos-display" storageField="theme" showLabels />
      <HStack gap={3}>
        <ThemeToggle storageKey="kairos-display" storageField="theme" icons={{ light: <Sun />, dark: <Moon />, system: <Laptop /> }} />
        <ThemeToggle storageKey="kairos-display" storageField="theme" variant="cycle" />
      </HStack>
    </Stack>
  );
}

/* -------------------------------------------------------------------------- */
/* Sticky                                                                      */
/* -------------------------------------------------------------------------- */

const orders = Array.from({ length: 18 }, (_, i) => ({
  id: `#${1042 - i}`,
  name: ["Marta Ruiz", "Jonas Weber", "Aiko Tanaka", "Sam Okafor", "Lena Fischer", "Tomás Rey"][i % 6]!,
  total: `€${(48 + ((i * 37) % 160)).toFixed(2)}`,
}));

function StickyDemo() {
  const frame = useRef<HTMLDivElement | null>(null);
  const [filter, setFilter] = useState("All");
  return (
    <div className="grid w-full gap-2">
      <div ref={frame} className="relative h-96 w-full overflow-y-auto overscroll-contain rounded-2xl border border-border bg-background">
        {/* the header publishes its height on the frame; it hides on the way down */}
        <SiteHeader scrollContainer={frame} hideOnScroll contained={false}>
          <SiteHeaderBrand href="#" onClick={(e) => e.preventDefault()}>Atelier</SiteHeaderBrand>
          <SiteHeaderActions>
            <Button size="sm" variant="outline">Sign in</Button>
          </SiteHeaderActions>
        </SiteHeader>
        <div className="grid gap-3 px-4 pt-4">
          <Heading level={3} size="h3">Orders</Heading>
          <Text size="sm" tone="muted">Scroll the frame. The filter bar sticks under the header, moves up when the header hides, and lifts with a shadow while it is pinned.</Text>
        </div>
        <Sticky
          top={2}
          className="mx-4 mt-3 flex w-fit max-w-[calc(100%-2rem)] items-center gap-1 overflow-x-auto rounded-full border border-border bg-background p-1 data-stuck:border-input data-stuck:shadow-sm"
        >
          <ListFilter className="mx-2 size-4 shrink-0 text-muted-foreground" />
          {["All", "Unpaid", "To ship", "Returned"].map((f) => (
            <Button key={f} size="sm" variant={filter === f ? "secondary" : "ghost"} aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f}
            </Button>
          ))}
        </Sticky>
        <ul className="mt-3 divide-y divide-border px-4">
          {orders.map((o) => (
            <li key={o.id} className="flex items-center gap-3 py-3 text-body-sm">
              <span className="font-mono text-caption text-muted-foreground">{o.id}</span>
              <span className="min-w-0 flex-1 truncate">{o.name}</span>
              <span className="tabular-nums">{o.total}</span>
            </li>
          ))}
        </ul>
        <Sticky side="bottom" offset="none" className="flex items-center justify-between gap-3 border-t border-border bg-background px-4 py-3">
          <Text size="sm" tabular><strong>3</strong> selected · €212.00</Text>
          <Button size="sm"><Truck />Ship 3 orders</Button>
        </Sticky>
      </div>
    </div>
  );
}

const sections = [
  { id: "sizes", title: "Sizes and fit", body: "The overshirt is cut boxy. If you are between sizes, take the smaller one; the linen relaxes after the first wash." },
  { id: "care", title: "Care", body: "Wash at 40°C with a mild detergent and no softener. Dry on a line. Iron while damp, or not at all." },
  { id: "shipping", title: "Shipping", body: "Orders placed before 14:00 leave the studio the same day. Delivery in Portugal and Spain takes two working days." },
  { id: "returns", title: "Returns", body: "Thirty days, free, from any post office. Print the label from your order page and keep the receipt until the refund lands." },
  { id: "repairs", title: "Repairs", body: "We mend anything we made, for life. Send it back with a note; we pay the postage both ways." },
];

function StickySidebarLayoutDemo() {
  const frame = useRef<HTMLDivElement | null>(null);
  const [collapse, setCollapse] = useState<"above" | "below" | "sheet">("sheet");
  const [side, setSide] = useState<"left" | "right">("left");
  return (
    <div className="grid w-full gap-3">
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <div role="group" aria-label="Side" className="flex gap-1">
          {(["left", "right"] as const).map((v) => (
            <Button key={v} size="sm" variant={side === v ? "secondary" : "ghost"} aria-pressed={side === v} onClick={() => setSide(v)} className="capitalize">{v}</Button>
          ))}
        </div>
        <div role="group" aria-label="On narrow widths" className="flex gap-1">
          {(["sheet", "above", "below"] as const).map((v) => (
            <Button key={v} size="sm" variant={collapse === v ? "secondary" : "ghost"} aria-pressed={collapse === v} onClick={() => setCollapse(v)} className="capitalize">{v}</Button>
          ))}
        </div>
      </div>
      <div ref={frame} className="relative h-[28rem] w-full overflow-y-auto overscroll-contain rounded-2xl border border-border bg-background p-4 sm:p-6">
        <StickySidebarLayout side={side} collapse={collapse} breakpoint="sm" asideSpan={4} gap={8} top={0} offset="none" label="On this page">
          <StickySidebarLayoutAside triggerIcon={<ListTree />}>
            <nav aria-label="Sections" className="grid gap-0.5 border-s-2 border-border">
              {sections.map((sec, i) => (
                <a
                  key={sec.id}
                  href={`#demo-${sec.id}`}
                  aria-current={i === 0 ? "location" : undefined}
                  className="-ms-0.5 border-s-2 border-transparent py-1 ps-3 text-body-sm text-muted-foreground hover:text-foreground focus-ring aria-[current=location]:border-highlight aria-[current=location]:font-semibold aria-[current=location]:text-foreground"
                >
                  {sec.title}
                </a>
              ))}
            </nav>
            <div className="mt-6 grid gap-2 rounded-2xl bg-raised p-4">
              <Text size="sm" weight="semibold" className="inline-flex items-center gap-1.5"><Tag className="size-4" />Linen overshirt</Text>
              <Text className="font-display text-heading-3" tabular>€128.00</Text>
              <Button size="sm">Add to bag</Button>
            </div>
          </StickySidebarLayoutAside>
          <StickySidebarLayoutMain as="article">
            <Heading level={3} size="h2">Linen overshirt</Heading>
            <Text tone="muted" className="mt-2 max-w-[60ch]">Washed oak, horn buttons, a box pleat at the back. Everything you need to know before it arrives.</Text>
            {sections.map((sec) => (
              <section key={sec.id} id={`demo-${sec.id}`} className="mt-8 scroll-mt-4">
                <Heading level={4} size="h4">{sec.title}</Heading>
                <Text size="sm" tone="subtle" className="mt-2 max-w-[60ch]">{sec.body}</Text>
                <Text size="sm" tone="subtle" className="mt-2 max-w-[60ch]">{sec.body}</Text>
              </section>
            ))}
          </StickySidebarLayoutMain>
        </StickySidebarLayout>
      </div>
    </div>
  );
}

/** slug → demo for the layout-type area. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  box: { Demo: BoxDemo },
  container: { Demo: ContainerDemo },
  flex: { Demo: FlexDemo },
  stack: { Demo: StackDemo },
  cluster: { Demo: ClusterDemo },
  grid: { Demo: GridDemo },
  center: { Demo: CenterDemo },
  section: { Demo: SectionDemo },
  spacer: { Demo: SpacerDemo },
  "divider-with-label": { Demo: DividerWithLabelDemo },
  "page-header": { Demo: PageHeaderDemo },
  toolbar: { Demo: ToolbarDemo },
  "app-shell": { Demo: AppShellDemo },
  "split-view": { Demo: SplitViewDemo },
  heading: { Demo: HeadingDemo },
  text: { Demo: TextDemo },
  link: { Demo: LinkDemo },
  prose: { Demo: ProseDemo },
  blockquote: { Demo: BlockquoteDemo },
  "typography-list": { Demo: TypographyListDemo },
  "inline-code": { Demo: InlineCodeDemo },
  highlight: { Demo: HighlightDemo },
  "visually-hidden": { Demo: VisuallyHiddenDemo },
  figure: { Demo: FigureDemo },
  image: { Demo: ImageDemo },
  gallery: { Demo: GalleryDemo },
  masonry: { Demo: MasonryDemo },
  video: { Demo: VideoDemo },
  "audio-player": { Demo: AudioPlayerDemo },
  icon: { Demo: IconDemo },
  "theme-toggle": { Demo: ThemeToggleDemo },
  sticky: { Demo: StickyDemo },
  "sticky-sidebar-layout": { Demo: StickySidebarLayoutDemo },
};
