"use client";

import * as React from "react";
import { AspectRatio as AspectRatioPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";

/** Named ratios for the common cases: avatars and thumbnails, photos, video, portraits, banners. */
export const aspectRatios = {
  square: 1,
  "1:1": 1,
  "4:3": 4 / 3,
  "3:2": 3 / 2,
  "16:9": 16 / 9,
  "3:4": 3 / 4,
  "2:3": 2 / 3,
  "9:16": 9 / 16,
  "21:9": 21 / 9,
} as const;

export type AspectRatioPreset = keyof typeof aspectRatios;

/** A preset name ("16:9"), a number (1.5) or a "w:h" / "w/h" string ("5:4"). */
export type AspectRatioValue = AspectRatioPreset | number | `${number}:${number}` | `${number}/${number}`;

/** Turns any accepted ratio into a number (width ÷ height). Invalid input falls back to 16:9. */
export function resolveAspectRatio(ratio: AspectRatioValue): number {
  if (typeof ratio === "number") return ratio > 0 && Number.isFinite(ratio) ? ratio : 16 / 9;
  if (ratio in aspectRatios) return aspectRatios[ratio as AspectRatioPreset];
  const [w, h] = ratio.split(/[:/]/).map(Number);
  return w && h && w > 0 && h > 0 ? w / h : 16 / 9;
}

export interface AspectRatioProps extends Omit<React.ComponentProps<typeof AspectRatioPrimitive.Root>, "ratio"> {
  /** Default "16:9". */
  ratio?: AspectRatioValue;
  /** Fill the box with a visible placeholder tone while the media loads. Default true. */
  placeholder?: boolean;
  /** Corner radius on the Kairos ladder: sm 0.75rem (lg), md 1.05rem (xl), lg 1.5rem (2xl). Default "md". */
  rounded?: "none" | "sm" | "md" | "lg" | "full";
}

/**
 * Holds media at a fixed ratio so the layout never jumps when it loads. Put
 * one child inside (img, video, iframe, map); it fills the box.
 */
export function AspectRatio({ ratio = "16:9", placeholder = true, rounded = "md", className, ...props }: AspectRatioProps) {
  return (
    <AspectRatioPrimitive.Root
      data-slot="aspect-ratio"
      data-ratio={typeof ratio === "number" ? ratio.toFixed(3) : ratio}
      ratio={resolveAspectRatio(ratio)}
      className={cn(
        "overflow-hidden",
        "[&>img]:size-full [&>img]:object-cover [&>video]:size-full [&>video]:object-cover [&>iframe]:size-full",
        placeholder && "bg-foreground/15",
        rounded === "sm" && "rounded-lg",
        rounded === "md" && "rounded-xl",
        rounded === "lg" && "rounded-2xl",
        rounded === "full" && "rounded-full",
        className,
      )}
      {...props}
    />
  );
}
