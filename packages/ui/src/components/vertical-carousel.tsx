"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, useCarousel, type CarouselProps } from "./carousel.tsx";
import { CarouselDots } from "./carousel-dots.tsx";

export interface VerticalCarouselProps extends Omit<CarouselProps, "orientation"> {
  /** Move with the mouse wheel or trackpad while the pointer is over the slides. Default true. */
  wheel?: boolean;
  /** Wrap around. Default false. */
  loop?: boolean;
}

/**
 * Slides stacked top to bottom: reels, feature walkthroughs, tall product
 * shots. Up and Down move one slide; the wheel moves one slide per gesture
 * and hands scrolling back to the page at either end, so it never traps it.
 */
export function VerticalCarousel({ wheel = true, loop = false, opts, className, ...props }: VerticalCarouselProps) {
  return (
    <Carousel
      data-slot="vertical-carousel"
      data-wheel={wheel || undefined}
      orientation="vertical"
      opts={{ align: "start", loop, ...opts }}
      className={cn("flex items-stretch gap-4", className)}
      {...props}
    />
  );
}

export interface VerticalCarouselContentProps extends React.ComponentProps<typeof CarouselContent> {
  /** Height of the viewport; any Tailwind height class via className works too. Default "h-96". */
  height?: string;
}

/** The track. Give it a height: one slide fills it unless items set their own basis. */
export function VerticalCarouselContent({ height = "h-96", className, ...props }: VerticalCarouselContentProps) {
  const { api } = useCarousel();
  const wrapper = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const root = wrapper.current?.closest<HTMLElement>("[data-slot='vertical-carousel']");
    const viewport = wrapper.current?.querySelector<HTMLElement>("[data-slot='carousel-viewport']");
    if (!api || !viewport || !root?.hasAttribute("data-wheel")) return;
    let accumulated = 0;
    let locked = false;
    let release: ReturnType<typeof setTimeout> | undefined;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
      const forward = event.deltaY > 0;
      // at either end, let the page scroll
      if (forward ? !api.canScrollNext() : !api.canScrollPrev()) return;
      event.preventDefault();
      clearTimeout(release);
      // one slide per gesture: wait for the wheel to go quiet before moving again
      release = setTimeout(() => {
        locked = false;
        accumulated = 0;
      }, 180);
      if (locked) return;
      accumulated += event.deltaY;
      if (Math.abs(accumulated) < 24) return;
      locked = true;
      if (forward) api.scrollNext();
      else api.scrollPrev();
    };
    viewport.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      viewport.removeEventListener("wheel", onWheel);
      clearTimeout(release);
    };
  }, [api]);

  return (
    <div ref={wrapper} data-slot="vertical-carousel-frame" className="min-w-0 flex-1">
      <CarouselContent className={cn(height, className)} {...props} />
    </div>
  );
}

export interface VerticalCarouselItemProps extends React.ComponentProps<"div"> {
  index: number;
}

export function VerticalCarouselItem({ index, className, ...props }: VerticalCarouselItemProps) {
  return <CarouselItem index={index} data-slot="vertical-carousel-item" className={cn("basis-full", className)} {...props} />;
}

/** Previous above, the dots, next below: a column beside the slides. */
export function VerticalCarouselNav({ dots = true, className, ...props }: React.ComponentProps<"div"> & { dots?: boolean }) {
  return (
    <div data-slot="vertical-carousel-nav" className={cn("flex shrink-0 flex-col items-center justify-center gap-2", className)} {...props}>
      <CarouselPrevious />
      {dots ? <CarouselDots /> : null}
      <CarouselNext />
    </div>
  );
}
