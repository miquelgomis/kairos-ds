"use client";

import * as React from "react";
import useEmblaCarousel from "embla-carousel-react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { useCarousel } from "./carousel.tsx";
import { useLocale } from "./locale-provider.tsx";

interface ThumbnailsContextValue {
  register: (index: number, node: HTMLButtonElement | null) => void;
  focusIndex: (index: number) => void;
  count: number;
}

const ThumbnailsContext = React.createContext<ThumbnailsContextValue | null>(null);

export interface CarouselThumbnailsProps extends React.ComponentProps<"div"> {
  /** Strip direction. "vertical" sits beside the main slide (product pages on desktop). Default "horizontal". */
  orientation?: "horizontal" | "vertical";
  /** Name of the strip. Default "Choose image". */
  label?: string;
}

/**
 * A strip of thumbnails kept in step with the main `<Carousel>` it sits in.
 * The strip scrolls on its own (drag or wheel) and follows the main slide, so
 * the current thumbnail is always in view. Thumbnails are buttons in a
 * toolbar, the current one marked aria-current (no tab panel stands behind
 * them, so they are not tabs): arrow keys move and select, Home and End jump
 * to the ends.
 */
export function CarouselThumbnails({
  orientation = "horizontal",
  label = "Choose image",
  className,
  children,
  ...props
}: CarouselThumbnailsProps) {
  const { selected } = useCarousel();
  const direction = useDirection();
  const [viewportRef, thumbsApi] = useEmblaCarousel({
    axis: orientation === "horizontal" ? "x" : "y",
    dragFree: true,
    containScroll: "keepSnaps",
    direction,
  });
  const nodes = React.useRef(new Map<number, HTMLButtonElement>());
  const count = React.Children.count(children);

  React.useEffect(() => {
    thumbsApi?.scrollTo(selected);
  }, [thumbsApi, selected]);

  const value = React.useMemo<ThumbnailsContextValue>(
    () => ({
      register: (index, node) => {
        if (node) nodes.current.set(index, node);
        else nodes.current.delete(index);
      },
      focusIndex: (index) => nodes.current.get(index)?.focus(),
      count,
    }),
    [count],
  );

  return (
    <ThumbnailsContext value={value}>
      <div
        ref={viewportRef}
        data-slot="carousel-thumbnails"
        data-orientation={orientation}
        className={cn("overflow-hidden", orientation === "horizontal" ? "mt-3 w-full" : "h-full", className)}
        {...props}
      >
        <div
          role="toolbar"
          aria-label={label}
          aria-orientation={orientation}
          data-slot="carousel-thumbnails-list"
          className={cn("flex gap-2 p-1", orientation === "vertical" && "h-full flex-col")}
        >
          {children}
        </div>
      </div>
    </ThumbnailsContext>
  );
}

function useDirection(): "ltr" | "rtl" {
  const { api } = useCarousel();
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      if (!api) return () => {};
      api.on("reInit", onChange);
      return () => {
        api.off("reInit", onChange);
      };
    },
    [api],
  );
  // Read from the rendered root, so the server and the hydrating render say ltr.
  return React.useSyncExternalStore(
    subscribe,
    () => {
      const root = api?.rootNode();
      return root && getComputedStyle(root).direction === "rtl" ? "rtl" : "ltr";
    },
    () => "ltr",
  );
}

export interface CarouselThumbnailLabels {
  /** Name of a thumbnail whose alt is empty, by position: "Image 2 of 5" (numbers already in the locale). */
  position: (current: string, total: string) => string;
}

export const defaultCarouselThumbnailLabels: CarouselThumbnailLabels = {
  position: (current, total) => `Image ${current} of ${total}`,
};

export interface CarouselThumbnailProps extends Omit<React.ComponentProps<"button">, "children"> {
  /** Zero-based slide this thumbnail selects. */
  index: number;
  /** Small image file. */
  src?: string;
  /** Name of the thumbnail. Describe the picture: "Back of the watch". */
  alt: string;
  /** Custom content instead of an image (a colour swatch, a video frame). */
  children?: React.ReactNode;
  /** Words for translation; defaults in defaultCarouselThumbnailLabels. */
  labels?: Partial<CarouselThumbnailLabels>;
}

export function CarouselThumbnail({ index, src, alt, className, children, onClick, onKeyDown, labels: labelsProp, ...props }: CarouselThumbnailProps) {
  const { api, selected, orientation: mainOrientation } = useCarousel();
  const { locale } = useLocale();
  const ctx = React.use(ThumbnailsContext);
  if (!ctx) throw new Error("CarouselThumbnail must be used within <CarouselThumbnails>");
  const labels = { ...defaultCarouselThumbnailLabels, ...labelsProp };
  // An empty alt (decorative in the data) would leave a nameless button: name it by position instead.
  const name =
    typeof alt === "string" && alt.trim()
      ? alt
      : labels.position(formatNumber(index + 1, locale), formatNumber(ctx.count, locale));
  const current = index === selected;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const list = event.currentTarget.parentElement;
    const vertical = list?.getAttribute("aria-orientation") === "vertical";
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const prev = vertical ? "ArrowUp" : rtl ? "ArrowRight" : "ArrowLeft";
    const next = vertical ? "ArrowDown" : rtl ? "ArrowLeft" : "ArrowRight";
    let target: number | null = null;
    if (event.key === prev) target = Math.max(0, index - 1);
    else if (event.key === next) target = Math.min(ctx.count - 1, index + 1);
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = ctx.count - 1;
    if (target === null) return;
    event.preventDefault();
    api?.scrollTo(target);
    ctx.focusIndex(target);
  };

  return (
    <button
      ref={(node) => {
        ctx.register(index, node);
        return () => ctx.register(index, null);
      }}
      type="button"
      aria-current={current ? "true" : undefined}
      aria-label={name}
      tabIndex={current ? 0 : -1}
      data-slot="carousel-thumbnail"
      data-state={current ? "active" : "inactive"}
      data-main-orientation={mainOrientation}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) api?.scrollTo(index);
      }}
      onKeyDown={handleKeyDown}
      className={cn(
        "pressable relative size-16 shrink-0 cursor-pointer overflow-hidden rounded-lg bg-foreground/10 outline-none focus-ring",
        "opacity-60 transition-opacity motion-hover hover:opacity-100 aria-[current=true]:opacity-100",
        // the current thumbnail gets a 2px foreground frame, inside its edge so nothing shifts
        "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:border after:border-border after:content-['']",
        "aria-[current=true]:after:border-2 aria-[current=true]:after:border-foreground",
        "[&>img]:size-full [&>img]:object-cover",
        className,
      )}
      {...props}
    >
      {children ?? (src ? <img src={src} alt="" loading="lazy" decoding="async" draggable={false} /> : null)}
    </button>
  );
}
