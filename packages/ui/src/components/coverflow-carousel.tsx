"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Carousel, CarouselContent, CarouselItem, useCarousel, type CarouselProps } from "./carousel.tsx";
import { useReducedMotion } from "./carousel-autoplay.tsx";
import { useReadingDirection } from "./card-carousel.tsx";

interface CoverflowContextValue {
  depth: "subtle" | "deep";
}

const CoverflowContext = React.createContext<CoverflowContextValue>({ depth: "subtle" });

export interface CoverflowCarouselProps extends Omit<CarouselProps, "orientation"> {
  /** How far the side slides recede. "subtle" scales and dims; "deep" also turns them. Default "subtle". */
  depth?: "subtle" | "deep";
  /** Wrap around. Default false. */
  loop?: boolean;
  /** Reading direction; follows `dir` on an ancestor when omitted. */
  direction?: "ltr" | "rtl";
}

/**
 * A centred carousel where the current slide stands forward and its
 * neighbours step back: smaller, dimmer and, with depth="deep", turned a few
 * degrees. Side slides stay legible (never below 55% opacity, never blurred).
 * Under reduced motion it is a plain centred carousel.
 */
export function CoverflowCarousel({ depth = "subtle", loop = false, direction, opts, className, ...props }: CoverflowCarouselProps) {
  const [dir, dirRef] = useReadingDirection(direction);
  return (
    <CoverflowContext value={{ depth }}>
      <Carousel
        data-slot="coverflow-carousel"
        data-depth={depth}
        ref={dirRef}
        dir={direction}
        opts={{ align: "center", loop, containScroll: false, skipSnaps: false, direction: dir, ...opts }}
        className={cn("min-w-0", className)}
        {...props}
      />
    </CoverflowContext>
  );
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/** The track. Writes each slide's distance from the centre as it scrolls. */
export function CoverflowCarouselContent({ className, ...props }: React.ComponentProps<typeof CarouselContent>) {
  const { api } = useCarousel();
  const anchor = React.useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion(anchor);

  React.useEffect(() => {
    if (!api) return;
    const slides = api.slideNodes();
    if (reduced) {
      for (const slide of slides) {
        slide.style.removeProperty("--cf-d");
        slide.style.removeProperty("--cf-a");
        slide.dataset.effect = "off";
      }
      return;
    }
    const update = () => {
      const engine = api.internalEngine();
      const progress = api.scrollProgress();
      const snaps = api.scrollSnapList();
      const step = snaps.length > 1 ? Math.abs(snaps[1]! - snaps[0]!) || 1 : 1;
      snaps.forEach((snap, snapIndex) => {
        let diff = snap - progress;
        for (const slideIndex of engine.slideRegistry[snapIndex] ?? []) {
          if (engine.options.loop) {
            for (const loopItem of engine.slideLooper.loopPoints) {
              const target = loopItem.target();
              if (slideIndex === loopItem.index && target !== 0) {
                const sign = Math.sign(target);
                if (sign === -1) diff = snap - (1 + progress);
                if (sign === 1) diff = snap + (1 - progress);
              }
            }
          }
          const d = clamp(diff / step, -2, 2);
          const node = slides[slideIndex];
          if (!node) continue;
          node.dataset.effect = "on";
          node.style.setProperty("--cf-d", d.toFixed(3));
          node.style.setProperty("--cf-a", Math.abs(d).toFixed(3));
        }
      });
    };
    update();
    api.on("scroll", update).on("reInit", update).on("slideFocus", update);
    return () => {
      api.off("scroll", update).off("reInit", update).off("slideFocus", update);
    };
  }, [api, reduced]);

  return (
    <>
      <span ref={anchor} hidden />
      <CarouselContent className={cn("py-6 [perspective:1200px]", className)} {...props} />
    </>
  );
}

export interface CoverflowCarouselItemProps extends React.ComponentProps<"div"> {
  /** Zero-based position: names the slide and marks the current one. */
  index: number;
}

/**
 * One slide, about two thirds of the width on phones and two fifths on
 * desktops. The scale and dimming use CSS variables set by the track, so they
 * follow a drag frame by frame.
 */
export function CoverflowCarouselItem({ index, className, children, ...props }: CoverflowCarouselItemProps) {
  const { depth } = React.use(CoverflowContext);
  const { api, labels, format } = useCarousel();
  const total = api?.slideNodes().length ?? 0;
  return (
    <CarouselItem
      index={index}
      aria-label={total ? labels.slidePosition(format(index + 1), format(total)) : undefined}
      data-slot="coverflow-carousel-item"
      className={cn("basis-[72%] sm:basis-[52%] lg:basis-[40%]", className)}
      {...props}
    >
      <div
        data-slot="coverflow-carousel-card"
        className={cn(
          "h-full origin-center will-change-transform",
          // distance 0 = centred: full size and ink; ±1 = neighbour: 86% and 72% opacity; floor 55%
          "in-data-[effect=on]:[scale:calc(1-min(var(--cf-a,0),1.5)*0.14)]",
          "in-data-[effect=on]:opacity-[max(0.55,calc(1-var(--cf-a,0)*0.28))]",
          depth === "deep" &&
            "in-data-[effect=on]:[transform:rotateY(calc(var(--cf-d,0)*-24deg))] rtl:in-data-[effect=on]:[transform:rotateY(calc(var(--cf-d,0)*24deg))]",
        )}
      >
        {children}
      </div>
    </CarouselItem>
  );
}
