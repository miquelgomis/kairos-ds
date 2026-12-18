"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";

export const heroVariants = cva(
  [
    "@container/hero relative isolate w-full overflow-hidden text-foreground",
    // A search box's suggestions drop below the hero: while they are open the hero stops clipping
    // downwards (still clips sideways) and rises over the next section.
    "has-[[data-slot=search-autocomplete-popup][data-state=open]]:z-20 has-[[data-slot=search-autocomplete-popup][data-state=open]]:overflow-x-clip has-[[data-slot=search-autocomplete-popup][data-state=open]]:overflow-y-visible",
  ],
  {
  variants: {
    /**
     * centered: one column, centred text.
     * split: copy beside media, stacking on narrow widths.
     * media: full-bleed image or video behind the copy, under a solid scrim for legibility.
     */
    variant: {
      centered: "",
      split: "",
      media: "flex min-h-[32rem] items-end",
    },
    size: {
      sm: "py-12 @3xl/hero:py-16",
      md: "py-16 @3xl/hero:py-24",
      lg: "py-20 @3xl/hero:py-32",
    },
    /**
     * plain: on the page colour.
     * highlight: a pink panel (the "take this" fill), with the primary button inverted to ink.
     * ink: a deep pine slab, the same in both themes.
     */
    tone: {
      plain: "",
      highlight: [
        "rounded-3xl bg-highlight text-highlight-foreground @3xl/hero:rounded-[2.5rem]",
        // pink on pink is a bug: inside the panel the primary action turns to ink
        "[&_[data-slot=button][data-variant=primary]]:bg-highlight-foreground [&_[data-slot=button][data-variant=primary]]:text-highlight",
        "[&_[data-slot=button][data-variant=primary]:hover]:bg-highlight-foreground/90",
        "[&_[data-slot=button][data-variant=outline]]:border-highlight-foreground [&_[data-slot=button][data-variant=outline]:hover]:bg-highlight-foreground/10 [&_[data-slot=button][data-variant=outline]:hover]:text-highlight-foreground",
        // a pink ring would vanish on the pink panel
        "[--ring:var(--highlight-foreground)]",
      ].join(" "),
      ink: "rounded-3xl bg-ink text-ink-foreground @3xl/hero:rounded-[2.5rem]",
    },
  },
  compoundVariants: [{ variant: "media", tone: ["highlight", "ink"], className: "rounded-3xl" }],
  defaultVariants: { variant: "centered", size: "md", tone: "plain" },
});

type HeroVariant = NonNullable<VariantProps<typeof heroVariants>["variant"]>;
type HeroTone = NonNullable<VariantProps<typeof heroVariants>["tone"]>;
const HeroContext = React.createContext<{ variant: HeroVariant; tone: HeroTone }>({ variant: "centered", tone: "plain" });

/** Quiet text inside the hero: muted on the page, a softer ink on the pink panel. */
const quiet: Record<HeroTone, string> = {
  plain: "text-muted-foreground",
  highlight: "text-highlight-foreground/80",
  ink: "text-muted-foreground",
};

export interface HeroProps extends React.ComponentProps<"section">, VariantProps<typeof heroVariants> {
  contained?: boolean;
}

/**
 * The opening statement of a page. Says what the product does in plain words,
 * with one primary action. No gradient words, no background grids, no glow:
 * the type and the media carry it.
 */
export function Hero({ variant, size, tone, contained = true, className, children, ...props }: HeroProps) {
  const v = variant ?? "centered";
  const t = tone ?? "plain";
  const context = React.useMemo(() => ({ variant: v, tone: t }), [v, t]);
  return (
    <HeroContext value={context}>
      <section
        data-slot="hero"
        data-variant={v}
        data-tone={t}
        // the ink slab always reads as the dark theme, so every token inside keeps its contrast
        data-theme={t === "ink" ? "dark" : undefined}
        className={cn(heroVariants({ variant, size, tone }), className)}
        {...props}
      >
        <div
          data-slot="hero-row"
          className={cn(
            "grid w-full gap-10 px-5 @3xl/hero:px-8",
            v !== "media" && "relative z-10",
            contained && "mx-auto max-w-7xl",
            v === "split" && "items-center @3xl/hero:grid-cols-2 @3xl/hero:gap-12",
          )}
        >
          {children}
        </div>
      </section>
    </HeroContext>
  );
}

/** Eyebrow, title, description and actions. */
export function HeroContent({ className, ...props }: React.ComponentProps<"div">) {
  const { variant } = React.use(HeroContext);
  return (
    <div
      data-slot="hero-content"
      className={cn(
        "grid content-center gap-6",
        variant === "centered" && "mx-auto max-w-3xl justify-items-center text-center",
        variant === "media" && "max-w-2xl",
        className,
      )}
      {...props}
    />
  );
}

export interface HeroEyebrowProps extends React.ComponentProps<"p"> {
  asChild?: boolean;
}

/**
 * A short tag above the title: a release, a category. A pill; make it a
 * link with asChild. Icons from any set sit at 16px.
 */
export function HeroEyebrow({ asChild = false, className, ...props }: HeroEyebrowProps) {
  const Comp = asChild ? Slot : "p";
  return (
    <Comp
      data-slot="hero-eyebrow"
      className={cn(
        "inline-flex min-h-8 w-fit max-w-full items-center gap-2 rounded-full border border-current/25 px-3.5 py-1 text-body-sm font-semibold text-pretty",
        "[&[href]]:focus-ring [&[href]]:pressable [&[href]]:transition-colors [&[href]]:motion-hover [&[href]:hover]:border-current",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

export interface HeroTitleProps extends React.ComponentProps<"h1"> {
  /**
   * grotesk: the product voice, bold display. serif: kept for compatibility;
   * Kairos has no serif, so it renders a lighter display weight for an editorial statement.
   */
  voice?: "grotesk" | "serif";
  /** Heading element. Default "h1"; use "h2" for a hero further down a page that has its h1. */
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
}

/**
 * The h1, in the display face. Wrap one or two words in <mark> to set them
 * on a pink block: the only emphasis a Kairos headline takes.
 */
export function HeroTitle({ voice = "grotesk", as: Heading = "h1", className, ...props }: HeroTitleProps) {
  const { variant } = React.use(HeroContext);
  return (
    <Heading
      data-slot="hero-title"
      data-voice={voice}
      className={cn(
        "font-display text-[2.6rem] leading-[0.95] font-bold tracking-[-0.045em] text-balance",
        variant === "split"
          ? "@3xl/hero:text-[3.4rem] @5xl/hero:text-display"
          : "@xl/hero:text-[3.4rem] @3xl/hero:text-display @6xl/hero:text-[5.25rem]",
        voice === "serif" && "font-semibold",
        "[&_mark]:rounded-xl [&_mark]:bg-highlight [&_mark]:px-[0.12em] [&_mark]:text-highlight-foreground [&_mark]:[box-decoration-break:clone]",
        // The block hugs the letters: an inline background covers the whole font box (ascent + descent,
        // ~1.25em in the display face), taller than this 0.95 leading, so it used to cover the line above.
        // Trimmed to cap height and baseline, with a little room for descenders. Without text-box support
        // the lines open up instead, only in titles that have a mark.
        "[&_mark]:[text-box:trim-both_cap_alphabetic] [&_mark]:pt-[0.1em] [&_mark]:pb-[0.16em]",
        "not-supports-[text-box:trim-both_cap_alphabetic]:has-[mark]:leading-[1.25]",
        className,
      )}
      {...props}
    />
  );
}

export function HeroDescription({ className, ...props }: React.ComponentProps<"p">) {
  const { tone } = React.use(HeroContext);
  return (
    <p
      data-slot="hero-description"
      className={cn("max-w-[56ch] text-pretty text-body-lg @3xl/hero:text-[1.25rem] @3xl/hero:leading-relaxed", quiet[tone], className)}
      {...props}
    />
  );
}

/** One primary action, at most one secondary. Stacks full-width on narrow widths. */
export function HeroActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="hero-actions"
      className={cn(
        "mt-2 flex w-full flex-col gap-3 @md/hero:w-auto @md/hero:flex-row @md/hero:flex-wrap @md/hero:items-center",
        className,
      )}
      {...props}
    />
  );
}

/** A line under the actions: "No card required. Cancel any time." */
export function HeroNote({ className, ...props }: React.ComponentProps<"p">) {
  const { tone } = React.use(HeroContext);
  return (
    <p
      data-slot="hero-note"
      className={cn(
        "inline-flex items-center gap-1.5 text-body-sm",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0",
        quiet[tone],
        className,
      )}
      {...props}
    />
  );
}

export interface HeroMediaProps extends React.ComponentProps<"div"> {
  /** Scrim strength over background media (media variant only). Default 70. */
  scrim?: 50 | 70 | 85;
}

const scrims = { 50: "bg-background/50", 70: "bg-background/70", 85: "bg-background/85" } as const;

/**
 * Image, video or product shot. In the media variant it fills the section
 * behind the copy; pass decorative images with alt="" and videos muted,
 * without autoplay unless the person has not asked for reduced motion.
 */
export function HeroMedia({ scrim = 70, className, children, ...props }: HeroMediaProps) {
  const { variant } = React.use(HeroContext);
  if (variant === "media") {
    return (
      <div data-slot="hero-media" className={cn("absolute inset-0 -z-10", className)} {...props}>
        <div className="size-full [&>img]:size-full [&>img]:object-cover [&>video]:size-full [&>video]:object-cover">{children}</div>
        <div aria-hidden="true" className={cn("absolute inset-0", scrims[scrim])} />
      </div>
    );
  }
  return (
    <div
      data-slot="hero-media"
      className={cn(
        "relative overflow-hidden rounded-3xl border border-border bg-card",
        "[&>img]:size-full [&>img]:object-cover [&>video]:size-full [&>video]:object-cover",
        variant === "centered" && "mx-auto w-full max-w-5xl",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
