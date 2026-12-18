"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, useCarousel, type CarouselProps } from "./carousel.tsx";
import { CarouselProgress } from "./carousel-dots.tsx";

export type CardsPerView = number | { base?: number; sm?: number; md?: number; lg?: number; xl?: number };
export type CardCarouselGap = "sm" | "md" | "lg";

interface CardCarouselContextValue {
  gap: CardCarouselGap;
  variableWidth: boolean;
}

const CardCarouselContext = React.createContext<CardCarouselContextValue>({ gap: "md", variableWidth: false });

export interface CardCarouselProps extends Omit<CarouselProps, "opts"> {
  /**
   * Cards visible at once, per breakpoint. Fractions are allowed (1.2 shows a
   * fifth of the next card). Default `{ base: 1, sm: 2, lg: 3, xl: 4 }`.
   */
  perView?: CardsPerView;
  /** Let the next card show at the edge, so the row reads as scrollable. true = 12% of the width, or any CSS length. Default true. */
  peek?: boolean | string;
  /** Where a card settles after a swipe. Default "start". */
  align?: "start" | "center";
  /** Wrap around after the last card. Default false. */
  loop?: boolean;
  /** Cards size to their content instead of dividing the row. Default false. */
  variableWidth?: boolean;
  /** Free momentum scrolling instead of settling on cards. Default false (true when variableWidth). */
  dragFree?: boolean;
  /** Space between cards. Default "md". */
  gap?: CardCarouselGap;
  /** Reading direction; follows `dir` on an ancestor when omitted. */
  direction?: "ltr" | "rtl";
  /** Extra Embla options. */
  opts?: CarouselProps["opts"];
}

const gaps = {
  sm: { content: "-ml-2 rtl:-mr-2 rtl:ml-0", item: "pl-2 rtl:pr-2 rtl:pl-0" },
  md: { content: "-ml-4 rtl:-mr-4 rtl:ml-0", item: "pl-4 rtl:pr-4 rtl:pl-0" },
  lg: { content: "-ml-6 rtl:-mr-6 rtl:ml-0", item: "pl-6 rtl:pr-6 rtl:pl-0" },
} as const;

/**
 * The reading direction Embla should use: the one you pass, or the computed
 * `direction` of the carousel once it mounts (so `dir="rtl"` on any ancestor works).
 */
export function useReadingDirection(direction?: "ltr" | "rtl") {
  const [detected, setDetected] = React.useState<"ltr" | "rtl">("ltr");
  const ref = React.useCallback((node: HTMLElement | null) => {
    if (node) setDetected(getComputedStyle(node).direction === "rtl" ? "rtl" : "ltr");
  }, []);
  return [direction ?? detected, ref] as const;
}

/** A usable count of cards: finite and above zero, else undefined (the smaller breakpoint's count applies). */
function cards(value: number | undefined): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
}

function perViewVars(perView: CardsPerView): React.CSSProperties {
  const value = typeof perView === "number" ? { base: perView } : perView;
  // 0, negative or NaN would divide the row by nothing: fall back instead
  const base = cards(value.base) ?? 1;
  const sm = cards(value.sm) ?? base;
  const md = cards(value.md) ?? sm;
  const lg = cards(value.lg) ?? md;
  const xl = cards(value.xl) ?? lg;
  return {
    "--cc-base": base,
    "--cc-sm": sm,
    "--cc-md": md,
    "--cc-lg": lg,
    "--cc-xl": xl,
  } as React.CSSProperties;
}

/**
 * A row of cards that pages sideways: one on phones, two on tablets, three or
 * four on desktops, with the next card peeking in so people know there is
 * more. Every card stays reachable with Tab (focus scrolls it into view),
 * buttons and arrow keys; cards are named "3 of 12".
 */
export function CardCarousel({
  perView = { base: 1, sm: 2, lg: 3, xl: 4 },
  peek = true,
  align = "start",
  loop = false,
  variableWidth = false,
  dragFree,
  gap = "md",
  direction,
  opts,
  className,
  style,
  ...props
}: CardCarouselProps) {
  const [dir, dirRef] = useReadingDirection(direction);
  const peekValue = peek === true ? "12%" : peek === false ? "0px" : peek;
  return (
    <CardCarouselContext value={{ gap, variableWidth }}>
      <Carousel
        data-slot="card-carousel"
        data-align={align}
        data-variable-width={variableWidth || undefined}
        opts={{
          align,
          loop,
          dragFree: dragFree ?? variableWidth,
          containScroll: loop ? false : "trimSnaps",
          slidesToScroll: variableWidth ? 1 : "auto",
          direction: dir,
          ...opts,
        }}
        className={cn(
          "min-w-0 [--cc-per:var(--cc-base)] sm:[--cc-per:var(--cc-sm)] md:[--cc-per:var(--cc-md)] lg:[--cc-per:var(--cc-lg)] xl:[--cc-per:var(--cc-xl)]",
          className,
        )}
        style={{ ...perViewVars(perView), "--cc-peek": peekValue, ...style } as React.CSSProperties}
        dir={direction}
        ref={dirRef}
        {...props}
      />
    </CardCarouselContext>
  );
}

/** The track. Put CardCarouselItem children in it. */
export function CardCarouselContent({ className, ...props }: React.ComponentProps<typeof CarouselContent>) {
  const { gap } = React.use(CardCarouselContext);
  return (
    <CarouselContent
      className={cn(gaps[gap].content, "touch-pan-y [backface-visibility:hidden]", className)}
      {...props}
    />
  );
}

export interface CardCarouselItemProps extends React.ComponentProps<"div"> {
  /** Zero-based position, used for the "3 of 12" name. */
  index: number;
}

/** One card's cell. Width comes from perView and peek, or from the content when variableWidth. */
export function CardCarouselItem({ index, className, ...props }: CardCarouselItemProps) {
  const { gap, variableWidth } = React.use(CardCarouselContext);
  const { api, labels, format } = useCarousel();
  const [state, setState] = React.useState<{ total: number; inView: boolean }>({ total: 0, inView: true });

  React.useEffect(() => {
    if (!api) return;
    const update = () => {
      const inView = api.slidesInView();
      setState({ total: api.slideNodes().length, inView: inView.length === 0 || inView.includes(index) });
    };
    update();
    api.on("slidesInView", update).on("reInit", update);
    return () => {
      api.off("slidesInView", update).off("reInit", update);
    };
  }, [api, index]);

  return (
    <CarouselItem
      index={index}
      aria-label={state.total ? labels.slidePosition(format(index + 1), format(state.total)) : undefined}
      data-slot="card-carousel-item"
      data-state={state.inView ? "in-view" : "out-of-view"}
      className={cn(
        gaps[gap].item,
        variableWidth ? "basis-auto" : "basis-[calc((100%-var(--cc-peek,0px))/var(--cc-per,1))]",
        className,
      )}
      {...props}
    />
  );
}

/** Title, optional link and the controls on one line above the row. */
export function CardCarouselHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-carousel-header" className={cn("mb-4 flex items-end justify-between gap-4", className)} {...props} />;
}

export interface CardCarouselTitleProps extends React.ComponentProps<"h2"> {
  /** Heading level. Default 2. */
  level?: 2 | 3 | 4;
}

export function CardCarouselTitle({ level = 2, className, ...props }: CardCarouselTitleProps) {
  const Heading = `h${level}` as "h2";
  return <Heading data-slot="card-carousel-title" className={cn("font-display text-heading-3 text-balance", className)} {...props} />;
}

/** Previous and next, compact, for the header. Hidden when everything already fits. */
export function CardCarouselNav({ className, ...props }: React.ComponentProps<"div">) {
  const { canScrollNext, canScrollPrev } = useCarousel();
  const fits = !canScrollNext && !canScrollPrev;
  return (
    <div
      data-slot="card-carousel-nav"
      data-state={fits ? "fits" : "scrollable"}
      className={cn("flex shrink-0 items-center gap-1.5 data-[state=fits]:invisible", className)}
      {...props}
    >
      <CarouselPrevious />
      <CarouselNext />
    </div>
  );
}

/** A hairline under the row that follows the scroll position. */
export function CardCarouselProgress({ className, ...props }: React.ComponentProps<typeof CarouselProgress>) {
  return <CarouselProgress className={cn("mt-5", className)} {...props} />;
}
