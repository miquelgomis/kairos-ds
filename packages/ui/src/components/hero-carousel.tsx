"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { ChevronLeftIcon, ChevronRightIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { AutoplayToggle, useAutoplay, type AutoplayState, type AutoplayToggleLabels } from "./carousel-autoplay.tsx";
import { useLocale } from "./locale-provider.tsx";

/** Icon hosts size any icon source: svg, a [data-icon] span (icon fonts) or an <img>. */
const ICON_HOST = "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_[data-icon]]:text-[1rem] [&_[data-icon]]:leading-none [&_img]:size-4";

type Transition = "slide" | "fade";

export interface HeroCarouselLabels {
  /** aria-roledescription of the carousel and of each slide. */
  carousel: string;
  slide: string;
  /** Name of each slide: "2 of 5". */
  slidePosition: (index: string, total: string) => string;
  previous: string;
  next: string;
  /** Name of the tab list. */
  choose: string;
  /** Name of each tab, when `getLabel` is not given: "Slide 2 of 5". */
  tab: (index: string, total: string) => string;
  /** Words of the Play/Pause button. */
  autoplay?: Partial<AutoplayToggleLabels>;
}

export const defaultHeroCarouselLabels: HeroCarouselLabels = {
  carousel: "carousel",
  slide: "slide",
  slidePosition: (index, total) => `${index} of ${total}`,
  previous: "Previous slide",
  next: "Next slide",
  choose: "Choose slide",
  tab: (index, total) => `Slide ${index} of ${total}`,
};

interface HeroCarouselContextValue {
  labels: HeroCarouselLabels;
  format: (n: number) => string;
  index: number;
  count: number;
  setCount: (count: number) => void;
  goTo: (index: number) => void;
  prev: () => void;
  next: () => void;
  loop: boolean;
  transition: Transition;
  autoplay: AutoplayState | null;
  drag: number;
  setDrag: (offset: number | null) => void;
  dragging: boolean;
}

const HeroCarouselContext = React.createContext<HeroCarouselContextValue | null>(null);
const SlideIndexContext = React.createContext(0);

function useHeroCarousel() {
  const ctx = React.use(HeroCarouselContext);
  if (!ctx) throw new Error("HeroCarousel parts must be used within <HeroCarousel>");
  return ctx;
}

export interface HeroCarouselProps extends Omit<React.ComponentProps<"section">, "onChange"> {
  /** Accessible name, e.g. "Featured collections". */
  label: string;
  /** "slide" moves the strip; "fade" crossfades in place. Default "slide". */
  transition?: Transition;
  /** Rotate on a timer. Default true. Starts paused under reduced motion. */
  autoplay?: boolean;
  /** Time on each slide in ms. Default 7000. */
  delay?: number;
  /** Wrap from the last slide to the first. Default true. */
  loop?: boolean;
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  playing?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  /** Words of the carousel and its parts, for translation; numbers arrive formatted in the locale. Defaults in defaultHeroCarouselLabels. */
  labels?: Partial<HeroCarouselLabels>;
}

/**
 * Full-width slides for a landing page or a store front. Rotation is opt-out,
 * always visible as a filling segment, suspended while a pointer rests on it,
 * stopped for good when keyboard focus enters, and never started under
 * reduced motion. Swipe, arrow keys and the segment tabs all navigate.
 */
export function HeroCarousel({
  label,
  transition = "slide",
  autoplay: autoplayEnabled = true,
  delay = 7000,
  loop = true,
  index: indexProp,
  defaultIndex = 0,
  onIndexChange,
  playing,
  onPlayingChange,
  labels: labelsProp,
  className,
  children,
  onKeyDown,
  ...props
}: HeroCarouselProps) {
  const { locale } = useLocale();
  const labels = React.useMemo(() => ({ ...defaultHeroCarouselLabels, ...labelsProp }), [labelsProp]);
  const format = (n: number) => formatNumber(n, locale);
  const ref = React.useRef<HTMLElement>(null);
  const [internal, setInternal] = React.useState(defaultIndex);
  const index = indexProp ?? internal;
  const [count, setCount] = React.useState(0);
  const [drag, setDragState] = React.useState<number | null>(null);

  const goTo = React.useCallback(
    (target: number) => {
      if (count === 0) return;
      const next = loop ? (target + count) % count : Math.max(0, Math.min(count - 1, target));
      if (indexProp === undefined) setInternal(next);
      onIndexChange?.(next);
    },
    [count, loop, indexProp, onIndexChange],
  );

  const autoplay = useAutoplay({
    delay,
    playing: autoplayEnabled ? playing : false,
    onPlayingChange,
    defaultPlaying: autoplayEnabled,
    scopeRef: ref,
    suspended: drag !== null,
    onAdvance: () => goTo(index + 1 >= count && !loop ? 0 : index + 1),
  });

  const { reset } = autoplay;
  React.useEffect(() => reset(), [index, reset]);

  const prev = React.useCallback(() => goTo(index - 1), [goTo, index]);
  const next = React.useCallback(() => goTo(index + 1), [goTo, index]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if ((event.target as HTMLElement).closest("input, textarea, select, [contenteditable=true]")) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    if (event.key === (rtl ? "ArrowRight" : "ArrowLeft")) {
      event.preventDefault();
      prev();
    } else if (event.key === (rtl ? "ArrowLeft" : "ArrowRight")) {
      event.preventDefault();
      next();
    }
  };

  return (
    <HeroCarouselContext
      value={{
        labels,
        format,
        index,
        count,
        setCount,
        goTo,
        prev,
        next,
        loop,
        transition,
        autoplay: autoplayEnabled ? autoplay : null,
        drag: drag ?? 0,
        setDrag: setDragState,
        dragging: drag !== null,
      }}
    >
      <section
        ref={ref}
        data-slot="hero-carousel"
        data-transition={transition}
        data-autoplay={autoplayEnabled ? (autoplay.playing ? "playing" : "paused") : undefined}
        aria-roledescription={labels.carousel}
        aria-label={label}
        onKeyDown={handleKeyDown}
        className={cn("group/hero relative isolate overflow-hidden rounded-3xl bg-raised text-foreground", className)}
        {...(autoplayEnabled ? autoplay.rootProps : null)}
        {...props}
      >
        {children}
      </section>
    </HeroCarouselContext>
  );
}

/** Size the frame with className; the default is 3/4 on phones, 16/9 on tablets and 21/9 on wide screens. */
export type HeroCarouselViewportProps = React.ComponentProps<"div">;

/**
 * Holds the slides. It is the live region: it announces the new slide when the
 * person navigates, and stays quiet while the slideshow rotates by itself.
 * Swipe or drag sideways to move; vertical scrolling is left to the page.
 */
export function HeroCarouselViewport({ className, children, onPointerDown, onClickCapture, ...props }: HeroCarouselViewportProps) {
  const { index, setCount, transition, autoplay, drag, setDrag, dragging, prev, next } = useHeroCarousel();
  const slides = React.Children.toArray(children).filter(React.isValidElement);
  const width = React.useRef(1);
  const moved = React.useRef(false);

  React.useLayoutEffect(() => setCount(slides.length), [slides.length, setCount]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(event);
    if (event.defaultPrevented || event.button !== 0) return;
    if ((event.target as HTMLElement).closest("button, input, select, textarea")) return;
    const el = event.currentTarget;
    const rtl = getComputedStyle(el).direction === "rtl";
    width.current = el.getBoundingClientRect().width || 1;
    const startX = event.clientX;
    const startY = event.clientY;
    let axis: "x" | "y" | null = null;
    moved.current = false;

    const move = (e: PointerEvent) => {
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!axis && Math.hypot(dx, dy) > 6) axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (axis === "x") {
        moved.current = true;
        setDrag(dx);
      }
    };
    const up = (e: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      const dx = e.clientX - startX;
      setDrag(null);
      if (axis !== "x") return;
      const threshold = Math.min(80, width.current * 0.15);
      if (Math.abs(dx) < threshold) return;
      const forward = rtl ? dx > 0 : dx < 0;
      if (forward) next();
      else prev();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const live = autoplay?.running ? "off" : "polite";

  return (
    <div
      data-slot="hero-carousel-viewport"
      aria-live={live}
      aria-atomic="false"
      onPointerDown={handlePointerDown}
      onClickCapture={(event) => {
        onClickCapture?.(event);
        // a drag that ended over a link is not a click
        if (moved.current) {
          event.preventDefault();
          event.stopPropagation();
          moved.current = false;
        }
      }}
      className={cn(
        "relative w-full touch-pan-y select-none overflow-hidden",
        "aspect-[3/4] sm:aspect-[16/9] lg:aspect-[21/9]",
        className,
      )}
      {...props}
    >
      <div
        data-slot="hero-carousel-track"
        className={cn(
          "size-full [--kairos-dir:1] rtl:[--kairos-dir:-1]",
          transition === "slide" ? "flex" : "grid",
          transition === "slide" && !dragging && "transition-transform motion-reveal",
        )}
        style={
          transition === "slide"
            ? { transform: `translateX(calc(${-index * 100}% * var(--kairos-dir, 1) + ${drag}px))` }
            : undefined
        }
      >
        {slides.map((slide, i) => (
          <SlideIndexContext key={slide.key ?? i} value={i}>
            {slide}
          </SlideIndexContext>
        ))}
      </div>
    </div>
  );
}

export type HeroCarouselSlideProps = React.ComponentProps<"div">;

/** One slide. Off-screen slides are inert, so Tab never reaches a hidden link. */
export function HeroCarouselSlide({ className, ...props }: HeroCarouselSlideProps) {
  const { index, count, transition, labels, format } = useHeroCarousel();
  const i = React.use(SlideIndexContext);
  const current = i === index;
  return (
    <div
      role="group"
      aria-roledescription={labels.slide}
      aria-label={labels.slidePosition(format(i + 1), format(count))}
      data-slot="hero-carousel-slide"
      data-state={current ? "active" : "inactive"}
      inert={!current}
      className={cn(
        "group/slide relative isolate size-full overflow-hidden",
        transition === "slide" && "shrink-0 grow-0 basis-full",
        transition === "fade" &&
          "[grid-area:1/1] opacity-0 transition-opacity motion-reveal data-[state=active]:z-10 data-[state=active]:opacity-100",
        className,
      )}
      {...props}
    />
  );
}

export interface HeroCarouselMediaProps extends React.ComponentProps<"div"> {
  /** Scrim over the picture for legible copy. Default "start" (from the copy's side). */
  scrim?: "none" | "start" | "bottom" | "full";
}

const scrims = {
  none: "",
  start: "after:bg-linear-to-r after:from-background/85 after:via-background/40 after:to-transparent rtl:after:bg-linear-to-l",
  bottom: "after:bg-linear-to-t after:from-background/90 after:via-background/30 after:to-transparent",
  full: "after:bg-background/60",
} as const;

/** The picture behind the copy. Decorative by default: give the img alt="" and put the message in the copy. */
export function HeroCarouselMedia({ scrim = "start", className, ...props }: HeroCarouselMediaProps) {
  return (
    <div
      data-slot="hero-carousel-media"
      className={cn(
        "absolute inset-0 -z-10 [&>img]:size-full [&>img]:object-cover [&>img]:select-none [&>img]:[-webkit-user-drag:none]",
        "after:absolute after:inset-0 after:content-['']",
        scrims[scrim],
        className,
      )}
      {...props}
    />
  );
}

/** The slide's copy: eyebrow, headline, line, action. Rises in when its slide arrives. */
export function HeroCarouselContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="hero-carousel-content"
      className={cn(
        "flex h-full max-w-xl flex-col justify-end gap-3 p-6 pb-16 sm:justify-center sm:p-10 sm:pb-16 lg:p-14",
        "group-data-[state=active]/slide:animate-enter-content",
        className,
      )}
      {...props}
    />
  );
}

/** Pass children to replace the chevron with any icon (lucide, inline SVG, a [data-icon] span, an <img>). */
export function HeroCarouselPrevious({ className, children, onClick, ...props }: React.ComponentProps<typeof Button>) {
  const { prev, index, loop, labels } = useHeroCarousel();
  const disabled = !loop && index === 0;
  return (
    <Button
      type="button"
      data-slot="hero-carousel-previous"
      variant="outline"
      size="icon"
      aria-label={labels.previous}
      aria-disabled={disabled || undefined}
      className={cn("size-9 rounded-full border-border bg-card shadow-sm hover:bg-raised aria-disabled:opacity-50", ICON_HOST, className)}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && !disabled) prev();
      }}
    >
      {children ?? <ChevronLeftIcon className="rtl:rotate-180" />}
    </Button>
  );
}

/** Pass children to replace the chevron with any icon. */
export function HeroCarouselNext({ className, children, onClick, ...props }: React.ComponentProps<typeof Button>) {
  const { next, index, count, loop, labels } = useHeroCarousel();
  const disabled = !loop && index === count - 1;
  return (
    <Button
      type="button"
      data-slot="hero-carousel-next"
      variant="outline"
      size="icon"
      aria-label={labels.next}
      aria-disabled={disabled || undefined}
      className={cn("size-9 rounded-full border-border bg-card shadow-sm hover:bg-raised aria-disabled:opacity-50", ICON_HOST, className)}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && !disabled) next();
      }}
    >
      {children ?? <ChevronRightIcon className="rtl:rotate-180" />}
    </Button>
  );
}

/** Pause / Play. Renders nothing when autoplay is off. */
export function HeroCarouselPlayPause({ className, ...props }: Omit<React.ComponentProps<typeof AutoplayToggle>, "playing" | "onPlayingChange">) {
  const { autoplay, labels } = useHeroCarousel();
  if (!autoplay) return null;
  return (
    <AutoplayToggle
      data-slot="hero-carousel-play-pause"
      labels={labels.autoplay}
      playing={autoplay.playing}
      onPlayingChange={() => autoplay.toggle()}
      className={cn("size-9 border-border bg-card shadow-sm hover:bg-raised", ICON_HOST, className)}
      {...props}
    />
  );
}

export interface HeroCarouselIndicatorsProps extends React.ComponentProps<"div"> {
  /** Names each tab. Default `Slide ${n} of ${count}`; pass the slide titles for better names. */
  getLabel?: (index: number, count: number) => string;
}

/**
 * One segment per slide. The current segment fills with the time left on it,
 * so the rotation is never a surprise. Segments are tabs: arrow keys move.
 */
export function HeroCarouselIndicators({ getLabel: getLabelProp, className, ...props }: HeroCarouselIndicatorsProps) {
  const { index, count, goTo, autoplay, labels, format } = useHeroCarousel();
  const getLabel = getLabelProp ?? ((i: number, n: number) => labels.tab(format(i + 1), format(n)));
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  if (count < 2) return null;

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    let target: number | null = null;
    if (event.key === (rtl ? "ArrowRight" : "ArrowLeft")) target = (index - 1 + count) % count;
    else if (event.key === (rtl ? "ArrowLeft" : "ArrowRight")) target = (index + 1) % count;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = count - 1;
    if (target === null) return;
    event.preventDefault();
    goTo(target);
    refs.current[target]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={labels.choose}
      data-slot="hero-carousel-indicators"
      onKeyDown={onKeyDown}
      className={cn("flex min-w-0 flex-1 items-center gap-1", className)}
      {...props}
    >
      {Array.from({ length: count }, (_, i) => {
        const state = i === index ? "active" : i < index ? "past" : "future";
        return (
          <button
            key={i}
            ref={(node) => {
              refs.current[i] = node;
            }}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={getLabel(i, count)}
            tabIndex={i === index ? 0 : -1}
            data-slot="hero-carousel-indicator"
            data-state={state}
            onClick={() => goTo(i)}
            className="group/seg relative h-6 max-w-16 flex-1 cursor-pointer rounded-full outline-none focus-ring"
          >
            <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-foreground/25">
              <span
                ref={state === "active" && autoplay ? autoplay.progressRef : undefined}
                className={cn(
                  "absolute inset-0 origin-left rounded-full bg-foreground rtl:origin-right",
                  state === "future" && "scale-x-0",
                  state === "past" && "scale-x-100",
                  state === "active" && (autoplay?.playing ? "[scale:var(--kairos-autoplay,0)_1]" : "scale-x-100"),
                )}
              />
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** The default control bar, laid over the foot of the slide: segments, then previous, play/pause, next. */
export function HeroCarouselControls({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="hero-carousel-controls"
      className={cn("absolute inset-x-0 bottom-0 z-20 flex items-center gap-3 px-6 pb-4 sm:px-10 lg:px-14", className)}
      {...props}
    >
      {children ?? (
        <>
          <HeroCarouselIndicators />
          <div className="flex shrink-0 items-center gap-1.5">
            <HeroCarouselPrevious />
            <HeroCarouselPlayPause />
            <HeroCarouselNext />
          </div>
        </>
      )}
    </div>
  );
}
