"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from "../lib/icons.tsx";
import type { AspectRatioValue } from "./aspect-ratio.tsx";
import type { Responsive, Space } from "./box.tsx";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "./dialog.tsx";
import { Grid, type GridColumns } from "./grid.tsx";
import { Image } from "./image.tsx";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";

export interface GalleryImage {
  src: string;
  /** Describes the image. Also the button's name in the grid and the lightbox title. */
  alt: string;
  /** Shown under the image in the lightbox. */
  caption?: React.ReactNode;
  /** A smaller file for the grid. Defaults to src. */
  thumbnailSrc?: string;
  width?: number;
  height?: number;
}

export interface GalleryRenderContext {
  /** "thumbnail" in the grid, "lightbox" in the dialog. */
  variant: "thumbnail" | "lightbox";
  index: number;
}

/** Numbers come formatted in the locale. */
export interface GalleryLabels {
  /** Name of the list. The label prop wins. */
  list: string;
  /** "Image 2 of 5". */
  position: (current: string, total: string) => string;
  /** Spoken on moving to an image. */
  moved: (position: string, alt: string) => string;
  /** Lightbox title for an image without alt text. */
  image: string;
  /** Lightbox description; position is null when closed. */
  description: (position: string | null) => string;
  previous: string;
  next: string;
  close: string;
}

export const defaultGalleryLabels: GalleryLabels = {
  list: "Gallery",
  position: (current, total) => `Image ${current} of ${total}`,
  moved: (position, alt) => `${position}: ${alt}`,
  image: "Image",
  description: (position) =>
    `${position ? `${position}.` : ""} Use the left and right arrow keys to move between images.`,
  previous: "Previous image",
  next: "Next image",
  close: "Close",
};

export interface GalleryProps extends Omit<React.ComponentProps<"div">, "children"> {
  images: readonly GalleryImage[];
  /** Columns per breakpoint. Default `{ base: 2, md: 3 }`. */
  cols?: Responsive<GridColumns>;
  /** Fit as many columns as possible, none narrower than this. Overrides cols. */
  minItemWidth?: Responsive<Space>;
  /** Space between thumbnails. Default 2. */
  gap?: Responsive<Space>;
  /** Thumbnail ratio. Default "1:1". */
  ratio?: AspectRatioValue;
  /** Open images in a lightbox dialog. Default true. */
  lightbox?: boolean;
  /** Wrap around from the last image to the first. Default true. */
  loop?: boolean;
  /** Open image index (controlled); null when closed. */
  activeIndex?: number | null;
  onActiveIndexChange?: (index: number | null) => void;
  /**
   * Render each image yourself, e.g. with next/image. Return an element for
   * Image's asChild: `(img) => <NextImage src={img.src} alt={img.alt} fill sizes="33vw" />`.
   */
  renderImage?: (image: GalleryImage, context: GalleryRenderContext) => React.ReactElement;
  /** Accessible name for the list of images. Default "Gallery". */
  label?: string;
  /** Every string, for translation; label still wins. Defaults in defaultGalleryLabels. */
  labels?: Partial<GalleryLabels>;
}

/**
 * A responsive grid of images that open in a lightbox. In the lightbox the
 * arrow keys (or a swipe) move between images, Home and End jump to the ends,
 * Escape closes and focus returns to the thumbnail.
 */
export function Gallery({
  images,
  cols = { base: 2, md: 3 },
  minItemWidth,
  gap = 2,
  ratio = "1:1",
  lightbox = true,
  loop = true,
  activeIndex: activeProp,
  onActiveIndexChange,
  renderImage,
  label: labelProp,
  labels,
  className,
  ...props
}: GalleryProps) {
  const { locale } = useLocale();
  const t = { ...defaultGalleryLabels, ...labels };
  const label = labelProp ?? t.list;
  const position = (i: number) => t.position(formatNumber(i + 1, locale), formatNumber(images.length, locale));
  // Read in go() without making it change every render.
  const wording = React.useRef({ t, position });
  React.useLayoutEffect(() => {
    wording.current = { t, position };
  });
  const [uncontrolled, setUncontrolled] = React.useState<number | null>(null);
  const [announcement, setAnnouncement] = React.useState("");
  const count = images.length;
  const requested = activeProp !== undefined ? activeProp : uncontrolled;
  // A stale index (the list shrank) shows the last image; no images, or no number, keeps the lightbox closed.
  const active =
    requested === null || count === 0 || !Number.isFinite(requested)
      ? null
      : Math.max(0, Math.min(count - 1, Math.trunc(requested)));

  const setActive = React.useCallback(
    (index: number | null) => {
      if (activeProp === undefined) setUncontrolled(index);
      onActiveIndexChange?.(index);
    },
    [activeProp, onActiveIndexChange],
  );

  const go = React.useCallback(
    (index: number) => {
      if (count === 0) return;
      const next = loop ? (index + count) % count : Math.min(Math.max(index, 0), count - 1);
      if (next === active) return;
      setActive(next);
      const w = wording.current;
      setAnnouncement(w.t.moved(w.position(next), images[next]?.alt ?? ""));
    },
    [active, count, images, loop, setActive],
  );

  // Warm the neighbours so moving through the lightbox does not wait on the network.
  React.useEffect(() => {
    if (active === null || typeof window === "undefined") return;
    for (const offset of [1, -1]) {
      const neighbour = images[(active + offset + count) % count];
      if (neighbour) new window.Image().src = neighbour.src;
    }
  }, [active, images, count]);

  const swipeStart = React.useRef<number | null>(null);
  // The lightbox has no Radix trigger, so focus goes back by hand to the thumbnail of the last image shown.
  const gridRef = React.useRef<HTMLDivElement>(null);
  const lastShown = React.useRef<number | null>(null);
  React.useEffect(() => {
    if (active !== null) lastShown.current = active;
  }, [active]);
  const current = active !== null ? images[active] : undefined;
  const hasPrev = loop ? count > 1 : active !== null && active > 0;
  const hasNext = loop ? count > 1 : active !== null && active < count - 1;

  const media = (image: GalleryImage, index: number, variant: GalleryRenderContext["variant"]) => {
    const custom = renderImage?.(image, { variant, index });
    if (variant === "thumbnail") {
      return custom ? (
        <Image ratio={ratio} rounded="none" asChild alt={image.alt}>{custom}</Image>
      ) : (
        <Image ratio={ratio} rounded="none" src={image.thumbnailSrc ?? image.src} alt={image.alt} width={image.width} height={image.height} loading="lazy" decoding="async" />
      );
    }
    return custom ?? (
      <img
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        className="max-h-[calc(100dvh-10rem)] w-auto max-w-full object-contain"
      />
    );
  };

  return (
    <div data-slot="gallery" className={cn("min-w-0", className)} {...props}>
      <Grid as="ul" ref={gridRef} aria-label={label} cols={minItemWidth ? undefined : cols} minItemWidth={minItemWidth} gap={gap}>
        {images.map((image, index) => (
          <li key={`${image.src}-${index}`} data-slot="gallery-item" className="min-w-0">
            {lightbox ? (
              <button
                type="button"
                data-slot="gallery-trigger"
                aria-haspopup="dialog"
                // an empty alt (a decorative picture) would leave the button nameless
                aria-label={image.alt?.trim() ? undefined : position(index)}
                onClick={() => {
                  setAnnouncement("");
                  setActive(index);
                }}
                className="group/gallery-trigger block w-full cursor-zoom-in overflow-hidden rounded-xl focus-ring"
              >
                <span className="block transition-[scale,opacity] motion-hover group-hover/gallery-trigger:opacity-90">{media(image, index, "thumbnail")}</span>
              </button>
            ) : (
              <div className="overflow-hidden rounded-xl">{media(image, index, "thumbnail")}</div>
            )}
          </li>
        ))}
      </Grid>

      {lightbox ? (
        <Dialog open={active !== null} onOpenChange={(open) => !open && setActive(null)}>
          <DialogContent
            data-slot="gallery-lightbox"
            showClose={false}
            className="w-[calc(100%-2rem)] max-w-5xl gap-0 overflow-hidden p-0"
            onCloseAutoFocus={(event) => {
              const thumb = lastShown.current === null ? null : gridRef.current?.querySelectorAll<HTMLElement>("[data-slot=gallery-trigger]")[lastShown.current];
              if (!thumb) return;
              event.preventDefault();
              thumb.focus();
            }}
            onKeyDown={(event) => {
              if (active === null) return;
              // Next is the arrow pointing the way the text reads: ArrowLeft in RTL.
              const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
              if (event.key === (rtl ? "ArrowLeft" : "ArrowRight")) go(active + 1);
              else if (event.key === (rtl ? "ArrowRight" : "ArrowLeft")) go(active - 1);
              else if (event.key === "Home") go(0);
              else if (event.key === "End") go(count - 1);
              else return;
              event.preventDefault();
            }}
          >
            <DialogTitle className="sr-only">{current?.alt ?? t.image}</DialogTitle>
            <DialogDescription className="sr-only">
              {t.description(active !== null ? position(active) : null)}
            </DialogDescription>
            <div
              data-slot="gallery-stage"
              className="relative grid min-h-48 touch-pan-y place-items-center bg-background"
              onPointerDown={(event) => {
                swipeStart.current = event.clientX;
              }}
              onPointerUp={(event) => {
                if (swipeStart.current === null || active === null) return;
                const delta = event.clientX - swipeStart.current;
                swipeStart.current = null;
                // A swipe against the reading direction brings the next image.
                const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
                if (Math.abs(delta) > 48) go(active + ((delta < 0) !== rtl ? 1 : -1));
              }}
            >
              {current && active !== null ? (
                <div key={active} className="grid size-full place-items-center animate-fade-in">
                  {media(current, active, "lightbox")}
                </div>
              ) : null}
            </div>
            <div data-slot="gallery-bar" className="flex min-h-12 items-center gap-3 border-t border-border px-3 py-2">
              <span className="shrink-0 text-caption font-semibold text-muted-foreground tabular-nums" aria-hidden="true">
                {active !== null ? `${active + 1} / ${count}` : null}
              </span>
              <div data-slot="gallery-caption" className="min-w-0 flex-1 truncate text-body-sm text-foreground">
                {current?.caption}
              </div>
              <div className="flex shrink-0 gap-1">
                <GalleryNav label={t.previous} disabled={!hasPrev} onClick={() => active !== null && go(active - 1)}>
                  <ChevronLeftIcon className="size-4 rtl:-scale-x-100" />
                </GalleryNav>
                <GalleryNav label={t.next} disabled={!hasNext} onClick={() => active !== null && go(active + 1)}>
                  <ChevronRightIcon className="size-4 rtl:-scale-x-100" />
                </GalleryNav>
                <span aria-hidden="true" className="mx-1 my-2 w-px bg-border" />
                <DialogClose asChild>
                  <GalleryNav label={t.close}>

                    <CloseIcon className="size-4" />
                  </GalleryNav>
                </DialogClose>
              </div>
            </div>
            <span className="sr-only" aria-live="polite">{announcement}</span>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}

function GalleryNav({ label, ...props }: React.ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      data-slot="gallery-nav"
      className="grid size-9 place-content-center rounded-full text-muted-foreground pressable hover:bg-accent hover:text-foreground focus-ring disabled:pointer-events-none disabled:opacity-40"
      {...props}
    />
  );
}
