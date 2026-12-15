"use client";

import * as React from "react";
import { Avatar as AvatarPrimitive } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";

export const avatarVariants = cva(
  "relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden align-middle",
  {
    variants: {
      /**
       * People sit on a raised neutral disc; agents are a solid ai-green disc
       * (the agent family shape), so nobody mistakes one for the other.
       */
      kind: {
        human: "bg-raised text-foreground",
        agent: "bg-ai text-ai-foreground",
        /**
         * A brand, a venue, a company: a light framed tile. Logos are padded
         * and contained, so wordmarks and app icons sit at the same weight;
         * the fallback is a monogram (pass `seed` to AvatarFallback for a tone).
         */
        brand: "border border-border bg-card text-foreground",
      },
      /** Default: circle for people and agents, rounded for brands. */
      shape: {
        circle: "rounded-full",
        rounded: "",
        square: "rounded-xs",
      },
      size: {
        xs: "size-5 text-[0.5625rem] [&_svg:not([class*='size-'])]:size-3",
        sm: "size-6 text-overline [&_svg:not([class*='size-'])]:size-3.5",
        md: "size-8 text-caption [&_svg:not([class*='size-'])]:size-4",
        lg: "size-10 text-body-sm [&_svg:not([class*='size-'])]:size-5",
        xl: "size-14 font-display text-heading-4 [&_svg:not([class*='size-'])]:size-6",
        "2xl": "size-16 font-display text-heading-3 [&_svg:not([class*='size-'])]:size-7",
      },
    },
    compoundVariants: [
      // rounded corners follow the tile size (nested radius, DESIGN-LANGUAGE §3)
      { shape: "rounded", size: "xs", class: "rounded-xs" },
      { shape: "rounded", size: "sm", class: "rounded-sm" },
      { shape: "rounded", size: "md", class: "rounded-md" },
      { shape: "rounded", size: "lg", class: "rounded-lg" },
      { shape: "rounded", size: "xl", class: "rounded-xl" },
      { shape: "rounded", size: "2xl", class: "rounded-xl" },
    ],
    defaultVariants: { kind: "human", size: "md", shape: "circle" },
  },
);

/**
 * Monogram tones for brand fallbacks. Neutral pine surfaces only: pink is the
 * person's action, green is the agent and yellow belongs to drawings.
 */
/** Tones that read on background, card and raised surfaces in both themes (ink and raised vanish on a dark card). */
const monogramTones = ["bg-foreground text-background", "bg-secondary text-secondary-foreground", "bg-foreground/15 text-foreground"] as const;

/** Stable 32-bit FNV-1a hash: the same seed gets the same tone on server and client. */
export function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** The monogram tone class for a seed (a slug or a name). */
export function monogramTone(seed: string): string {
  return monogramTones[hashSeed(seed) % monogramTones.length]!;
}

export interface AvatarProps
  extends React.ComponentProps<typeof AvatarPrimitive.Root>,
    VariantProps<typeof avatarVariants> {}

/** A person or an agent, as a picture with initials as the fallback. */
export function Avatar({ className, kind, size, shape, ...props }: AvatarProps) {
  const resolvedShape = shape ?? (kind === "brand" ? "rounded" : "circle");
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      data-kind={kind ?? "human"}
      data-size={size ?? "md"}
      data-shape={resolvedShape}
      className={cn(avatarVariants({ kind, size: size ?? "md", shape: resolvedShape }), "group/avatar", className)}
      {...props}
    />
  );
}

export function AvatarImage({ className, ...props }: React.ComponentProps<typeof AvatarPrimitive.Image>) {
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      className={cn(
        "aspect-square size-full object-cover",
        // brand logos: contained with breathing room, never cropped
        "group-data-[kind=brand]/avatar:object-contain group-data-[kind=brand]/avatar:p-[12%]",
        className,
      )}
      {...props}
    />
  );
}

export interface AvatarFallbackProps extends React.ComponentProps<typeof AvatarPrimitive.Fallback> {
  /** Gives the fallback a neutral tone picked from this seed (a slug), stable across renders. For brand monograms. */
  seed?: string;
  /** A grey, dashed fallback: for a brand you may name but must not show. */
  muted?: boolean;
}

export function AvatarFallback({ className, seed, muted = false, ...props }: AvatarFallbackProps) {
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      data-muted={muted || undefined}
      className={cn(
        "flex size-full items-center justify-center font-semibold leading-none",
        seed !== undefined && !muted && monogramTone(seed),
        muted && "bg-muted text-muted-foreground",
        "rounded-[inherit]",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_[data-icon]]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

/** One or two letters for a brand: "Northwind Cloud" → "NC", "fieldkit" → "F". Punctuation is ignored. */
export function monogramOf(name: string, letters: 1 | 2 = 2): string {
  const clean = name.replace(/[^\p{L}\p{N}\s]/gu, " ").trim();
  const initials = initialsOf(clean || name);
  return letters === 1 ? initials.slice(0, 1) : initials;
}

/** Up to two initials from a display name: "Ana María López" → "AL". */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  const first = words[0]!.charAt(0);
  const last = words.length > 1 ? words[words.length - 1]!.charAt(0) : "";
  return (first + last).toUpperCase();
}

export interface AvatarGroupProps extends React.ComponentProps<"div"> {
  /** Show at most this many avatars; the rest collapse into a "+N" count. */
  max?: number;
  /** Names of the people or agents, for the group's accessible label and the overflow count. */
  label?: string;
  /** Every string, for translation. Defaults in defaultAvatarGroupLabels. */
  labels?: Partial<AvatarGroupLabels>;
}

export interface AvatarGroupLabels {
  /** Name of the "+N" count: N formatted in the locale. */
  more: (count: string, n: number) => string;
}

export const defaultAvatarGroupLabels: AvatarGroupLabels = {
  more: (count) => `${count} more`,
};

/** Overlapping avatars for the people and agents on a thread or run. */
export function AvatarGroup({ max, label, labels, className, children, ...props }: AvatarGroupProps) {
  const items = React.Children.toArray(children).filter(React.isValidElement);
  const shown = max !== undefined && items.length > max ? items.slice(0, max) : items;
  const hidden = items.length - shown.length;
  return (
    <div
      data-slot="avatar-group"
      role="group"
      aria-label={label}
      className={cn(
        "flex items-center -space-x-1.5 rtl:space-x-reverse",
        "*:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background",
        className,
      )}
      {...props}
    >
      {shown}
      {hidden > 0 ? <AvatarGroupCount count={hidden} labels={labels} /> : null}
    </div>
  );
}

export interface AvatarGroupCountProps extends React.ComponentProps<"span"> {
  count: number;
  labels?: Partial<AvatarGroupLabels>;
}

export function AvatarGroupCount({ count, labels, className, ...props }: AvatarGroupCountProps) {
  const { locale } = useLocale();
  const more = labels?.more ?? defaultAvatarGroupLabels.more;
  return (
    <span
      data-slot="avatar-group-count"
      role="img"
      aria-label={more(formatNumber(count, locale), count)}
      className={cn(
        "relative inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-raised text-caption font-semibold tabular-nums text-foreground ring-2 ring-background",
        className,
      )}
      {...props}
    >
      +{formatNumber(count, locale)}
    </span>
  );
}
