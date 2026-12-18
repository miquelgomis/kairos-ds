"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber, formatPercent } from "../lib/format.ts";
import { Slot } from "../lib/slot.tsx";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, ZoomInIcon, ZoomOutIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { Carousel, CarouselContent, CarouselItem, useCarousel, type CarouselApi, type CarouselLabels } from "./carousel.tsx";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "./dialog.tsx";
import { useLocale } from "./locale-provider.tsx";

export interface LightboxImage {
  src: string;
  /** Describes the picture. Also its name in the viewer. */
  alt: string;
  /** Shown under the picture and announced with it. */
  caption?: React.ReactNode;
  srcSet?: string;
  /** Intrinsic size, so the frame reserves the right space before the file arrives. */
  width?: number;
  height?: number;
}

interface LightboxContextValue {
  open: (index: number) => void;
  register: (index: number, node: HTMLElement | null) => void;
}

const LightboxContext = React.createContext<LightboxContextValue | null>(null);

export interface LightboxCarouselLabels {
  /** Name of the viewer, when `label` is not given. */
  label: string;
  /** Read when the viewer opens. */
  description: string;
  zoomOut: string;
  zoom: string;
  zoomIn: string;
  close: string;
  /** Spoken by the counter: "1 of 12" (numbers formatted in the locale). */
  position: (index: string, total: string) => string;
  /** Spoken as the image changes: "Oak floor, 2 of 12. ". */
  caption: (alt: string, index: string, total: string) => string;
  /** Previous / Next and slide words of the inner carousel. */
  carousel?: Partial<CarouselLabels>;
}

export const defaultLightboxCarouselLabels: LightboxCarouselLabels = {
  label: "Image viewer",
  description: "Use the arrow keys to move between images, plus and minus to zoom, 0 to reset the zoom, Escape to close. When zoomed, the arrow keys move the picture.",
  zoomOut: "Zoom out",
  zoom: "Zoom",
  zoomIn: "Zoom in",
  close: "Close",
  position: (index, total) => `${index} of ${total}`,
  caption: (alt, index, total) => `${alt}, ${index} of ${total}. `,
};

export interface LightboxCarouselProps {
  images: readonly LightboxImage[];
  /** Name of the viewer, e.g. "Photos of the flat". Default labels.label ("Image viewer"). */
  label?: string;
  /** Every string, for translation; numbers arrive formatted in the locale. Defaults in defaultLightboxCarouselLabels. */
  labels?: Partial<LightboxCarouselLabels>;
  /** Open image (controlled); null when closed. */
  activeIndex?: number | null;
  defaultActiveIndex?: number | null;
  onActiveIndexChange?: (index: number | null) => void;
  /** Wrap from the last image to the first. Default true. */
  loop?: boolean;
  /** Largest zoom. Default 4. */
  maxZoom?: number;
  /** The triggers (thumbnails). */
  children?: React.ReactNode;
}

const ZOOM_STEPS = [1, 1.5, 2, 3, 4, 6, 8];

/**
 * A full-screen viewer for a set of images. Swipe or use the arrow keys to
 * move, pinch, double-tap, Ctrl + wheel or the + and − keys to zoom, drag to
 * pan a zoomed picture, Escape to close. Focus returns to the thumbnail of
 * the image you were looking at, not the one you opened.
 */
export function LightboxCarousel({
  images,
  label: labelProp,
  labels: labelsProp,
  activeIndex: activeProp,
  defaultActiveIndex = null,
  onActiveIndexChange,
  loop = true,
  maxZoom: maxZoomProp = 4,
  children,
}: LightboxCarouselProps) {
  // NaN would leave Zoom in looking enabled and doing nothing, and + would scale by NaN
  const maxZoom = Number.isFinite(maxZoomProp) ? Math.max(1, maxZoomProp) : 4;
  const { locale } = useLocale();
  const labels = { ...defaultLightboxCarouselLabels, ...labelsProp };
  const label = labelProp ?? labels.label;
  const [internal, setInternal] = React.useState<number | null>(defaultActiveIndex);
  const requested = activeProp === undefined ? internal : activeProp;
  // A stale index (the list shrank) opens the last image; no images, or no number, keeps the viewer closed.
  const active =
    requested === null || images.length === 0 || !Number.isFinite(requested)
      ? null
      : Math.max(0, Math.min(images.length - 1, Math.trunc(requested)));
  const triggers = React.useRef(new Map<number, HTMLElement>());
  const lastIndex = React.useRef(0);
  const [api, setApi] = React.useState<CarouselApi>();
  const [zoom, setZoom] = React.useState(1);
  const [pan, setPan] = React.useState({ x: 0, y: 0 });
  // The picture shown, measured to keep a zoomed picture from being panned off the stage.
  const imageRef = React.useRef<HTMLImageElement | null>(null);
  React.useLayoutEffect(() => {
    if (active !== null) lastIndex.current = active;
  }, [active]);

  const setActive = React.useCallback(
    (next: number | null) => {
      if (next !== null) lastIndex.current = next;
      if (activeProp === undefined) setInternal(next);
      onActiveIndexChange?.(next);
    },
    [activeProp, onActiveIndexChange],
  );

  const context = React.useMemo<LightboxContextValue>(
    () => ({
      open: (index) => setActive(index),
      register: (index, node) => {
        if (node) triggers.current.set(index, node);
        else triggers.current.delete(index);
      },
    }),
    [setActive],
  );

  // Keep the parent's index in step with swipes and keys.
  React.useEffect(() => {
    if (!api) return;
    const onSelect = () => {
      const i = api.selectedScrollSnap();
      setZoom(1);
      setPan({ x: 0, y: 0 });
      if (i !== active) setActive(i);
    };
    api.on("select", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api, active, setActive]);

  // An index changed from outside (controlled) moves the carousel.
  React.useEffect(() => {
    if (api && active !== null && api.selectedScrollSnap() !== active) api.scrollTo(active, true);
  }, [api, active]);

  const zoomTo = React.useCallback(
    (next: number) => {
      if (!Number.isFinite(next)) return;
      const clamped = Math.max(1, Math.min(maxZoom, next));
      setZoom(clamped);
      if (clamped === 1) setPan({ x: 0, y: 0 });
      else setPan((p) => boundPan({ x: (p.x * clamped) / Math.max(zoom, 1), y: (p.y * clamped) / Math.max(zoom, 1) }, clamped, imageRef.current));
    },
    [maxZoom, zoom],
  );
  const zoomIn = () => zoomTo(ZOOM_STEPS.find((s) => s > zoom + 0.01) ?? maxZoom);
  const zoomOut = () => zoomTo([...ZOOM_STEPS].reverse().find((s) => s < zoom - 0.01) ?? 1);

  // While closing (active is null) keep showing the last slide.
  const [lastShown, setLastShown] = React.useState(active ?? 0);
  if (active !== null && active !== lastShown) setLastShown(active);
  const index = active ?? lastShown;

  // Stable options: changing them re-initialises Embla, which would jump.
  const zoomRef = React.useRef(zoom);
  React.useLayoutEffect(() => {
    zoomRef.current = zoom;
  });
  const watchDrag = React.useCallback(() => zoomRef.current === 1, []);
  const panBy = React.useCallback((dx: number, dy: number) => {
    setPan((p) => boundPan({ x: p.x + dx, y: p.y + dy }, zoomRef.current, imageRef.current));
  }, []);
  // Where Embla starts: the image that opened the viewer, captured when it opens.
  const [openedAt, setOpenedAt] = React.useState(active ?? 0);
  const [prevActive, setPrevActive] = React.useState(active);
  if (active !== prevActive) {
    setPrevActive(active);
    if (prevActive === null && active !== null) setOpenedAt(active);
  }
  const opts = React.useMemo(() => ({ startIndex: openedAt, loop, watchDrag, duration: 22 }), [openedAt, loop, watchDrag]);

  const onKeyDownCapture = (event: React.KeyboardEvent) => {
    if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      zoomIn();
    } else if (event.key === "-" || event.key === "_") {
      event.preventDefault();
      zoomOut();
    } else if (event.key === "0") {
      event.preventDefault();
      zoomTo(1);
    } else if (zoom > 1 && event.key.startsWith("Arrow")) {
      // zoomed: arrows pan instead of turning the page
      event.preventDefault();
      event.stopPropagation();
      const d = 60;
      panBy(
        event.key === "ArrowLeft" ? d : event.key === "ArrowRight" ? -d : 0,
        event.key === "ArrowUp" ? d : event.key === "ArrowDown" ? -d : 0,
      );
    }
  };

  return (
    <LightboxContext value={context}>
      {children}
      <Dialog
        open={active !== null}
        onOpenChange={(open) => {
          if (open) return;
          setActive(null);
          setApi(undefined);
          setZoom(1);
          setPan({ x: 0, y: 0 });
        }}
      >
        <DialogContent
          showClose={false}
          data-slot="lightbox-carousel"
          onKeyDownCapture={onKeyDownCapture}
          onCloseAutoFocus={(event) => {
            const trigger = triggers.current.get(lastIndex.current);
            if (trigger) {
              event.preventDefault();
              trigger.focus();
            }
          }}
          className="m-0 flex h-dvh max-h-none w-screen max-w-none flex-col gap-0 overflow-hidden rounded-none border-0 bg-background p-0 sm:m-0"
        >
          <DialogTitle className="sr-only">{label}</DialogTitle>
          <DialogDescription className="sr-only">{labels.description}</DialogDescription>
          <Carousel
            label={label}
            labels={labels.carousel}
            setApi={setApi}
            opts={opts}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div data-slot="lightbox-carousel-toolbar" className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3 sm:px-4">
              <LightboxCounter position={labels.position} />
              <div className="ms-auto flex items-center gap-1">
                <Button variant="ghost" size="icon" aria-label={labels.zoomOut} aria-disabled={zoom <= 1 || undefined} onClick={() => zoom > 1 && zoomOut()} className="aria-disabled:opacity-50">
                  <ZoomOutIcon />
                </Button>
                <output
                  data-slot="lightbox-carousel-zoom"
                  aria-label={labels.zoom}
                  className="min-w-12 text-center text-caption font-semibold tabular-nums text-muted-foreground"
                >
                  {formatPercent(Math.round(zoom * 100) / 100, locale, { maximumFractionDigits: 0 })}
                </output>
                <Button variant="ghost" size="icon" aria-label={labels.zoomIn} aria-disabled={zoom >= maxZoom || undefined} onClick={() => zoom < maxZoom && zoomIn()} className="aria-disabled:opacity-50">
                  <ZoomInIcon />
                </Button>
                <span aria-hidden="true" className="mx-1 h-5 w-px bg-border" />
                <DialogClose asChild>
                  <Button variant="ghost" size="icon" aria-label={labels.close}>
                    <CloseIcon />
                  </Button>
                </DialogClose>
              </div>
            </div>
            <div data-slot="lightbox-carousel-stage-frame" className="relative min-h-0 flex-1 [&>[data-slot=carousel-viewport]]:h-full">
              <CarouselContent className="ml-0 h-full rtl:mr-0">
                {images.map((image, i) => (
                  <LightboxSlide
                    key={image.src + i}
                    image={image}
                    index={i}
                    zoom={i === index ? zoom : 1}
                    pan={i === index ? pan : { x: 0, y: 0 }}
                    onPan={panBy}
                    imageRef={i === index ? imageRef : undefined}
                    onZoom={zoomTo}
                    maxZoom={maxZoom}
                    near={Math.abs(i - index) <= 1 || (loop && Math.abs(i - index) === images.length - 1)}
                  />
                ))}
              </CarouselContent>
              <LightboxArrow side="previous" />
              <LightboxArrow side="next" />
            </div>
            <LightboxCaption images={images} caption={labels.caption} />
          </Carousel>
        </DialogContent>
      </Dialog>
    </LightboxContext>
  );
}

function LightboxCounter({ position }: { position: LightboxCarouselLabels["position"] }) {
  const { selected, count, format } = useCarousel();
  const { locale } = useLocale();
  const padded = (n: number) => formatNumber(n, locale, { minimumIntegerDigits: 2 });
  return (
    <span data-slot="lightbox-carousel-counter" className="ps-1 text-label tabular-nums text-muted-foreground">
      <span className="sr-only">{position(format(selected + 1), format(count))}</span>
      <span aria-hidden="true">
        <span className="text-foreground">{padded(selected + 1)}</span> / {padded(count)}
      </span>
    </span>
  );
}

function LightboxCaption({ images, caption }: { images: readonly LightboxImage[]; caption: LightboxCarouselLabels["caption"] }) {
  const { selected, count, format } = useCarousel();
  const image = images[selected];
  return (
    <div
      data-slot="lightbox-carousel-caption"
      aria-live="polite"
      aria-atomic="true"
      className="flex min-h-14 shrink-0 items-center justify-center border-t border-border px-4 py-3 text-center text-body-sm text-muted-foreground"
    >
      <p className="max-w-prose text-pretty">
        <span className="sr-only">{caption(image?.alt ?? "", format(selected + 1), format(count))}</span>
        {image?.caption}
      </p>
    </div>
  );
}

function LightboxArrow({ side }: { side: "previous" | "next" }) {
  const { scrollPrev, scrollNext, canScrollPrev, canScrollNext, labels } = useCarousel();
  const can = side === "previous" ? canScrollPrev : canScrollNext;
  return (
    <Button
      variant="outline"
      size="icon"
      data-slot={`lightbox-carousel-${side}`}
      aria-label={side === "previous" ? labels.previous : labels.next}
      aria-disabled={!can || undefined}
      onClick={() => can && (side === "previous" ? scrollPrev() : scrollNext())}
      className={cn(
        "absolute top-1/2 -mt-5 hidden size-10 rounded-full border-border bg-card shadow-sm hover:bg-raised aria-disabled:opacity-50 sm:inline-flex",
        side === "previous" ? "start-4" : "end-4",
      )}
    >
      {side === "previous" ? <ChevronLeftIcon className="rtl:rotate-180" /> : <ChevronRightIcon className="rtl:rotate-180" />}
    </Button>
  );
}

interface LightboxSlideProps {
  image: LightboxImage;
  index: number;
  zoom: number;
  pan: { x: number; y: number };
  onPan: (dx: number, dy: number) => void;
  onZoom: (zoom: number) => void;
  maxZoom: number;
  near: boolean;
  /** Given to the slide on show, so the viewer can measure its picture. */
  imageRef?: React.RefObject<HTMLImageElement | null>;
}

/**
 * Keeps a zoomed picture over the stage: it may move only as far as its
 * enlarged edges reach, so it never slides out of sight.
 */
function boundPan(pan: { x: number; y: number }, zoom: number, image: HTMLImageElement | null) {
  const maxX = Math.max(0, ((zoom - 1) * (image?.offsetWidth ?? 0)) / 2);
  const maxY = Math.max(0, ((zoom - 1) * (image?.offsetHeight ?? 0)) / 2);
  return { x: Math.max(-maxX, Math.min(maxX, pan.x)), y: Math.max(-maxY, Math.min(maxY, pan.y)) };
}

function LightboxSlide({ image, index, zoom, pan, onPan, onZoom, maxZoom, near, imageRef }: LightboxSlideProps) {
  // Once near, the image stays mounted.
  const [seen, setSeen] = React.useState(near);
  if (near && !seen) setSeen(true);
  const pointers = React.useRef(new Map<number, { x: number; y: number }>());
  const pinch = React.useRef<{ dist: number; zoom: number } | null>(null);
  const lastTap = React.useRef(0);
  const [gesturing, setGesturing] = React.useState(false);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a!.x - b!.x, a!.y - b!.y) || 1, zoom };
      setGesturing(true);
    } else if (zoom > 1) {
      setGesturing(true);
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const prev = pointers.current.get(event.pointerId);
    if (!prev) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pinch.current && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      onZoom(pinch.current.zoom * (dist / pinch.current.dist));
      return;
    }
    if (zoom > 1) onPan(event.clientX - prev.x, event.clientY - prev.y);
  };

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = pointers.current.get(event.pointerId);
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 0) setGesturing(false);
    // double-tap toggles 2×
    if (start && event.pointerType !== "mouse") {
      const now = Date.now();
      if (now - lastTap.current < 280) {
        onZoom(zoom > 1 ? 1 : Math.min(2, maxZoom));
        lastTap.current = 0;
      } else lastTap.current = now;
    }
  };

  return (
    <CarouselItem
      index={index}
      data-slot="lightbox-carousel-slide"
      className="h-full pl-0 rtl:pr-0"
    >
      <figure className="m-0 grid size-full place-items-center overflow-hidden p-4 sm:px-20">
        <div
          data-slot="lightbox-carousel-stage"
          data-zoomed={zoom > 1 || undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onDoubleClick={() => onZoom(zoom > 1 ? 1 : Math.min(2, maxZoom))}
          onWheel={(event) => {
            if (!event.ctrlKey && zoom === 1) return;
            if (event.ctrlKey) onZoom(zoom * (event.deltaY < 0 ? 1.1 : 0.9));
            else onPan(-event.deltaX, -event.deltaY);
          }}
          className={cn(
            "grid size-full place-items-center",
            zoom > 1 ? "cursor-grab touch-none active:cursor-grabbing" : "cursor-zoom-in touch-pan-y",
          )}
        >
          {seen ? (
            <img
              ref={imageRef}
              src={image.src}
              srcSet={image.srcSet}
              alt={image.alt}
              width={image.width}
              height={image.height}
              loading={near ? "eager" : "lazy"}
              decoding="async"
              draggable={false}
              style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
              className={cn(
                "max-h-full max-w-full object-contain select-none",
                !gesturing && "transition-transform motion-layout",
              )}
            />
          ) : (
            <span aria-hidden="true" className="block size-full" />
          )}
        </div>
      </figure>
    </CarouselItem>
  );
}

export interface LightboxCarouselTriggerProps extends React.ComponentProps<"button"> {
  /** The image this opens. */
  index: number;
  asChild?: boolean;
}

/** Opens the viewer at an image. Wrap a thumbnail; its name should say what opens ("Open photo 3: the kitchen"). */
export function LightboxCarouselTrigger({ index, asChild = false, className, onClick, ...props }: LightboxCarouselTriggerProps) {
  const ctx = React.use(LightboxContext);
  if (!ctx) throw new Error("LightboxCarouselTrigger must be used within <LightboxCarousel>");
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      ref={(node: HTMLElement | null) => {
        ctx.register(index, node);
        return () => ctx.register(index, null);
      }}
      type={asChild ? undefined : "button"}
      data-slot="lightbox-carousel-trigger"
      aria-haspopup="dialog"
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (!event.defaultPrevented) ctx.open(index);
      }}
      className={cn("block cursor-zoom-in overflow-hidden rounded-xl bg-foreground/10 focus-ring [&>img]:size-full [&>img]:object-cover", className)}
      {...(props as React.HTMLAttributes<HTMLElement>)}
    />
  );
}
