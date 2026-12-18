"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { useCarousel } from "./carousel.tsx";

export type CarouselDotsVariant = "dots" | "numbers" | "progress";

export interface CarouselDotsProps extends Omit<React.ComponentProps<"div">, "children"> {
  /**
   * "dots": small marks, the current one stretched into a pink pill.
   * "numbers": 01 02 03, the current one underlined with the pink tab mark.
   * "progress": a segmented track filled up to the current slide.
   * Default "dots".
   */
  variant?: CarouselDotsVariant;
  /** Name for each mark. Default `Slide ${n} of ${count}`. */
  getLabel?: (index: number, count: number) => string;
  /** Name of the group of marks. Default "Choose slide". */
  label?: string;
}

/**
 * Where you are, and a way to jump. The marks are buttons in a toolbar, the
 * current one marked aria-current (there is no tab panel behind them, so they
 * are not tabs): Tab lands on the current one, arrow keys move and select,
 * Home and End go to the ends. Reads the snap count from the parent `<Carousel>`, so with several
 * cards per view there is one mark per page, not per card.
 */
export function CarouselDots({
  variant = "dots",
  getLabel = (i, n) => `Slide ${i + 1} of ${n}`,
  label = "Choose slide",
  className,
  ...props
}: CarouselDotsProps) {
  const { api, selected, count, orientation } = useCarousel();
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  if (count < 2) return null;

  const go = (index: number, focus: boolean) => {
    api?.scrollTo(index);
    if (focus) refs.current[index]?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const horizontal = orientation === "horizontal";
    const prev = horizontal ? (rtl ? "ArrowRight" : "ArrowLeft") : "ArrowUp";
    const next = horizontal ? (rtl ? "ArrowLeft" : "ArrowRight") : "ArrowDown";
    let target: number | null = null;
    if (event.key === prev) target = selected === 0 ? count - 1 : selected - 1;
    else if (event.key === next) target = selected === count - 1 ? 0 : selected + 1;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = count - 1;
    if (target === null) return;
    // Handled here: the carousel's own arrow handler skips prevented events.
    event.preventDefault();
    go(target, true);
  };

  return (
    <div
      role="toolbar"
      aria-label={label}
      aria-orientation={orientation}
      data-slot="carousel-dots"
      data-variant={variant}
      onKeyDown={onKeyDown}
      className={cn(
        "flex items-center",
        orientation === "vertical" ? "flex-col" : "flex-row",
        variant === "dots" && "gap-0.5",
        variant === "numbers" && "gap-1",
        variant === "progress" && "gap-1",
        variant === "progress" && (orientation === "vertical" ? "h-24 w-5" : "h-5 w-full max-w-60"),
        className,
      )}
      {...props}
    >
      {Array.from({ length: count }, (_, i) => {
        const current = i === selected;
        const state = current ? "active" : i < selected ? "past" : "future";
        return (
          <button
            key={i}
            ref={(node) => {
              refs.current[i] = node;
            }}
            type="button"
            aria-current={current ? "true" : undefined}
            aria-label={variant === "numbers" ? undefined : getLabel(i, count)}
            tabIndex={current ? 0 : -1}
            data-slot="carousel-dot"
            data-state={state}
            onClick={() => go(i, false)}
            className={cn(
              "group/dot relative grid shrink-0 cursor-pointer place-items-center rounded-full outline-none focus-ring",
              variant === "dots" && (orientation === "vertical" ? "h-5 w-6" : "h-6 w-5"),
              variant === "numbers" &&
                "h-8 min-w-8 px-1.5 text-label tabular-nums text-muted-foreground transition-colors motion-hover hover:text-foreground aria-[current=true]:text-foreground",
              variant === "progress" && "flex-1 self-stretch",
            )}
          >
            {variant === "dots" ? (
              <span
                aria-hidden="true"
                className={cn(
                  // inactive marks stay visible on card in dark; the current one is the pink pill, like the tab mark
                  "block rounded-full bg-foreground/25 transition-[width,height,background-color] motion-morph group-hover/dot:bg-foreground/50",
                  orientation === "vertical" ? "w-2 h-2 group-aria-[current=true]/dot:h-5" : "h-2 w-2 group-aria-[current=true]/dot:w-5",
                  "group-aria-[current=true]/dot:bg-primary",
                )}
              />
            ) : null}
            {variant === "numbers" ? (
              <>
                <span className="sr-only">{getLabel(i, count)}</span>
                <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                <span
                  aria-hidden="true"
                  className="absolute inset-x-2 bottom-0 h-[3px] origin-center scale-x-0 rounded-full bg-primary transition-[scale] motion-release group-aria-[current=true]/dot:scale-x-100"
                />
              </>
            ) : null}
            {variant === "progress" ? (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute overflow-hidden rounded-full bg-foreground/15",
                  orientation === "vertical" ? "inset-y-0 left-1/2 w-1 -translate-x-1/2" : "inset-x-0 top-1/2 h-1 -translate-y-1/2",
                )}
              >
                <span
                  className={cn(
                    "absolute inset-0 rounded-full bg-foreground transition-[scale] motion-layout",
                    orientation === "vertical" ? "origin-top" : "origin-left rtl:origin-right",
                    state === "future" && (orientation === "vertical" ? "scale-y-0" : "scale-x-0"),
                  )}
                />
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export type CarouselProgressProps = React.ComponentProps<"div">;

/**
 * A hairline that follows the scroll position continuously, for free-scrolling
 * card rows where pages are not meaningful. Decorative: the controls and
 * counter carry the position for assistive technology.
 */
export function CarouselProgress({ className, ...props }: CarouselProgressProps) {
  const { api, orientation } = useCarousel();
  const bar = React.useRef<HTMLSpanElement>(null);
  const [scrollable, setScrollable] = React.useState(true);

  React.useEffect(() => {
    if (!api) return;
    const update = () => {
      const progress = Math.max(0, Math.min(1, api.scrollProgress()));
      const inView = api.slidesInView().length;
      const total = api.slideNodes().length || 1;
      const size = Math.max(0.08, Math.min(1, inView / total));
      bar.current?.style.setProperty("--kairos-carousel-size", String(size));
      bar.current?.style.setProperty("--kairos-carousel-offset", String(progress * (1 - size)));
      setScrollable(api.canScrollNext() || api.canScrollPrev());
    };
    update();
    api.on("scroll", update).on("reInit", update).on("slidesInView", update);
    return () => {
      api.off("scroll", update).off("reInit", update).off("slidesInView", update);
    };
  }, [api]);

  return (
    <div
      aria-hidden="true"
      data-slot="carousel-progress"
      data-state={scrollable ? "scrollable" : "static"}
      className={cn(
        "relative overflow-hidden rounded-full bg-foreground/15 data-[state=static]:invisible",
        orientation === "vertical" ? "h-full w-1" : "h-1 w-full",
        className,
      )}
      {...props}
    >
      <span
        ref={bar}
        className={cn(
          "absolute rounded-full bg-foreground",
          orientation === "vertical"
            ? "inset-x-0 top-[calc(var(--kairos-carousel-offset,0)*100%)] h-[calc(var(--kairos-carousel-size,1)*100%)]"
            : "inset-y-0 start-[calc(var(--kairos-carousel-offset,0)*100%)] w-[calc(var(--kairos-carousel-size,1)*100%)]",
        )}
      />
    </div>
  );
}
