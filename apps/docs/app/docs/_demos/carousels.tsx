"use client";

import {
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
  CoverflowCarousel,
  CoverflowCarouselContent,
  CoverflowCarouselItem,
  HeroCarousel,
  HeroCarouselContent,
  HeroCarouselControls,
  HeroCarouselIndicators,
  HeroCarouselNext,
  HeroCarouselPlayPause,
  HeroCarouselPrevious,
  HeroCarouselMedia,
  HeroCarouselSlide,
  HeroCarouselViewport,
  LightboxCarousel,
  LightboxCarouselTrigger,
  LogoMarquee,
  LogoMarqueeLogo,
  Price,
  ProductCard,
  ProductCardBadge,
  ProductCardBadges,
  ProductCardBody,
  ProductCardEyebrow,
  ProductCardImage,
  ProductCardMedia,
  ProductCardPrice,
  ProductCardTitle,
  ProductCarousel,
  ProductCarouselItem,
  SegmentedControl,
  SegmentedControlItem,
  StoryViewer,
  StoryViewerContent,
  StoryViewerFooter,
  StoryViewerHeader,
  StoryViewerItem,
  StoryViewerPlayPause,
  StoryViewerProgress,
  VerticalCarousel,
  VerticalCarouselContent,
  VerticalCarouselItem,
  VerticalCarouselNav,
} from "@kairos-ds/ui";
import { ArrowLeftIcon, ArrowRightIcon, PauseIcon, PlayIcon } from "lucide-react";
import { useState, type ComponentType } from "react";

/* -------------------------------------------------------------------------- */
/* Pictures are drawn here as SVG data URIs: no network, no stock imagery.      */
/* -------------------------------------------------------------------------- */

const tone = {
  bone: "#ece6da",
  sand: "#dcd3c2",
  clay: "#c8b49a",
  slate: "#c9ccca",
  stone: "#8d8f8a",
  ink: "#26241f",
  brass: "#a9844b",
  moss: "#6f7660",
  dusk: "#3b3f4a",
  ember: "#c4502f",
} as const;

const uri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
const stroke = (ink: string, w = 2) => `stroke="${ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;

type Product = "watch" | "watch-back" | "watch-strap" | "watch-box" | "notebook" | "loupe" | "pencil" | "mug" | "lamp" | "rule" | "bag";

function product(kind: Product, bg: string = tone.bone, ink: string = tone.ink): string {
  // no stroke-width here: shapes set their own, the group supplies the default
  const s = `stroke="${ink}" stroke-linecap="round" stroke-linejoin="round"`;
  const shadow = `<ellipse cx="200" cy="420" rx="120" ry="14" fill="${ink}" opacity=".08"/>`;
  const art: Record<Product, string> = {
    watch: `${shadow}<rect x="170" y="70" width="60" height="70" rx="8" ${s}/><rect x="170" y="360" width="60" height="70" rx="8" ${s}/><circle cx="200" cy="250" r="112" fill="${bg}" ${s} stroke-width="3"/>${Array.from({ length: 12 }, (_, i) => `<line x1="200" y1="162" x2="200" y2="${i % 3 ? 172 : 180}" ${s} transform="rotate(${i * 30} 200 250)"/>`).join("")}<line x1="200" y1="250" x2="200" y2="185" ${s} stroke-width="4" transform="rotate(-40 200 250)"/><line x1="200" y1="250" x2="200" y2="168" ${s} stroke-width="2.5" transform="rotate(64 200 250)"/><circle cx="200" cy="250" r="5" fill="${ink}"/>`,
    "watch-back": `${shadow}<circle cx="200" cy="250" r="112" fill="${bg}" ${s} stroke-width="3"/>${Array.from({ length: 6 }, (_, i) => `<circle cx="${200 + 82 * Math.cos((i * Math.PI) / 3)}" cy="${250 + 82 * Math.sin((i * Math.PI) / 3)}" r="5" ${s}/>`).join("")}<circle cx="200" cy="250" r="54" ${s} opacity=".6"/><text x="200" y="256" text-anchor="middle" font-family="monospace" font-size="13" fill="${ink}" letter-spacing="2">MERIDIAN · 100M</text>`,
    "watch-strap": `${shadow}<path d="M120 90 h160 v320 h-160z" fill="${bg}" ${s} stroke-width="3"/>${Array.from({ length: 6 }, (_, i) => `<circle cx="200" cy="${150 + i * 40}" r="5" ${s}/>`).join("")}<rect x="150" y="96" width="100" height="22" rx="4" ${s} opacity=".6"/>`,
    "watch-box": `${shadow}<rect x="90" y="150" width="220" height="200" rx="6" fill="${bg}" ${s} stroke-width="3"/><path d="M90 200 h220" ${s}/><text x="200" y="290" text-anchor="middle" font-family="serif" font-size="22" fill="${ink}">Meridian</text>`,
    notebook: `${shadow}<rect x="105" y="80" width="190" height="300" rx="10" fill="${bg}" ${s} stroke-width="3"/><line x1="265" y1="80" x2="265" y2="380" ${s} stroke-width="6" opacity=".7"/><rect x="140" y="140" width="90" height="34" rx="3" ${s} opacity=".6"/>`,
    loupe: `${shadow}<circle cx="180" cy="220" r="92" fill="${bg}" ${s} stroke-width="3"/><circle cx="180" cy="220" r="74" ${s} opacity=".45"/><line x1="246" y1="286" x2="330" y2="370" ${s} stroke-width="16"/><line x1="246" y1="286" x2="330" y2="370" stroke="${bg}" stroke-width="10" stroke-linecap="round"/>`,
    pencil: `${shadow}<g transform="rotate(-28 200 250)"><rect x="80" y="232" width="220" height="36" rx="4" fill="${bg}" ${s} stroke-width="3"/><path d="M300 232 L346 250 L300 268 Z" ${s} stroke-width="3"/><rect x="80" y="232" width="26" height="36" ${s} opacity=".6"/></g>`,
    mug: `${shadow}<path d="M120 150 h140 v190 a30 30 0 0 1 -30 30 h-80 a30 30 0 0 1 -30 -30z" fill="${bg}" ${s} stroke-width="3"/><path d="M260 190 h20 a36 36 0 0 1 0 72 h-20" ${s} stroke-width="3"/><path d="M150 120 q10 -20 0 -40 M190 120 q10 -20 0 -40" ${s} opacity=".4"/>`,
    lamp: `${shadow}<path d="M140 120 h120 l30 90 h-180z" fill="${bg}" ${s} stroke-width="3"/><line x1="200" y1="210" x2="200" y2="390" ${s} stroke-width="4"/><ellipse cx="200" cy="396" rx="60" ry="12" ${s} stroke-width="3"/>`,
    rule: `${shadow}<g transform="rotate(-12 200 250)"><rect x="60" y="214" width="280" height="64" rx="4" fill="${bg}" ${s} stroke-width="3"/>${Array.from({ length: 27 }, (_, i) => `<line x1="${74 + i * 10}" y1="214" x2="${74 + i * 10}" y2="${214 + (i % 5 ? 12 : 22)}" ${s} stroke-width="1.5"/>`).join("")}</g>`,
    bag: `${shadow}<path d="M100 170 h200 l-14 220 h-172z" fill="${bg}" ${s} stroke-width="3"/><path d="M150 170 v-30 a50 50 0 0 1 100 0 v30" ${s} stroke-width="3"/><line x1="100" y1="220" x2="300" y2="220" ${s} opacity=".4"/>`,
  };
  return uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect width="400" height="500" fill="${bg}"/><g fill="none" stroke-width="2">${art[kind]}</g></svg>`);
}

/** A wide landscape: hills, a sun, a horizon. The palette makes the mood. */
function landscape(p: { sky: string; far: string; near: string; sun: string; ground: string }, w = 1600, h = 900): string {
  return uri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><rect width="${w}" height="${h}" fill="${p.sky}"/><circle cx="${w * 0.72}" cy="${h * 0.38}" r="${h * 0.12}" fill="${p.sun}"/><path d="M0 ${h * 0.62} C ${w * 0.2} ${h * 0.5}, ${w * 0.4} ${h * 0.58}, ${w * 0.55} ${h * 0.54} S ${w * 0.85} ${h * 0.5}, ${w} ${h * 0.56} V ${h} H 0Z" fill="${p.far}"/><path d="M0 ${h * 0.74} C ${w * 0.25} ${h * 0.66}, ${w * 0.5} ${h * 0.78}, ${w * 0.7} ${h * 0.7} S ${w * 0.9} ${h * 0.68}, ${w} ${h * 0.72} V ${h} H 0Z" fill="${p.near}"/><rect y="${h * 0.86}" width="${w}" height="${h * 0.14}" fill="${p.ground}"/></svg>`,
  );
}

/* -------------------------------------------------------------------------- */
/* Hero carousel: a store front                                                */
/* -------------------------------------------------------------------------- */

const heroSlides = [
  {
    eyebrow: "Winter 2026",
    title: "The winter edit",
    line: "Field watches, wool straps and a notebook that survives the rain.",
    cta: "Shop the edit",
    art: landscape({ sky: "#dfe2e1", far: "#b7bcbc", near: "#8f9596", sun: "#f3f1ec", ground: "#6e7476" }),
  },
  {
    eyebrow: "Repairs",
    title: "Serviced for life",
    line: "Send any Meridian watch back. We clean, regulate and return it in ten days.",
    cta: "Book a service",
    art: landscape({ sky: "#ece3d3", far: "#d2c1a4", near: "#b39c79", sun: "#f6efe2", ground: "#8a7556" }),
  },
  {
    eyebrow: "Field notes, vol. 4",
    title: "Made at the bench",
    line: "Six makers on tools that outlast trends. Read the stories, then meet them in store.",
    cta: "Read the issue",
    art: landscape({ sky: "#d9dccf", far: "#a9b09a", near: "#7f8a6e", sun: "#eef0e6", ground: "#5d664f" }),
  },
];

function HeroCarouselDemo() {
  const [transition, setTransition] = useState<"slide" | "fade">("fade");
  return (
    <div className="grid w-full gap-4">
      <SegmentedControl aria-label="Transition" value={transition} onValueChange={(v) => setTransition(v as "slide" | "fade")} className="justify-self-start">
        <SegmentedControlItem value="fade">Fade</SegmentedControlItem>
        <SegmentedControlItem value="slide">Slide</SegmentedControlItem>
      </SegmentedControl>
      <HeroCarousel key={transition} label="Featured at Meridian" transition={transition} delay={6000}>
        <HeroCarouselViewport>
          {heroSlides.map((slide) => (
            <HeroCarouselSlide key={slide.title}>
              <HeroCarouselMedia>
                <img src={slide.art} alt="" />
              </HeroCarouselMedia>
              <HeroCarouselContent>
                <p className="text-body-sm text-muted-foreground">{slide.eyebrow}</p>
                <h2 className="font-display text-heading-1 text-balance">{slide.title}</h2>
                <p className="max-w-sm text-body text-muted-foreground">{slide.line}</p>
                <div>
                  <Button asChild>
                    <a href="#hero">
                      {slide.cta}
                      <ArrowRightIcon aria-hidden="true" strokeWidth={1.75} className="rtl:rotate-180" />
                    </a>
                  </Button>
                </div>
              </HeroCarouselContent>
            </HeroCarouselSlide>
          ))}
        </HeroCarouselViewport>
        {/* custom controls: any icon source works in the buttons */}
        <HeroCarouselControls>
          <HeroCarouselIndicators />
          <div className="flex shrink-0 items-center gap-1.5">
            <HeroCarouselPrevious>
              <ArrowLeftIcon aria-hidden="true" strokeWidth={1.75} className="rtl:rotate-180" />
            </HeroCarouselPrevious>
            <HeroCarouselPlayPause
              pauseIcon={<PauseIcon aria-hidden="true" strokeWidth={1.75} />}
              playIcon={<PlayIcon aria-hidden="true" strokeWidth={1.75} />}
            />
            <HeroCarouselNext>
              <ArrowRightIcon aria-hidden="true" strokeWidth={1.75} className="rtl:rotate-180" />
            </HeroCarouselNext>
          </div>
        </HeroCarouselControls>
      </HeroCarousel>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Commerce: thumbnails and "You may also like"                                */
/* -------------------------------------------------------------------------- */

const watchViews = [
  { src: product("watch"), alt: "Field watch, front, cream dial" },
  { src: product("watch-back", tone.sand), alt: "Field watch, case back with engraving" },
  { src: product("watch-strap", tone.clay), alt: "Wool strap, eighteen millimetres" },
  { src: product("watch-box", tone.slate), alt: "The box it ships in" },
  { src: product("watch", tone.ink, tone.bone), alt: "Field watch, ink dial" },
];

function CarouselThumbnailsDemo() {
  const [side, setSide] = useState<"bottom" | "left">("bottom");
  const main = (
    <CarouselContent>
      {watchViews.map((view, i) => (
        <CarouselItem key={view.alt} index={i}>
          <img src={view.src} alt={view.alt} loading={i === 0 ? "eager" : "lazy"} className="aspect-[4/5] w-full rounded-2xl bg-foreground/10 object-cover" draggable={false} />
        </CarouselItem>
      ))}
    </CarouselContent>
  );
  const strip = (
    <CarouselThumbnails orientation={side === "left" ? "vertical" : "horizontal"} label="Choose view" className={side === "left" ? "order-first h-[26rem] w-20" : undefined}>
      {watchViews.map((view, i) => (
        <CarouselThumbnail key={view.alt} index={i} src={view.src} alt={view.alt} />
      ))}
    </CarouselThumbnails>
  );
  return (
    <div className="grid w-full max-w-md gap-4">
      <SegmentedControl aria-label="Thumbnails" value={side} onValueChange={(v) => setSide(v as "bottom" | "left")} className="justify-self-start">
        <SegmentedControlItem value="bottom">Below</SegmentedControlItem>
        <SegmentedControlItem value="left">Beside</SegmentedControlItem>
      </SegmentedControl>
      <Carousel key={side} label="Meridian Field Watch 38, images" className={side === "left" ? "flex min-w-0 gap-3" : "min-w-0"}>
        {side === "left" ? (
          <>
            {strip}
            <div className="min-w-0 flex-1">{main}</div>
          </>
        ) : (
          <>
            {main}
            {strip}
          </>
        )}
      </Carousel>
    </div>
  );
}

const shelf = [
  { id: "watch", name: "Meridian Field Watch 38", eyebrow: "Timekeeping", price: 420, art: product("watch"), alt: "Field watch with a cream dial", badge: { kind: "new" as const, text: "New" } },
  { id: "notebook", name: "Ledger Notebook, Dot Grid", eyebrow: "Paper", price: 19.2, compareAt: 24, art: product("notebook", tone.sand), alt: "Closed notebook with an elastic band", badge: { kind: "sale" as const, text: "−20%" } },
  { id: "loupe", name: "Brass Loupe 10×", eyebrow: "Optics", price: 64, art: product("loupe", tone.slate), alt: "Round brass loupe with a short handle" },
  { id: "mug", name: "Stoneware Mug, 300 ml", eyebrow: "Kitchen", price: 28, art: product("mug", tone.clay), alt: "Stoneware mug with a wide handle" },
  { id: "pencil", name: "Drafting Pencil, HB", eyebrow: "Writing", price: 6.5, art: product("pencil", tone.bone), alt: "Hexagonal drafting pencil" },
  { id: "lamp", name: "Bench Lamp", eyebrow: "Workshop", price: 145, art: product("lamp", tone.sand), alt: "Bench lamp with a conical shade", badge: { kind: "low-stock" as const, text: "2 left" } },
  { id: "rule", name: "Steel Rule, 30 cm", eyebrow: "Measuring", price: 18, art: product("rule", tone.slate), alt: "Steel ruler with engraved ticks" },
  { id: "bag", name: "Waxed Canvas Tote", eyebrow: "Carry", price: 96, art: product("bag", tone.clay), alt: "Canvas tote bag with leather handles" },
];

function ProductCarouselDemo() {
  return (
    <ProductCarousel
      title="You may also like"
      action={
        <a href="#shop" className="text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground">
          Shop all
        </a>
      }
    >
      {shelf.map((p, i) => (
        <ProductCarouselItem key={p.id} index={i}>
          <ProductCard>
            <ProductCardMedia>
              <ProductCardImage src={p.art} alt={p.alt} />
              {p.badge ? (
                <ProductCardBadges>
                  <ProductCardBadge kind={p.badge.kind}>{p.badge.text}</ProductCardBadge>
                </ProductCardBadges>
              ) : null}
            </ProductCardMedia>
            <ProductCardBody>
              <ProductCardEyebrow>{p.eyebrow}</ProductCardEyebrow>
              <ProductCardTitle href={`#${p.id}`}>{p.name}</ProductCardTitle>
              <ProductCardPrice>
                <Price amount={p.price} compareAt={p.compareAt} size="sm" />
              </ProductCardPrice>
            </ProductCardBody>
          </ProductCard>
        </ProductCarouselItem>
      ))}
    </ProductCarousel>
  );
}

/* -------------------------------------------------------------------------- */
/* Card carousel: case studies, loop and variable width                        */
/* -------------------------------------------------------------------------- */

const studies = [
  { client: "Halden Ferries", metric: "−38%", unit: "refund handling time", line: "An agent drafts refunds; a person approves every one over €200." },
  { client: "Okapi Clinics", metric: "4 min", unit: "median booking", line: "Patients rebook from a text thread instead of a phone queue." },
  { client: "Parcel & Pine", metric: "+12%", unit: "repeat orders", line: "Restock reminders timed to how fast each customer uses up coffee." },
  { client: "Northwind Rail", metric: "0", unit: "unreviewed deploys", line: "Every agent change ships behind a plan review and a checkpoint." },
  { client: "Lumen Atelier", metric: "3×", unit: "faster lookbooks", line: "Product copy drafted in five languages, edited by the merchandisers." },
  { client: "Fjord Insurance", metric: "−21%", unit: "claim back-and-forth", line: "The assistant asks for the missing photo before a person opens the file." },
];

const topics = ["Approvals", "Tool calls", "Checkout", "Refunds", "Onboarding", "Search", "Agents in production", "Accessibility", "RTL", "Pricing pages", "Receipts"];

function CardCarouselDemo() {
  const [mode, setMode] = useState<"pages" | "loop" | "variable">("pages");
  return (
    <div className="grid w-full gap-5">
      <SegmentedControl aria-label="Mode" value={mode} onValueChange={(v) => setMode(v as typeof mode)} className="justify-self-start">
        <SegmentedControlItem value="pages">Pages</SegmentedControlItem>
        <SegmentedControlItem value="loop">Infinite loop</SegmentedControlItem>
        <SegmentedControlItem value="variable">Variable width</SegmentedControlItem>
      </SegmentedControl>
      {mode === "variable" ? (
        <CardCarousel key="variable" label="Browse by topic" variableWidth gap="sm">
          <CardCarouselHeader>
            <CardCarouselTitle level={3}>Browse by topic</CardCarouselTitle>
            <CardCarouselNav />
          </CardCarouselHeader>
          <CardCarouselContent>
            {topics.map((topic, i) => (
              <CardCarouselItem key={topic} index={i}>
                <a href={`#${topic}`} className="inline-flex h-9 items-center rounded-full border border-border px-4 text-body-sm whitespace-nowrap pressable focus-ring hover:bg-accent">
                  {topic}
                </a>
              </CardCarouselItem>
            ))}
          </CardCarouselContent>
        </CardCarousel>
      ) : (
        <CardCarousel key={mode} label="Customer results" loop={mode === "loop"} perView={{ base: 1, sm: 2, lg: 3 }}>
          <CardCarouselHeader>
            <CardCarouselTitle level={3}>What changed for them</CardCarouselTitle>
            <CardCarouselNav />
          </CardCarouselHeader>
          <CardCarouselContent>
            {studies.map((s, i) => (
              <CardCarouselItem key={s.client} index={i}>
                <article className="flex h-full flex-col gap-4 rounded-2xl border border-border bg-card p-5">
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
          {mode === "pages" ? <CardCarouselProgress /> : null}
        </CardCarousel>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Dots, autoplay                                                              */
/* -------------------------------------------------------------------------- */

const plans = [
  { name: "Solo", price: "€0", line: "One agent, one workspace, every approval logged." },
  { name: "Team", price: "€24", line: "Shared runs, review queues and a weekly digest." },
  { name: "Scale", price: "€89", line: "SSO, audit export and per-tool spending limits." },
  { name: "Enterprise", price: "Talk to us", line: "Private deployment and a named reviewer." },
];

function CarouselDotsDemo() {
  return (
    <div className="grid w-full max-w-sm gap-10">
      {(["dots", "numbers", "progress"] as const).map((variant) => (
        <Carousel key={variant} label={`Plans (${variant})`} className="min-w-0">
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
            <CarouselDots variant={variant} />
            <div className="flex gap-1.5">
              <CarouselPrevious />
              <CarouselNext />
            </div>
          </div>
        </Carousel>
      ))}
    </div>
  );
}

const notices = [
  { tag: "Shipping", text: "Orders before 14:00 leave the same day, Monday to Friday." },
  { tag: "Returns", text: "Thirty days, free, from any post office. Keep the box." },
  { tag: "Repairs", text: "Every watch is serviced for life. Ten days, door to door." },
];

function CarouselAutoplayDemo() {
  return (
    <Carousel label="Store notices" opts={{ loop: true }} className="w-full max-w-md">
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
        <CarouselAutoplay delay={5000} />
        <CarouselControls className="ms-auto mt-0" />
      </div>
    </Carousel>
  );
}

/* -------------------------------------------------------------------------- */
/* Logo marquee: invented customers                                            */
/* -------------------------------------------------------------------------- */

const marks: { name: string; glyph: string }[] = [
  { name: "Northwind Rail", glyph: "M2 12 L8 4 L14 12" },
  { name: "Halden Ferries", glyph: "M2 10 Q5 6 8 10 T14 10" },
  { name: "Okapi Clinics", glyph: "M8 2 V14 M2 8 H14" },
  { name: "Parcel & Pine", glyph: "M3 4 H13 V12 H3 Z M3 7 H13" },
  { name: "Lumen Atelier", glyph: "M8 2 A6 6 0 1 0 8 14" },
  { name: "Fjord Insurance", glyph: "M2 4 L6 12 L10 4 L14 12" },
  { name: "Marlow Books", glyph: "M3 3 V13 L8 10 L13 13 V3" },
];

const quotes = [
  { quote: "The approval step is the first one our compliance team asked to keep.", who: "Head of Ops, Halden Ferries" },
  { quote: "We shipped the agent in a week because the review screens already existed.", who: "CTO, Parcel & Pine" },
  { quote: "Customers can see what the assistant did. Complaints went down, not up.", who: "Support lead, Fjord Insurance" },
  { quote: "It reads like a timetable. Nobody asks what the spinner is doing.", who: "Designer, Northwind Rail" },
];

function LogoMarqueeDemo() {
  return (
    <div className="grid w-full gap-10">
      <LogoMarquee label="Teams building on Kairos">
        {marks.map((m) => (
          <LogoMarqueeLogo key={m.name} className="gap-2 text-body font-medium tracking-tight">
            <svg viewBox="0 0 16 16" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={m.glyph} />
            </svg>
            <span>{m.name}</span>
          </LogoMarqueeLogo>
        ))}
      </LogoMarquee>
      <LogoMarquee label="What teams say" speed={28} direction="backward" gap="md">
        {quotes.map((q) => (
          <figure key={q.who} className="w-72 rounded-2xl border border-border bg-card p-4">
            <blockquote className="text-body text-pretty">“{q.quote}”</blockquote>
            <figcaption className="mt-2 text-body-sm text-muted-foreground">{q.who}</figcaption>
          </figure>
        ))}
      </LogoMarquee>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Coverflow: a series of field guides                                          */
/* -------------------------------------------------------------------------- */

function cover(title: string, n: number, bg: string, ink: string, motif: string): string {
  return uri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 420"><rect width="300" height="420" fill="${bg}"/><rect x="18" y="18" width="264" height="384" fill="none" stroke="${ink}" stroke-width="1.5" opacity=".5"/><g transform="translate(150 180)" fill="none" ${stroke(ink, 2.5)}>${motif}</g><text x="150" y="330" text-anchor="middle" font-family="Georgia, serif" font-size="24" fill="${ink}">${title}</text><text x="150" y="362" text-anchor="middle" font-family="monospace" font-size="11" letter-spacing="3" fill="${ink}" opacity=".7">FIELD GUIDE Nº ${String(n).padStart(2, "0")}</text></svg>`,
  );
}

const guides = [
  { title: "Tides", src: cover("Tides", 1, "#d9dccf", "#2f3a33", `<path d="M-80 0 q20 -20 40 0 t40 0 t40 0 t40 0"/><path d="M-80 24 q20 -20 40 0 t40 0 t40 0 t40 0" opacity=".6"/>`) },
  { title: "Lichens", src: cover("Lichens", 2, "#e7dcc7", "#4a3b25", `<circle r="40"/><circle r="22" cx="40" cy="30"/><circle r="14" cx="-44" cy="34"/>`) },
  { title: "Night sky", src: cover("Night sky", 3, "#2d3140", "#e9e4d8", `<circle r="3" cx="-50" cy="-30" fill="#e9e4d8"/><circle r="2" cx="10" cy="-50" fill="#e9e4d8"/><circle r="4" cx="40" cy="10" fill="#e9e4d8"/><path d="M-50 -30 L10 -50 L40 10" opacity=".6"/>`) },
  { title: "Moss", src: cover("Moss", 4, "#cfd6c0", "#38432c", `<path d="M-60 40 q10 -60 20 0 q10 -70 20 0 q10 -80 20 0 q10 -60 20 0 q10 -50 20 0"/>`) },
  { title: "Weather", src: cover("Weather", 5, "#dfe2e1", "#2c3338", `<path d="M-50 10 a26 26 0 0 1 30 -36 a32 32 0 0 1 60 10 a22 22 0 0 1 0 44 h-90 a20 20 0 0 1 0 -18z"/>`) },
  { title: "Stones", src: cover("Stones", 6, "#e4ddd2", "#3d3a35", `<ellipse rx="50" ry="26"/><ellipse rx="30" ry="16" cy="-38"/><ellipse rx="16" ry="9" cy="-62"/>`) },
];

function CoverflowCarouselDemo() {
  const [depth, setDepth] = useState<"subtle" | "deep">("subtle");
  return (
    <div className="grid w-full gap-4">
      <SegmentedControl aria-label="Depth" value={depth} onValueChange={(v) => setDepth(v as typeof depth)} className="justify-self-start">
        <SegmentedControlItem value="subtle">Subtle</SegmentedControlItem>
        <SegmentedControlItem value="deep">Deep</SegmentedControlItem>
      </SegmentedControl>
      <CoverflowCarousel label="Field guide series" depth={depth} loop opts={{ startIndex: 2 }}>
        <CoverflowCarouselContent>
          {guides.map((g, i) => (
            <CoverflowCarouselItem key={g.title} index={i}>
              <a href={`#${g.title}`} className="block rounded-xl shadow-md focus-ring">
                <img src={g.src} alt={`${g.title}, field guide number ${i + 1}`} loading="lazy" draggable={false} className="aspect-[5/7] w-full rounded-xl" />
              </a>
            </CoverflowCarouselItem>
          ))}
        </CoverflowCarouselContent>
        <CarouselControls className="justify-center" />
      </CoverflowCarousel>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Story viewer: a customer's stories                                          */
/* -------------------------------------------------------------------------- */

const stories = [
  { art: landscape({ sky: "#e8dfd0", far: "#cdb89a", near: "#a88d68", sun: "#f5eee2", ground: "#7d6749" }, 900, 1600), kicker: "06:40", text: "Kiln's been on since five. First firing with the new glaze." },
  { art: landscape({ sky: "#dfe2e1", far: "#b9bfbf", near: "#959b9c", sun: "#f3f1ec", ground: "#6e7476" }, 900, 1600), kicker: "11:15", text: "Thirty mugs out. Two cracked. Twenty-eight going to the shop." },
  { art: landscape({ sky: "#d9dccf", far: "#aab19b", near: "#808b6f", sun: "#eef0e6", ground: "#5d664f" }, 900, 1600), kicker: "16:30", text: "Packed, labelled, at the post office before the van." },
];

function StoryViewerDemo() {
  const [round, setRound] = useState(0);
  const [done, setDone] = useState(false);
  return (
    <div className="grid justify-items-center gap-3">
      <StoryViewer key={round} label="Stories from Lena Ortiz, ceramicist" duration={5000} onComplete={() => setDone(true)} className="w-72">
        <StoryViewerProgress />
        <StoryViewerHeader>
          <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-card text-body-sm font-semibold">LO</span>
          <span className="text-body-sm font-medium">Lena Ortiz</span>
          <StoryViewerPlayPause />
        </StoryViewerHeader>
        <StoryViewerContent>
          {stories.map((s) => (
            <StoryViewerItem key={s.kicker}>
              <img src={s.art} alt="" className="absolute inset-0 -z-10 size-full object-cover" draggable={false} />
              {/* a top scrim keeps the segments and the author legible on light pictures */}
              <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-28 bg-linear-to-b from-background/85 to-transparent" />
              <div className="flex h-full flex-col justify-end gap-1 bg-linear-to-t from-background/85 via-background/20 to-transparent p-4 pb-16">
                <p className="text-overline text-muted-foreground">{s.kicker}</p>
                <p className="font-display text-heading-4 text-balance">{s.text}</p>
              </div>
            </StoryViewerItem>
          ))}
        </StoryViewerContent>
        <StoryViewerFooter>
          <Button asChild size="sm" variant="secondary" className="w-full">
            <a href="#shop">See Lena's mugs</a>
          </Button>
        </StoryViewerFooter>
      </StoryViewer>
      {done ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setDone(false);
            setRound((r) => r + 1);
          }}
        >
          Watch again
        </Button>
      ) : (
        <p className="text-body-sm text-muted-foreground">Tap the sides, hold to pause, or use ← → and Space.</p>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Compare slider: a photo edit                                                 */
/* -------------------------------------------------------------------------- */

const harbour = (p: { sky: string; sea: string; hill: string; boat: string; sun: string; haze: number }) =>
  uri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice"><rect width="1200" height="800" fill="${p.sky}"/><circle cx="860" cy="250" r="70" fill="${p.sun}"/><path d="M0 430 C200 330 380 400 560 360 S900 300 1200 380 V520 H0Z" fill="${p.hill}"/><rect y="500" width="1200" height="300" fill="${p.sea}"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${60 + i * 130} ${580 + (i % 3) * 50} h70" stroke="${p.sun}" stroke-width="3" opacity=".5"/>`).join("")}<path d="M420 560 h160 l-24 36 h-112z" fill="${p.boat}"/><path d="M500 560 V440 l60 110z" fill="${p.sun}" opacity=".9"/><rect width="1200" height="800" fill="#808080" opacity="${p.haze}"/></svg>`,
  );

const rawPhoto = harbour({ sky: "#b9bcbd", sea: "#8f9494", hill: "#7f8382", boat: "#4b4d4d", sun: "#d6d6d2", haze: 0.18 });
const gradedPhoto = harbour({ sky: "#e8c9a6", sea: "#3f5f6b", hill: "#5d5a45", boat: "#2a2521", sun: "#f6dcb4", haze: 0 });

function CompareSliderDemo() {
  const [value, setValue] = useState(50);
  return (
    <figure className="m-0 grid w-full max-w-2xl gap-2">
      <CompareSlider label="Colour grade, before and after" value={value} onValueChange={setValue} className="aspect-[3/2]">
        <CompareSliderLayer side="after">
          <img src={gradedPhoto} alt="" draggable={false} />
        </CompareSliderLayer>
        <CompareSliderLayer side="before">
          <img src={rawPhoto} alt="" draggable={false} />
        </CompareSliderLayer>
        <CompareSliderLabel side="before">Raw</CompareSliderLabel>
        <CompareSliderLabel side="after">Graded</CompareSliderLabel>
      </CompareSlider>
      <figcaption className="flex items-baseline justify-between gap-4 text-body-sm text-muted-foreground">
        <span>Harbour at dusk: flat raw file against the warm grade.</span>
        <span className="text-caption font-semibold tabular-nums">{Math.round(value)}% raw</span>
      </figcaption>
    </figure>
  );
}

/* -------------------------------------------------------------------------- */
/* Vertical carousel: a walkthrough                                             */
/* -------------------------------------------------------------------------- */

const walkthrough = [
  { step: "01", title: "Connect the store", line: "Read-only access to orders and stock. Nothing is written until you approve a plan.", glyph: "M4 12 h6 M14 12 h6 M10 9 v6 M14 9 v6" },
  { step: "02", title: "Review the plan", line: "The agent lists each change with its cost and what it cannot undo.", glyph: "M5 6 h14 M5 12 h10 M5 18 h7" },
  { step: "03", title: "Approve the moment", line: "One decision, recorded with who, when and why.", glyph: "M5 12 l4 4 l10 -10" },
  { step: "04", title: "Watch it run", line: "Steps tick off on a rail. Stop it at any point; checkpoints make it reversible.", glyph: "M12 4 v8 l5 3" },
];

function VerticalCarouselDemo() {
  return (
    <VerticalCarousel label="How it works" className="w-full max-w-lg">
      <VerticalCarouselContent height="h-72">
        {walkthrough.map((w, i) => (
          <VerticalCarouselItem key={w.step} index={i}>
            <div className="grid h-full items-center gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-[auto_1fr] sm:gap-6 sm:p-6">
              <svg viewBox="0 0 24 24" className="size-16 text-muted-foreground max-sm:hidden" fill="none" stroke="currentColor" strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="11" opacity=".4" />
                <path d={w.glyph} />
              </svg>
              <div className="grid gap-2">
                <p className="text-overline text-muted-foreground">Step {w.step}</p>
                <h3 className="font-display text-heading-4">{w.title}</h3>
                <p className="text-body-sm text-muted-foreground text-pretty">{w.line}</p>
              </div>
            </div>
          </VerticalCarouselItem>
        ))}
      </VerticalCarouselContent>
      <VerticalCarouselNav />
    </VerticalCarousel>
  );
}

/* -------------------------------------------------------------------------- */
/* Lightbox: a flat listing                                                     */
/* -------------------------------------------------------------------------- */

function room(kind: "kitchen" | "living" | "bedroom" | "balcony" | "bath" | "hall", bg: string): string {
  const s = stroke(tone.ink, 3);
  const scenes = {
    kitchen: `<rect x="120" y="420" width="960" height="260" ${s}/><path d="M120 500 h960 M360 420 v260 M600 420 v260 M840 420 v260" ${s} opacity=".6"/><rect x="760" y="120" width="260" height="200" ${s}/><path d="M890 120 v200 M760 220 h260" ${s} opacity=".6"/><circle cx="300" cy="380" r="26" ${s}/><path d="M270 380 h60" ${s}/>`,
    living: `<rect x="160" y="440" width="560" height="160" rx="20" ${s}/><rect x="160" y="380" width="560" height="80" rx="20" ${s}/><rect x="820" y="140" width="240" height="320" ${s}/><path d="M820 300 h240 M940 140 v320" ${s} opacity=".6"/><path d="M200 720 h800" ${s} opacity=".4"/><circle cx="900" cy="560" r="50" ${s}/>`,
    bedroom: `<rect x="240" y="420" width="720" height="220" rx="12" ${s}/><rect x="280" y="360" width="260" height="90" rx="20" ${s}/><rect x="660" y="360" width="260" height="90" rx="20" ${s}/><path d="M600 160 v120 M560 280 h80" ${s}/><path d="M540 160 h120" ${s} opacity=".5"/>`,
    balcony: `<path d="M120 460 h960" ${s}/>${Array.from({ length: 16 }, (_, i) => `<path d="M${150 + i * 60} 460 v220" ${s} opacity=".6"/>`).join("")}<circle cx="880" cy="200" r="70" ${s}/><path d="M120 680 h960" ${s}/><path d="M300 460 q30 -120 60 0 q30 -160 60 0" ${s}/>`,
    bath: `<path d="M200 420 h800 v120 a80 80 0 0 1 -80 80 h-640 a80 80 0 0 1 -80 -80z" ${s}/><path d="M900 420 v-220 h60" ${s}/><circle cx="960" cy="230" r="16" ${s}/><rect x="300" y="140" width="220" height="180" rx="90" ${s} opacity=".6"/>`,
    hall: `<rect x="460" y="140" width="280" height="540" ${s}/><circle cx="700" cy="420" r="10" fill="${tone.ink}"/><path d="M200 680 h800" ${s} opacity=".4"/><rect x="220" y="260" width="120" height="160" ${s} opacity=".6"/><path d="M880 300 v300 M840 300 h80" ${s}/>`,
  } as const;
  return uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800"><rect width="1200" height="800" fill="${bg}"/><g fill="none">${scenes[kind]}</g></svg>`);
}

const flat = [
  { src: room("living", tone.bone), alt: "Living room with a deep sofa and a tall window", caption: "Living room, 24 m². Oak floor, restored in 2025.", width: 1200, height: 800 },
  { src: room("kitchen", tone.sand), alt: "Kitchen with a long counter and a window over the sink", caption: "Kitchen, gas hob and a dishwasher. North light all morning.", width: 1200, height: 800 },
  { src: room("bedroom", tone.slate), alt: "Bedroom with a double bed and a pendant light", caption: "Bedroom, fits a 160 cm bed and a wardrobe.", width: 1200, height: 800 },
  { src: room("bath", tone.bone), alt: "Bathroom with a bathtub and a round mirror", caption: "Bathroom with a full-length tub.", width: 1200, height: 800 },
  { src: room("balcony", tone.clay), alt: "Balcony with railings and plants, sun in the evening", caption: "Balcony, west-facing. Sun after 17:00 from April.", width: 1200, height: 800 },
  { src: room("hall", tone.sand), alt: "Entrance hall with a coat rack and a mirror", caption: "Hall with built-in storage.", width: 1200, height: 800 },
];

function LightboxCarouselDemo() {
  return (
    <LightboxCarousel images={flat} label="Photos of the flat on Carrer de Verdi">
      <div className="grid w-full max-w-xl grid-cols-3 gap-2">
        {flat.map((photo, i) => (
          <LightboxCarouselTrigger key={photo.alt} index={i} aria-label={`Open photo ${i + 1}: ${photo.alt}`} className={i === 0 ? "col-span-2 row-span-2" : "aspect-square"}>
            <img src={photo.src} alt="" loading="lazy" />
          </LightboxCarouselTrigger>
        ))}
      </div>
    </LightboxCarousel>
  );
}

/* -------------------------------------------------------------------------- */

/** slug → demo for the carousels area. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  "carousel-autoplay": { Demo: CarouselAutoplayDemo },
  "carousel-dots": { Demo: CarouselDotsDemo },
  "carousel-thumbnails": { Demo: CarouselThumbnailsDemo },
  "hero-carousel": { Demo: HeroCarouselDemo },
  "card-carousel": { Demo: CardCarouselDemo },
  "product-carousel": { Demo: ProductCarouselDemo },
  "logo-marquee": { Demo: LogoMarqueeDemo },
  "coverflow-carousel": { Demo: CoverflowCarouselDemo },
  "story-viewer": { Demo: StoryViewerDemo },
  "compare-slider": { Demo: CompareSliderDemo },
  "vertical-carousel": { Demo: VerticalCarouselDemo },
  "lightbox-carousel": { Demo: LightboxCarouselDemo },
};
