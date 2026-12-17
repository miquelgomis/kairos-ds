"use client";

import {
  AnnouncementBar,
  AnnouncementBarLink,
  AnnouncementBarTag,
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
  CardCarousel,
  CardCarouselContent,
  CardCarouselHeader,
  CardCarouselItem,
  CardCarouselNav,
  CardCarouselProgress,
  CardCarouselTitle,
  Carousel,
  CarouselAutoplay,
  CarouselContent,
  CarouselControls,
  CarouselDots,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselThumbnail,
  CarouselThumbnails,
  CompareSlider,
  CompareSliderLabel,
  CompareSliderLayer,
  CookieConsent,
  CoverflowCarousel,
  CoverflowCarouselContent,
  CoverflowCarouselItem,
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
  Figure,
  FigureCaption,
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
  FooterSocial,
  FooterSocialLink,
  Gallery,
  Hero,
  HeroActions,
  HeroCarousel,
  HeroCarouselContent,
  HeroCarouselControls,
  HeroCarouselMedia,
  HeroCarouselSlide,
  HeroCarouselViewport,
  HeroContent,
  HeroDescription,
  HeroEyebrow,
  HeroMedia,
  HeroNote,
  HeroTitle,
  Icon,
  Image,
  LightboxCarousel,
  LightboxCarouselTrigger,
  LocaleProvider,
  LogoCloud,
  LogoCloudItem,
  LogoCloudList,
  LogoCloudTitle,
  LogoMarquee,
  LogoMarqueeLogo,
  NewsletterForm,
  OgPreview,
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
  ProsCons,
  QrCode,
  RatingBadge,
  ReportContentDialog,
  Review,
  ReviewActions,
  ReviewBody,
  ReviewCard,
  ReviewCarousel,
  ReviewCategoryBreakdown,
  ReviewContext,
  ReviewDate,
  ReviewFilters,
  ReviewHelpful,
  ReviewHighlights,
  ReviewInbox,
  ReviewList,
  ReviewMedia,
  ReviewMeta,
  ReviewModerationQueue,
  ReviewPhotos,
  ReviewProfile,
  ReviewRating,
  ReviewReply,
  ReviewReplyComposer,
  ReviewReport,
  ReviewRequest,
  ReviewSummary,
  ReviewTitle,
  ReviewVerified,
  ReviewWall,
  StatsSection,
  StatsSectionDescription,
  StatsSectionHeader,
  StatsSectionItem,
  StatsSectionLabel,
  StatsSectionList,
  StatsSectionSource,
  StatsSectionTitle,
  StatsSectionValue,
  StoryViewer,
  StoryViewerContent,
  StoryViewerFooter,
  StoryViewerHeader,
  StoryViewerItem,
  StoryViewerPlayPause,
  StoryViewerProgress,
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
  VerdictBox,
  VerticalCarousel,
  VerticalCarouselContent,
  VerticalCarouselItem,
  VerticalCarouselNav,
  defaultErrorPageLabels,
  errorPageCopy,
  formatCurrency,
  formatDate,
  formatList,
  formatNumber,
  formatTime,
  pricingSavings,
  useLocale,
  type ModerationItem,
  type OgFormat,
  type ReviewData,
  type ReviewFilterValue,
} from "@kairos-ds/ui";
import { ReviewsStats } from "@kairos-ds/ui/charts";
import { ReviewComposer } from "@kairos-ds/ui/dnd";
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  Download,
  FileCheck,
  Gauge,
  Hand,
  Heart,
  KeyRound,
  Mail,
  MapPin,
  Megaphone,
  MessageSquareText,
  Rss,
  ShieldCheck,
  Sparkles,
  SprayCan,
  Star,
  Tag,
  TriangleAlert,
  Truck,
  Undo2,
  Wrench,
} from "lucide-react";
import { useState } from "react";
import { missingImage, ogSample, photo } from "../../_demos/media";
import { join, pick, text, type PlaygroundEntry, type Props } from "../types";

// ── Helpers ─────────────────────────────────────────────────────────────

/** A select's value as a literal type, or undefined when left out. */
const lit = <T extends string>(v: unknown) => (typeof v === "string" && v ? (v as T) : undefined);
/** A select of numbers ("2", "3") as a number, or undefined when left out. */
const numLit = <T extends number>(v: unknown) => (typeof v === "string" && v && Number.isFinite(Number(v)) ? (Number(v) as T) : undefined);
/** The attributes without the named playground-only ones (`name="…"`, `name={…}` or a bare `name`). */
const strip = (attrs: string, ...names: string[]) =>
  names
    .reduce((a, n) => a.replace(new RegExp(`(^|\\s)${n}(=("[^"]*"|\\{[^}]*\\}))?(?=\\s|$)`, "g"), ""), attrs)
    .trim();
/** `name="3"` written as `name={3}`, for selects whose options are numbers. */
const nums = (attrs: string, ...names: string[]) => names.reduce((a, n) => a.replace(new RegExp(`(^|\\s)${n}="(\\d+(?:\\.\\d+)?)"`, "g"), `$1${n}={$2}`), attrs);
/** `Name a b` from parts, dropping the empty ones. */
const tag = (name: string, ...parts: string[]) => join(name, parts.filter(Boolean).join(" "));
const num = (v: unknown, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
const clamp = (v: unknown, fallback: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(num(v, fallback))));
const lucide = { strokeWidth: 1.75, "aria-hidden": true } as const;
const noNav = (event: { preventDefault: () => void }) => event.preventDefault();
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** A fixed date in 2026 (month 1–12), so nothing on the stage depends on today. */
const day = (month: number, date: number, hour = 12) => new Date(2026, month - 1, date, hour);
const NOW = day(12, 14, 10);

// Literal class names so Tailwind's scanner generates every width.
const widths = {
  20: "w-[min(20rem,calc(100vw-6rem))]",
  24: "w-[min(24rem,calc(100vw-6rem))]",
  28: "w-[min(28rem,calc(100vw-6rem))]",
  32: "w-[min(32rem,calc(100vw-6rem))]",
  36: "w-[min(36rem,calc(100vw-6rem))]",
  40: "w-[min(40rem,calc(100vw-6rem))]",
  44: "w-[min(44rem,calc(100vw-6rem))]",
  48: "w-[min(48rem,calc(100vw-6rem))]",
  56: "w-[min(56rem,calc(100vw-30rem))] max-lg:w-[calc(100vw-6rem)]",
  64: "w-[min(64rem,calc(100vw-30rem))] max-lg:w-[calc(100vw-6rem)]",
} as const;
const wide = (rem: keyof typeof widths) => widths[rem];

// ── Sample data ─────────────────────────────────────────────────────────

/** The og:image each preset passes, and how the code panel writes it. */
const ogImages = {
  good: { image: { src: ogSample("card"), width: 1200, height: 630 }, code: "image={{ src: ogImage, width: 1200, height: 630 }}" },
  small: { image: { src: ogSample("small"), width: 480, height: 252 }, code: "image={{ src: ogImage, width: 480, height: 252 }}" },
  square: { image: ogSample("logo"), code: "image={logo}" },
  broken: { image: missingImage, code: 'image="/og/missing.png"' },
  missing: { image: null, code: "" },
} as const;
type OgPreset = keyof typeof ogImages;
const ogPreset = (v: unknown): OgPreset => (typeof v === "string" && v in ogImages ? (v as OgPreset) : "good");

const posts = [
  { title: "Designing the approval moment", category: "Design", date: "2026-12-01", minutes: 6, excerpt: "Why the button that stops an agent should not look like every other button on the screen." },
  { title: "Budgets that pause instead of fail", category: "Engineering", date: "2026-11-18", minutes: 9, excerpt: "What we learned capping tokens, money and time per run across four thousand teams." },
  { title: "Undo is a better confirm", category: "Product", date: "2026-11-02", minutes: 4, excerpt: "Most confirmations protect nothing. Ten minutes of undo protects almost everything." },
  { title: "Reading an audit log aloud", category: "Design", date: "2026-10-21", minutes: 7, excerpt: "We read every run of a week out loud. Half the screens changed afterwards." },
  { title: "The queue that clears overnight", category: "Customers", date: "2026-10-08", minutes: 5, excerpt: "How a ferry company answers refunds by morning and signs off on four of them over coffee." },
  { title: "Fewer spinners, more timetables", category: "Engineering", date: "2026-09-27", minutes: 8, excerpt: "Showing what an agent does next, step by step, instead of a circle that spins." },
];

const studies = [
  { client: "Halden Ferries", metric: "−38%", unit: "refund handling time", line: "An agent drafts refunds; a person approves every one over €200." },
  { client: "Okapi Clinics", metric: "4 min", unit: "median booking", line: "Patients rebook from a text thread instead of a phone queue." },
  { client: "Parcel & Pine", metric: "+12%", unit: "repeat orders", line: "Restock reminders timed to how fast each customer uses up coffee." },
  { client: "Northwind Rail", metric: "0", unit: "unreviewed deploys", line: "Every agent change ships behind a plan review and a checkpoint." },
  { client: "Lumen Atelier", metric: "3×", unit: "faster lookbooks", line: "Product copy drafted in five languages, edited by the merchandisers." },
  { client: "Fjord Insurance", metric: "−21%", unit: "claim back-and-forth", line: "The assistant asks for the missing photo before a person opens the file." },
];

const plans = [
  { name: "Solo", price: "€0", line: "One agent, one workspace, every approval logged." },
  { name: "Team", price: "€24", line: "Shared runs, review queues and a weekly digest." },
  { name: "Scale", price: "€89", line: "SSO, audit export and per-tool spending limits." },
  { name: "Enterprise", price: "Talk to us", line: "Private deployment and a named reviewer." },
];

const notices = [
  { tag: "Shipping", text: "Orders before 14:00 leave the same day, Monday to Friday." },
  { tag: "Returns", text: "Thirty days, free, from any post office. Keep the box." },
  { tag: "Repairs", text: "Every watch is serviced for life. Ten days, door to door." },
];

const views = [
  { src: photo("watch-front", 800, 1000), alt: "Field watch, front, cream dial" },
  { src: photo("watch-back", 800, 1000), alt: "Field watch, case back with engraving" },
  { src: photo("watch-strap", 800, 1000), alt: "Wool strap, eighteen millimetres" },
  { src: photo("watch-box", 800, 1000), alt: "The box it ships in" },
  { src: photo("watch-ink", 800, 1000), alt: "Field watch, ink dial" },
];

const guides = ["Tides", "Lichens", "Night sky", "Moss", "Weather", "Stones"];

const heroSlides = [
  { eyebrow: "Winter 2026", title: "The winter edit", line: "Field watches, wool straps and a notebook that survives the rain.", cta: "Shop the edit", art: photo("winter-edit", 1600, 900) },
  { eyebrow: "Repairs", title: "Serviced for life", line: "Send any Meridian watch back. We clean, regulate and return it in ten days.", cta: "Book a service", art: photo("serviced", 1600, 900) },
  { eyebrow: "Field notes, vol. 4", title: "Made at the bench", line: "Six makers on tools that outlast trends. Read the stories, then meet them in store.", cta: "Read the issue", art: photo("bench", 1600, 900) },
];

const rooms = [
  { src: photo("living", 1200, 800), alt: "Living room with a deep sofa and a tall window", caption: "Living room, 24 m². Oak floor, restored in 2025.", width: 1200, height: 800 },
  { src: photo("kitchen", 1200, 800), alt: "Kitchen with a long counter", caption: "Kitchen, gas hob and a dishwasher. North light all morning.", width: 1200, height: 800 },
  { src: photo("bedroom", 1200, 800), alt: "Bedroom with a double bed", caption: "Bedroom, fits a 160 cm bed and a wardrobe.", width: 1200, height: 800 },
  { src: photo("bath", 1200, 800), alt: "Bathroom with a bathtub", caption: "Bathroom with a full-length tub.", width: 1200, height: 800 },
  { src: photo("balcony-w", 1200, 800), alt: "Balcony with railings and plants", caption: "Balcony, west-facing. Sun after 17:00 from April.", width: 1200, height: 800 },
  { src: photo("hall", 1200, 800), alt: "Entrance hall with a coat rack", caption: "Hall with built-in storage.", width: 1200, height: 800 },
  { src: photo("study", 1200, 800), alt: "Small study with a desk under the window", caption: "Study, room for a desk and shelves.", width: 1200, height: 800 },
  { src: photo("roof", 1200, 800), alt: "Shared roof terrace", caption: "Shared roof terrace with a view of the river.", width: 1200, height: 800 },
];

const marks = [
  { name: "Northwind Rail", glyph: "M2 12 L8 4 L14 12" },
  { name: "Halden Ferries", glyph: "M2 10 Q5 6 8 10 T14 10" },
  { name: "Okapi Clinics", glyph: "M8 2 V14 M2 8 H14" },
  { name: "Parcel & Pine", glyph: "M3 4 H13 V12 H3 Z M3 7 H13" },
  { name: "Lumen Atelier", glyph: "M8 2 A6 6 0 1 0 8 14" },
  { name: "Fjord Insurance", glyph: "M2 4 L6 12 L10 4 L14 12" },
  { name: "Marlow Books", glyph: "M3 3 V13 L8 10 L13 13 V3" },
  { name: "Quillon", glyph: "M8 2 L14 8 L8 14 L2 8 Z" },
];

/** Short invented names that fit a 120-unit wordmark. */
const cloudNames = ["Bellbird", "Oakline", "Harbor & Co", "Fieldnote", "Larchmont", "Quillon", "Marlow", "Tidewater"];

const features = [
  { icon: <Hand {...lucide} />, title: "Approvals in the flow", description: "The agent stops before it spends, sends or deletes, and shows you why." },
  { icon: <Undo2 {...lucide} />, title: "Undo, not confirm", description: "Reversible actions run at once and stay undoable for ten minutes." },
  { icon: <Gauge {...lucide} />, title: "Budgets per run", description: "Cap tokens, money and time. Runs pause at the limit instead of failing." },
  { icon: <FileCheck {...lucide} />, title: "Sources attached", description: "Every answer carries the documents it was drawn from." },
  { icon: <TriangleAlert {...lucide} />, title: "Failures explained", description: "When a tool fails you see the call, the error and the retry." },
  { icon: <Download {...lucide} />, title: "Exports that open", description: "Runs export to Markdown and JSON your other tools already read." },
  { icon: <ShieldCheck {...lucide} />, title: "Roles that fit", description: "Reviewers approve, operators run, auditors read. Nobody else touches money." },
  { icon: <Bell {...lucide} />, title: "Asks where you are", description: "Approval requests reach you by email, Slack or the phone app." },
];

const faqs = [
  { question: "What happens when an agent needs approval and nobody answers?", answer: "It waits, with the clock showing. After the timeout you set, the request expires and the agent moves on to other work." },
  { question: "Can I undo something an agent already did?", answer: "Reversible actions stay undoable for ten minutes. Irreversible ones always ask first." },
  { question: "Where is my data stored?", answer: "In the EU by default. Company plans can choose the US." },
  { question: "Can I cancel any time?", answer: "Yes. Your plan runs to the end of the period you paid for, and you can export everything." },
  { question: "Do you train models on my data?", answer: "No. Runs, documents and approvals are yours and are never used for training." },
  { question: "Is there a discount for non-profits?", answer: "Yes, half price on every plan. Write to us with your registration number." },
];

const stats = [
  ["Tickets resolved without a person", "71%", "Nov 2026"],
  ["Median time to approval", "2m 40s", "Nov 2026"],
  ["Actions undone within 10 min", "0.4%", "Q3 2026"],
  ["Teams in production", "4,200", "Dec 2026"],
] as const;

const people = [
  ["Ana López", "Design", "Draws the moments where people decide."],
  ["Tomás Rey", "Engineering", "Keeps the agent runtime honest and fast."],
  ["Priya Natarajan", "Security", "Reads every audit log so you do not have to."],
  ["Jonas Berg", "Support", "Answers within the hour, in four languages."],
  ["Lena Ortiz", "Research", "Watches people use it and writes down what hurts."],
  ["Kofi Mensah", "Infrastructure", "Keeps the queues moving at three in the morning."],
  ["Aiko Sato", "Product", "Says no to most features, politely."],
  ["Marta Ruiz", "Finance", "Pays everyone on time, including the agents."],
] as const;

const quotes = [
  { quote: "We stopped losing work to runaway agents the week we added approvals. Nobody misses the old dashboards.", name: "Ana López", jobTitle: "Head of Support, Bellbird" },
  { quote: "The refund queue clears overnight and I sign off on the four that matter over coffee.", name: "Tomás Rey", jobTitle: "Operations, Oakline" },
  { quote: "It is the first agent product our compliance team asked to see more of.", name: "Priya Natarajan", jobTitle: "CISO, Harbor & Co" },
];

const stories = [
  { art: photo("kiln", 900, 1600), kicker: "06:40", text: "Kiln's been on since five. First firing with the new glaze." },
  { art: photo("mugs", 900, 1600), kicker: "11:15", text: "Thirty mugs out. Two cracked. Twenty-eight going to the shop." },
  { art: photo("post", 900, 1600), kicker: "16:30", text: "Packed, labelled, at the post office before the van." },
];

const walkthrough = [
  { step: "01", title: "Connect the store", line: "Read-only access to orders and stock. Nothing is written until you approve a plan." },
  { step: "02", title: "Review the plan", line: "The agent lists each change with its cost and what it cannot undo." },
  { step: "03", title: "Approve the moment", line: "One decision, recorded with who, when and why." },
  { step: "04", title: "Watch it run", line: "Steps tick off on a rail. Stop it at any point; checkpoints make it reversible." },
];

const stayReviews: ReviewData[] = [
  {
    id: "s1",
    rating: 5,
    title: "Bright, quiet and ten minutes from the river",
    body: "The flat gets sun all morning and the street goes silent after ten. Marta left a hand-drawn map of the bakeries and a tide table for the beach at Carcavelos.\n\nCheck-in took two minutes with the key box. We'd book it again for a longer stay.",
    author: { name: "Ines Rocha", subtitle: "Porto, Portugal · 14 reviews", avatar: photo("ines", 80, 80) },
    date: day(10, 14),
    verified: "Verified stay",
    context: "Stayed 4 nights · October 2026 · Family trip",
    topics: ["Spotless", "Quiet", "Location"],
    photos: [
      { src: photo("balcony", 900, 700), alt: "Balcony with two chairs over a tiled street" },
      { src: photo("kitchen-r", 900, 700), alt: "Kitchen with open shelves" },
      { src: photo("bedroom-r", 900, 700), alt: "Bedroom with linen curtains" },
    ],
    categories: [
      { label: "Cleanliness", value: 5 },
      { label: "Location", value: 5 },
      { label: "Value", value: 4 },
    ],
    helpful: { yes: 18, no: 1 },
    source: "Kairos Stays",
    reply: { author: "Marta", role: "Host", date: day(10, 16), body: "Thank you, Ines. The tide table stays on the fridge for the next guests. Come back in spring when the jacarandas bloom." },
  },
  {
    id: "s2",
    rating: 4,
    body: "Great base for walking everywhere. The bed is firm and the shower takes a minute to warm up, but the host answered every message within the hour.",
    author: { name: "Jonas Weber", subtitle: "Berlin, Germany" },
    date: day(10, 3),
    verified: "Verified stay",
    context: "Stayed 6 nights · September 2026 · Solo",
    topics: ["Location", "Host"],
    helpful: { yes: 6 },
    source: "Kairos Stays",
    lang: "en",
    translation: {
      from: "German",
      originalLang: "de",
      provider: "Machine translation",
      original:
        "Tolle Lage, alles zu Fuß erreichbar. Das Bett ist fest und die Dusche braucht eine Minute, bis sie warm ist, aber die Gastgeberin hat jede Nachricht innerhalb einer Stunde beantwortet.",
    },
  },
  {
    id: "s3",
    rating: 3,
    title: "Lovely flat, noisy Friday",
    body: "The bar on the corner was loud until two on Friday. Earplugs were in the drawer, which helped. Otherwise clean and exactly as pictured.",
    author: { name: "Amara Okafor", subtitle: "London, UK" },
    date: day(9, 21),
    verified: "Verified stay",
    context: "Stayed 2 nights · September 2026 · Couple",
    topics: ["Noise", "Spotless"],
    helpful: { yes: 11, no: 2 },
    source: "Kairos Stays",
  },
  {
    id: "s4",
    rating: 5,
    body: "Spotless, well stocked and the coffee was a nice touch. The tram stop is right outside.",
    author: { name: "Lucía Martín", subtitle: "Madrid, Spain" },
    date: day(9, 2),
    verified: "Verified stay",
    context: "Stayed 3 nights · August 2026 · Friends",
    topics: ["Spotless", "Location"],
    helpful: { yes: 3 },
    source: "Kairos Stays",
  },
];

const shopReviews: ReviewData[] = [
  { id: "g1", rating: 5, title: "Fixed my bike the same afternoon", body: "Dropped it at 2, picked it up at 6 with a new chain and a clear bill. They showed me the worn cog before replacing it.", author: { name: "Pau Ferrer" }, date: day(11, 12), source: "Google" },
  { id: "g2", rating: 5, body: "Honest advice. They told me I didn't need new brakes yet, just pads. Will be back.", author: { name: "Clara Vidal" }, date: day(11, 4), source: "Google" },
  { id: "g3", rating: 4, body: "Good repair and fair price. Busy on Saturdays, so call ahead.", author: { name: "Marc Soler" }, date: day(10, 28), source: "Trustpilot" },
  { id: "g4", rating: 5, title: "Best tune-up in town", body: "Gears shift like new. They also lent me a bike while mine was in the shop, which saved my week.", author: { name: "Nora Puig" }, date: day(10, 19), source: "Google" },
  { id: "g5", rating: 5, body: "Quick puncture fix on the way to work. In and out in fifteen minutes.", author: { name: "Oriol Mas" }, date: day(10, 7), source: "Trustpilot" },
  { id: "g6", rating: 4, body: "Knowledgeable staff, small shop so a bit cramped. Great selection of tubes.", author: { name: "Júlia Roca" }, date: day(9, 30), source: "Google" },
];

const reviewSamples = { stay: stayReviews[0]!, translated: stayReviews[1]!, short: stayReviews[2]!, shop: shopReviews[0]! } as const;
type ReviewSample = keyof typeof reviewSamples;
const reviewSample = (v: unknown): ReviewSample => (typeof v === "string" && v in reviewSamples ? (v as ReviewSample) : "stay");

const categories = [
  { label: "Cleanliness", value: 4.9, icon: <SprayCan {...lucide} /> },
  { label: "Accuracy", value: 4.8, icon: <BadgeCheck {...lucide} /> },
  { label: "Check-in", value: 5.0, icon: <KeyRound {...lucide} /> },
  { label: "Communication", value: 4.9, icon: <MessageSquareText {...lucide} /> },
  { label: "Location", value: 4.7, icon: <MapPin {...lucide} /> },
  { label: "Value", value: 4.6, icon: <Tag {...lucide} /> },
];

const icons = { truck: Truck, heart: Heart, bell: Bell, sparkles: Sparkles, check: Check, star: Star } as const;
type IconKey = keyof typeof icons;
const iconKey = (v: unknown): IconKey => (typeof v === "string" && v in icons ? (v as IconKey) : "truck");
const iconName = (k: IconKey) => k[0]!.toUpperCase() + k.slice(1);

const ratioOptions = ["16:9", "3:2", "4:3", "1:1", "4:5"];

/** A wordmark for the logo cloud: an invented name in the page's type. */
function Wordmark({ name, serif = false }: { name: string; serif?: boolean }) {
  return (
    <svg viewBox="0 0 120 28" role="img" aria-label={name} className="h-full w-auto">
      <text x="0" y="20" fill="currentColor" fontSize="18" fontWeight={serif ? 700 : 600} style={{ fontFamily: serif ? "var(--font-display)" : "var(--font-sans)" }} letterSpacing="-0.5">
        {name}
      </text>
    </svg>
  );
}

function Glyph({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 16 16" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

// ── Stages that keep state ──────────────────────────────────────────────

/** What the nearest LocaleProvider resolves to, formatted. */
function LocaleSample() {
  const ctx = useLocale();
  const firstDay = new Intl.DateTimeFormat(ctx.locale, { weekday: "long" }).format(new Date(2026, 0, 4 + ctx.weekStartsOn));
  const sample = new Date(2026, 2, 10, 21, 30);
  const rows: [string, string][] = [
    ["Week starts on", firstDay],
    ["Week numbering", ctx.firstWeekContainsDate === 4 ? "ISO 8601" : "Week 1 holds 1 January"],
    ["Clock", ctx.hourCycle === "h12" ? "12-hour" : "24-hour"],
    ["Currency", ctx.currency],
    ["Date", formatDate(sample, ctx.locale, "medium")],
    ["Time", formatTime(sample, ctx.locale, { hour: "numeric", minute: "2-digit", hourCycle: ctx.hourCycle })],
    ["Amount", formatCurrency(1234.5, ctx.currency, ctx.locale)],
    ["Number", formatNumber(1234567.891, ctx.locale)],
    ["List", formatList(["Search", "Code", "Browser"], ctx.locale)],
  ];
  return (
    <dl className="grid w-full grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-2xl border border-border bg-card p-5 text-label">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function HighlightsStage(p: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <ReviewHighlights
      {...pick(p, "title", "summary", "basedOn", "icons", "summaryBy")}
      title={text(p.title) || undefined}
      summaryBy={lit<"ai" | "editorial">(p.summaryBy)}
      basedOn={p.basedOn === undefined ? undefined : num(p.basedOn, 128)}
      summary={
        p.summary ? (
          <p>Guests say the flat is spotless and bright, the host answers fast and the tram stop is right outside. A few mention noise from the corner bar on weekends.</p>
        ) : undefined
      }
      topics={[
        { label: "Spotless", count: 42, sentiment: "positive", icon: p.icons ? <SprayCan {...lucide} /> : undefined },
        { label: "Great location", count: 38, sentiment: "positive", icon: p.icons ? <MapPin {...lucide} /> : undefined },
        { label: "Responsive host", count: 31, sentiment: "positive" },
        { label: "Natural light", count: 19, sentiment: "positive" },
        { label: "Quiet at night", count: 12, sentiment: "positive" },
        { label: "Weekend noise", count: 6, sentiment: "negative" },
        { label: "Firm bed", count: 4, sentiment: "mixed" },
        { label: "Steep stairs", count: 3, sentiment: "negative" },
        { label: "Coffee", count: 2, sentiment: "positive" },
      ]}
      selected={selected}
      onSelectedChange={setSelected}
    />
  );
}

function FiltersStage(p: Props) {
  const [value, setValue] = useState<ReviewFilterValue>({});
  return (
    <ReviewFilters
      value={value}
      onValueChange={setValue}
      ratingCounts={{ 5: 98, 4: 21, 3: 6, 2: 2, 1: 1 }}
      topics={
        p.topics
          ? [
              { label: "Spotless", count: 42 },
              { label: "Location", count: 38 },
              { label: "Host", count: 31 },
              { label: "Noise", count: 6 },
            ]
          : undefined
      }
      languages={
        p.languages
          ? [
              { value: "en", label: "English" },
              { value: "de", label: "German" },
              { value: "pt", label: "Portuguese" },
            ]
          : undefined
      }
      search={p.search === true}
      photosFilter={p.photosFilter === true}
      verifiedFilter={p.verifiedFilter === true}
      verifiedLabel={text(p.verifiedLabel) || undefined}
      resultCount={p.resultCount === undefined ? undefined : num(p.resultCount, 128)}
    />
  );
}

function RequestStage(p: Props) {
  const [rating, setRating] = useState(0);
  return (
    <ReviewRequest
      item={{ title: "Casa Lumen, Lisbon", subtitle: "12–16 Oct · hosted by Marta", image: p.image ? photo("casa-lumen", 200, 200) : undefined }}
      question={text(p.question) || undefined}
      variant={lit<"card" | "inline">(p.variant)}
      rating={rating}
      onRate={setRating}
      onWrite={() => undefined}
      writeLabel={rating ? `Continue with ${rating} stars` : undefined}
      now={NOW}
      deadline={p.deadline ? day(12, 26) : undefined}
      doubleBlind={p.doubleBlind === true}
      note={p.note ? "Reviews go live once you both write one, or after 14 days." : undefined}
      external={p.external ? { href: "#google", label: "Review us on Google" } : undefined}
      onRemindLater={p.remind ? () => undefined : undefined}
      onDismiss={p.dismiss ? () => undefined : undefined}
    />
  );
}

function ReplyStage(p: Props) {
  const [published, setPublished] = useState<string | null>(null);
  if (p.part === "composer" && !published) {
    return (
      <ReviewReplyComposer
        mode={lit<"new" | "edit">(p.mode)}
        replyingAs={text(p.replyingAs) || undefined}
        maxLength={clamp(p.maxLength, 500, 20, 2000)}
        defaultValue={p.mode === "edit" ? "Thanks for telling us about the noise on Friday." : undefined}
        templates={
          p.templates
            ? [
                { label: "Thanks", text: "Thank you for staying with us and for the kind words." },
                { label: "Noise", text: "Thanks for telling us about the noise on Friday. We've added a note to the listing and double glazing goes in next month." },
              ]
            : undefined
        }
        guidance={p.guidance ? "Replies are public. Thank the guest, answer the point, and never share their details." : undefined}
        onCancel={p.mode === "edit" ? () => undefined : undefined}
        onSubmit={async (value) => {
          await wait(600);
          setPublished(value);
        }}
      />
    );
  }
  return (
    <ReviewReply
      author={text(p.author) || "Marta"}
      role={text(p.role) || undefined}
      avatar={p.avatar ? photo("marta", 80, 80) : undefined}
      date={day(9, 22)}
      reviewDate={day(9, 21)}
      clamp={p.clamp === undefined ? undefined : num(p.clamp, 4)}
      actions={
        p.actions || published ? (
          <Button variant="ghost" size="sm" onClick={() => setPublished(null)}>
            Edit
          </Button>
        ) : undefined
      }
    >
      <p>
        {published ??
          "Thanks for telling us about the noise on Friday, Amara. We've added a note to the listing so guests know about the bar, and double glazing goes in on the street side next month. The earplugs stay in the drawer either way."}
      </p>
    </ReviewReply>
  );
}

function CookieStage(p: Props) {
  const banner = (
    <CookieConsent
      position={lit<"bottom" | "corner" | "inline">(p.position) ?? "bottom"}
      title={text(p.title) || undefined}
      categories={[
        { id: "necessary", label: "Necessary", description: "Sign-in, security and your choices here.", required: true },
        { id: "analytics", label: "Analytics", description: "Anonymous counts of pages and features used." },
        ...(p.marketing ? [{ id: "marketing", label: "Marketing", description: "Measuring which campaigns brought you here." }] : []),
      ]}
      description={
        p.description ? (
          <>
            We use necessary cookies to make the site work. With your permission we also measure how it is used. Nothing optional is on until you say so.{" "}
            <a href="#cookies" onClick={noNav}>
              Cookie policy
            </a>
            .
          </>
        ) : undefined
      }
    />
  );
  if (p.position === "inline") return banner;
  // A transformed box is the containing block for position: fixed, so the bottom and corner banners stay in the frame.
  return (
    <div className="relative h-[30rem] w-full overflow-hidden rounded-2xl border border-border bg-background [transform:translateZ(0)]">
      <div className="grid gap-3 p-6" aria-hidden="true">
        <div className="h-6 w-40 rounded-md bg-muted" />
        <div className="h-3 w-full rounded bg-muted" />
        <div className="h-3 w-11/12 rounded bg-muted" />
        <div className="h-3 w-4/5 rounded bg-muted" />
        <div className="mt-4 h-32 rounded-xl bg-muted" />
      </div>
      {banner}
    </div>
  );
}

// ── Playgrounds ─────────────────────────────────────────────────────────

/** Playgrounds for the marketing area: site sections, carousels, media and reviews. */
export const marketing: Record<string, PlaygroundEntry> = {
  "og-preview": {
    render: (p) => (
      <OgPreview
        {...pick(p, "title", "description", "url", "imagePreset", "defaultView", "twitterCard", "siteName", "imageAlt")}
        title={text(p.title)}
        description={text(p.description)}
        url={text(p.url)}
        siteName={text(p.siteName) || undefined}
        imageAlt={text(p.imageAlt) || undefined}
        image={ogImages[ogPreset(p.imagePreset)].image}
        defaultView={lit<OgFormat | "all">(p.defaultView)}
        twitterCard={lit<"summary" | "summary_large_image">(p.twitterCard)}
      />
    ),
    extra: [
      { name: "title", kind: "text", default: "How we cut our build time in half", description: "og:title." },
      {
        name: "description",
        kind: "text",
        default: "Three changes to caching and one to our test runner took CI from 14 to 6 minutes. Here is what we changed.",
        description: "og:description.",
      },
      { name: "url", kind: "text", default: "https://paper.blog/2026/build-time", description: "og:url. Only the host is shown." },
      {
        name: "imagePreset",
        kind: "select",
        options: ["good", "small", "square", "broken", "missing"],
        default: "good",
        description: "image: 1200 × 630, 480 × 252, a 400 × 400 logo, one that fails to load, or none.",
      },
    ],
    override: {
      siteName: { default: "Paper" },
      imageAlt: { default: "Bar chart of CI minutes falling from 14 to 6, next to the headline Build time, halved." },
    },
    skip: ["locale"],
    stageClassName: "w-[min(56rem,calc(100vw-30rem))] max-lg:w-[calc(100vw-6rem)]",
    code: (attrs, v) => `<${tag("OgPreview", strip(attrs, "imagePreset"), ogImages[ogPreset(v.imagePreset)].code)} />`,
  },

  // ── Site sections ─────────────────────────────────────────────────────

  "announcement-bar": {
    render: (p) => (
      <AnnouncementBar {...pick(p, "message", "tag", "link")} aria-label="Release announcement" onDismiss={() => undefined}>
        {p.tag ? (
          <AnnouncementBarTag>
            <Megaphone {...lucide} />
            {text(p.tag)}
          </AnnouncementBarTag>
        ) : null}
        <span>{text(p.message)}</span>
        {p.link ? (
          <AnnouncementBarLink href="#changelog" onClick={noNav}>
            Read the changelog
          </AnnouncementBarLink>
        ) : null}
      </AnnouncementBar>
    ),
    extra: [
      { name: "message", kind: "text", default: "Approvals now work from email.", description: "The announcement." },
      { name: "tag", kind: "text", default: "New", description: "AnnouncementBarTag. Empty leaves it out." },
      { name: "link", kind: "boolean", default: true, description: "AnnouncementBarLink." },
    ],
    skip: ["onDismiss", "storageKey"],
    stageClassName: wide(48),
    code: (attrs, v) =>
      `<${join("AnnouncementBar", strip(attrs, "message", "tag", "link"))}>${v.tag ? `\n  <AnnouncementBarTag><Megaphone />${text(v.tag)}</AnnouncementBarTag>` : ""}\n  <span>${text(v.message)}</span>${v.link ? '\n  <AnnouncementBarLink href="/changelog">Read the changelog</AnnouncementBarLink>' : ""}\n</AnnouncementBar>`,
  },

  "blog-card": {
    render: (p) => {
      const post = posts[0]!;
      return (
        <div className={p.orientation === "horizontal" ? "w-full" : "mx-auto w-full max-w-sm"}>
          <BlogCard orientation={lit<"vertical" | "horizontal">(p.orientation)}>
            {p.media ? (
              <BlogCardMedia ratio={lit<"16/9" | "4/3" | "3/2" | "1/1">(p.ratio)}>
                <img src={photo("blog-moment", 960, 640)} alt="" className="size-full object-cover" />
              </BlogCardMedia>
            ) : null}
            <BlogCardBody>
              <BlogCardMeta>
                {p.category ? <BlogCardCategory>{text(p.category)}</BlogCardCategory> : null}
                <BlogCardDate date={post.date} locale="en-GB" />
                {p.minutes === undefined ? null : <BlogCardReadingTime minutes={num(p.minutes, 6)} />}
              </BlogCardMeta>
              <BlogCardTitle href="#post" onClick={noNav}>
                {text(p.title)}
              </BlogCardTitle>
              {p.excerpt ? <BlogCardExcerpt>{text(p.excerpt)}</BlogCardExcerpt> : null}
            </BlogCardBody>
          </BlogCard>
        </div>
      );
    },
    extra: [
      { name: "title", kind: "text", default: "Designing the approval moment", description: "BlogCardTitle." },
      { name: "excerpt", kind: "text", default: "Why the button that stops an agent should not look like every other button on the screen.", description: "BlogCardExcerpt. Empty leaves it out." },
      { name: "category", kind: "text", default: "Design", description: "BlogCardCategory. Empty leaves it out." },
      { name: "minutes", kind: "number", default: "6", description: "BlogCardReadingTime. Empty leaves it out." },
      { name: "media", kind: "boolean", default: true, description: "BlogCardMedia, the cover." },
    ],
    override: { ratio: { description: "BlogCardMedia ratio." } },
    skip: ["href", "asChild", "date", "locale"],
    stageClassName: wide(44),
    code: (attrs, v) => {
      const root = strip(attrs, "title", "excerpt", "category", "minutes", "media", "ratio");
      const ratio = v.ratio ? ` ratio="${String(v.ratio)}"` : "";
      return `<${join("BlogCard", root)}>${v.media ? `\n  <BlogCardMedia${ratio}><img src="/cover.jpg" alt="" /></BlogCardMedia>` : ""}\n  <BlogCardBody>\n    <BlogCardMeta>${v.category ? `\n      <BlogCardCategory>${text(v.category)}</BlogCardCategory>` : ""}\n      <BlogCardDate date="2026-12-01" />${v.minutes ? `\n      <BlogCardReadingTime minutes={${String(v.minutes)}} />` : ""}\n    </BlogCardMeta>\n    <BlogCardTitle href="/blog/approval-moment">${text(v.title)}</BlogCardTitle>${v.excerpt ? `\n    <BlogCardExcerpt>${text(v.excerpt)}</BlogCardExcerpt>` : ""}\n  </BlogCardBody>\n</BlogCard>`;
    },
  },

  "blog-list": {
    render: (p) => {
      const layout = lit<"grid" | "list" | "featured">(p.layout) ?? "grid";
      return (
        <BlogList layout={layout} columns={numLit<2 | 3>(p.columns)}>
          {posts.slice(0, clamp(p.count, 3, 1, posts.length)).map((post, i) => (
            <BlogListItem key={post.title}>
              <BlogCard orientation={layout === "list" || (layout === "featured" && i === 0) ? "horizontal" : "vertical"}>
                <BlogCardMedia ratio={layout === "list" ? "3/2" : "16/9"}>
                  <img src={photo(`post-${i}`, 960, 640)} alt="" className="size-full object-cover" />
                </BlogCardMedia>
                <BlogCardBody>
                  <BlogCardMeta>
                    <BlogCardCategory>{post.category}</BlogCardCategory>
                    <BlogCardDate date={post.date} locale="en-GB" />
                    <BlogCardReadingTime minutes={post.minutes} />
                  </BlogCardMeta>
                  <BlogCardTitle href="#post" onClick={noNav}>
                    {post.title}
                  </BlogCardTitle>
                  <BlogCardExcerpt>{post.excerpt}</BlogCardExcerpt>
                </BlogCardBody>
              </BlogCard>
            </BlogListItem>
          ))}
        </BlogList>
      );
    },
    extra: [{ name: "count", kind: "number", default: "3", description: "How many posts (1–6)." }],
    stageClassName: wide(64),
    code: (attrs) =>
      `<${join("BlogList", nums(strip(attrs, "count"), "columns"))}>\n  {posts.map((post) => (\n    <BlogListItem key={post.slug}>\n      <BlogCard>…</BlogCard>\n    </BlogListItem>\n  ))}\n</BlogList>`,
  },

  "cta-section": {
    render: (p) => (
      <CtaSection
        variant={lit<"plain" | "framed" | "highlight" | "inverted">(p.variant)}
        align={lit<"center" | "split">(p.align)}
        contained={p.contained !== false}
        className="py-0 @3xl/cta:py-0"
      >
        <CtaSectionContent>
          <CtaSectionTitle>{text(p.title)}</CtaSectionTitle>
          {p.description ? <CtaSectionDescription>{text(p.description)}</CtaSectionDescription> : null}
        </CtaSectionContent>
        <CtaSectionActions>
          <Button size="lg">Start free</Button>
          {p.secondary ? (
            <Button size="lg" variant={p.variant === "inverted" ? "outline" : "ghost"}>
              Talk to us
            </Button>
          ) : null}
        </CtaSectionActions>
      </CtaSection>
    ),
    extra: [
      { name: "title", kind: "text", default: "Put a person back in the loop", description: "CtaSectionTitle." },
      { name: "description", kind: "text", default: "Free for teams of up to three. Set up in an afternoon.", description: "CtaSectionDescription. Empty leaves it out." },
      { name: "secondary", kind: "boolean", default: true, description: "A second, quieter action." },
    ],
    stageClassName: wide(56),
    code: (attrs, v) =>
      `<${join("CtaSection", strip(attrs, "title", "description", "secondary"))}>\n  <CtaSectionContent>\n    <CtaSectionTitle>${text(v.title)}</CtaSectionTitle>${v.description ? `\n    <CtaSectionDescription>${text(v.description)}</CtaSectionDescription>` : ""}\n  </CtaSectionContent>\n  <CtaSectionActions>\n    <Button size="lg">Start free</Button>${v.secondary ? '\n    <Button size="lg" variant="ghost">Talk to us</Button>' : ""}\n  </CtaSectionActions>\n</CtaSection>`,
  },

  "error-page": {
    render: (p) => {
      const code = p.code === undefined ? undefined : num(p.code, 404);
      const known = code !== undefined ? (errorPageCopy as unknown as Record<number, { title: string; description: string } | undefined>)[code] : undefined;
      const copy = known ?? { title: defaultErrorPageLabels.title, description: defaultErrorPageLabels.description };
      return (
        <ErrorPage code={code} as={lit<"main" | "section" | "div">(p.as)} className="min-h-0 rounded-2xl border border-border bg-background py-12">
          {code !== undefined ? <ErrorPageCode>{code}</ErrorPageCode> : null}
          <ErrorPageTitle as="h2">{copy.title}</ErrorPageTitle>
          <ErrorPageDescription>{copy.description}</ErrorPageDescription>
          {p.actions ? (
            <ErrorPageActions>
              <Button>{code !== undefined && code >= 500 ? "Try again" : "Go to the home page"}</Button>
              <Button variant="outline">Contact support</Button>
            </ErrorPageActions>
          ) : null}
          {p.details ? (
            <ErrorPageDetails>
              <dt>Reference</dt>
              <dd>req_7f3a91c2e4</dd>
              <dt>Time</dt>
              <dd>2026-12-14 16:02:11 UTC</dd>
            </ErrorPageDetails>
          ) : null}
        </ErrorPage>
      );
    },
    extra: [
      { name: "actions", kind: "boolean", default: true, description: "ErrorPageActions: what to do next." },
      { name: "details", kind: "boolean", default: false, description: "ErrorPageDetails: a reference to quote to support." },
    ],
    override: { code: { default: "404", description: "HTTP status. Known codes (404, 500…) get built-in copy." } },
    skip: ["labels"],
    stageClassName: wide(44),
    code: (attrs, v) =>
      `<${join("ErrorPage", strip(attrs, "actions", "details"))}>${v.code ? `\n  <ErrorPageCode>${String(v.code)}</ErrorPageCode>` : ""}\n  <ErrorPageTitle>…</ErrorPageTitle>\n  <ErrorPageDescription>…</ErrorPageDescription>${v.actions ? '\n  <ErrorPageActions>\n    <Button asChild><a href="/">Go to the home page</a></Button>\n    <Button variant="outline">Contact support</Button>\n  </ErrorPageActions>' : ""}${v.details ? "\n  <ErrorPageDetails>\n    <dt>Reference</dt>\n    <dd>{requestId}</dd>\n  </ErrorPageDetails>" : ""}\n</ErrorPage>`,
  },

  faq: {
    render: (p) => (
      <Faq
        layout={lit<"stacked" | "split">(p.layout)}
        structuredData={p.structuredData === true}
        items={faqs.slice(0, clamp(p.count, 4, 1, faqs.length))}
        className="py-4 @3xl/faq:py-6"
      >
        {p.title || p.description ? (
          <FaqHeader>
            {p.title ? <FaqTitle>{text(p.title)}</FaqTitle> : null}
            {p.description ? <FaqDescription>{text(p.description)}</FaqDescription> : null}
          </FaqHeader>
        ) : null}
      </Faq>
    ),
    extra: [
      { name: "title", kind: "text", default: "Questions", description: "FaqTitle. Empty leaves it out." },
      { name: "description", kind: "text", default: "Answers link by URL, so support can send you straight to one.", description: "FaqDescription. Empty leaves it out." },
      { name: "count", kind: "number", default: "4", description: "How many questions (1–6)." },
    ],
    skip: ["id"],
    stageClassName: wide(56),
    code: (attrs, v) =>
      `<${join("Faq", strip(attrs, "title", "description", "count"))} items={faqs}>${v.title || v.description ? `\n  <FaqHeader>${v.title ? `\n    <FaqTitle>${text(v.title)}</FaqTitle>` : ""}${v.description ? `\n    <FaqDescription>${text(v.description)}</FaqDescription>` : ""}\n  </FaqHeader>` : ""}\n</Faq>`,
  },

  "feature-section": {
    render: (p) => {
      const layout = lit<"columns" | "list" | "rows">(p.layout);
      return (
        <FeatureSection contained={p.contained !== false} className="py-6 @3xl/features:py-8">
          <FeatureSectionHeader align={lit<"start" | "center">(p.align)}>
            {p.eyebrow ? (
              <FeatureSectionEyebrow>
                <Wrench {...lucide} />
                {text(p.eyebrow)}
              </FeatureSectionEyebrow>
            ) : null}
            <FeatureSectionTitle>{text(p.title)}</FeatureSectionTitle>
            {p.description ? <FeatureSectionDescription>{text(p.description)}</FeatureSectionDescription> : null}
          </FeatureSectionHeader>
          <FeatureList layout={layout} columns={numLit<2 | 3 | 4>(p.columns)}>
            {features.slice(0, clamp(p.count, 6, 1, features.length)).map((f, i) => (
              <Feature key={f.title}>
                {layout === "list" ? <FeatureIndex>{i + 1}</FeatureIndex> : p.icons ? <FeatureIcon>{f.icon}</FeatureIcon> : null}
                <FeatureTitle>{f.title}</FeatureTitle>
                <FeatureDescription>{f.description}</FeatureDescription>
              </Feature>
            ))}
          </FeatureList>
        </FeatureSection>
      );
    },
    extra: [
      { name: "eyebrow", kind: "text", default: "Why Northwind", description: "FeatureSectionEyebrow. Empty leaves it out." },
      { name: "title", kind: "text", default: "Everything around the agent", description: "FeatureSectionTitle." },
      { name: "description", kind: "text", default: "The model is the easy part. These are the parts that make it safe to leave running.", description: "FeatureSectionDescription." },
      { name: "count", kind: "number", default: "6", description: "How many features (1–8)." },
      { name: "icons", kind: "boolean", default: true, description: "FeatureIcon on each feature (the list layout numbers them instead)." },
    ],
    override: {
      layout: { description: "FeatureList layout." },
      columns: { description: "FeatureList columns, for the columns layout." },
      align: { description: "FeatureSectionHeader align." },
    },
    stageClassName: wide(64),
    code: (attrs, v) => {
      const list = [v.layout ? `layout="${String(v.layout)}"` : "", v.columns ? `columns={${String(v.columns)}}` : ""].filter(Boolean).join(" ");
      const root = strip(attrs, "eyebrow", "title", "description", "count", "icons", "layout", "columns", "align");
      return `<${join("FeatureSection", root)}>\n  <${join("FeatureSectionHeader", v.align ? `align="${String(v.align)}"` : "")}>${v.eyebrow ? `\n    <FeatureSectionEyebrow><Wrench />${text(v.eyebrow)}</FeatureSectionEyebrow>` : ""}\n    <FeatureSectionTitle>${text(v.title)}</FeatureSectionTitle>${v.description ? `\n    <FeatureSectionDescription>${text(v.description)}</FeatureSectionDescription>` : ""}\n  </FeatureSectionHeader>\n  <${join("FeatureList", list)}>\n    <Feature>${v.layout === "list" ? "\n      <FeatureIndex>1</FeatureIndex>" : v.icons ? "\n      <FeatureIcon><Hand /></FeatureIcon>" : ""}\n      <FeatureTitle>Approvals in the flow</FeatureTitle>\n      <FeatureDescription>The agent stops before it spends, sends or deletes.</FeatureDescription>\n    </Feature>\n  </FeatureList>\n</FeatureSection>`;
    },
  },

  figure: {
    render: (p) => (
      <Figure>
        <Image src={photo("studio", 1200, 800)} alt="The glazing table in the studio, with twelve mugs drying" ratio={lit<`${number}:${number}`>(p.ratio)} />
        {p.caption ? (
          <FigureCaption label={text(p.label) || undefined} align={lit<"start" | "center" | "end">(p.align)}>
            {text(p.caption)}
          </FigureCaption>
        ) : null}
      </Figure>
    ),
    extra: [
      { name: "caption", kind: "text", default: "Mugs dry for two days before the second firing.", description: "FigureCaption. Empty leaves it out." },
      { name: "label", kind: "text", default: "Fig. 2", description: "FigureCaption label, before the caption. Empty leaves it out." },
      { name: "ratio", kind: "select", options: ratioOptions, default: "3:2", description: "The image's ratio." },
    ],
    override: { align: { description: "FigureCaption align." } },
    stageClassName: wide(28),
    code: (_attrs, v) => {
      const caption = [v.label ? `label="${text(v.label)}"` : "", v.align ? `align="${String(v.align)}"` : ""].filter(Boolean).join(" ");
      return `<Figure>\n  <Image src="/studio.jpg" alt="The glazing table in the studio" ratio="${String(v.ratio)}" />${v.caption ? `\n  <${join("FigureCaption", caption)}>${text(v.caption)}</FigureCaption>` : ""}\n</Figure>`;
    },
  },

  footer: {
    render: (p) => {
      const columns: [string, string[]][] = [
        ["Product", ["Agent kit", "Site kit", "Pricing", "Changelog"]],
        ["Resources", ["Documentation", "Guides", "Blog", "Status"]],
        ["Company", ["About", "Customers", "Careers", "Contact"]],
        ["Legal", ["Privacy", "Terms", "Cookies", "DPA"]],
      ];
      return (
        <Footer tone={lit<"plain" | "ink">(p.tone)} contained={p.contained !== false}>
          <FooterMain>
            <FooterBrand>
              <span className="inline-flex items-center gap-2 font-display text-heading-3 font-bold text-foreground">Northwind</span>
              <p>Support that runs overnight and asks before it acts.</p>
              {p.newsletter ? (
                <FooterNewsletter>
                  <NewsletterForm onSubscribe={() => wait(900)} consent="One email a month." />
                </FooterNewsletter>
              ) : null}
            </FooterBrand>
            <FooterColumns>
              {columns.slice(0, clamp(p.columns, 4, 1, 4)).map(([title, links]) => (
                <FooterColumn key={title} title={title}>
                  {links.map((label) => (
                    <FooterLink key={label} href="#" onClick={noNav} active={label === "Pricing"}>
                      {label}
                    </FooterLink>
                  ))}
                </FooterColumn>
              ))}
            </FooterColumns>
          </FooterMain>
          <FooterBottom>
            <FooterLegal aria-label="Legal notices">
              <FooterCopyright>© 2026 Northwind Labs</FooterCopyright>
              <a href="#imprint" onClick={noNav}>
                Imprint
              </a>
              <a href="#settings" onClick={noNav}>
                Cookie settings
              </a>
            </FooterLegal>
            {p.social ? (
              <FooterSocial>
                <FooterSocialLink href="#rss" onClick={noNav} aria-label="Northwind blog feed">
                  <Rss {...lucide} />
                </FooterSocialLink>
                <FooterSocialLink href="#mail" onClick={noNav} aria-label="Email Northwind">
                  <Mail {...lucide} />
                </FooterSocialLink>
              </FooterSocial>
            ) : null}
          </FooterBottom>
        </Footer>
      );
    },
    extra: [
      { name: "columns", kind: "number", default: "4", description: "How many link columns (1–4)." },
      { name: "newsletter", kind: "boolean", default: true, description: "FooterNewsletter in the brand column." },
      { name: "social", kind: "boolean", default: true, description: "FooterSocial links." },
    ],
    skip: ["title", "active"],
    stageClassName: wide(64),
    code: (attrs, v) =>
      `<${join("Footer", strip(attrs, "columns", "newsletter", "social"))}>\n  <FooterMain>\n    <FooterBrand>\n      <Logo />\n      <p>Support that runs overnight and asks before it acts.</p>${v.newsletter ? '\n      <FooterNewsletter><NewsletterForm onSubscribe={subscribe} consent="One email a month." /></FooterNewsletter>' : ""}\n    </FooterBrand>\n    <FooterColumns>\n      <FooterColumn title="Product">\n        <FooterLink href="/pricing">Pricing</FooterLink>\n      </FooterColumn>\n    </FooterColumns>\n  </FooterMain>\n  <FooterBottom>\n    <FooterLegal><FooterCopyright>© 2026 Northwind Labs</FooterCopyright></FooterLegal>${v.social ? '\n    <FooterSocial>\n      <FooterSocialLink href="/rss" aria-label="Blog feed"><Rss /></FooterSocialLink>\n    </FooterSocial>' : ""}\n  </FooterBottom>\n</Footer>`,
  },

  hero: {
    render: (p) => (
      <Hero
        variant={lit<"centered" | "split" | "media">(p.variant)}
        size={lit<"sm" | "md" | "lg">(p.size)}
        tone={lit<"plain" | "highlight" | "ink">(p.tone)}
        contained={p.contained !== false}
        className={p.tone === "highlight" || p.tone === "ink" ? "rounded-3xl" : undefined}
      >
        <HeroContent>
          {p.eyebrow ? (
            <HeroEyebrow asChild>
              <a href="#changelog" onClick={noNav}>
                <Megaphone {...lucide} />
                {text(p.eyebrow)}
              </a>
            </HeroEyebrow>
          ) : null}
          <HeroTitle as="h2" voice={lit<"grotesk" | "serif">(p.voice)}>
            {text(p.title)}
          </HeroTitle>
          {p.description ? <HeroDescription>{text(p.description)}</HeroDescription> : null}
          <HeroActions>
            <Button size="lg">
              Start free <ArrowRight {...lucide} />
            </Button>
            {p.secondary ? (
              <Button size="lg" variant="outline">
                Book a demo
              </Button>
            ) : null}
          </HeroActions>
          {p.note ? (
            <HeroNote>
              <ShieldCheck {...lucide} />
              No card required. Cancel any time.
            </HeroNote>
          ) : null}
        </HeroContent>
        {p.media ? (
          <HeroMedia scrim={numLit<50 | 70 | 85>(p.scrim)}>
            <img src={photo("hero-studio", 1600, 1100)} alt="The approval card in a running agent" />
          </HeroMedia>
        ) : null}
      </Hero>
    ),
    extra: [
      { name: "eyebrow", kind: "text", default: "Version 2: approvals by email", description: "HeroEyebrow, here a link. Empty leaves it out." },
      { name: "title", kind: "text", default: "Let the agent work. Keep the decision.", description: "HeroTitle." },
      {
        name: "description",
        kind: "text",
        default: "Northwind runs your support queue overnight and stops before anything it cannot undo, with the evidence in front of you.",
        description: "HeroDescription. Empty leaves it out.",
      },
      { name: "voice", kind: "select", options: ["grotesk", "serif"], default: "", description: "HeroTitle voice." },
      { name: "secondary", kind: "boolean", default: true, description: "A second action." },
      { name: "note", kind: "boolean", default: true, description: "HeroNote under the actions." },
      { name: "media", kind: "boolean", default: true, description: "HeroMedia: beside the copy (split), or behind it (media)." },
      { name: "scrim", kind: "select", options: ["50", "70", "85"], default: "", description: "HeroMedia scrim strength, for the media variant." },
    ],
    override: { variant: { default: "split" } },
    stageClassName: wide(64),
    code: (attrs, v) =>
      `<${join("Hero", strip(attrs, "eyebrow", "title", "description", "voice", "secondary", "note", "media", "scrim"))}>\n  <HeroContent>${v.eyebrow ? `\n    <HeroEyebrow asChild><a href="/changelog"><Megaphone />${text(v.eyebrow)}</a></HeroEyebrow>` : ""}\n    <${join("HeroTitle", v.voice ? `voice="${String(v.voice)}"` : "")}>${text(v.title)}</HeroTitle>${v.description ? `\n    <HeroDescription>${text(v.description)}</HeroDescription>` : ""}\n    <HeroActions>\n      <Button size="lg">Start free <ArrowRight /></Button>${v.secondary ? '\n      <Button size="lg" variant="outline">Book a demo</Button>' : ""}\n    </HeroActions>${v.note ? "\n    <HeroNote><ShieldCheck />No card required. Cancel any time.</HeroNote>" : ""}\n  </HeroContent>${v.media ? `\n  <${join("HeroMedia", v.scrim ? `scrim={${String(v.scrim)}}` : "")}><img src="/screenshot.png" alt="The approval card in a running agent" /></HeroMedia>` : ""}\n</Hero>`,
  },

  "logo-cloud": {
    render: (p) => (
      <LogoCloud contained={p.contained !== false} className="py-0">
        {p.title ? <LogoCloudTitle>{text(p.title)}</LogoCloudTitle> : null}
        <LogoCloudList layout={lit<"row" | "grid">(p.layout)}>
          {cloudNames.slice(0, clamp(p.count, 6, 1, cloudNames.length)).map((name, i) => (
            <LogoCloudItem key={name} href={p.links ? "#story" : undefined} onClick={p.links ? noNav : undefined}>
              <Wordmark name={name} serif={i % 2 === 1} />
            </LogoCloudItem>
          ))}
        </LogoCloudList>
      </LogoCloud>
    ),
    extra: [
      { name: "title", kind: "text", default: "Trusted by support teams at", description: "LogoCloudTitle. Empty leaves it out." },
      { name: "count", kind: "number", default: "6", description: "How many logos (1–8)." },
      { name: "links", kind: "boolean", default: false, description: "Each logo links to its customer story (colour returns on hover)." },
      { name: "contained", kind: "boolean", default: true, description: "Centre the content in the page width." },
    ],
    override: { layout: { description: "LogoCloudList layout." } },
    skip: ["href", "asChild"],
    stageClassName: wide(56),
    code: (_attrs, v) =>
      `<${join("LogoCloud", v.contained === false ? "contained={false}" : "")}>${v.title ? `\n  <LogoCloudTitle>${text(v.title)}</LogoCloudTitle>` : ""}\n  <${join("LogoCloudList", v.layout ? `layout="${String(v.layout)}"` : "")}>\n    <${join("LogoCloudItem", v.links ? 'href="/customers/bellbird"' : "")}><img src="/bellbird.svg" alt="Bellbird" /></LogoCloudItem>\n  </LogoCloudList>\n</LogoCloud>`,
  },

  "newsletter-form": {
    render: (p) => (
      <NewsletterForm
        {...pick(p, "submitLabel", "consent", "successMessage", "status", "layout")}
        layout={lit<"inline" | "stacked">(p.layout)}
        status={lit<"idle" | "submitting" | "success" | "error">(p.status)}
        submitLabel={text(p.submitLabel) || undefined}
        consent={text(p.consent) || undefined}
        successMessage={text(p.successMessage) || undefined}
        errorMessage={text(p.errorMessage) || undefined}
        onSubscribe={(email) => wait(1000).then(() => (email.startsWith("fail") ? Promise.reject(new Error("Our mail service did not answer. Try again in a minute.")) : undefined))}
      />
    ),
    extra: [
      { name: "submitLabel", kind: "text", default: "Subscribe", description: "The button." },
      { name: "consent", kind: "text", default: "One email a month. Unsubscribe with one click.", description: "Consent line under the field. Empty leaves it out." },
      { name: "successMessage", kind: "text", default: "", description: "Shown after subscribing. Empty uses the default." },
      { name: "errorMessage", kind: "text", default: "", description: "The reason shown with status error. Empty uses labels.error." },
    ],
    skip: ["onSubscribe"],
    stageClassName: wide(28),
    code: (attrs) => `<${tag("NewsletterForm", attrs, "onSubscribe={subscribe}")} />`,
  },

  "pricing-table": {
    render: (p) => {
      const all = [
        { name: "Solo", description: "One person, a few agents.", monthly: 0, yearly: 0, features: [["3 agents", true], ["Approvals", true], ["Audit log", false], ["SSO", false]] as const },
        { name: "Team", description: "Shared queues and budgets.", monthly: 20, yearly: 192, features: [["Unlimited agents", true], ["Approvals", true], ["Audit log", true], ["SSO", false]] as const },
        { name: "Company", description: "Controls for regulated work.", monthly: 45, yearly: 432, features: [["Unlimited agents", true], ["Approvals", true], ["Audit log", true], ["SSO", true]] as const },
      ];
      const shown = all.slice(0, clamp(p.plans, 3, 1, 3));
      const n = shown.length;
      return (
        <PricingTable
          key={String(p.period)}
          defaultPeriod={lit<"monthly" | "yearly">(p.period)}
          currency={text(p.currency) || undefined}
          locale="en-IE"
          className="py-4 @3xl/pricing:py-6"
        >
          <PricingHeader>
            <PricingTitle>{text(p.title)}</PricingTitle>
            <PricingDescription>Every plan includes approvals. Switch or cancel whenever you like.</PricingDescription>
            <PricingPeriodToggle savings={p.savings ? `−${pricingSavings(20, 192)}%` : undefined} />
          </PricingHeader>
          <PricingPlans>
            {shown.map((plan) => (
              <PricingPlan key={plan.name} highlighted={p.highlighted === true && plan.name === "Team"}>
                <PricingPlanHeader>
                  <PricingPlanName>{plan.name}</PricingPlanName>
                  <PricingPlanDescription>{plan.description}</PricingPlanDescription>
                </PricingPlanHeader>
                <PricingPrice monthly={plan.monthly} yearly={plan.yearly} unit={plan.monthly ? "/ seat / month" : "/ month"} />
                <PricingPlanAction>
                  <Button variant={p.highlighted && plan.name === "Team" ? "primary" : "outline"}>{plan.monthly ? "Start a 14-day trial" : "Start free"}</Button>
                </PricingPlanAction>
                <PricingPlanFeatures>
                  {plan.features.map(([label, included]) => (
                    <PricingPlanFeature key={label} included={included}>
                      {label}
                    </PricingPlanFeature>
                  ))}
                </PricingPlanFeatures>
              </PricingPlan>
            ))}
          </PricingPlans>
          {p.comparison ? (
            <PricingComparison
              plans={shown.map((s) => s.name)}
              highlight={p.highlighted && n > 1 ? 1 : undefined}
              sections={[
                { title: "Agents", rows: [{ label: "Agents", values: ["3", "Unlimited", "Unlimited"].slice(0, n) }, { label: "Run history", values: ["7 days", "90 days", "Unlimited"].slice(0, n) }] },
                { title: "Control", rows: [{ label: "Approvals", values: [true, true, true].slice(0, n) }, { label: "Spending budgets", values: [false, true, true].slice(0, n) }] },
                { title: "Security", rows: [{ label: "SSO and SCIM", values: [false, false, true].slice(0, n) }, { label: "Data residency", values: [false, false, "EU or US"].slice(0, n) }] },
              ]}
            />
          ) : null}
        </PricingTable>
      );
    },
    extra: [
      { name: "title", kind: "text", default: "Pay for the work, not the seats you forget", description: "PricingTitle." },
      { name: "plans", kind: "number", default: "3", description: "How many plans (1–3)." },
      { name: "highlighted", kind: "boolean", default: true, description: "PricingPlan highlighted on the Team plan." },
      { name: "savings", kind: "boolean", default: true, description: "PricingPeriodToggle savings, beside Yearly." },
      { name: "comparison", kind: "boolean", default: false, description: "PricingComparison: the feature table." },
    ],
    override: { period: { description: "defaultPeriod: the billing period shown first." } },
    skip: ["locale", "highlight"],
    stageClassName: wide(64),
    code: (attrs, v) => {
      const root = strip(attrs, "title", "plans", "highlighted", "savings", "comparison", "period");
      const savings = v.savings ? " savings={`−${pricingSavings(20, 192)}%`}" : "";
      return `<${tag("PricingTable", root, v.period ? `defaultPeriod="${String(v.period)}"` : "")}>\n  <PricingHeader>\n    <PricingTitle>${text(v.title)}</PricingTitle>\n    <PricingPeriodToggle${savings} />\n  </PricingHeader>\n  <PricingPlans>\n    <PricingPlan${v.highlighted ? " highlighted" : ""}>\n      <PricingPlanHeader><PricingPlanName>Team</PricingPlanName></PricingPlanHeader>\n      <PricingPrice monthly={20} yearly={192} unit="/ seat / month" />\n      <PricingPlanAction><Button>Start a 14-day trial</Button></PricingPlanAction>\n      <PricingPlanFeatures>\n        <PricingPlanFeature>Unlimited agents</PricingPlanFeature>\n        <PricingPlanFeature included={false}>SSO</PricingPlanFeature>\n      </PricingPlanFeatures>\n    </PricingPlan>\n  </PricingPlans>${v.comparison ? "\n  <PricingComparison plans={names} sections={sections} highlight={1} />" : ""}\n</PricingTable>`;
    },
  },

  "stats-section": {
    render: (p) => (
      <StatsSection contained={p.contained !== false} className="py-4 @3xl/stats:py-6">
        {p.title || p.description ? (
          <StatsSectionHeader>
            {p.title ? <StatsSectionTitle>{text(p.title)}</StatsSectionTitle> : null}
            {p.description ? <StatsSectionDescription>{text(p.description)}</StatsSectionDescription> : null}
          </StatsSectionHeader>
        ) : null}
        <StatsSectionList columns={numLit<2 | 3 | 4>(p.columns)}>
          {stats.slice(0, clamp(p.count, 4, 1, stats.length)).map(([label, value, source]) => (
            <StatsSectionItem key={label}>
              <StatsSectionLabel>{label}</StatsSectionLabel>
              <StatsSectionValue>{value}</StatsSectionValue>
              {p.sources ? <StatsSectionSource>{source}</StatsSectionSource> : null}
            </StatsSectionItem>
          ))}
        </StatsSectionList>
      </StatsSection>
    ),
    extra: [
      { name: "title", kind: "text", default: "Measured, not claimed", description: "StatsSectionTitle. Empty leaves it out." },
      { name: "description", kind: "text", default: "Figures from production workspaces, with their dates.", description: "StatsSectionDescription. Empty leaves it out." },
      { name: "count", kind: "number", default: "4", description: "How many figures (1–4)." },
      { name: "sources", kind: "boolean", default: true, description: "StatsSectionSource: when each figure was measured." },
    ],
    override: { columns: { description: "StatsSectionList columns." } },
    stageClassName: wide(64),
    code: (attrs, v) =>
      `<${join("StatsSection", strip(attrs, "title", "description", "count", "sources", "columns"))}>${v.title || v.description ? `\n  <StatsSectionHeader>${v.title ? `\n    <StatsSectionTitle>${text(v.title)}</StatsSectionTitle>` : ""}${v.description ? `\n    <StatsSectionDescription>${text(v.description)}</StatsSectionDescription>` : ""}\n  </StatsSectionHeader>` : ""}\n  <${join("StatsSectionList", v.columns ? `columns={${String(v.columns)}}` : "")}>\n    <StatsSectionItem>\n      <StatsSectionLabel>Teams in production</StatsSectionLabel>\n      <StatsSectionValue>4,200</StatsSectionValue>${v.sources ? "\n      <StatsSectionSource>Dec 2026</StatsSectionSource>" : ""}\n    </StatsSectionItem>\n  </StatsSectionList>\n</StatsSection>`,
  },

  "team-grid": {
    render: (p) => (
      <TeamGrid columns={numLit<2 | 3 | 4>(p.columns)}>
        {people.slice(0, clamp(p.count, 4, 1, people.length)).map(([name, role, bio]) => (
          <TeamMember key={name}>
            <TeamMemberPhoto name={name} src={p.photos ? photo(`team-${name}`, 480, 600) : undefined} />
            <TeamMemberName>{name}</TeamMemberName>
            <TeamMemberRole>{role}</TeamMemberRole>
            {p.bios ? <TeamMemberBio>{bio}</TeamMemberBio> : null}
            {p.links ? (
              <TeamMemberLinks>
                <a href="#profile" onClick={noNav} aria-label={`Email ${name}`}>
                  <Mail {...lucide} />
                </a>
                <a href="#profile" onClick={noNav} aria-label={`${name}'s notes`}>
                  <BookOpen {...lucide} />
                </a>
              </TeamMemberLinks>
            ) : null}
          </TeamMember>
        ))}
      </TeamGrid>
    ),
    extra: [
      { name: "count", kind: "number", default: "4", description: "How many people (1–8)." },
      { name: "photos", kind: "boolean", default: false, description: "TeamMemberPhoto src. Off: initials stand in." },
      { name: "bios", kind: "boolean", default: true, description: "TeamMemberBio." },
      { name: "links", kind: "boolean", default: true, description: "TeamMemberLinks." },
    ],
    skip: ["src", "name"],
    stageClassName: wide(64),
    code: (attrs, v) =>
      `<${join("TeamGrid", nums(strip(attrs, "count", "photos", "bios", "links"), "columns"))}>\n  <TeamMember>\n    <TeamMemberPhoto name="Ana López"${v.photos ? ' src="/team/ana.jpg"' : ""} />\n    <TeamMemberName>Ana López</TeamMemberName>\n    <TeamMemberRole>Design</TeamMemberRole>${v.bios ? "\n    <TeamMemberBio>Draws the moments where people decide.</TeamMemberBio>" : ""}${v.links ? '\n    <TeamMemberLinks>\n      <a href="mailto:ana@example.com" aria-label="Email Ana López"><Mail /></a>\n    </TeamMemberLinks>' : ""}\n  </TeamMember>\n</TeamGrid>`,
  },

  testimonial: {
    render: (p) => {
      const one = (q: (typeof quotes)[number], first: boolean) => (
        <Testimonial key={q.name} size={lit<"default" | "statement">(p.size)}>
          <TestimonialQuote>{first ? text(p.quote) || q.quote : q.quote}</TestimonialQuote>
          <TestimonialAuthor
            name={first ? text(p.name) || q.name : q.name}
            jobTitle={first ? text(p.jobTitle) || undefined : q.jobTitle}
            avatarSrc={p.avatar ? photo(`avatar-${q.name}`, 96, 96) : undefined}
          />
        </Testimonial>
      );
      return p.carousel ? <TestimonialCarousel perView={numLit<1 | 2 | 3>(p.perView)}>{quotes.map((q, i) => one(q, i === 0))}</TestimonialCarousel> : one(quotes[0]!, true);
    },
    extra: [
      { name: "quote", kind: "text", default: quotes[0]!.quote, description: "TestimonialQuote." },
      { name: "name", kind: "text", default: "Ana López", description: "TestimonialAuthor name." },
      { name: "jobTitle", kind: "text", default: "Head of Support, Bellbird", description: "TestimonialAuthor jobTitle. Empty leaves it out." },
      { name: "avatar", kind: "boolean", default: false, description: "TestimonialAuthor avatarSrc." },
      { name: "carousel", kind: "boolean", default: false, description: "TestimonialCarousel with three quotes (perView applies to it)." },
    ],
    override: { perView: { description: "TestimonialCarousel perView: how many quotes on wide screens." } },
    skip: ["label", "avatarSrc"],
    stageClassName: wide(48),
    code: (_attrs, v) => {
      const size = v.size ? ` size="${String(v.size)}"` : "";
      const author = `<TestimonialAuthor name="${text(v.name)}"${v.jobTitle ? ` jobTitle="${text(v.jobTitle)}"` : ""}${v.avatar ? ' avatarSrc="/ana.jpg"' : ""} />`;
      const card = (pad: string) => `${pad}<Testimonial${size}>\n${pad}  <TestimonialQuote>${text(v.quote)}</TestimonialQuote>\n${pad}  ${author}\n${pad}</Testimonial>`;
      return v.carousel ? `<TestimonialCarousel${v.perView ? ` perView={${String(v.perView)}}` : ""}>\n${card("  ")}\n  …\n</TestimonialCarousel>` : card("");
    },
  },

  "cookie-consent": {
    render: (p) => <CookieStage {...p} />,
    extra: [
      { name: "title", kind: "text", default: "", description: "Heading. Empty uses the default, “Cookies on this site”." },
      { name: "description", kind: "boolean", default: true, description: "A custom description with a link to the cookie policy." },
      { name: "marketing", kind: "boolean", default: true, description: "A third, optional category." },
    ],
    override: { position: { description: "bottom and corner are fixed to the viewport; here they sit in a frame." } },
    skip: ["storageKey", "version", "open", "onDecision"],
    stageClassName: wide(48),
    code: (attrs, v) =>
      `<${tag("CookieConsent", strip(attrs, "title", "description", "marketing"), 'storageKey="consent"', v.title ? `title="${text(v.title)}"` : "")}\n  categories={[\n    { id: "necessary", label: "Necessary", required: true },\n    { id: "analytics", label: "Analytics", description: "Anonymous counts of pages and features used." },${v.marketing ? '\n    { id: "marketing", label: "Marketing" },' : ""}\n  ]}${v.description ? '\n  description={<>We use necessary cookies… <a href="/cookies">Cookie policy</a>.</>}' : ""}\n  onDecision={(prefs) => prefs.analytics && loadAnalytics()}\n/>`,
  },

  // ── Media ─────────────────────────────────────────────────────────────

  icon: {
    render: (p) => (
      <span className="inline-flex items-center gap-2 text-body">
        <Icon
          as={icons[iconKey(p.glyph)]}
          size={lit<"xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "em">(p.size)}
          stroke={lit<"thin" | "regular" | "bold">(p.stroke)}
          tone={lit<"inherit" | "default" | "muted" | "danger" | "success" | "warning" | "info" | "ai" | "moment">(p.tone)}
          label={text(p.label) || undefined}
        />
        {p.text ? <span>{text(p.text)}</span> : null}
      </span>
    ),
    extra: [
      { name: "glyph", kind: "select", options: Object.keys(icons), default: "truck", description: "The lucide icon passed to as." },
      { name: "text", kind: "text", default: "Ships in 2 days", description: "Text beside the icon (not a prop). Empty leaves it out." },
    ],
    override: { size: { options: ["xs", "sm", "md", "lg", "xl", "2xl", "em"], default: "", description: "Default (auto) follows the surrounding text; em scales with the font size. A number sets pixels." } },
    skip: ["as", "icon", "name", "font", "src", "asChild"],
    code: (attrs, v) => `<${tag("Icon", `as={${iconName(iconKey(v.glyph))}}`, strip(attrs, "glyph", "text"))} />${v.text ? ` ${text(v.text)}` : ""}`,
  },

  image: {
    render: (p) => (
      <Image
        {...pick(p, "ratio", "broken", "fit", "position", "rounded", "placeholder")}
        src={p.broken ? missingImage : photo("overshirt", 800, 1000)}
        ratio={lit<`${number}:${number}`>(p.ratio)}
        fit={lit<"cover" | "contain" | "fill" | "none" | "scale-down">(p.fit)}
        position={lit<"center" | "top" | "bottom" | "left" | "right" | "top-left" | "top-right" | "bottom-left" | "bottom-right">(p.position)}
        rounded={lit<"none" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "full">(p.rounded)}
        placeholder={lit<"skeleton" | "blur" | "none">(p.placeholder)}
        blurDataURL={p.placeholder === "blur" ? photo("overshirt", 8, 10) : undefined}
        alt={text(p.alt)}
      />
    ),
    extra: [
      { name: "ratio", kind: "select", options: ratioOptions, default: "4:5", description: "Aspect ratio of the frame." },
      { name: "broken", kind: "boolean", default: false, description: "A source that fails to load, to show the fallback." },
    ],
    nodes: {
      caption: "Linen overshirt in washed oak.",
      fallback: <span className="grid size-full place-items-center bg-muted text-body-sm text-muted-foreground">Photo unavailable</span>,
    },
    nodeCode: { caption: '"Linen overshirt in washed oak."', fallback: "<span>Photo unavailable</span>" },
    override: { alt: { default: "Linen overshirt in washed oak, front" } },
    skip: ["blurDataURL", "frameClassName", "asChild", "onStatusChange"],
    stageClassName: wide(20),
    code: (attrs, v) => `<${tag("Image", `src="${v.broken ? "/missing.jpg" : "/products/overshirt.jpg"}"`, strip(attrs, "broken"), v.placeholder === "blur" ? "blurDataURL={tiny}" : "")} />`,
  },

  gallery: {
    render: (p) => (
      <Gallery
        {...pick(p, "cols", "count", "captions", "ratio")}
        label={text(p.label) || undefined}
        cols={numLit<2 | 3 | 4>(p.cols)}
        ratio={lit<`${number}:${number}`>(p.ratio)}
        images={Array.from({ length: clamp(p.count, 6, 1, 12) }, (_, i) => ({
          src: photo(`gallery-${i}`, 1200, 1500),
          thumbnailSrc: photo(`gallery-${i}`, 400, 500),
          alt: `Linen overshirt, view ${i + 1}`,
          caption: p.captions ? ["Washed oak, front", "Box pleat at the back", "Horn buttons, sewn by hand", "Worn open over a white tee"][i % 4] : undefined,
        }))}
      />
    ),
    extra: [
      { name: "cols", kind: "select", options: ["2", "3", "4"], default: "3", description: "Columns (a number or a responsive object)." },
      { name: "ratio", kind: "select", options: ratioOptions, default: "4:5", description: "Aspect ratio of each tile." },
      { name: "count", kind: "number", default: "6", description: "How many images (1–12)." },
      { name: "captions", kind: "boolean", default: true, description: "Captions, shown in the lightbox." },
    ],
    override: { label: { default: "Linen overshirt photos" } },
    stageClassName: wide(40),
    code: (attrs, v) => `<${tag("Gallery", strip(attrs, "count", "captions", "cols"), v.cols ? `cols={${String(v.cols)}}` : "", "images={images}")} />`,
  },

  "lightbox-carousel": {
    render: (p) => {
      const shown = rooms.slice(0, clamp(p.count, 6, 1, rooms.length));
      return (
        <LightboxCarousel images={shown} label={text(p.label) || undefined} loop={p.loop === true} maxZoom={p.maxZoom === undefined ? undefined : num(p.maxZoom, 4)}>
          <div className="grid grid-cols-3 gap-2">
            {shown.map((r, i) => (
              <LightboxCarouselTrigger key={r.alt} index={i} aria-label={`Open photo ${i + 1}: ${r.alt}`} className={i === 0 && shown.length > 3 ? "col-span-2 row-span-2" : "aspect-square"}>
                <img src={r.src} alt="" loading="lazy" />
              </LightboxCarouselTrigger>
            ))}
          </div>
        </LightboxCarousel>
      );
    },
    extra: [{ name: "count", kind: "number", default: "6", description: "How many photos (1–8). Click one to open the viewer." }],
    override: { label: { default: "Photos of the flat on Carrer de Verdi" } },
    skip: ["index", "asChild"],
    stageClassName: wide(36),
    code: (attrs) =>
      `<${tag("LightboxCarousel", "images={photos}", strip(attrs, "count"))}>\n  <div className="grid grid-cols-3 gap-2">\n    {photos.map((p, i) => (\n      <LightboxCarouselTrigger key={p.src} index={i} aria-label={\`Open \${p.alt}\`}>\n        <img src={p.src} alt="" />\n      </LightboxCarouselTrigger>\n    ))}\n  </div>\n</LightboxCarousel>`,
  },

  "qr-code": {
    render: (p) => <QrCode {...pick(p, "value", "label", "ecc")} value={text(p.value) || " "} label={text(p.label) || undefined} ecc={lit<"L" | "M" | "Q" | "H">(p.ecc)} />,
    nodes: {
      logo: <span className="grid size-full place-items-center rounded-md bg-foreground font-display text-body font-bold text-background">K</span>,
      caption: (
        <Button size="sm" variant="outline" startIcon={<Download />}>
          Download SVG
        </Button>
      ),
    },
    nodeCode: { logo: "<Logo />", caption: '<Button size="sm" variant="outline" startIcon={<Download />}>Download SVG</Button>' },
    override: {
      value: { default: "https://kairos.miquelgomis.es", description: "The text or URL to encode." },
      label: { default: "", description: "Accessible name. Empty: “QR code for {value}”." },
      showValue: { default: true, description: "Print the value under the code (default: on for values up to 64 characters)." },
      ecc: { description: "Error correction. Use H with a logo." },
    },
    skip: ["labels"],
  },

  // ── Carousels ─────────────────────────────────────────────────────────

  "card-carousel": {
    render: (p) => {
      const perView = p.perView === "responsive" || !p.perView ? undefined : Number(p.perView);
      return (
        <CardCarousel
          key={`${String(p.loop)}-${String(p.variableWidth)}-${String(p.dragFree)}-${String(p.perView)}`}
          label={text(p.label) || "Customer results"}
          perView={perView}
          peek={p.peek === true}
          loop={p.loop === true}
          variableWidth={p.variableWidth === true}
          dragFree={p.dragFree === true}
          align={lit<"start" | "center">(p.align)}
          gap={lit<"sm" | "md" | "lg">(p.gap)}
          direction={lit<"ltr" | "rtl">(p.direction)}
        >
          {p.header ? (
            <CardCarouselHeader>
              <CardCarouselTitle level={3}>What changed for them</CardCarouselTitle>
              <CardCarouselNav />
            </CardCarouselHeader>
          ) : null}
          <CardCarouselContent>
            {studies.map((s, i) => (
              <CardCarouselItem key={s.client} index={i}>
                <article className={p.variableWidth ? "flex h-full w-64 flex-col gap-4 rounded-2xl border border-border bg-card p-5" : "flex h-full flex-col gap-4 rounded-2xl border border-border bg-card p-5"}>
                  <p className="text-body-sm text-muted-foreground">{s.client}</p>
                  <p>
                    <span className="block font-display text-figure tabular-nums">{s.metric}</span>
                    <span className="text-body-sm text-muted-foreground">{s.unit}</span>
                  </p>
                  <p className="mt-auto text-body-sm text-pretty">{s.line}</p>
                </article>
              </CardCarouselItem>
            ))}
          </CardCarouselContent>
          {p.progress ? <CardCarouselProgress /> : null}
        </CardCarousel>
      );
    },
    extra: [
      { name: "perView", kind: "select", options: ["responsive", "1", "2", "3"], default: "responsive", description: "Cards per view: a number, or the default { base: 1, sm: 2, lg: 3, xl: 4 }." },
      { name: "peek", kind: "boolean", default: true, description: "Show a sliver of the next card." },
      { name: "header", kind: "boolean", default: true, description: "CardCarouselHeader with a title and CardCarouselNav." },
      { name: "progress", kind: "boolean", default: true, description: "CardCarouselProgress under the cards." },
    ],
    override: { label: { default: "Customer results" } },
    skip: ["opts", "labels"],
    stageClassName: wide(56),
    code: (attrs, v) => {
      const root = strip(attrs, "perView", "peek", "header", "progress");
      const pv = v.perView && v.perView !== "responsive" ? `perView={${String(v.perView)}}` : "";
      return `<${tag("CardCarousel", root, pv, v.peek ? "" : "peek={false}")}>${v.header ? "\n  <CardCarouselHeader>\n    <CardCarouselTitle>What changed for them</CardCarouselTitle>\n    <CardCarouselNav />\n  </CardCarouselHeader>" : ""}\n  <CardCarouselContent>\n    {studies.map((s, i) => <CardCarouselItem key={s.id} index={i}><Card>…</Card></CardCarouselItem>)}\n  </CardCarouselContent>${v.progress ? "\n  <CardCarouselProgress />" : ""}\n</CardCarousel>`;
    },
  },

  "carousel-autoplay": {
    render: (p) => (
      <Carousel label="Store notices" opts={{ loop: p.loop === true }} key={`${String(p.loop)}-${String(p.defaultPlaying)}`}>
        <CarouselContent>
          {notices.map((n, i) => (
            <CarouselItem key={n.tag} index={i}>
              <div className="flex min-h-24 flex-col justify-center gap-1 rounded-2xl border border-border bg-card px-5 py-4">
                <p className="text-body-sm text-muted-foreground">{n.tag}</p>
                <p className="text-body text-pretty">{n.text}</p>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <div className="mt-3 flex items-center gap-2">
          <CarouselAutoplay delay={p.delay === undefined ? undefined : Math.max(1000, num(p.delay, 6000))} defaultPlaying={p.defaultPlaying === true} showProgress={p.showProgress === true} />
          <CarouselControls className="ms-auto mt-0" />
        </div>
      </Carousel>
    ),
    extra: [{ name: "loop", kind: "boolean", default: true, description: "Carousel opts.loop: the last slide wraps to the first." }],
    override: { defaultPlaying: { description: "Starts playing. It never plays when the visitor prefers reduced motion." } },
    skip: ["stopOnFocus", "pauseOnHover"],
    stageClassName: wide(28),
    code: (attrs, v) =>
      `<Carousel label="Store notices"${v.loop ? " opts={{ loop: true }}" : ""}>\n  <CarouselContent>…</CarouselContent>\n  <div className="mt-3 flex items-center gap-2">\n    <${tag("CarouselAutoplay", strip(attrs, "loop"))} />\n    <CarouselControls className="ms-auto mt-0" />\n  </div>\n</Carousel>`,
  },

  "carousel-dots": {
    render: (p) => (
      <Carousel label="Plans">
        <CarouselContent>
          {plans.map((plan, i) => (
            <CarouselItem key={plan.name} index={i}>
              <div className="grid gap-2 rounded-2xl border border-border bg-card p-5">
                <p className="text-body-sm text-muted-foreground">{plan.name}</p>
                <p className="font-display text-heading-3 tabular-nums">{plan.price}</p>
                <p className="text-body-sm text-muted-foreground">{plan.line}</p>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <div className="mt-3 flex items-center justify-between gap-4">
          <CarouselDots variant={lit<"dots" | "numbers" | "progress">(p.variant)} label={text(p.label) || undefined} />
          <div className="flex gap-1.5">
            <CarouselPrevious />
            <CarouselNext />
          </div>
        </div>
      </Carousel>
    ),
    skip: ["getLabel"],
    stageClassName: wide(24),
    code: (attrs) =>
      `<Carousel label="Plans">\n  <CarouselContent>…</CarouselContent>\n  <div className="mt-3 flex items-center justify-between">\n    <${tag("CarouselDots", attrs)} />\n    <div className="flex gap-2"><CarouselPrevious /><CarouselNext /></div>\n  </div>\n</Carousel>`,
  },

  "carousel-thumbnails": {
    render: (p) => {
      const vertical = p.orientation === "vertical";
      const main = (
        <CarouselContent>
          {views.map((view, i) => (
            <CarouselItem key={view.alt} index={i}>
              <img src={view.src} alt={view.alt} className="aspect-[4/5] w-full rounded-2xl bg-foreground/10 object-cover" draggable={false} />
            </CarouselItem>
          ))}
        </CarouselContent>
      );
      const thumbs = (
        <CarouselThumbnails orientation={lit<"horizontal" | "vertical">(p.orientation)} label={text(p.label) || undefined} className={vertical ? "order-first h-[26rem] w-20" : undefined}>
          {views.map((view, i) => (
            <CarouselThumbnail key={view.alt} index={i} src={view.src} alt={view.alt} />
          ))}
        </CarouselThumbnails>
      );
      return (
        <Carousel key={String(p.orientation)} label="Meridian Field Watch 38, images" className={vertical ? "flex min-w-0 gap-3" : "min-w-0"}>
          {vertical ? (
            <>
              {thumbs}
              <div className="min-w-0 flex-1">{main}</div>
            </>
          ) : (
            <>
              {main}
              {thumbs}
            </>
          )}
        </Carousel>
      );
    },
    skip: ["index", "src", "children"],
    stageClassName: wide(28),
    code: (attrs) =>
      `<Carousel label="Product images">\n  <CarouselContent>\n    {images.map((img, i) => <CarouselItem key={img.src} index={i}><img src={img.src} alt={img.alt} /></CarouselItem>)}\n  </CarouselContent>\n  <${join("CarouselThumbnails", attrs)}>\n    {images.map((img, i) => <CarouselThumbnail key={img.src} index={i} src={img.thumb} alt={img.alt} />)}\n  </CarouselThumbnails>\n</Carousel>`,
  },

  "compare-slider": {
    render: (p) => (
      <CompareSlider
        key={String(p.orientation)}
        label={text(p.label) || undefined}
        orientation={lit<"horizontal" | "vertical">(p.orientation)}
        step={p.step === undefined ? undefined : num(p.step, 1)}
        className="aspect-[3/2]"
      >
        <CompareSliderLayer side="after">
          <img src={photo("harbour-graded", 1200, 800)} alt="" draggable={false} />
        </CompareSliderLayer>
        <CompareSliderLayer side="before">
          <img src={photo("harbour-graded", 1200, 800)} alt="" draggable={false} className="grayscale" />
        </CompareSliderLayer>
        {p.labels ? (
          <>
            <CompareSliderLabel side="before">Raw</CompareSliderLabel>
            <CompareSliderLabel side="after">Graded</CompareSliderLabel>
          </>
        ) : null}
      </CompareSlider>
    ),
    extra: [{ name: "labels", kind: "boolean", default: true, description: "CompareSliderLabel on each side." }],
    override: { label: { default: "Colour grade, before and after" } },
    skip: ["side", "getValueText"],
    stageClassName: wide(40),
    code: (attrs, v) =>
      `<${tag("CompareSlider", strip(attrs, "labels"), 'className="aspect-[3/2]"')}>\n  <CompareSliderLayer side="after"><img src="/graded.jpg" alt="" /></CompareSliderLayer>\n  <CompareSliderLayer side="before"><img src="/raw.jpg" alt="" /></CompareSliderLayer>${v.labels ? '\n  <CompareSliderLabel side="before">Raw</CompareSliderLabel>\n  <CompareSliderLabel side="after">Graded</CompareSliderLabel>' : ""}\n</CompareSlider>`,
  },

  "coverflow-carousel": {
    render: (p) => (
      <CoverflowCarousel
        key={`${String(p.loop)}-${String(p.direction)}`}
        label={text(p.label) || "Field guide series"}
        depth={lit<"subtle" | "deep">(p.depth)}
        loop={p.loop === true}
        direction={lit<"ltr" | "rtl">(p.direction)}
        opts={{ startIndex: 2 }}
      >
        <CoverflowCarouselContent>
          {guides.map((g, i) => (
            <CoverflowCarouselItem key={g} index={i}>
              <a href={`#${g}`} onClick={noNav} className="block rounded-xl shadow-md focus-ring">
                <img src={photo(`guide-${g}`, 500, 700)} alt={`${g}, field guide number ${i + 1}`} draggable={false} className="aspect-[5/7] w-full rounded-xl" />
              </a>
            </CoverflowCarouselItem>
          ))}
        </CoverflowCarouselContent>
        <CarouselControls className="justify-center" />
      </CoverflowCarousel>
    ),
    override: { label: { default: "Field guide series" }, loop: { default: true } },
    skip: ["labels"],
    stageClassName: wide(48),
    code: (attrs) =>
      `<${join("CoverflowCarousel", attrs)}>\n  <CoverflowCarouselContent>\n    {covers.map((c, i) => <CoverflowCarouselItem key={c.id} index={i}><img src={c.src} alt={c.title} /></CoverflowCarouselItem>)}\n  </CoverflowCarouselContent>\n  <CarouselControls className="justify-center" />\n</CoverflowCarousel>`,
  },

  "hero-carousel": {
    render: (p) => (
      <HeroCarousel
        key={`${String(p.transition)}-${String(p.autoplay)}-${String(p.loop)}`}
        label={text(p.label) || "Featured at Meridian"}
        transition={lit<"slide" | "fade">(p.transition)}
        autoplay={p.autoplay === true}
        delay={p.delay === undefined ? undefined : Math.max(2000, num(p.delay, 7000))}
        loop={p.loop === true}
      >
        <HeroCarouselViewport>
          {heroSlides.map((slide) => (
            <HeroCarouselSlide key={slide.title}>
              <HeroCarouselMedia scrim={lit<"none" | "start" | "bottom" | "full">(p.scrim)}>
                <img src={slide.art} alt="" />
              </HeroCarouselMedia>
              <HeroCarouselContent>
                <p className="text-body-sm text-muted-foreground">{slide.eyebrow}</p>
                <h2 className="font-display text-heading-1 text-balance">{slide.title}</h2>
                <p className="max-w-sm text-body text-muted-foreground">{slide.line}</p>
                <div>
                  <Button>
                    {slide.cta}
                    <ArrowRight {...lucide} className="rtl:rotate-180" />
                  </Button>
                </div>
              </HeroCarouselContent>
            </HeroCarouselSlide>
          ))}
        </HeroCarouselViewport>
        {p.controls ? <HeroCarouselControls /> : null}
      </HeroCarousel>
    ),
    extra: [{ name: "controls", kind: "boolean", default: true, description: "HeroCarouselControls: dots, previous, play/pause and next." }],
    override: {
      label: { default: "Featured at Meridian" },
      autoplay: { description: "Advance on its own. Pauses on hover and focus, and never plays with reduced motion." },
      scrim: { description: "HeroCarouselMedia scrim, which keeps the copy legible on the picture." },
    },
    skip: ["labels"],
    stageClassName: wide(64),
    code: (attrs, v) =>
      `<${join("HeroCarousel", strip(attrs, "controls", "scrim"))}>\n  <HeroCarouselViewport>\n    <HeroCarouselSlide>\n      <${join("HeroCarouselMedia", v.scrim ? `scrim="${String(v.scrim)}"` : "")}><img src="/winter.jpg" alt="" /></HeroCarouselMedia>\n      <HeroCarouselContent>\n        <h2 className="text-heading-1">The winter edit</h2>\n        <Button asChild><a href="/winter">Shop the edit</a></Button>\n      </HeroCarouselContent>\n    </HeroCarouselSlide>\n  </HeroCarouselViewport>${v.controls ? "\n  <HeroCarouselControls />" : ""}\n</HeroCarousel>`,
  },

  "logo-marquee": {
    render: (p) => (
      <LogoMarquee
        key={String(p.defaultPlaying)}
        label={text(p.label) || "Teams building on Kairos"}
        speed={p.speed === undefined ? undefined : Math.max(5, num(p.speed, 40))}
        direction={lit<"forward" | "backward">(p.direction)}
        gap={lit<"md" | "lg" | "xl">(p.gap)}
        pauseOnHover={p.pauseOnHover === true}
        fade={p.fade === true}
        controls={p.controls === true}
        controlsPosition={lit<"start" | "end">(p.controlsPosition)}
        defaultPlaying={p.defaultPlaying === true}
      >
        {marks.map((m) => (
          <LogoMarqueeLogo key={m.name} className="gap-2 text-body font-medium tracking-tight">
            <Glyph d={m.glyph} />
            <span>{m.name}</span>
          </LogoMarqueeLogo>
        ))}
      </LogoMarquee>
    ),
    extra: [{ name: "defaultPlaying", kind: "boolean", default: true, description: "Starts moving. It stays still when the visitor prefers reduced motion." }],
    override: { label: { default: "Teams building on Kairos" } },
    stageClassName: wide(56),
    code: (attrs) => `<${join("LogoMarquee", attrs)}>\n  {logos.map((l) => <LogoMarqueeLogo key={l.name}><img src={l.src} alt={l.name} /></LogoMarqueeLogo>)}\n</LogoMarquee>`,
  },

  "story-viewer": {
    render: (p) => (
      <StoryViewer
        key={String(p.defaultPlaying)}
        label={text(p.label) || "Stories from Lena Ortiz"}
        duration={p.duration === undefined ? undefined : Math.max(1000, num(p.duration, 5000))}
        defaultPlaying={p.defaultPlaying === true}
        className="w-72"
      >
        <StoryViewerProgress />
        <StoryViewerHeader>
          <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-card text-body-sm font-semibold">
            LO
          </span>
          <span className="text-body-sm font-medium">Lena Ortiz</span>
          <StoryViewerPlayPause />
        </StoryViewerHeader>
        <StoryViewerContent>
          {stories.map((s) => (
            <StoryViewerItem key={s.kicker}>
              <img src={s.art} alt="" className="absolute inset-0 -z-10 size-full object-cover" draggable={false} />
              <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-28 bg-linear-to-b from-background/85 to-transparent" />
              <div className="flex h-full flex-col justify-end gap-1 bg-linear-to-t from-background/85 via-background/20 to-transparent p-4 pb-16">
                <p className="text-overline text-muted-foreground">{s.kicker}</p>
                <p className="font-display text-heading-4 text-balance">{s.text}</p>
              </div>
            </StoryViewerItem>
          ))}
        </StoryViewerContent>
        {p.footer ? (
          <StoryViewerFooter>
            <Button size="sm" variant="secondary" className="w-full">
              See Lena&apos;s mugs
            </Button>
          </StoryViewerFooter>
        ) : null}
      </StoryViewer>
    ),
    extra: [
      { name: "defaultPlaying", kind: "boolean", default: true, description: "Starts playing. Hold to pause; Space toggles." },
      { name: "footer", kind: "boolean", default: true, description: "StoryViewerFooter with an action." },
    ],
    override: { label: { default: "Stories from Lena Ortiz" } },
    skip: ["durations", "index"],
    code: (attrs, v) =>
      `<${join("StoryViewer", strip(attrs, "footer"))} onComplete={close}>\n  <StoryViewerProgress />\n  <StoryViewerHeader><Avatar>…</Avatar> Lena Ortiz <StoryViewerPlayPause /></StoryViewerHeader>\n  <StoryViewerContent>\n    {stories.map((s) => <StoryViewerItem key={s.id}>{s.body}</StoryViewerItem>)}\n  </StoryViewerContent>${v.footer ? '\n  <StoryViewerFooter><Button size="sm" variant="secondary">See Lena\'s mugs</Button></StoryViewerFooter>' : ""}\n</StoryViewer>`,
  },

  "vertical-carousel": {
    render: (p) => (
      <VerticalCarousel key={`${String(p.loop)}-${String(p.wheel)}`} label={text(p.label) || "How it works"} wheel={p.wheel === true} loop={p.loop === true}>
        <VerticalCarouselContent height={text(p.height) || undefined}>
          {walkthrough.map((w, i) => (
            <VerticalCarouselItem key={w.step} index={i}>
              <div className="grid h-full content-center gap-2 rounded-2xl border border-border bg-card p-6">
                <p className="text-overline text-muted-foreground">Step {w.step}</p>
                <h3 className="font-display text-heading-4">{w.title}</h3>
                <p className="text-body-sm text-pretty text-muted-foreground">{w.line}</p>
              </div>
            </VerticalCarouselItem>
          ))}
        </VerticalCarouselContent>
        <VerticalCarouselNav dots={p.dots === true} />
      </VerticalCarousel>
    ),
    override: {
      label: { default: "How it works" },
      height: { kind: "select", options: ["h-56", "h-72", "h-96"], default: "h-72", description: "VerticalCarouselContent height, a Tailwind class." },
      dots: { description: "VerticalCarouselNav dots." },
    },
    stageClassName: wide(32),
    code: (attrs, v) =>
      `<${join("VerticalCarousel", strip(attrs, "height", "dots"))}>\n  <VerticalCarouselContent height="${String(v.height)}">\n    {steps.map((s, i) => <VerticalCarouselItem key={s.id} index={i}>{s.body}</VerticalCarouselItem>)}\n  </VerticalCarouselContent>\n  <VerticalCarouselNav${v.dots ? "" : " dots={false}"} />\n</VerticalCarousel>`,
  },

  // ── Locale ────────────────────────────────────────────────────────────

  "locale-provider": {
    render: (p) => (
      <LocaleProvider
        key={JSON.stringify(p)}
        locale={text(p.locale) || undefined}
        currency={text(p.currency) || undefined}
        timeZone={text(p.timeZone) || undefined}
        hourCycle={lit<"h12" | "h23">(p.hourCycle)}
        weekStartsOn={numLit<0 | 1 | 2 | 3 | 4 | 5 | 6>(p.weekStartsOn)}
        firstWeekContainsDate={numLit<1 | 4>(p.firstWeekContainsDate)}
      >
        <LocaleSample />
      </LocaleProvider>
    ),
    extra: [
      { name: "weekStartsOn", kind: "select", options: ["0", "1", "6"], default: "", description: "First day of the week (0 = Sunday). Default: from the locale." },
      { name: "firstWeekContainsDate", kind: "select", options: ["1", "4"], default: "", description: "Week numbering: 4 for ISO, 1 for US. Default: from the locale." },
    ],
    override: {
      locale: { kind: "select", options: ["en-US", "en-GB", "es-ES", "de-DE", "fr-FR", "ja-JP", "ar-EG", "hi-IN"], default: "es-ES", description: "BCP 47 tag." },
      currency: { default: "", description: "ISO 4217. Empty: the region's usual currency." },
      timeZone: { default: "", description: "IANA zone. Empty: the device's." },
      hourCycle: { options: ["h12", "h23"], description: "12- or 24-hour clock. Default: from the locale." },
    },
    stageClassName: wide(24),
    code: (attrs) => `<${join("LocaleProvider", nums(attrs, "weekStartsOn", "firstWeekContainsDate"))}>\n  <App />\n</LocaleProvider>`,
  },

  // ── Reviews ───────────────────────────────────────────────────────────

  "pros-cons": {
    render: (p) => (
      <ProsCons
        layout={lit<"columns" | "stacked">(p.layout)}
        prosTitle={text(p.prosTitle) || undefined}
        consTitle={text(p.consTitle) || undefined}
        framed={p.framed === true}
        pros={["Legible at 30 m, day or night", "Sapphire crystal at this price", "Bezel clicks firmly, no play"].slice(0, clamp(p.pros, 3, 1, 3))}
        cons={["Bracelet pulls arm hair", "Date window is hard to read"].slice(0, clamp(p.cons, 2, 0, 2))}
      />
    ),
    extra: [
      { name: "prosTitle", kind: "text", default: "What we like", description: "Heading of the pros. Empty: “Pros”." },
      { name: "consTitle", kind: "text", default: "What we don't", description: "Heading of the cons. Empty: “Cons”." },
      { name: "framed", kind: "boolean", default: true, description: "A border around each list." },
      { name: "pros", kind: "number", default: "3", description: "How many pros (1–3)." },
      { name: "cons", kind: "number", default: "2", description: "How many cons (0–2)." },
    ],
    stageClassName: wide(40),
    code: (attrs, v) => `<${tag("ProsCons", strip(attrs, "pros", "cons", "framed"), v.framed ? "" : "framed={false}")}\n  pros={["Legible at 30 m, day or night", …]}\n  cons={["Bracelet pulls arm hair", …]}\n/>`,
  },

  "rating-badge": {
    render: (p) => (
      <RatingBadge
        size={lit<"inline" | "pill" | "card">(p.size)}
        rating={num(p.rating, 4.8)}
        scale={numLit<5 | 10>(p.scale)}
        count={p.count === undefined ? undefined : num(p.count, 1284)}
        source={text(p.source) || undefined}
        sourceIcon={p.sourceIcon ? <Star fill="currentColor" {...lucide} /> : undefined}
        label={text(p.label) || undefined}
        href={p.link ? "#reviews" : undefined}
        onClick={p.link ? noNav : undefined}
      />
    ),
    extra: [
      { name: "rating", kind: "number", default: "4.8", description: "The average, on scale." },
      { name: "scale", kind: "select", options: ["5", "10"], default: "", description: "5 (default) or 10." },
      { name: "count", kind: "number", default: "1284", description: "How many reviews. Empty leaves it out." },
      { name: "source", kind: "text", default: "Google", description: "Where the reviews come from. Empty leaves it out." },
      { name: "sourceIcon", kind: "node", default: false, description: "An icon for the source." },
      { name: "link", kind: "boolean", default: false, description: "href: the badge links to the reviews." },
    ],
    nodes: { sourceIcon: <Star fill="currentColor" {...lucide} /> },
    nodeCode: { sourceIcon: '<Star fill="currentColor" />' },
    skip: ["asChild", "external", "locale", "labels"],
    code: (attrs, v) => `<${tag("RatingBadge", nums(strip(attrs, "link"), "scale"), v.link ? 'href="https://g.page/r/…"' : "")} />`,
  },

  "report-content-dialog": {
    render: (p) => (
      <ReportContentDialog
        trigger={p.trigger === "link" ? <ReviewReport /> : <Button variant="outline">Report review</Button>}
        subject={text(p.subject) || undefined}
        blockAuthor={text(p.blockAuthor) || undefined}
        nextSteps={p.nextSteps ? "A moderator reads every report within a day. We'll email you what we decide." : undefined}
        onSubmit={() => wait(800)}
      />
    ),
    extra: [
      { name: "trigger", kind: "select", options: ["button", "link"], default: "button", description: "What opens the dialog: a button, or ReviewReport (a quiet link). Click it to see the dialog." },
      { name: "nextSteps", kind: "boolean", default: false, description: "What happens after reporting, shown on the confirmation." },
    ],
    override: {
      subject: { default: "review", description: "What is being reported, in the copy: review, comment, photo." },
      blockAuthor: { default: "Tom Berg", description: "Offer to block this author too. Empty leaves it out." },
    },
    skip: ["open", "reasons", "detailsRequiredFor"],
    code: (attrs, v) =>
      `<${tag(
        "ReportContentDialog",
        v.trigger === "link" ? "trigger={<ReviewReport />}" : 'trigger={<Button variant="outline">Report review</Button>}',
        strip(attrs, "trigger", "nextSteps"),
        v.nextSteps ? 'nextSteps="A moderator reads every report within a day."' : "",
        "onSubmit={(report) => api.report(reviewId, report)}",
      )} />`,
  },

  "review-card": {
    render: (p) => (
      <ReviewCard
        review={reviewSamples[reviewSample(p.sample)]}
        variant={lit<"card" | "plain" | "quote">(p.variant)}
        clamp={p.clamp === undefined ? undefined : num(p.clamp, 5)}
        showReply={p.showReply === true}
        showStatus={p.showStatus === true}
        dateFormat={lit<"date" | "month">(p.dateFormat)}
        footer={
          p.footer ? (
            <ReviewActions>
              <ReviewHelpful yes={18} no={1} />
              <ReviewReport />
            </ReviewActions>
          ) : undefined
        }
      />
    ),
    extra: [
      { name: "sample", kind: "select", options: Object.keys(reviewSamples), default: "stay", description: "review: a long stay review with photos and a reply, a translated one, a short one, or a shop review." },
      { name: "showReply", kind: "boolean", default: true, description: "Show the owner's reply when the review has one." },
      { name: "showStatus", kind: "boolean", default: false, description: "Show the moderation status chip." },
      { name: "footer", kind: "boolean", default: true, description: "footer: helpful votes and report." },
    ],
    skip: ["renderReviewText", "labels"],
    stageClassName: wide(36),
    code: (attrs, v) =>
      `<${tag("ReviewCard", "review={review}", strip(attrs, "sample", "footer"), v.footer ? "footer={<ReviewActions><ReviewHelpful yes={18} no={1} /><ReviewReport /></ReviewActions>}" : "")} />`,
  },

  "review-carousel": {
    render: (p) => (
      <ReviewCarousel
        key={String(p.loop)}
        reviews={shopReviews}
        cardVariant={lit<"card" | "quote">(p.cardVariant)}
        title={text(p.title) || undefined}
        aggregate={p.aggregate ? { rating: 4.8, count: 1284, source: "Google" } : undefined}
        seeAll={p.seeAll ? { href: "#google", label: "All reviews on Google" } : undefined}
        loop={p.loop === true}
      />
    ),
    extra: [
      { name: "title", kind: "text", default: "What riders say", description: "Heading. Empty: “What customers say”." },
      { name: "aggregate", kind: "boolean", default: true, description: "The overall rating beside the title." },
      { name: "seeAll", kind: "boolean", default: true, description: "A link to every review." },
      { name: "loop", kind: "boolean", default: false, description: "Wrap from the last card to the first." },
    ],
    stageClassName: wide(64),
    code: (attrs, v) =>
      `<${tag(
        "ReviewCarousel",
        "reviews={reviews}",
        strip(attrs, "aggregate", "seeAll"),
        v.aggregate ? 'aggregate={{ rating: 4.8, count: 1284, source: "Google" }}' : "",
        v.seeAll ? 'seeAll={{ href: "https://g.page/r/…", label: "All reviews on Google" }}' : "",
      )} />`,
  },

  "review-category-breakdown": {
    render: (p) => (
      <ReviewCategoryBreakdown
        layout={lit<"bars" | "tiles">(p.layout)}
        columns={numLit<1 | 2 | 3>(p.columns)}
        scale={p.scale === undefined ? undefined : num(p.scale, 5)}
        label={text(p.label) || undefined}
        categories={categories.slice(0, clamp(p.count, 6, 1, categories.length)).map((c) => ({ ...c, icon: p.icons ? c.icon : undefined }))}
      />
    ),
    extra: [
      { name: "count", kind: "number", default: "6", description: "How many categories (1–6)." },
      { name: "icons", kind: "boolean", default: true, description: "An icon per category." },
    ],
    skip: ["locale", "labels"],
    stageClassName: wide(48),
    code: (attrs) => `<${tag("ReviewCategoryBreakdown", nums(strip(attrs, "count", "icons"), "columns"), "categories={categories}")} />`,
  },

  "review-composer": {
    render: (p) => (
      <ReviewComposer
        key={JSON.stringify(p)}
        subject={p.subject ? { title: "Casa Lumen, Lisbon", subtitle: "12–16 Oct · 4 nights", image: photo("casa-lumen", 200, 200) } : undefined}
        categories={
          p.categories
            ? [
                { id: "cleanliness", label: "Cleanliness" },
                { id: "accuracy", label: "Accuracy", description: "Did it match the photos?" },
                { id: "location", label: "Location" },
                { id: "value", label: "Value" },
              ]
            : undefined
        }
        prompts={p.prompts ? ["What stood out?", "How was the host?", "Who would enjoy it?"] : undefined}
        titleField={p.titleField === "off" ? false : lit<"optional" | "required">(p.titleField)}
        maxPhotos={p.maxPhotos === undefined ? undefined : clamp(p.maxPhotos, 6, 0, 12)}
        recommend={p.recommend === true}
        anonymous={p.anonymous === true}
        guidelines={p.guidelines ? { href: "#guidelines" } : undefined}
        status={lit<"editing" | "saving-draft" | "draft-saved" | "submitting" | "submitted" | "error">(p.status)}
        onSaveDraft={() => wait(500)}
        onSubmit={() => wait(900)}
      />
    ),
    extra: [
      { name: "subject", kind: "boolean", default: true, description: "What is being reviewed, at the top." },
      { name: "categories", kind: "boolean", default: true, description: "A rating per category." },
      { name: "prompts", kind: "boolean", default: true, description: "Prompt chips that help people start writing." },
      { name: "titleField", kind: "select", options: ["optional", "required", "off"], default: "", description: "The title field: optional (default), required, or off (false)." },
      { name: "recommend", kind: "boolean", default: true, description: "Ask “Would you recommend it?”." },
      { name: "anonymous", kind: "boolean", default: true, description: "Offer to post without the name." },
      { name: "guidelines", kind: "boolean", default: true, description: "A link to the review guidelines." },
      { name: "status", kind: "select", options: ["editing", "saving-draft", "draft-saved", "submitting", "submitted", "error"], default: "", description: "Controlled status. Empty: the component tracks it." },
    ],
    skip: ["ratingLabels", "bodyPlaceholder"],
    stageClassName: wide(40),
    code: (attrs, v) =>
      `<${tag(
        "ReviewComposer",
        v.subject ? 'subject={{ title: "Casa Lumen, Lisbon", subtitle: "12–16 Oct · 4 nights" }}' : "",
        v.categories ? 'categories={[{ id: "cleanliness", label: "Cleanliness" }, …]}' : "",
        v.prompts ? 'prompts={["What stood out?", …]}' : "",
        v.titleField ? (v.titleField === "off" ? "titleField={false}" : `titleField="${String(v.titleField)}"`) : "",
        strip(attrs, "subject", "categories", "prompts", "titleField", "recommend", "anonymous", "guidelines"),
        v.recommend ? "" : "recommend={false}",
        v.anonymous ? "" : "anonymous={false}",
        v.guidelines ? 'guidelines={{ href: "/review-guidelines" }}' : "",
        "onSubmit={save}",
      )} />`,
  },

  "review-filters": {
    render: (p) => <FiltersStage {...p} />,
    extra: [
      { name: "topics", kind: "boolean", default: true, description: "Topic chips with counts." },
      { name: "languages", kind: "boolean", default: true, description: "A language filter." },
      { name: "search", kind: "boolean", default: true, description: "A search field." },
      { name: "photosFilter", kind: "boolean", default: true, description: "“With photos” filter." },
      { name: "verifiedFilter", kind: "boolean", default: true, description: "“Verified” filter." },
      { name: "verifiedLabel", kind: "text", default: "Verified stays", description: "Label of the verified filter." },
    ],
    override: { resultCount: { default: "128", description: "How many reviews match, announced to screen readers." } },
    skip: ["sortOptions", "filterReviews"],
    stageClassName: wide(56),
    code: (attrs, v) =>
      `<${tag(
        "ReviewFilters",
        "value={filters} onValueChange={setFilters}",
        "ratingCounts={{ 5: 98, 4: 21, 3: 6, 2: 2, 1: 1 }}",
        v.topics ? 'topics={[{ label: "Spotless", count: 42 }, …]}' : "",
        v.languages ? 'languages={[{ value: "en", label: "English" }, …]}' : "",
        strip(attrs, "topics", "languages", "search", "photosFilter", "verifiedFilter"),
        v.search ? "" : "search={false}",
        v.photosFilter ? "" : "photosFilter={false}",
        v.verifiedFilter ? "" : "verifiedFilter={false}",
      )} />`,
  },

  "review-highlights": {
    render: (p) => <HighlightsStage {...p} />,
    extra: [
      { name: "title", kind: "text", default: "What guests mention", description: "Heading. Empty uses the default." },
      { name: "summary", kind: "boolean", default: true, description: "A written summary above the topics." },
      { name: "basedOn", kind: "number", default: "128", description: "How many reviews the summary reads. Empty leaves it out." },
      { name: "icons", kind: "boolean", default: true, description: "Icons on the first topics." },
    ],
    override: { noun: { default: "guests" } },
    skip: ["selected"],
    stageClassName: wide(48),
    code: (attrs, v) =>
      `<${tag(
        "ReviewHighlights",
        strip(attrs, "summary", "icons"),
        v.summary ? "summary={<p>Guests say the flat is spotless and bright…</p>}" : "",
        'topics={[{ label: "Spotless", count: 42, sentiment: "positive" }, …]}',
        "selected={selected} onSelectedChange={setSelected}",
      )} />`,
  },

  "review-inbox": {
    render: (p) => (
      <ReviewInbox
        key={String(p.defaultFilter)}
        items={[
          { review: { ...stayReviews[2]!, reply: undefined }, target: "Casa Lumen" },
          { review: { ...stayReviews[3]!, reply: undefined }, target: "Rua das Flores loft" },
          { review: { ...stayReviews[1]!, reply: undefined }, target: "Casa Lumen" },
          { review: stayReviews[0]!, target: "Casa Lumen" },
        ]}
        replyAs={text(p.replyAs) || "Marta"}
        replyRole={text(p.replyRole) || undefined}
        title={text(p.title) || undefined}
        defaultFilter={lit<"unanswered" | "low" | "all">(p.defaultFilter)}
        templates={
          p.templates
            ? [
                { label: "Thanks", text: "Thank you for staying with us." },
                { label: "Noise", text: "Thanks for telling us about the noise. Double glazing goes in next month." },
              ]
            : undefined
        }
        now={NOW}
        onReply={() => wait(600)}
      />
    ),
    extra: [
      { name: "title", kind: "text", default: "", description: "Heading. Empty uses the default." },
      { name: "defaultFilter", kind: "select", options: ["unanswered", "low", "all"], default: "", description: "Which reviews show first." },
      { name: "templates", kind: "boolean", default: true, description: "Reply templates." },
    ],
    override: { replyAs: { default: "Marta" }, replyRole: { default: "Host" } },
    skip: ["filter", "onReply"],
    stageClassName: wide(56),
    code: (attrs, v) => `<${tag("ReviewInbox", "items={items}", strip(attrs, "templates"), v.templates ? "templates={templates}" : "", "onReply={(id, text) => api.reply(id, text)}")} />`,
  },

  "review-list": {
    render: (p) => (
      <ReviewList columns={numLit<1 | 2>(p.columns)}>
        {stayReviews.slice(0, clamp(p.count, 3, 1, stayReviews.length)).map((r) => (
          <Review key={r.id}>
            <ReviewProfile name={r.author.name} src={r.author.avatar} subtitle={r.author.subtitle} />
            <ReviewMeta>
              <ReviewRating value={r.rating} />
              <span aria-hidden="true">·</span>
              <ReviewDate date={r.date} format="month" />
              {r.verified ? (
                <>
                  <span aria-hidden="true">·</span>
                  <ReviewVerified icon={<BadgeCheck className="text-success" {...lucide} />}>{String(r.verified)}</ReviewVerified>
                </>
              ) : null}
            </ReviewMeta>
            {r.context ? <ReviewContext icon={<CalendarDays {...lucide} />}>{r.context}</ReviewContext> : null}
            {r.title ? <ReviewTitle>{r.title}</ReviewTitle> : null}
            <ReviewBody clamp={p.clamp === undefined ? undefined : num(p.clamp, 4)}>
              {String(r.body)
                .split("\n\n")
                .map((para) => (
                  <p key={para}>{para}</p>
                ))}
            </ReviewBody>
            {p.photos && r.photos ? <ReviewPhotos photos={r.photos} /> : null}
            {p.replies && r.reply ? (
              <ReviewReply author={r.reply.author} role={r.reply.role} date={r.reply.date} reviewDate={r.date}>
                <p>{String(r.reply.body)}</p>
              </ReviewReply>
            ) : null}
            {p.actions ? (
              <ReviewActions>
                <ReviewHelpful yes={r.helpful?.yes ?? 0} no={r.helpful?.no ?? 0} />
                <ReviewReport />
              </ReviewActions>
            ) : null}
          </Review>
        ))}
      </ReviewList>
    ),
    extra: [
      { name: "count", kind: "number", default: "3", description: "How many reviews (1–4)." },
      { name: "clamp", kind: "number", default: "4", description: "ReviewBody clamp: lines before “Read more”. Empty shows it all." },
      { name: "photos", kind: "boolean", default: true, description: "ReviewPhotos, when a review has them." },
      { name: "replies", kind: "boolean", default: true, description: "ReviewReply, when a review has one." },
      { name: "actions", kind: "boolean", default: true, description: "ReviewActions: helpful votes and report." },
    ],
    skip: ["reviewChipClass", "labels"],
    stageClassName: wide(56),
    code: (attrs, v) =>
      `<${join("ReviewList", nums(strip(attrs, "count", "clamp", "photos", "replies", "actions"), "columns"))}>\n  <Review>\n    <ReviewProfile name="Ines Rocha" subtitle="Porto, Portugal" />\n    <ReviewMeta><ReviewRating value={5} /><ReviewDate date={date} format="month" /><ReviewVerified>Verified stay</ReviewVerified></ReviewMeta>\n    <ReviewContext>Stayed 4 nights · Family trip</ReviewContext>\n    <ReviewTitle>Bright, quiet and ten minutes from the river</ReviewTitle>\n    <ReviewBody${v.clamp ? ` clamp={${String(v.clamp)}}` : ""}><p>…</p></ReviewBody>${v.photos ? "\n    <ReviewPhotos photos={photos} />" : ""}${v.replies ? '\n    <ReviewReply author="Marta" role="Host" date={replyDate}><p>…</p></ReviewReply>' : ""}${v.actions ? "\n    <ReviewActions><ReviewHelpful yes={18} no={1} /><ReviewReport /></ReviewActions>" : ""}\n  </Review>\n</ReviewList>`,
  },

  "review-media": {
    render: (p) => {
      const seeds = ["balcony", "kitchen", "bedroom", "street", "view", "bathroom", "tram", "bakery", "beach"];
      return (
        <ReviewMedia
          layout={lit<"strip" | "grid">(p.layout)}
          title={text(p.title) || undefined}
          max={p.max === undefined ? undefined : clamp(p.max, 6, 1, 12)}
          total={p.total === undefined ? undefined : num(p.total, 24)}
          onShowAll={p.showAll ? () => undefined : undefined}
          photos={seeds.map((s, i) => ({ src: photo(`guest-${s}`, 1000, 800), alt: `Guest photo: ${s}`, credit: `From ${["Ines R.", "Jonas W.", "Amara O."][i % 3]}` }))}
        />
      );
    },
    extra: [
      { name: "title", kind: "text", default: "Photos from guests", description: "Heading. Empty uses the default." },
      { name: "max", kind: "number", default: "6", description: "How many tiles before “+N”." },
      { name: "total", kind: "number", default: "24", description: "How many photos exist in all. Empty: the photos passed." },
      { name: "showAll", kind: "boolean", default: true, description: "onShowAll: the last tile opens every photo." },
    ],
    stageClassName: wide(48),
    code: (attrs, v) => `<${tag("ReviewMedia", "photos={photos}", strip(attrs, "showAll"), v.showAll ? "onShowAll={openAll}" : "")} />`,
  },

  "review-moderation-queue": {
    render: (p) => {
      const items: ModerationItem[] = [
        {
          review: { ...stayReviews[2]!, status: "flagged", id: "m1" },
          target: "Casa Lumen · Listing #4417",
          reports: [{ reason: "Conflict of interest", count: 2 }],
          authorHistory: "6 reviews · none removed · member since 2021",
        },
        {
          review: { id: "m2", rating: 1, title: "Scam!!!", body: "Call me on 600 123 456 for a better flat at half the price.", author: { name: "best_deals_99" }, date: day(11, 18), status: "pending" },
          target: "Casa Lumen · Listing #4417",
          flags: ["Contains a phone number", "Possible spam"],
          authorHistory: "1 review · account created yesterday",
        },
        {
          review: { ...stayReviews[3]!, status: "pending", id: "m3" },
          target: "Rua das Flores loft · Listing #5120",
          authorHistory: "22 reviews · none removed",
        },
      ];
      return (
        <ReviewModerationQueue
          key={String(p.defaultFilter)}
          items={items}
          title={text(p.title) || undefined}
          defaultFilter={lit<"pending" | "flagged" | "all">(p.defaultFilter)}
          shortcuts={p.shortcuts === true}
          onDecision={() => wait(400)}
          onUndo={() => undefined}
        />
      );
    },
    extra: [
      { name: "title", kind: "text", default: "", description: "Heading. Empty uses the default." },
      { name: "defaultFilter", kind: "select", options: ["pending", "flagged", "all"], default: "all", description: "Which reviews show first." },
    ],
    skip: ["filter", "rejectReasons"],
    stageClassName: wide(64),
    code: (attrs) => `<${tag("ReviewModerationQueue", "items={queue}", attrs, "onDecision={(ids, decision, reason) => api.moderate(ids, decision, reason)} onUndo={api.undo}")} />`,
  },

  "review-reply": {
    render: (p) => <ReplyStage key={`${String(p.part)}-${String(p.mode)}`} {...p} />,
    extra: [
      { name: "part", kind: "select", options: ["reply", "composer"], default: "reply", description: "ReviewReply (a published reply) or ReviewReplyComposer (writing one)." },
      { name: "author", kind: "text", default: "Marta", description: "ReviewReply author." },
      { name: "role", kind: "text", default: "Host", description: "ReviewReply role. Empty leaves it out." },
      { name: "avatar", kind: "boolean", default: false, description: "ReviewReply avatar." },
      { name: "clamp", kind: "number", default: "4", description: "ReviewReply clamp: lines before “Read more”." },
      { name: "actions", kind: "boolean", default: false, description: "ReviewReply actions, such as Edit." },
      { name: "replyingAs", kind: "text", default: "Marta, host of Casa Lumen", description: "ReviewReplyComposer replyingAs." },
      { name: "templates", kind: "boolean", default: true, description: "ReviewReplyComposer templates." },
      { name: "guidance", kind: "boolean", default: false, description: "ReviewReplyComposer guidance above the field." },
      { name: "maxLength", kind: "number", default: "500", description: "ReviewReplyComposer maxLength." },
    ],
    override: { mode: { description: "ReviewReplyComposer mode: a new reply, or editing a published one." } },
    stageClassName: wide(40),
    code: (_attrs, v) =>
      v.part === "composer"
        ? `<${tag("ReviewReplyComposer", v.mode ? `mode="${String(v.mode)}"` : "", `replyingAs="${text(v.replyingAs)}"`, v.maxLength ? `maxLength={${String(v.maxLength)}}` : "", v.templates ? "templates={templates}" : "", v.guidance ? 'guidance="Replies are public…"' : "", "onSubmit={publish}")} />`
        : `<${tag("ReviewReply", `author="${text(v.author)}"`, v.role ? `role="${text(v.role)}"` : "", v.avatar ? 'avatar="/marta.jpg"' : "", "date={replyDate} reviewDate={reviewDate}", v.clamp ? `clamp={${String(v.clamp)}}` : "", v.actions ? 'actions={<Button variant="ghost" size="sm">Edit</Button>}' : "")}>\n  <p>Thanks for telling us about the noise on Friday, Amara…</p>\n</ReviewReply>`,
  },

  "review-request": {
    render: (p) => <RequestStage {...p} />,
    extra: [
      { name: "question", kind: "text", default: "How was your stay?", description: "The question. Empty: “How was it?”." },
      { name: "image", kind: "boolean", default: true, description: "item.image: a thumbnail of what is reviewed." },
      { name: "deadline", kind: "boolean", default: true, description: "A deadline: how many days are left to review." },
      { name: "doubleBlind", kind: "boolean", default: true, description: "Neither side sees the other's review until both are in." },
      { name: "note", kind: "boolean", default: false, description: "An extra note under the stars." },
      { name: "external", kind: "boolean", default: false, description: "A link to review elsewhere (Google)." },
      { name: "remind", kind: "boolean", default: true, description: "onRemindLater: a “Remind me later” action." },
      { name: "dismiss", kind: "boolean", default: true, description: "onDismiss: a close button." },
    ],
    skip: ["rating", "ratingLabels", "writeLabel"],
    stageClassName: wide(56),
    code: (attrs, v) =>
      `<${tag(
        "ReviewRequest",
        `item={{ title: "Casa Lumen, Lisbon", subtitle: "12–16 Oct"${v.image ? ", image: thumb" : ""} }}`,
        strip(attrs, "image", "deadline", "note", "external", "remind", "dismiss"),
        "rating={rating} onRate={setRating}",
        v.deadline ? "deadline={reviewBy}" : "",
        v.note ? 'note="Reviews go live once you both write one."' : "",
        v.external ? 'external={{ href: "https://g.page/r/…", label: "Review us on Google" }}' : "",
        v.remind ? "onRemindLater={later}" : "",
        v.dismiss ? "onDismiss={hide}" : "",
      )} />`,
  },

  "review-summary": {
    render: (p) => {
      const ten = p.scale === "10";
      return (
        <ReviewSummary
          layout={lit<"split" | "stacked" | "compact">(p.layout)}
          scale={ten ? 10 : undefined}
          average={num(p.average, ten ? 8.7 : 4.6)}
          count={num(p.count, ten ? 412 : 1284)}
          label={text(p.label) || undefined}
          distribution={ten ? undefined : { 5: 902, 4: 241, 3: 88, 2: 31, 1: 22 }}
          buckets={
            ten
              ? [
                  { value: 9, label: "Superb 9+", count: 240 },
                  { value: 7, label: "Good 7–9", count: 128 },
                  { value: 5, label: "Okay 5–7", count: 32 },
                  { value: 1, label: "Poor 1–5", count: 12 },
                ]
              : undefined
          }
        />
      );
    },
    extra: [
      { name: "average", kind: "number", default: "", description: "The average. Empty: 4.6 on 5, 8.7 on 10." },
      { name: "count", kind: "number", default: "", description: "How many reviews. Empty: a sample." },
      { name: "label", kind: "text", default: "Guest favourite", description: "A word on the score. Empty leaves it out." },
    ],
    skip: ["selected", "noun", "locale", "labels"],
    stageClassName: wide(48),
    code: (attrs, v) =>
      `<${tag(
        "ReviewSummary",
        nums(strip(attrs, "average", "count"), "scale"),
        v.average ? `average={${String(v.average)}}` : `average={${v.scale === "10" ? 8.7 : 4.6}}`,
        v.count ? `count={${String(v.count)}}` : `count={${v.scale === "10" ? 412 : 1284}}`,
        v.scale === "10" ? "buckets={buckets}" : "distribution={{ 5: 902, 4: 241, 3: 88, 2: 31, 1: 22 }}",
      )} />`,
  },

  "review-wall": {
    render: (p) => (
      <ReviewWall
        key={String(p.pageSize)}
        reviews={[...shopReviews, ...stayReviews.map((r) => ({ ...r, reply: undefined, photos: undefined }))]}
        title={text(p.title) || undefined}
        columns={numLit<2 | 3 | 4>(p.columns)}
        pageSize={p.pageSize === undefined ? undefined : clamp(p.pageSize, 6, 1, 20)}
        sourceFilter={p.sourceFilter === true}
        cardVariant={lit<"card" | "quote">(p.cardVariant)}
      />
    ),
    extra: [
      { name: "title", kind: "text", default: "Loved by riders in Gràcia", description: "Heading. Empty leaves it out." },
      { name: "cardVariant", kind: "select", options: ["card", "quote"], default: "", description: "How each review is drawn." },
    ],
    override: { pageSize: { default: "6" } },
    skip: ["hasMore", "loading", "clamp"],
    stageClassName: wide(64),
    code: (attrs) => `<${tag("ReviewWall", "reviews={reviews}", nums(attrs, "columns"))} />`,
  },

  "reviews-stats": {
    render: (p) => {
      const history = [
        { period: "May", average: 4.5, reviews: 18 },
        { period: "Jun", average: 4.6, reviews: 24 },
        { period: "Jul", average: 4.7, reviews: 31 },
        { period: "Aug", average: 4.6, reviews: 35 },
        { period: "Sep", average: 4.8, reviews: 27 },
        { period: "Oct", average: 4.8, reviews: 22 },
      ];
      return (
        <ReviewsStats
          title={text(p.title) || undefined}
          average={{ value: 4.8, previous: 4.6, trend: p.trends ? history.map((h) => h.average) : undefined }}
          count={{ value: 22, previous: 27, trend: p.trends ? history.map((h) => h.reviews) : undefined }}
          replyRate={p.replies ? { value: 0.92, previous: 0.85 } : undefined}
          medianReplyHours={p.replies ? { value: 6, previous: 9 } : undefined}
          periodLabel={text(p.periodLabel) || undefined}
          history={p.history ? history : undefined}
        />
      );
    },
    extra: [
      { name: "title", kind: "text", default: "Reviews, last 30 days", description: "Heading. Empty uses the default." },
      { name: "periodLabel", kind: "text", default: "vs September", description: "What the change compares with." },
      { name: "trends", kind: "boolean", default: true, description: "A sparkline in the first two figures." },
      { name: "replies", kind: "boolean", default: true, description: "replyRate and medianReplyHours." },
      { name: "history", kind: "boolean", default: true, description: "The chart of average and volume by month." },
    ],
    stageClassName: wide(56),
    code: (attrs, v) =>
      `<${tag(
        "ReviewsStats",
        strip(attrs, "trends", "replies", "history"),
        `average={{ value: 4.8, previous: 4.6${v.trends ? ", trend: averages" : ""} }}`,
        `count={{ value: 22, previous: 27${v.trends ? ", trend: counts" : ""} }}`,
        v.replies ? "replyRate={{ value: 0.92, previous: 0.85 }} medianReplyHours={{ value: 6, previous: 9 }}" : "",
        v.history ? "history={history}" : "",
      )} />`,
  },

  "verdict-box": {
    render: (p) => {
      const scale = numLit<5 | 10 | 100>(p.scale) ?? 10;
      const auto = { 5: 4.3, 10: 8.6, 100: 86 }[scale];
      const on = (n: number) => Math.round(((n * scale) / 10) * 10) / 10;
      return (
        <VerdictBox
          scale={scale}
          score={p.score === undefined ? auto : num(p.score, auto)}
          scoreLabel={text(p.scoreLabel) || undefined}
          product={text(p.product) || undefined}
          award={text(p.award) || undefined}
          verdict={text(p.verdict)}
          bestFor={p.bestFor ? ["Divers on a budget", "Small wrists", "A first automatic"] : undefined}
          scores={
            p.scores
              ? [
                  { label: "Legibility", value: on(9.2) },
                  { label: "Build", value: on(8.8) },
                  { label: "Comfort", value: on(7.6) },
                  { label: "Value", value: on(9) },
                ]
              : undefined
          }
          pros={p.prosCons ? ["Legible at 30 m", "Sapphire crystal"] : undefined}
          cons={p.prosCons ? ["Bracelet pulls hair"] : undefined}
          price={p.actions ? <span>€389</span> : undefined}
          actions={
            p.actions ? (
              <>
                <Button>€389 at Paper &amp; Pine</Button>
                <Button variant="outline">€399 at Tidewater</Button>
              </>
            ) : undefined
          }
          disclosure={p.disclosure ? "We bought this watch and wore it for six weeks. We may earn a commission when you buy through these links." : undefined}
        />
      );
    },
    extra: [
      { name: "score", kind: "number", default: "", description: "The score, on scale. Empty: 4.3, 8.6 or 86." },
      { name: "scoreLabel", kind: "text", default: "Excellent", description: "A word for the score. Empty leaves it out." },
      { name: "product", kind: "text", default: "Tidewater 40 dive watch", description: "What was reviewed." },
      { name: "verdict", kind: "text", default: "The best dive watch under €400: legible, tough, and honest about its size.", description: "The verdict, in a sentence." },
      { name: "award", kind: "text", default: "Editor's choice", description: "An award ribbon. Empty leaves it out." },
      { name: "bestFor", kind: "boolean", default: true, description: "Who it suits." },
      { name: "scores", kind: "boolean", default: true, description: "Scores by category." },
      { name: "prosCons", kind: "boolean", default: true, description: "pros and cons." },
      { name: "actions", kind: "boolean", default: true, description: "price and actions: where to buy." },
      { name: "disclosure", kind: "boolean", default: true, description: "How it was tested and how the site earns." },
    ],
    skip: ["labels"],
    stageClassName: wide(48),
    code: (attrs, v) =>
      `<${tag(
        "VerdictBox",
        nums(strip(attrs, "verdict", "bestFor", "scores", "prosCons", "actions", "disclosure"), "scale"),
        `verdict="${text(v.verdict)}"`,
        v.bestFor ? 'bestFor={["Divers on a budget", "Small wrists"]}' : "",
        v.scores ? 'scores={[{ label: "Legibility", value: 9.2 }, …]}' : "",
        v.prosCons ? 'pros={["Legible at 30 m"]} cons={["Bracelet pulls hair"]}' : "",
        v.actions ? "price={<span>€389</span>} actions={<Button>€389 at Paper & Pine</Button>}" : "",
        v.disclosure ? 'disclosure="We bought this watch and wore it for six weeks."' : "",
      )} />`,
  },
};
