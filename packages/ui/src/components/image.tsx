"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import { ImageOffIcon } from "../lib/icons.tsx";
import { resolveAspectRatio, type AspectRatioValue } from "./aspect-ratio.tsx";
import { Figure, FigureCaption } from "./figure.tsx";
import { Skeleton } from "./skeleton.tsx";

export type ImageStatus = "loading" | "loaded" | "error";

const fitClass = { cover: "object-cover", contain: "object-contain", fill: "object-fill", none: "object-none", "scale-down": "object-scale-down" } as const;
const positionClass = {
  center: "object-center", top: "object-top", bottom: "object-bottom", left: "object-left", right: "object-right",
  "top-left": "object-top-left", "top-right": "object-top-right", "bottom-left": "object-bottom-left", "bottom-right": "object-bottom-right",
} as const;
const roundedClass = {
  none: "rounded-none",
  sm: "rounded-sm",
  md: "rounded-md",
  lg: "rounded-lg",
  xl: "rounded-xl",
  "2xl": "rounded-2xl",
  "3xl": "rounded-3xl",
  full: "rounded-full",
} as const;

export interface ImageProps extends Omit<React.ComponentProps<"img">, "placeholder"> {
  /** Describes the image; "" for purely decorative images. Required unless asChild (then set it on the child). */
  alt?: string;
  /** Hold the image at a ratio so the layout never jumps: "16:9", "4:3", "1:1", "3:4", "21:9", a number, or "w:h". */
  ratio?: AspectRatioValue;
  /** How the image fills its box. Default "cover" with a ratio, otherwise the image's own size. */
  fit?: keyof typeof fitClass;
  /** Which part stays visible when cropped. Default "center". */
  position?: keyof typeof positionClass;
  rounded?: keyof typeof roundedClass;
  /** What shows while loading: a skeleton, a blurred tiny preview (needs blurDataURL), or nothing. Default "skeleton". */
  placeholder?: "skeleton" | "blur" | "none";
  /** A tiny base64 preview for placeholder="blur" (next/image's blurDataURL works as is). */
  blurDataURL?: string;
  /** Shown if the image fails to load. Default: a glyph and the alt text. */
  fallback?: React.ReactNode;
  /** Wraps the image in a <figure> with this caption. */
  caption?: React.ReactNode;
  /** Classes for the frame (the box that holds ratio, radius and placeholder). `className` goes to the <img>. */
  frameClassName?: string;
  /**
   * Style your own image element, e.g. next/image with `fill`:
   * `<Image ratio="4:3" asChild><NextImage src={src} alt="…" fill sizes="50vw" /></Image>`.
   */
  asChild?: boolean;
  /** Called when the status changes. */
  onStatusChange?: (status: ImageStatus) => void;
}

/**
 * An image that keeps its space while it loads, fades in, and degrades to a
 * readable fallback if it fails. Ratio, fit, focal point and radius as props;
 * next/image through asChild.
 */
export function Image({
  alt,
  ratio,
  fit,
  position = "center",
  rounded = "lg",
  placeholder = "skeleton",
  blurDataURL,
  fallback,
  caption,
  frameClassName,
  asChild = false,
  onStatusChange,
  className,
  style,
  onLoad,
  onError,
  ref,
  src,
  children,
  ...props
}: ImageProps) {
  const childSrc = asChild && React.isValidElement<{ src?: unknown }>(children) ? children.props.src : undefined;
  const sourceKey = String(src ?? (typeof childSrc === "string" ? childSrc : JSON.stringify(childSrc ?? "")));

  // The status belongs to a source: a new source starts over at "loading".
  const [entry, setEntry] = React.useState<{ key: string; status: ImageStatus }>({ key: sourceKey, status: "loading" });
  // No source at all (an empty CMS field) never loads or fails on its own: it is the error state
  // from the start, and no <img src=""> is rendered (that would request the page itself).
  const missing = !asChild && (src == null || (typeof src === "string" && src.trim() === ""));
  const status = missing ? "error" : entry.key === sourceKey ? entry.status : "loading";
  // The latest status set, so repeated events (onLoad after the ref saw a complete image) report once.
  const statusRef = React.useRef(entry);
  const update = React.useCallback(
    (next: ImageStatus) => {
      const current = statusRef.current.key === sourceKey ? statusRef.current.status : "loading";
      if (current === next) return;
      statusRef.current = { key: sourceKey, status: next };
      setEntry(statusRef.current);
      onStatusChange?.(next);
    },
    [onStatusChange, sourceKey],
  );

  React.useEffect(() => {
    if (missing) update("error");
  }, [missing, update]);

  // Images that finished (or failed) before hydration never fire onLoad or onError: read their state from the element.
  const imgRef = React.useCallback(
    (node: HTMLImageElement | null) => {
      if (node?.complete && node.naturalWidth > 0) update("loaded");
      else if (node?.complete && node.getAttribute("src")) update("error");
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref, update],
  );

  const hasRatio = ratio !== undefined;
  const resolvedFit = fit ?? (hasRatio ? "cover" : undefined);
  const imgProps = {
    "data-slot": "image",
    "data-state": status,
    "aria-hidden": status === "error" ? true : undefined,
    ref: imgRef,
    onLoad: (event: React.SyntheticEvent<HTMLImageElement>) => {
      update("loaded");
      onLoad?.(event);
    },
    onError: (event: React.SyntheticEvent<HTMLImageElement>) => {
      update("error");
      onError?.(event);
    },
    className: cn(
      "block max-w-full transition-opacity motion-enter-content",
      hasRatio ? "absolute inset-0 size-full" : "h-auto w-full",
      resolvedFit && fitClass[resolvedFit],
      positionClass[position],
      placeholder !== "none" && status === "loading" && "opacity-0",
      status === "error" && "invisible",
      className,
    ),
    style,
    ...props,
  };

  const showFallback = status === "error";
  const frame = (
    <div
      data-slot="image-frame"
      data-state={status}
      className={cn(
        "relative isolate overflow-hidden",
        roundedClass[rounded],
        !hasRatio && showFallback && "min-h-32",
        frameClassName,
      )}
      style={hasRatio ? { aspectRatio: String(resolveAspectRatio(ratio)) } : undefined}
    >
      {placeholder === "skeleton" && status === "loading" ? <Skeleton data-slot="image-placeholder" className="absolute inset-0 rounded-none" /> : null}
      {placeholder === "blur" && blurDataURL ? (
        <div
          data-slot="image-placeholder"
          aria-hidden="true"
          className={cn(
            "absolute inset-0 scale-110 bg-cover bg-center blur-lg transition-opacity motion-enter-content",
            status === "loaded" && "opacity-0",
          )}
          style={{ backgroundImage: `url("${blurDataURL}")` }}
        />
      ) : null}
      {asChild ? <Slot {...(imgProps as React.ComponentProps<typeof Slot>)}>{children}</Slot> : <img {...imgProps} src={missing ? undefined : src} alt={alt ?? ""} />}
      {showFallback ? (
        <div
          data-slot="image-fallback"
          role={alt ? "img" : undefined}
          aria-label={alt || undefined}
          aria-hidden={alt ? undefined : true}
          className="absolute inset-0 grid place-content-center justify-items-center gap-2 bg-raised p-4 text-center text-caption text-muted-foreground [&_svg]:shrink-0"
        >
          {fallback ?? (
            <>
              <ImageOffIcon className="size-5" />
              {alt ? <span aria-hidden="true" className="line-clamp-2 max-w-[24ch]">{alt}</span> : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  );

  if (!caption) return frame;
  return (
    <Figure data-slot="image-figure">
      {frame}
      <FigureCaption>{caption}</FigureCaption>
    </Figure>
  );
}
