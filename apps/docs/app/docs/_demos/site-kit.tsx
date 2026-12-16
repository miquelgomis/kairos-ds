"use client";

import {
  AnnouncementBar,
  AnnouncementBarLink,
  AnnouncementBarTag,
  Approval,
  ApprovalActions,
  ApprovalApprove,
  ApprovalDescription,
  ApprovalHeader,
  ApprovalReject,
  ApprovalTitle,
  BackToTop,
  BlogCard,
  BlogCardBody,
  BlogCardCategory,
  BlogCardDate,
  BlogCardExcerpt,
  BlogCardMedia,
  BlogCardMeta,
  BlogCardReadingTime,
  BlogCardTitle,
  BlogList,
  BlogListItem,
  Button,
  CookieConsent,
  CtaSection,
  CtaSectionActions,
  CtaSectionContent,
  CtaSectionDescription,
  CtaSectionTitle,
  ErrorPage,
  ErrorPageActions,
  ErrorPageCode,
  ErrorPageDescription,
  ErrorPageDetails,
  ErrorPageTitle,
  Faq,
  FaqDescription,
  FaqHeader,
  FaqTitle,
  Feature,
  FeatureDescription,
  FeatureIcon,
  FeatureIndex,
  FeatureList,
  FeatureSection,
  FeatureSectionDescription,
  FeatureSectionEyebrow,
  FeatureSectionHeader,
  FeatureSectionTitle,
  FeatureTitle,
  Footer,
  FooterBottom,
  FooterBrand,
  FooterColumn,
  FooterColumns,
  FooterCopyright,
  FooterLegal,
  FooterLink,
  FooterMain,
  FooterNewsletter,
  FooterSelectors,
  FooterSocial,
  FooterSocialLink,
  Hero,
  HeroActions,
  HeroContent,
  HeroDescription,
  HeroEyebrow,
  HeroMedia,
  HeroNote,
  HeroTitle,
  LanguageSwitcher,
  LogoCloud,
  LogoCloudItem,
  LogoCloudList,
  LogoCloudTitle,
  MobileNav,
  MobileNavBody,
  MobileNavContent,
  MobileNavFooter,
  MobileNavLink,
  MobileNavSection,
  MobileNavTrigger,
  NewsletterForm,
  PricingComparison,
  PricingDescription,
  PricingHeader,
  PricingPeriodToggle,
  PricingPlan,
  PricingPlanAction,
  PricingPlanDescription,
  PricingPlanFeature,
  PricingPlanFeatures,
  PricingPlanHeader,
  PricingPlanName,
  PricingPlans,
  PricingPrice,
  PricingTable,
  PricingTitle,
  SiteHeader,
  SiteHeaderActions,
  SiteHeaderBrand,
  SiteHeaderLink,
  SiteHeaderMenu,
  SiteHeaderMenuItem,
  SiteHeaderMobile,
  SiteHeaderNav,
  SiteHeaderSearch,
  StatsSection,
  StatsSectionDescription,
  StatsSectionHeader,
  StatsSectionItem,
  StatsSectionLabel,
  StatsSectionList,
  StatsSectionSource,
  StatsSectionTitle,
  StatsSectionValue,
  TeamGrid,
  TeamMember,
  TeamMemberBio,
  TeamMemberLinks,
  TeamMemberName,
  TeamMemberPhoto,
  TeamMemberRole,
  Testimonial,
  TestimonialAuthor,
  TestimonialCarousel,
  TestimonialQuote,
  pricingSavings,
} from "@kairos-ds/ui";
import { useRef, useState, type ComponentType, type ReactNode, type RefObject, type SVGProps } from "react";

/*
 * Icons from lucide (ISC). Kairos hosts size any icon: these are lucide's own
 * 24px paths at lucide's stroke. The docs app does not depend on lucide-react,
 * so the demos inline the paths; in your app, `import { Hand } from "lucide-react"`
 * drops in unchanged.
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
const Hand = lucide(<><path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2" /><path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2" /><path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8" /><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" /></>);
const Undo2 = lucide(<><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11" /></>);
const Gauge = lucide(<><path d="m12 14 4-4" /><path d="M3.34 19a10 10 0 1 1 17.32 0" /></>);
const FileCheck = lucide(<><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /><path d="M14 2v4a2 2 0 0 0 2 2h4" /><path d="m9 15 2 2 4-4" /></>);
const TriangleAlert = lucide(<><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4" /><path d="M12 17h.01" /></>);
const Download = lucide(<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" /><path d="M12 15V3" /></>);
const Rss = lucide(<><path d="M4 11a9 9 0 0 1 9 9" /><path d="M4 4a16 16 0 0 1 16 16" /><circle cx="5" cy="19" r="1" /></>);
const Mail = lucide(<><rect width="20" height="16" x="2" y="4" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></>);
const ShieldCheck = lucide(<><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></>);
const Clock = lucide(<><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>);
const Search = lucide(<><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></>);
const Inbox = lucide(<><polyline points="22 12 16 12 14 15 10 15 8 12 2 12" /><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" /></>);
const Activity = lucide(<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />);
const ArrowRight = lucide(<><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>);
const ArrowUp = lucide(<><path d="m5 12 7-7 7 7" /><path d="M12 19V5" /></>);
const BookOpen = lucide(<><path d="M12 7v14" /><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" /></>);
const Megaphone = lucide(<><path d="m3 11 18-5v12L3 14v-3z" /><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" /></>);
const Wrench = lucide(<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />);

/* ------------------------------------------------------------------ helpers */

const noNav = (event: { preventDefault: () => void }) => event.preventDefault();

/** A small, original mark for the demos: a solid rounded square with a notch. */
function Mark() {
  return (
    <svg viewBox="0 0 28 28" className="size-7" aria-hidden="true">
      <rect width="28" height="28" rx="8" fill="currentColor" />
      <path d="M8 15l4 4 8-9" fill="none" stroke="var(--background)" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Brand() {
  return (
    <>
      <Mark />
      <span>Northwind</span>
    </>
  );
}

type Width = "desktop" | "tablet" | "mobile";
const widths: Record<Width, string> = { desktop: "max-w-full", tablet: "max-w-[44rem]", mobile: "max-w-[23.5rem]" };

/**
 * The docs preview can be narrow, and site components lay out on their own
 * width, so every page-level demo sits in a resizable frame.
 */
function Viewport({
  children,
  height = "h-[28rem]",
  initial = "desktop",
}: {
  children: (scrollRef: RefObject<HTMLDivElement | null>) => ReactNode;
  height?: string;
  initial?: Width;
}) {
  const [width, setWidth] = useState<Width>(initial);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  return (
    <div className="grid w-full gap-3">
      <div role="group" aria-label="Preview width" className="flex items-center justify-end gap-1">
        {(Object.keys(widths) as Width[]).map((w) => (
          <Button key={w} size="sm" variant={width === w ? "secondary" : "ghost"} aria-pressed={width === w} onClick={() => setWidth(w)} className="capitalize">
            {w}
          </Button>
        ))}
      </div>
      <div
        data-width={width}
        className={`mx-auto w-full overflow-hidden rounded-2xl border border-border bg-background transition-[max-width] motion-layout ${widths[width]}`}
      >
        <div ref={scrollRef} tabIndex={0} role="region" aria-label="Scrolling page preview" className={`relative overflow-y-auto overscroll-contain outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring ${height}`}>
          {children(scrollRef)}
        </div>
      </div>
    </div>
  );
}

function Filler({ lines = 10 }: { lines?: number }) {
  return (
    <div className="mx-auto grid max-w-3xl gap-4 px-4 py-10 text-body-sm text-muted-foreground">
      <p className="text-foreground">Scroll this frame: the header slides away on the way down and returns on the first scroll up.</p>
      {Array.from({ length: lines }, (_, i) => (
        <p key={i}>
          Agents read, plan and call tools in calm machine time. The moment a person is needed, the interface spends its one colour on
          that decision and nothing else. Paragraph {i + 1}.
        </p>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------- navigation */

const product = [
  { href: "#agents", title: "Agent kit", description: "Tool calls, approvals, timelines", icon: <Hand /> },
  { href: "#trust", title: "Trust and control", description: "Interrupt, undo, audit", icon: <Undo2 /> },
  { href: "#inbox", title: "Shared inbox", description: "One queue for people and agents", icon: <Inbox /> },
  { href: "#status", title: "Status", description: "Uptime and incidents", icon: <Activity /> },
];

function DemoMobileNav({ variant = "fullscreen", active = "Pricing" }: { variant?: "fullscreen" | "sheet"; active?: string }) {
  return (
    <MobileNav>
      <MobileNavTrigger />
      <MobileNavContent variant={variant} brand={<span className="inline-flex items-center gap-2 font-display text-heading-4 font-bold"><Brand /></span>}>
        <MobileNavBody>
          <MobileNavSection title="Product">
            {product.map((item) => (
              <MobileNavLink key={item.href} nested href={item.href} onClick={noNav}>
                {item.icon}
                {item.title}
              </MobileNavLink>
            ))}
          </MobileNavSection>
          <MobileNavSection title="Resources">
            <MobileNavLink nested href="#docs" onClick={noNav}>Documentation</MobileNavLink>
            <MobileNavLink nested href="#blog" onClick={noNav}>Blog</MobileNavLink>
            <MobileNavLink nested href="#changelog" onClick={noNav}>Changelog</MobileNavLink>
          </MobileNavSection>
          {["Pricing", "Customers", "Docs"].map((label) => (
            <MobileNavLink key={label} href={`#${label.toLowerCase()}`} active={label === active} onClick={noNav}>
              {label}
            </MobileNavLink>
          ))}
        </MobileNavBody>
        <MobileNavFooter>
          <Button variant="outline" size="lg">Sign in</Button>
          <Button size="lg">Start free</Button>
        </MobileNavFooter>
      </MobileNavContent>
    </MobileNav>
  );
}

function DemoHeader({ scrollRef, transparent = false }: { scrollRef: RefObject<HTMLDivElement | null>; transparent?: boolean }) {
  const [active, setActive] = useState("Pricing");
  const go = (label: string) => (event: { preventDefault: () => void }) => {
    event.preventDefault();
    setActive(label);
  };
  return (
    <SiteHeader hideOnScroll scrollContainer={scrollRef} variant={transparent ? "transparent" : "solid"}>
      <SiteHeaderBrand href="#home" onClick={noNav} aria-label="Northwind, home">
        <Brand />
      </SiteHeaderBrand>
      <SiteHeaderNav>
        <SiteHeaderMenu label="Product" columns={2}>
          {product.map((item) => (
            <SiteHeaderMenuItem key={item.href} href={item.href} title={item.title} description={item.description} icon={item.icon} onClick={noNav} />
          ))}
        </SiteHeaderMenu>
        {["Pricing", "Customers", "Docs"].map((label) => (
          <SiteHeaderLink key={label} href={`#${label.toLowerCase()}`} active={active === label} onClick={go(label)}>
            {label}
          </SiteHeaderLink>
        ))}
      </SiteHeaderNav>
      <SiteHeaderSearch desktopOnly>
        <Button variant="outline" size="sm" aria-label="Search" className="w-8 px-0 text-muted-foreground @5xl/site-header:w-44 @5xl/site-header:justify-start @5xl/site-header:px-3.5">
          <Search />
          <span className="hidden @5xl/site-header:inline">Search</span>
          <kbd className="ml-auto hidden font-mono text-caption @5xl/site-header:inline">⌘K</kbd>
        </Button>
      </SiteHeaderSearch>
      <SiteHeaderActions desktopOnly>
        <Button variant="ghost" size="sm">Sign in</Button>
        <Button size="sm">Start free</Button>
      </SiteHeaderActions>
      <SiteHeaderMobile>
        <DemoMobileNav active={active} />
      </SiteHeaderMobile>
    </SiteHeader>
  );
}

function SiteHeaderDemo() {
  return (
    <Viewport>
      {(scrollRef) => (
        <>
          <DemoHeader scrollRef={scrollRef} />
          <Filler />
        </>
      )}
    </Viewport>
  );
}

function MobileNavDemo() {
  const [variant, setVariant] = useState<"fullscreen" | "sheet">("fullscreen");
  return (
    <div className="grid w-full justify-items-center gap-6">
      <div role="group" aria-label="Panel" className="flex gap-1">
        {(["fullscreen", "sheet"] as const).map((v) => (
          <Button key={v} size="sm" variant={variant === v ? "secondary" : "ghost"} aria-pressed={variant === v} onClick={() => setVariant(v)} className="capitalize">
            {v}
          </Button>
        ))}
      </div>
      <div className="flex h-16 w-full max-w-[23.5rem] items-center justify-between rounded-2xl border border-border bg-background px-4">
        <span className="inline-flex items-center gap-2 font-display text-heading-4 font-bold"><Brand /></span>
        <DemoMobileNav key={variant} variant={variant} />
      </div>
      <p className="text-caption text-muted-foreground">Open it, then try Tab, Escape, and the sections.</p>
    </div>
  );
}

function LanguageSwitcherDemo() {
  const languages = [
    { code: "en", label: "English" },
    { code: "es", label: "Español", hint: "Spanish" },
    { code: "ca", label: "Català", hint: "Catalan" },
    { code: "de", label: "Deutsch", hint: "German" },
    { code: "ja", label: "日本語", hint: "Japanese" },
  ];
  const [value, setValue] = useState("en");
  return (
    <div className="grid justify-items-center gap-8">
      <LanguageSwitcher languages={languages} value={value} onValueChange={setValue} triggerVariant="outline" />
      <LanguageSwitcher variant="list" languages={languages} value={value} onValueChange={setValue} />
    </div>
  );
}

function BackToTopDemo() {
  return (
    <Viewport height="h-80" initial="tablet">
      {(scrollRef) => (
        <>
          <Filler lines={14} />
          <div className="pointer-events-none sticky bottom-4 flex justify-end px-4">
            <BackToTop scrollContainer={scrollRef} threshold={160} position="inline" icon={<ArrowUp />} className="pointer-events-auto" />
          </div>
        </>
      )}
    </Viewport>
  );
}

/* --------------------------------------------------------------- marketing */

function HeroDemo() {
  const [variant, setVariant] = useState<"centered" | "split">("split");
  const [tone, setTone] = useState<"plain" | "highlight" | "ink">("plain");
  return (
    <div className="grid w-full gap-3">
      <div className="flex flex-wrap justify-start gap-x-4 gap-y-1">
        <div role="group" aria-label="Variant" className="flex gap-1">
          {(["split", "centered"] as const).map((v) => (
            <Button key={v} size="sm" variant={variant === v ? "secondary" : "ghost"} aria-pressed={variant === v} onClick={() => setVariant(v)} className="capitalize">
              {v}
            </Button>
          ))}
        </div>
        <div role="group" aria-label="Tone" className="flex gap-1">
          {(["plain", "highlight", "ink"] as const).map((v) => (
            <Button key={v} size="sm" variant={tone === v ? "secondary" : "ghost"} aria-pressed={tone === v} onClick={() => setTone(v)} className="capitalize">
              {v}
            </Button>
          ))}
        </div>
      </div>
      <Viewport height="h-auto">
        {() => (
          <Hero variant={variant} tone={tone} size="sm" className={tone === "plain" ? undefined : "m-2 w-auto"}>
            <HeroContent>
              <HeroEyebrow asChild>
                <a href="#changelog" onClick={noNav}><Megaphone />Version 2: approvals by email</a>
              </HeroEyebrow>
              <HeroTitle as="h2">Let the agent work. Keep the <mark>decision</mark>.</HeroTitle>
              <HeroDescription>
                Northwind runs your support queue overnight and stops before anything it cannot undo, with the evidence in front of you.
              </HeroDescription>
              <HeroActions>
                <Button size="lg">Start free <ArrowRight /></Button>
                <Button size="lg" variant="outline">Book a demo</Button>
              </HeroActions>
              <HeroNote><ShieldCheck />No card required. Cancel any time.</HeroNote>
            </HeroContent>
            <HeroMedia className="grid place-items-center bg-background p-4 text-foreground @3xl/hero:p-8">
              <div className="w-full max-w-md">
                <Approval status="pending" requestedAt={Date.now() - 42_000} announceRequest={false}>
                  <ApprovalHeader />
                  <ApprovalTitle>Refund €84.00 to order #2291?</ApprovalTitle>
                  <ApprovalDescription>The customer was charged twice. Refunds cannot be reversed.</ApprovalDescription>
                  <ApprovalActions>
                    <ApprovalApprove>Refund €84.00</ApprovalApprove>
                    <ApprovalReject />
                  </ApprovalActions>
                </Approval>
              </div>
            </HeroMedia>
          </Hero>
        )}
      </Viewport>
    </div>
  );
}

function FeatureSectionDemo() {
  const [layout, setLayout] = useState<"columns" | "list" | "rows">("columns");
  const items = [
    { icon: <Hand />, title: "Approvals in the flow", description: "The agent stops before it spends, sends or deletes, and shows you why." },
    { icon: <Undo2 />, title: "Undo, not confirm", description: "Reversible actions run at once and stay undoable for ten minutes." },
    { icon: <Gauge />, title: "Budgets per run", description: "Cap tokens, money and time. Runs pause at the limit instead of failing." },
    { icon: <FileCheck />, title: "Sources attached", description: "Every answer carries the documents it was drawn from." },
    { icon: <TriangleAlert />, title: "Failures explained", description: "When a tool fails you see the call, the error and the retry." },
    { icon: <Download />, title: "Exports that open", description: "Runs export to Markdown and JSON your other tools already read." },
  ];
  return (
    <div className="grid w-full gap-3">
      <div role="group" aria-label="Layout" className="flex gap-1">
        {(["columns", "list", "rows"] as const).map((v) => (
          <Button key={v} size="sm" variant={layout === v ? "secondary" : "ghost"} aria-pressed={layout === v} onClick={() => setLayout(v)} className="capitalize">
            {v}
          </Button>
        ))}
      </div>
      <FeatureSection className="py-6 @3xl/features:py-8">
        <FeatureSectionHeader>
          <FeatureSectionEyebrow><Wrench />Why Northwind</FeatureSectionEyebrow>
          <FeatureSectionTitle>Everything around the agent</FeatureSectionTitle>
          <FeatureSectionDescription>The model is the easy part. These are the parts that make it safe to leave running.</FeatureSectionDescription>
        </FeatureSectionHeader>
        <FeatureList layout={layout}>
          {items.map((item, i) => (
            <Feature key={item.title}>
              {layout === "list" ? <FeatureIndex>{i + 1}</FeatureIndex> : <FeatureIcon>{item.icon}</FeatureIcon>}
              <FeatureTitle>{item.title}</FeatureTitle>
              <FeatureDescription>{item.description}</FeatureDescription>
            </Feature>
          ))}
        </FeatureList>
      </FeatureSection>
    </div>
  );
}

function PricingTableDemo() {
  const plans = [
    { name: "Solo", description: "One person, a few agents.", monthly: 0, yearly: 0, features: [["3 agents", true], ["Approvals", true], ["Audit log", false], ["SSO", false]] },
    { name: "Team", description: "Shared queues and budgets.", monthly: 20, yearly: 192, highlighted: true, features: [["Unlimited agents", true], ["Approvals", true], ["Audit log", true], ["SSO", false]] },
    { name: "Company", description: "Controls for regulated work.", monthly: 45, yearly: 432, features: [["Unlimited agents", true], ["Approvals", true], ["Audit log", true], ["SSO", true]] },
  ] as const;
  return (
    <PricingTable currency="EUR" locale="en-IE" className="py-4 @3xl/pricing:py-6">
      <PricingHeader>
        <PricingTitle>Pay for the work, not the seats you forget</PricingTitle>
        <PricingDescription>Every plan includes approvals. Switch or cancel whenever you like.</PricingDescription>
        <PricingPeriodToggle savings={`−${pricingSavings(20, 192)}%`} />
      </PricingHeader>
      <PricingPlans>
        {plans.map((plan) => (
          <PricingPlan key={plan.name} highlighted={"highlighted" in plan && plan.highlighted}>
            <PricingPlanHeader>
              <PricingPlanName>{plan.name}</PricingPlanName>
              <PricingPlanDescription>{plan.description}</PricingPlanDescription>
            </PricingPlanHeader>
            <PricingPrice monthly={plan.monthly} yearly={plan.yearly} unit={plan.monthly ? "/ seat / month" : "/ month"} />
            <PricingPlanAction>
              <Button variant={"highlighted" in plan ? "primary" : "outline"}>{plan.monthly ? "Start a 14-day trial" : "Start free"}</Button>
            </PricingPlanAction>
            <PricingPlanFeatures>
              {plan.features.map(([label, included]) => (
                <PricingPlanFeature key={label} included={included}>{label}</PricingPlanFeature>
              ))}
            </PricingPlanFeatures>
          </PricingPlan>
        ))}
      </PricingPlans>
      <PricingComparison
        // the preview sits on a card: the pinned column takes the same surface
        className="[--pricing-surface:var(--card)]"
        showCaption
        plans={plans.map((p) => p.name)}
        highlight={1}
        sections={[
          { title: "Agents", rows: [{ label: "Agents", values: ["3", "Unlimited", "Unlimited"] }, { label: "Run history", values: ["7 days", "90 days", "Unlimited"] }] },
          { title: "Control", rows: [{ label: "Approvals", values: [true, true, true] }, { label: "Spending budgets", values: [false, true, true] }, { label: "Audit log export", values: [false, true, true] }] },
          { title: "Security", rows: [{ label: "SSO and SCIM", values: [false, false, true] }, { label: "Data residency", values: [false, false, "EU or US"] }] },
        ]}
      />
    </PricingTable>
  );
}

const quotes = [
  { quote: "We stopped losing work to runaway agents the week we added approvals. Nobody misses the old dashboards.", name: "Ana López", jobTitle: "Head of Support, Bellbird" },
  { quote: "The refund queue clears overnight and I sign off on the four that matter over coffee.", name: "Tomás Rey", jobTitle: "Operations, Oakline" },
  { quote: "It is the first agent product our compliance team asked to see more of.", name: "Priya Natarajan", jobTitle: "CISO, Harbor & Co" },
];

function TestimonialDemo() {
  return (
    <div className="grid w-full gap-12">
      <Testimonial size="statement">
        <TestimonialQuote>{quotes[0]!.quote}</TestimonialQuote>
        <TestimonialAuthor name={quotes[0]!.name} jobTitle={quotes[0]!.jobTitle} />
      </Testimonial>
      <TestimonialCarousel perView={2}>
        {quotes.map((q) => (
          <Testimonial key={q.name}>
            <TestimonialQuote>{q.quote}</TestimonialQuote>
            <TestimonialAuthor name={q.name} jobTitle={q.jobTitle} />
          </Testimonial>
        ))}
      </TestimonialCarousel>
    </div>
  );
}

function FaqDemo() {
  return (
    <Faq
      layout="split"
      structuredData
      className="py-4 @3xl/faq:py-6"
      items={[
        { question: "What happens when an agent needs approval and nobody answers?", answer: "It waits, with the clock showing. After the timeout you set, the request expires and the agent moves on to other work." },
        { question: "Can I undo something an agent already did?", answer: "Reversible actions stay undoable for ten minutes. Irreversible ones always ask first." },
        { question: "Where is my data stored?", answer: "In the EU by default. Company plans can choose the US." },
        { question: "Can I cancel any time?", answer: "Yes. Your plan runs to the end of the period you paid for, and you can export everything." },
      ]}
    >
      <FaqHeader>
        <FaqTitle>Questions</FaqTitle>
        <FaqDescription>Answers link by URL, so support can send you straight to one.</FaqDescription>
      </FaqHeader>
    </Faq>
  );
}

function Wordmark({ name, serif = false }: { name: string; serif?: boolean }) {
  return (
    <svg viewBox="0 0 120 28" role="img" aria-label={name} className="h-full w-auto">
      <text x="0" y="20" fill="currentColor" fontSize="18" fontWeight={serif ? 700 : 600} style={{ fontFamily: serif ? "var(--font-display)" : "var(--font-sans)" }} letterSpacing="-0.5">
        {name}
      </text>
    </svg>
  );
}

function LogoCloudDemo() {
  const names = ["Bellbird", "Oakline", "Harbor & Co", "Fieldnote", "Larchmont", "Quillon"];
  return (
    <div className="grid w-full gap-10">
      <LogoCloud className="py-0">
        <LogoCloudTitle>Trusted by support teams at</LogoCloudTitle>
        <LogoCloudList>
          {names.map((n, i) => (
            <LogoCloudItem key={n}><Wordmark name={n} serif={i % 2 === 1} /></LogoCloudItem>
          ))}
        </LogoCloudList>
      </LogoCloud>
      <LogoCloud className="py-0">
        <LogoCloudList layout="grid">
          {names.map((n, i) => (
            <LogoCloudItem key={n} href="#story" onClick={noNav}><Wordmark name={n} serif={i % 2 === 0} /></LogoCloudItem>
          ))}
        </LogoCloudList>
      </LogoCloud>
    </div>
  );
}

function CtaSectionDemo() {
  return (
    <div className="grid w-full gap-6">
      <CtaSection className="py-0 @3xl/cta:py-0">
        <CtaSectionContent>
          <CtaSectionTitle>Put a person back in the loop</CtaSectionTitle>
          <CtaSectionDescription>Free for teams of up to three. Set up in an afternoon.</CtaSectionDescription>
        </CtaSectionContent>
        <CtaSectionActions>
          <Button size="lg">Start free</Button>
          <Button size="lg" variant="ghost">Talk to us</Button>
        </CtaSectionActions>
      </CtaSection>
      <CtaSection variant="highlight" align="split" className="py-0 @3xl/cta:py-0">
        <CtaSectionContent>
          <CtaSectionTitle>Ready when your queue is</CtaSectionTitle>
          <CtaSectionDescription>Import last month of tickets and watch a dry run before anything goes live.</CtaSectionDescription>
        </CtaSectionContent>
        <CtaSectionActions>
          <Button size="lg">Start a dry run <ArrowRight /></Button>
        </CtaSectionActions>
      </CtaSection>
      <CtaSection variant="inverted" className="py-0 @3xl/cta:py-0">
        <CtaSectionContent>
          <CtaSectionTitle>Your first 1,000 runs are on us</CtaSectionTitle>
          <CtaSectionDescription>No card. Keep every approval and audit log if you leave.</CtaSectionDescription>
        </CtaSectionContent>
        <CtaSectionActions>
          <Button size="lg">Create a workspace</Button>
          <Button size="lg" variant="outline">See pricing</Button>
        </CtaSectionActions>
      </CtaSection>
    </div>
  );
}

function NewsletterFormDemo() {
  const subscribe = (email: string) =>
    new Promise<void>((resolve, reject) =>
      setTimeout(() => (email.startsWith("fail") ? reject(new Error("Our mail service did not answer. Try again in a minute.")) : resolve()), 1200),
    );
  return (
    <div className="grid w-full max-w-md gap-10">
      <div className="grid gap-3">
        <p className="text-label">The monthly field notes</p>
        <NewsletterForm onSubscribe={subscribe} consent={<>One email a month. Unsubscribe with one click. <a href="#privacy">Privacy</a>.</>} />
        <p className="text-caption text-muted-foreground">Try an address starting with “fail” to see the error state.</p>
      </div>
      <NewsletterForm layout="stacked" showLabel label="Work email" submitLabel="Join the waitlist" requireConsent consent="I agree to receive product updates by email." onSubscribe={subscribe} />
    </div>
  );
}

function StatsSectionDemo() {
  return (
    <StatsSection className="py-4 @3xl/stats:py-6">
      <StatsSectionHeader>
        <StatsSectionTitle>Measured, not claimed</StatsSectionTitle>
        <StatsSectionDescription>Figures from production workspaces, with their dates.</StatsSectionDescription>
      </StatsSectionHeader>
      <StatsSectionList>
        {[
          ["Tickets resolved without a person", "71%", "Nov 2026"],
          ["Median time to approval", "2m 40s", "Nov 2026"],
          ["Actions undone within 10 min", "0.4%", "Q3 2026"],
          ["Teams in production", "4,200", "Dec 2026"],
        ].map(([label, value, source]) => (
          <StatsSectionItem key={label}>
            <StatsSectionLabel>{label}</StatsSectionLabel>
            <StatsSectionValue>{value}</StatsSectionValue>
            <StatsSectionSource>{source}</StatsSectionSource>
          </StatsSectionItem>
        ))}
      </StatsSectionList>
    </StatsSection>
  );
}

function TeamGridDemo() {
  const people = [
    ["Ana López", "Design", "Draws the moments where people decide."],
    ["Tomás Rey", "Engineering", "Keeps the agent runtime honest and fast."],
    ["Priya Natarajan", "Security", "Reads every audit log so you do not have to."],
    ["Jonas Berg", "Support", "Answers within the hour, in four languages."],
  ];
  return (
    <TeamGrid>
      {people.map(([name, role, bio]) => (
        <TeamMember key={name}>
          <TeamMemberPhoto name={name!} />
          <TeamMemberName>{name}</TeamMemberName>
          <TeamMemberRole>{role}</TeamMemberRole>
          <TeamMemberBio>{bio}</TeamMemberBio>
          <TeamMemberLinks>
            <a href="#profile" onClick={noNav} aria-label={`Email ${name}`}>
              <Mail />
            </a>
            <a href="#profile" onClick={noNav} aria-label={`${name}'s notes`}>
              <BookOpen />
            </a>
          </TeamMemberLinks>
        </TeamMember>
      ))}
    </TeamGrid>
  );
}

function Cover({ label }: { label: string }) {
  // a drawn cover: a sun half circle and the title, inverted against the page. No stock imagery needed.
  return (
    <div className="relative grid size-full content-end overflow-hidden bg-foreground p-5 text-background" aria-hidden="true">
      <svg viewBox="0 0 100 50" className="absolute -top-2 -right-6 w-3/5">
        <path d="M0 0 A50 50 0 0 0 100 0 Z" fill="var(--sun)" />
      </svg>
      <span className="relative max-w-[12ch] font-display text-heading-3 leading-none">{label}</span>
    </div>
  );
}

const posts = [
  { title: "Designing the approval moment", category: "Design", date: "2026-12-01", minutes: 6, excerpt: "Why the button that stops an agent should not look like every other button on the screen." },
  { title: "Budgets that pause instead of fail", category: "Engineering", date: "2026-11-18", minutes: 9, excerpt: "What we learned capping tokens, money and time per run across four thousand teams." },
  { title: "Undo is a better confirm", category: "Product", date: "2026-11-02", minutes: 4, excerpt: "Most confirmations protect nothing. Ten minutes of undo protects almost everything." },
];

function BlogCardDemo() {
  const post = posts[0]!;
  return (
    <div className="grid w-full max-w-sm">
      <BlogCard>
        <BlogCardMedia><Cover label="The moment" /></BlogCardMedia>
        <BlogCardBody>
          <BlogCardMeta>
            <BlogCardCategory>{post.category}</BlogCardCategory>
            <BlogCardDate date={post.date} locale="en-GB" />
            <BlogCardReadingTime minutes={post.minutes} className="inline-flex items-center gap-1"><Clock />{post.minutes} min read</BlogCardReadingTime>
          </BlogCardMeta>
          <BlogCardTitle href="#post" onClick={noNav}>{post.title}</BlogCardTitle>
          <BlogCardExcerpt>{post.excerpt}</BlogCardExcerpt>
        </BlogCardBody>
      </BlogCard>
    </div>
  );
}

function BlogListDemo() {
  const [layout, setLayout] = useState<"featured" | "grid" | "list">("featured");
  return (
    <div className="grid w-full gap-4">
      <div role="group" aria-label="Layout" className="flex gap-1">
        {(["featured", "grid", "list"] as const).map((v) => (
          <Button key={v} size="sm" variant={layout === v ? "secondary" : "ghost"} aria-pressed={layout === v} onClick={() => setLayout(v)} className="capitalize">
            {v}
          </Button>
        ))}
      </div>
      <BlogList layout={layout}>
        {posts.map((post, i) => (
          <BlogListItem key={post.title}>
            <BlogCard orientation={layout === "list" || (layout === "featured" && i === 0) ? "horizontal" : "vertical"}>
              <BlogCardMedia ratio={layout === "list" ? "3/2" : "16/9"}><Cover label={post.category} /></BlogCardMedia>
              <BlogCardBody>
                <BlogCardMeta>
                  <BlogCardCategory>{post.category}</BlogCardCategory>
                  <BlogCardDate date={post.date} locale="en-GB" />
                  <BlogCardReadingTime minutes={post.minutes} className="inline-flex items-center gap-1"><Clock />{post.minutes} min read</BlogCardReadingTime>
                </BlogCardMeta>
                <BlogCardTitle href="#post" onClick={noNav}>{post.title}</BlogCardTitle>
                <BlogCardExcerpt>{post.excerpt}</BlogCardExcerpt>
              </BlogCardBody>
            </BlogCard>
          </BlogListItem>
        ))}
      </BlogList>
    </div>
  );
}

function CookieConsentDemo() {
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<string | null>(null);
  return (
    <div className="grid w-full max-w-3xl gap-4">
      <CookieConsent
        key={run}
        position="inline"
        categories={[
          { id: "necessary", label: "Necessary", description: "Sign-in, security and your choices here.", required: true },
          { id: "analytics", label: "Analytics", description: "Anonymous counts of pages and features used." },
          { id: "marketing", label: "Marketing", description: "Measuring which campaigns brought you here." },
        ]}
        description={<>We use necessary cookies to make the site work. With your permission we also measure how it is used. Nothing optional is on until you say so. <a href="#cookies">Cookie policy</a>.</>}
        onDecision={(prefs, decision) =>
          setResult(`${decision}: ${Object.entries(prefs).map(([k, v]) => `${k} ${v ? "on" : "off"}`).join(", ")}`)
        }
      />
      {result ? (
        <div className="flex items-center justify-between gap-4 text-caption text-muted-foreground">
          <span>{result}</span>
          <Button size="sm" variant="outline" onClick={() => { setResult(null); setRun((r) => r + 1); }}>
            Ask again
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function AnnouncementBarDemo() {
  const [run, setRun] = useState(0);
  return (
    <div className="grid w-full gap-3" key={run}>
      <AnnouncementBar aria-label="Release announcement" dismissible onDismiss={() => setTimeout(() => setRun((r) => r + 1), 1500)}>
        <AnnouncementBarTag><Megaphone />New</AnnouncementBarTag>
        <span>Approvals now work from email.</span>
        <AnnouncementBarLink href="#changelog" onClick={noNav}>Read the changelog</AnnouncementBarLink>
      </AnnouncementBar>
      <AnnouncementBar variant="inverted" aria-label="Maintenance announcement">
        <AnnouncementBarTag>Maintenance</AnnouncementBarTag>
        <span>Sunday 02:00–02:30 CET: runs pause and resume on their own.</span>
      </AnnouncementBar>
      <AnnouncementBar variant="moment" aria-label="Account announcement">
        <span>Your API keys expire on 31 December.</span>
        <AnnouncementBarLink href="#keys" onClick={noNav}>Rotate keys</AnnouncementBarLink>
      </AnnouncementBar>
    </div>
  );
}

function ErrorPageDemo() {
  const [code, setCode] = useState<404 | 500>(404);
  return (
    <div className="grid w-full gap-3">
      <div role="group" aria-label="Status" className="flex gap-1">
        {([404, 500] as const).map((c) => (
          <Button key={c} size="sm" variant={code === c ? "secondary" : "ghost"} aria-pressed={code === c} onClick={() => setCode(c)} className="tabular-nums">
            {c}
          </Button>
        ))}
      </div>
      <ErrorPage as="section" code={code} className="min-h-0 rounded-2xl border border-border bg-background py-12">
        <ErrorPageCode>{code}</ErrorPageCode>
        <ErrorPageTitle as="h2">{code === 404 ? "This page does not exist" : "Something went wrong on our side"}</ErrorPageTitle>
        <ErrorPageDescription>
          {code === 404
            ? "The link may be broken, or the page may have moved. Check the address or start from the home page."
            : "It is not something you did. Try again in a moment; if it keeps happening, send us the reference below."}
        </ErrorPageDescription>
        <ErrorPageActions>
          <Button>{code === 404 ? "Go to the home page" : "Try again"}</Button>
          <Button variant="outline">Contact support</Button>
        </ErrorPageActions>
        {code === 500 ? (
          <ErrorPageDetails>
            <dt>Reference</dt>
            <dd>req_7f3a91c2e4</dd>
            <dt>Time</dt>
            <dd>2026-12-14 16:02:11 UTC</dd>
          </ErrorPageDetails>
        ) : null}
      </ErrorPage>
    </div>
  );
}

function FooterDemo() {
  const columns: Record<string, string[]> = {
    Product: ["Agent kit", "Site kit", "Pricing", "Changelog"],
    Resources: ["Documentation", "Guides", "Blog", "Status"],
    Company: ["About", "Customers", "Careers", "Contact"],
    Legal: ["Privacy", "Terms", "Cookies", "DPA"],
  };
  const [tone, setTone] = useState<"plain" | "ink">("ink");
  return (
    <div className="grid w-full gap-3">
    <div role="group" aria-label="Tone" className="flex gap-1">
      {(["ink", "plain"] as const).map((v) => (
        <Button key={v} size="sm" variant={tone === v ? "secondary" : "ghost"} aria-pressed={tone === v} onClick={() => setTone(v)} className="capitalize">
          {v}
        </Button>
      ))}
    </div>
    <Viewport height="h-auto">
      {() => (
        <Footer tone={tone} className={tone === "ink" ? "pt-3" : undefined}>
          <FooterMain>
            <FooterBrand>
              <span className="inline-flex items-center gap-2 font-display text-heading-3 font-bold text-foreground"><Brand /></span>
              <p>Support that runs overnight and asks before it acts.</p>
              <FooterNewsletter>
                <NewsletterForm onSubscribe={() => new Promise((r) => setTimeout(r, 900))} consent="One email a month." />
              </FooterNewsletter>
            </FooterBrand>
            <FooterColumns>
              {Object.entries(columns).map(([title, links]) => (
                <FooterColumn key={title} title={title}>
                  {links.map((label) => (
                    <FooterLink key={label} href="#" onClick={noNav}>{label}</FooterLink>
                  ))}
                </FooterColumn>
              ))}
            </FooterColumns>
          </FooterMain>
          <FooterBottom>
            <FooterLegal aria-label="Legal notices">
              <FooterCopyright>© 2026 Northwind Labs</FooterCopyright>
              <a href="#imprint" onClick={noNav}>Imprint</a>
              <a href="#settings" onClick={noNav}>Cookie settings</a>
            </FooterLegal>
            <FooterSelectors>
              <LanguageSwitcher
                languages={[{ code: "en", label: "English" }, { code: "es", label: "Español" }, { code: "de", label: "Deutsch" }]}
                display="name"
                align="start"
              />
              <FooterSocial>
                <FooterSocialLink href="#rss" onClick={noNav} aria-label="Northwind blog feed"><Rss /></FooterSocialLink>
                <FooterSocialLink href="#mail" onClick={noNav} aria-label="Email Northwind"><Mail /></FooterSocialLink>
              </FooterSocial>
            </FooterSelectors>
          </FooterBottom>
        </Footer>
      )}
    </Viewport>
    </div>
  );
}

/** slug → demo for the site-kit area. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  "site-header": { Demo: SiteHeaderDemo },
  "mobile-nav": { Demo: MobileNavDemo },
  footer: { Demo: FooterDemo },
  hero: { Demo: HeroDemo },
  "feature-section": { Demo: FeatureSectionDemo },
  "pricing-table": { Demo: PricingTableDemo },
  testimonial: { Demo: TestimonialDemo },
  faq: { Demo: FaqDemo },
  "logo-cloud": { Demo: LogoCloudDemo },
  "cta-section": { Demo: CtaSectionDemo },
  "newsletter-form": { Demo: NewsletterFormDemo },
  "stats-section": { Demo: StatsSectionDemo },
  "team-grid": { Demo: TeamGridDemo },
  "blog-card": { Demo: BlogCardDemo },
  "blog-list": { Demo: BlogListDemo },
  "cookie-consent": { Demo: CookieConsentDemo },
  "announcement-bar": { Demo: AnnouncementBarDemo },
  "error-page": { Demo: ErrorPageDemo },
  "language-switcher": { Demo: LanguageSwitcherDemo },
  "back-to-top": { Demo: BackToTopDemo },
};
