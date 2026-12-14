"use client";

import * as React from "react";
import { Avatar as AvatarPrimitive } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";

export const avatarVariants = cva(
  "relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden align-middle",
  {
    variants: {
      /**
       * People sit on a raised neutral disc; agents are a solid ai-green disc
       * (the agent family shape), so nobody mistakes one for the other.
       */
      kind: {
        human: "rounded-full bg-raised text-foreground",
        agent: "rounded-full bg-ai text-ai-foreground",
      },
      size: {
        sm: "size-6 text-overline [&_svg:not([class*='size-'])]:size-3.5",
        md: "size-8 text-caption [&_svg:not([class*='size-'])]:size-4",
        lg: "size-10 text-body-sm [&_svg:not([class*='size-'])]:size-5",
        xl: "size-14 font-display text-heading-4 [&_svg:not([class*='size-'])]:size-6",
      },
    },
    defaultVariants: { kind: "human", size: "md" },
  },
);

export interface AvatarProps
  extends React.ComponentProps<typeof AvatarPrimitive.Root>,
    VariantProps<typeof avatarVariants> {}

/** A person or an agent, as a picture with initials as the fallback. */
export function Avatar({ className, kind, size, ...props }: AvatarProps) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      data-kind={kind ?? "human"}
      data-size={size ?? "md"}
      className={cn(avatarVariants({ kind, size }), "group/avatar", className)}
      {...props}
    />
  );
}

export function AvatarImage({ className, ...props }: React.ComponentProps<typeof AvatarPrimitive.Image>) {
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      className={cn("aspect-square size-full object-cover", className)}
      {...props}
    />
  );
}

export function AvatarFallback({ className, ...props }: React.ComponentProps<typeof AvatarPrimitive.Fallback>) {
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      className={cn(
        "flex size-full items-center justify-center font-semibold leading-none",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_[data-icon]]:shrink-0",
        className,
      )}
      {...props}
    />
  );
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
}

/** Overlapping avatars for the people and agents on a thread or run. */
export function AvatarGroup({ max, label, className, children, ...props }: AvatarGroupProps) {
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
      {hidden > 0 ? <AvatarGroupCount count={hidden} /> : null}
    </div>
  );
}

export interface AvatarGroupCountProps extends React.ComponentProps<"span"> {
  count: number;
}

export function AvatarGroupCount({ count, className, ...props }: AvatarGroupCountProps) {
  return (
    <span
      data-slot="avatar-group-count"
      role="img"
      aria-label={`${count} more`}
      className={cn(
        "relative inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-raised text-caption font-semibold tabular-nums text-foreground ring-2 ring-background",
        className,
      )}
      {...props}
    >
      +{count}
    </span>
  );
}
