"use client";

import * as React from "react";
import useEmblaCarousel, { type UseEmblaCarouselType } from "embla-carousel-react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { ChevronLeftIcon, ChevronRightIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { useLocale } from "./locale-provider.tsx";

export type CarouselApi = UseEmblaCarouselType[1];
type CarouselOptions = Parameters<typeof useEmblaCarousel>[0];
type CarouselPlugin = Parameters<typeof useEmblaCarousel>[1];

export interface CarouselProps extends React.ComponentProps<"section"> {
  opts?: CarouselOptions;
  plugins?: CarouselPlugin;
  orientation?: "horizontal" | "vertical";
  /** Receive the Embla API to drive the carousel from outside. */
  setApi?: (api: CarouselApi) => void;
  /** Accessible name of the carousel, e.g. "Generated variants". */
  label: string;
  /**
   * Reading direction for Embla. Default: `opts.direction`, else the `dir`
   * prop, else the closest `dir` attribute (an ancestor or `<html>`).
   */
  direction?: "ltr" | "rtl";
  /** Words of the carousel and its parts, for translation; numbers arrive formatted in the locale. Defaults in defaultCarouselLabels. */
  labels?: Partial<CarouselLabels>;
}

export interface CarouselLabels {
  /** aria-roledescription of the carousel and of each slide. */
  carousel: string;
  slide: string;
  /** Name of a slide with an `index`: "2 of 5". */
  slidePosition: (index: string, total: string) => string;
  previous: string;
  next: string;
  /** Spoken by CarouselCounter: "Slide 2 of 5". */
  position: (index: string, total: string) => string;
}

export const defaultCarouselLabels: CarouselLabels = {
  carousel: "carousel",
  slide: "slide",
  slidePosition: (index, total) => `${index} of ${total}`,
  previous: "Previous slide",
  next: "Next slide",
  position: (index, total) => `Slide ${index} of ${total}`,
};

interface CarouselContextValue {
  carouselRef: UseEmblaCarouselType[0];
  api: CarouselApi;
  orientation: "horizontal" | "vertical";
  scrollPrev: () => void;
  scrollNext: () => void;
  canScrollPrev: boolean;
  canScrollNext: boolean;
  selected: number;
  count: number;
  labels: CarouselLabels;
  /** Formats a number in the locale. */
  format: (n: number) => string;
}

const CarouselContext = React.createContext<CarouselContextValue | null>(null);

export function useCarousel() {
  const context = React.use(CarouselContext);
  if (!context) throw new Error("useCarousel must be used within <Carousel>");
  return context;
}

/**
 * A row of slides moved one at a time. Every slide stays reachable without
 * dragging: buttons, arrow keys, and a counter that says where you are.
 */
const idleCarouselState = { canScrollPrev: false, canScrollNext: false, selected: 0, count: 0 };

export function Carousel({
  opts,
  plugins,
  orientation = "horizontal",
  setApi,
  label,
  direction: directionProp,
  labels: labelsProp,
  className,
  children,
  onKeyDown,
  ref,
  ...props
}: CarouselProps) {
  const { locale } = useLocale();
  const labels = React.useMemo(() => ({ ...defaultCarouselLabels, ...labelsProp }), [labelsProp]);
  const format = React.useCallback((n: number) => formatNumber(n, locale), [locale]);
  const sectionRef = React.useRef<HTMLElement>(null);
  const [inherited, setInherited] = React.useState<"ltr" | "rtl">("ltr");
  const explicit = directionProp ?? opts?.direction ?? (props.dir === "rtl" || props.dir === "ltr" ? props.dir : undefined);
  // No explicit direction: read the closest dir attribute once mounted (SSR renders ltr).
  React.useLayoutEffect(() => {
    if (explicit) return;
    const node = sectionRef.current;
    if (!node) return;
    const attr = node.parentElement?.closest("[dir]")?.getAttribute("dir")?.toLowerCase();
    const dir = attr === "rtl" || attr === "ltr" ? attr : getComputedStyle(node).direction;
    setInherited(dir === "rtl" ? "rtl" : "ltr");
  }, [explicit]);
  const direction = explicit ?? inherited;
  const [carouselRef, api] = useEmblaCarousel({ ...opts, direction, axis: orientation === "horizontal" ? "x" : "y" }, plugins);
  // Embla is an external store: read its position on select and reInit.
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      if (!api) return () => {};
      api.on("reInit", onChange).on("select", onChange);
      return () => {
        api.off("reInit", onChange).off("select", onChange);
      };
    },
    [api],
  );
  const snapshot = React.useRef(idleCarouselState);
  const getSnapshot = () => {
    if (!api) return idleCarouselState;
    const next = {
      canScrollPrev: api.canScrollPrev(),
      canScrollNext: api.canScrollNext(),
      selected: api.selectedScrollSnap(),
      count: api.scrollSnapList().length,
    };
    const prev = snapshot.current;
    // Same values, same object, or useSyncExternalStore would loop.
    if (prev.canScrollPrev === next.canScrollPrev && prev.canScrollNext === next.canScrollNext && prev.selected === next.selected && prev.count === next.count) return prev;
    snapshot.current = next;
    return next;
  };
  const state = React.useSyncExternalStore(subscribe, getSnapshot, () => idleCarouselState);

  React.useEffect(() => {
    if (api) setApi?.(api);
  }, [api, setApi]);

  const scrollPrev = React.useCallback(() => api?.scrollPrev(), [api]);
  const scrollNext = React.useCallback(() => api?.scrollNext(), [api]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const target = event.target as HTMLElement;
    if (target.closest("input, textarea, select, [contenteditable=true]")) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const prevKey = orientation === "horizontal" ? (rtl ? "ArrowRight" : "ArrowLeft") : "ArrowUp";
    const nextKey = orientation === "horizontal" ? (rtl ? "ArrowLeft" : "ArrowRight") : "ArrowDown";
    if (event.key === prevKey) {
      event.preventDefault();
      scrollPrev();
    } else if (event.key === nextKey) {
      event.preventDefault();
      scrollNext();
    }
  };

  return (
    <CarouselContext value={{ carouselRef, api, orientation, scrollPrev, scrollNext, ...state, labels, format }}>
      <section
        data-slot="carousel"
        data-orientation={orientation}
        data-direction={direction}
        aria-roledescription={labels.carousel}
        aria-label={label}
        onKeyDown={handleKeyDown}
        className={cn("relative min-w-0", className)}
        {...props}
        ref={(node: HTMLElement | null) => {
          sectionRef.current = node;
          if (typeof ref === "function") return ref(node);
          if (ref) ref.current = node;
        }}
      >
        {children}
      </section>
    </CarouselContext>
  );
}

export function CarouselContent({ className, ...props }: React.ComponentProps<"div">) {
  const { carouselRef, orientation } = useCarousel();
  return (
    <div ref={carouselRef} data-slot="carousel-viewport" className="min-w-0 overflow-hidden">
      <div
        data-slot="carousel-content"
        className={cn("flex", orientation === "horizontal" ? "-ml-4 rtl:-mr-4 rtl:ml-0" : "-mt-4 flex-col", className)}
        {...props}
      />
    </div>
  );
}

export interface CarouselItemProps extends React.ComponentProps<"div"> {
  /** Zero-based position. Names the slide "2 of 5" and marks the active one with data-state. */
  index?: number;
}

export function CarouselItem({ index, className, ...props }: CarouselItemProps) {
  const { orientation, selected, count, labels, format } = useCarousel();
  const current = index !== undefined && index === selected;
  return (
    <div
      role="group"
      aria-roledescription={labels.slide}
      aria-label={index !== undefined && count > 0 ? labels.slidePosition(format(index + 1), format(count)) : undefined}
      data-slot="carousel-item"
      data-state={index === undefined ? undefined : current ? "active" : "inactive"}
      className={cn("min-w-0 shrink-0 grow-0 basis-full", orientation === "horizontal" ? "pl-4 rtl:pr-4 rtl:pl-0" : "pt-4", className)}
      {...props}
    />
  );
}

export function CarouselPrevious({ className, variant = "outline", size = "icon", ...props }: React.ComponentProps<typeof Button>) {
  const { orientation, scrollPrev, canScrollPrev, labels } = useCarousel();
  return (
    <Button
      data-slot="carousel-previous"
      variant={variant}
      size={size}
      aria-label={labels.previous}
      aria-disabled={!canScrollPrev || undefined}
      onClick={() => canScrollPrev && scrollPrev()}
      className={cn("size-8 rounded-full aria-disabled:opacity-40 pointer-coarse:size-11", orientation === "vertical" && "[&_svg]:rotate-90", className)}
      {...props}
    >
      <ChevronLeftIcon className="rtl:rotate-180" />
    </Button>
  );
}

export function CarouselNext({ className, variant = "outline", size = "icon", ...props }: React.ComponentProps<typeof Button>) {
  const { orientation, scrollNext, canScrollNext, labels } = useCarousel();
  return (
    <Button
      data-slot="carousel-next"
      variant={variant}
      size={size}
      aria-label={labels.next}
      aria-disabled={!canScrollNext || undefined}
      onClick={() => canScrollNext && scrollNext()}
      className={cn("size-8 rounded-full aria-disabled:opacity-40 pointer-coarse:size-11", orientation === "vertical" && "[&_svg]:rotate-90", className)}
      {...props}
    >
      <ChevronRightIcon className="rtl:rotate-180" />
    </Button>
  );
}

/** "2 / 5" in the machine voice, announced politely as slides change. */
export function CarouselCounter({ className, ...props }: React.ComponentProps<"span">) {
  const { selected, count, labels, format } = useCarousel();
  return (
    <span
      data-slot="carousel-counter"
      aria-live="polite"
      aria-atomic="true"
      className={cn("text-caption font-medium tabular-nums text-muted-foreground", className)}
      {...props}
    >
      {count > 0 ? (
        <>
          <span className="sr-only">{labels.position(format(selected + 1), format(count))}</span>
          <span aria-hidden="true">
            <span className="text-foreground">{format(selected + 1)}</span> / {format(count)}
          </span>
        </>
      ) : null}
    </span>
  );
}

/** Previous, counter and next on one line: the default navigation. */
export function CarouselControls({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="carousel-controls" className={cn("mt-3 flex items-center justify-end gap-2", className)} {...props}>
      <CarouselPrevious />
      <CarouselCounter className="min-w-10 text-center" />
      <CarouselNext />
    </div>
  );
}
