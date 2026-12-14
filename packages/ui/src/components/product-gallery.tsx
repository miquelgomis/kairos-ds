"use client";

import * as React from "react";
import useEmblaCarousel from "embla-carousel-react";
import { cn } from "../lib/cn.ts";
import { ChevronLeftIcon, ChevronRightIcon } from "../lib/icons.tsx";

export interface ProductGalleryImage {
  src: string;
  alt: string;
  srcSet?: string;
  /** Larger file for the zoom. Defaults to src. */
  zoomSrc?: string;
  /** Smaller file for the thumbnail. Defaults to src. */
  thumbSrc?: string;
}

type GalleryContextValue = {
  images: readonly ProductGalleryImage[];
  index: number;
  select: (index: number) => void;
  zoom: "hover" | "click" | "none";
  ratio: number;
  label: string;
  viewportRef: (node: HTMLElement | null) => void;
  zoomed: boolean;
  setZoomed: (zoomed: boolean) => void;
};

const GalleryContext = React.createContext<GalleryContextValue | null>(null);

function useGallery() {
  const ctx = React.use(GalleryContext);
  if (!ctx) throw new Error("ProductGallery parts must be used within <ProductGallery>");
  return ctx;
}

export interface ProductGalleryProps extends Omit<React.ComponentProps<"section">, "onChange"> {
  images: readonly ProductGalleryImage[];
  /** Accessible name. Default "Product images". */
  label?: string;
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /**
   * "hover": a magnifier follows the pointer (fine pointers).
   * "click": click or Enter toggles a 2× zoom you pan by moving; Escape leaves.
   * Default "click".
   */
  zoom?: "hover" | "click" | "none";
  /** Image ratio, width ÷ height. Default 4/5. */
  ratio?: number;
  /** Where the thumbnails sit when you use the default layout. Default "bottom". */
  thumbnails?: "bottom" | "left" | "none";
}

/**
 * The product's images: a main view that swipes on touch, thumbnails that
 * say which one is shown, arrow keys to move, and a zoom that magnifies in
 * place instead of opening a second viewer. Pass children to lay the parts
 * out yourself.
 */
export function ProductGallery({
  images,
  label = "Product images",
  index: indexProp,
  defaultIndex = 0,
  onIndexChange,
  zoom = "click",
  ratio = 4 / 5,
  thumbnails = "bottom",
  className,
  children,
  ...props
}: ProductGalleryProps) {
  const [internal, setInternal] = React.useState(defaultIndex);
  const index = indexProp ?? internal;
  const [zoomed, setZoomed] = React.useState(false);
  const [viewportRef, api] = useEmblaCarousel({ loop: false, watchDrag: !zoomed, startIndex: defaultIndex });

  const select = React.useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(images.length - 1, next));
      setZoomed(false);
      if (indexProp === undefined) setInternal(clamped);
      onIndexChange?.(clamped);
    },
    [images.length, indexProp, onIndexChange],
  );

  // embla → state (swipes)
  React.useEffect(() => {
    if (!api) return;
    const onSelect = () => {
      const snap = api.selectedScrollSnap();
      if (snap !== index) select(snap);
    };
    api.on("select", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api, index, select]);

  // state → embla (thumbnails, keys, controlled index)
  React.useEffect(() => {
    if (api && api.selectedScrollSnap() !== index) api.scrollTo(index);
  }, [api, index]);

  const ctx: GalleryContextValue = { images, index, select, zoom, ratio, label, viewportRef, zoomed, setZoomed };

  return (
    <GalleryContext value={ctx}>
      <section
        data-slot="product-gallery"
        data-thumbnails={thumbnails}
        aria-roledescription="carousel"
        aria-label={label}
        className={cn(
          "grid gap-3",
          thumbnails === "left" && "sm:grid-cols-[4.5rem_1fr] sm:[&>[data-slot=product-gallery-thumbnails]]:order-first sm:[&>[data-slot=product-gallery-thumbnails]]:flex-col sm:[&>[data-slot=product-gallery-thumbnails]]:content-start",
          className,
        )}
        {...props}
      >
        {children ?? (
          <>
            <ProductGalleryMain />
            {thumbnails !== "none" && images.length > 1 ? <ProductGalleryThumbnails /> : null}
          </>
        )}
      </section>
    </GalleryContext>
  );
}

/** The large image: swipe, arrow keys, zoom. */
export function ProductGalleryMain({ className, ...props }: React.ComponentProps<"div">) {
  const { images, index, select, zoom, ratio, viewportRef, zoomed, setZoomed } = useGallery();
  const [origin, setOrigin] = React.useState({ x: 50, y: 50 });
  const [hovering, setHovering] = React.useState(false);
  const count = images.length;

  const track = (event: React.PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setOrigin({
      x: Math.min(100, Math.max(0, ((event.clientX - rect.left) / rect.width) * 100)),
      y: Math.min(100, Math.max(0, ((event.clientY - rect.top) / rect.height) * 100)),
    });
  };

  const magnified = zoom === "click" ? zoomed : zoom === "hover" && hovering;

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    if (event.key === (rtl ? "ArrowRight" : "ArrowLeft")) {
      event.preventDefault();
      select(index - 1);
    } else if (event.key === (rtl ? "ArrowLeft" : "ArrowRight")) {
      event.preventDefault();
      select(index + 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      select(0);
    } else if (event.key === "End") {
      event.preventDefault();
      select(count - 1);
    } else if (zoom === "click" && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      setZoomed(!zoomed);
    } else if (event.key === "Escape" && zoomed) {
      event.preventDefault();
      setZoomed(false);
    }
  };

  return (
    <div data-slot="product-gallery-main" className={cn("group/main relative self-start", className)} {...props}>
      <div
        ref={viewportRef}
        data-slot="product-gallery-viewport"
        tabIndex={0}
        role="group"
        aria-label={zoom === "click" ? `Image ${index + 1} of ${count}. Arrow keys to browse, Enter to ${zoomed ? "zoom out" : "zoom in"}.` : `Image ${index + 1} of ${count}. Arrow keys to browse.`}
        onKeyDown={onKeyDown}
        className="focus-ring overflow-hidden rounded-2xl bg-foreground/10 outline-none"
      >
        <div data-slot="product-gallery-track" className="flex touch-pan-y">
          {images.map((image, i) => {
            const active = i === index;
            return (
              <div
                key={image.src + i}
                data-slot="product-gallery-slide"
                data-state={active ? "active" : "inactive"}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${count}`}
                aria-hidden={active ? undefined : true}
                className="relative min-w-0 shrink-0 grow-0 basis-full overflow-hidden"
                style={{ aspectRatio: String(ratio) }}
                onPointerEnter={(e) => e.pointerType === "mouse" && setHovering(true)}
                onPointerLeave={() => {
                  setHovering(false);
                  if (zoom === "click") setZoomed(false);
                }}
                onPointerMove={active && zoom !== "none" ? track : undefined}
                onClick={(event) => {
                  if (zoom !== "click" || !active) return;
                  track(event as unknown as React.PointerEvent<HTMLElement>);
                  setZoomed(!zoomed);
                }}
              >
                <img
                  src={image.src}
                  srcSet={image.srcSet}
                  alt={image.alt}
                  draggable={false}
                  loading={i === 0 ? "eager" : "lazy"}
                  decoding="async"
                  className="absolute inset-0 size-full object-cover select-none"
                />
                {active && zoom !== "none" ? (
                  <img
                    data-slot="product-gallery-zoom"
                    data-state={magnified ? "on" : "off"}
                    src={image.zoomSrc ?? image.src}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className={cn(
                      "pointer-events-none absolute inset-0 size-full object-cover select-none",
                      "transition-[opacity,scale] motion-layout",
                      magnified ? "scale-200 opacity-100" : "scale-100 opacity-0",
                    )}
                    style={{ transformOrigin: `${origin.x}% ${origin.y}%` }}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
      {zoom === "click" ? (
        <style href="kairos-gallery-cursor" precedence="default">
          {`[data-slot=product-gallery-slide][data-state=active]{cursor:zoom-in}[data-slot=product-gallery-main]:has([data-slot=product-gallery-zoom][data-state=on]) [data-slot=product-gallery-slide]{cursor:zoom-out}`}
        </style>
      ) : null}
      {count > 1 ? (
        <>
          <GalleryArrow direction="prev" disabled={index === 0} onClick={() => select(index - 1)} />
          <GalleryArrow direction="next" disabled={index === count - 1} onClick={() => select(index + 1)} />
          <ProductGalleryCounter className="absolute bottom-3 left-3" />
        </>
      ) : null}
    </div>
  );
}

function GalleryArrow({ direction, ...props }: React.ComponentProps<"button"> & { direction: "prev" | "next" }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      data-slot={`product-gallery-${direction}`}
      aria-label={direction === "prev" ? "Previous image" : "Next image"}
      className={cn(
        "pressable absolute top-1/2 grid size-9 -translate-y-1/2 place-content-center rounded-full border border-border bg-card text-foreground shadow-sm",
        "hover:bg-raised disabled:pointer-events-none disabled:opacity-0",
        "transition-opacity motion-hover [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/main:opacity-100",
        "max-sm:hidden",
        direction === "prev" ? "left-3" : "right-3",
      )}
      {...props}
    >
      {direction === "prev" ? <ChevronLeftIcon className="size-4" /> : <ChevronRightIcon className="size-4" />}
    </button>
  );
}

/** "2 / 5" as a small pill; politely announced when it changes. */
export function ProductGalleryCounter({ className, ...props }: React.ComponentProps<"span">) {
  const { index, images } = useGallery();
  return (
    <span
      data-slot="product-gallery-counter"
      aria-live="polite"
      aria-atomic="true"
      className={cn("inline-flex h-6 items-center rounded-full border border-border bg-card px-2.5 text-caption font-semibold text-foreground tabular-nums", className)}
      {...props}
    >
      <span className="sr-only">Image </span>
      {index + 1}
      <span aria-hidden="true"> / </span>
      <span className="sr-only"> of </span>
      {images.length}
    </span>
  );
}

/**
 * Thumbnails: one tab stop; arrow keys move between them and show the image.
 * The current one carries aria-current and a 2px foreground frame.
 */
export function ProductGalleryThumbnails({ className, ...props }: React.ComponentProps<"div">) {
  const { images, index, select } = useGallery();
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const vertical = getComputedStyle(event.currentTarget).flexDirection === "column";
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const prev = vertical ? "ArrowUp" : rtl ? "ArrowRight" : "ArrowLeft";
    const next = vertical ? "ArrowDown" : rtl ? "ArrowLeft" : "ArrowRight";
    let target: number | undefined;
    if (event.key === prev) target = index - 1;
    else if (event.key === next) target = index + 1;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = images.length - 1;
    if (target === undefined) return;
    event.preventDefault();
    const clamped = Math.max(0, Math.min(images.length - 1, target));
    select(clamped);
    refs.current[clamped]?.focus();
  };

  return (
    <div
      data-slot="product-gallery-thumbnails"
      role="group"
      aria-label="Choose image"
      onKeyDown={onKeyDown}
      className={cn("flex gap-2 overflow-x-auto p-1 [scrollbar-width:none]", className)}
      {...props}
    >
      {images.map((image, i) => {
        const current = i === index;
        return (
          <button
            key={image.src + i}
            ref={(node) => {
              refs.current[i] = node;
            }}
            type="button"
            data-slot="product-gallery-thumbnail"
            data-state={current ? "active" : "inactive"}
            aria-current={current ? "true" : undefined}
            aria-label={`Image ${i + 1}: ${image.alt}`}
            tabIndex={current ? 0 : -1}
            onClick={() => select(i)}
            className={cn(
              "pressable focus-ring relative size-16 shrink-0 overflow-hidden rounded-lg bg-foreground/10",
              // the current image: a 2px foreground frame drawn inside the thumbnail
              "after:absolute after:inset-0 after:rounded-lg after:border-2 after:border-transparent after:transition-colors after:motion-hover",
              "data-[state=active]:after:border-foreground data-[state=inactive]:opacity-70 hover:opacity-100",
            )}
          >
            <img src={image.thumbSrc ?? image.src} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
          </button>
        );
      })}
    </div>
  );
}
