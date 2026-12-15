"use client";

import * as React from "react";
import { Collapsible as CollapsiblePrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";

/**
 * @deprecated The collapse keyframes now ship with the theme
 * (`@kairos-ds/tokens/theme.css`: `animate-collapse-open` / `animate-collapse-close`,
 * timed by the layout and exit-overlay motion tokens). Renders nothing.
 */
export function CollapseKeyframes() {
  return null;
}

/**
 * Classes that animate a Radix Collapsible/Accordion content's height, with
 * the theme's collapse keyframes and motion tokens (reduced and off tiers
 * shorten or skip them).
 */
export const collapseMotion = "overflow-hidden data-[state=open]:animate-collapse-open data-[state=closed]:animate-collapse-close";

export function Collapsible({ className, ...props }: React.ComponentProps<typeof CollapsiblePrimitive.Root>) {
  return <CollapsiblePrimitive.Root data-slot="collapsible" className={className} {...props} />;
}

export function CollapsibleTrigger({ className, ...props }: React.ComponentProps<typeof CollapsiblePrimitive.Trigger>) {
  return (
    <CollapsiblePrimitive.Trigger
      data-slot="collapsible-trigger"
      className={cn("focus-ring", className)}
      {...props}
    />
  );
}

export interface CollapsibleContentProps extends React.ComponentProps<typeof CollapsiblePrimitive.Content> {
  /** Animate height on open and close. Default true. */
  animated?: boolean;
}

export function CollapsibleContent({ className, animated = true, children, ...props }: CollapsibleContentProps) {
  return (
    <CollapsiblePrimitive.Content
      data-slot="collapsible-content"
      className={cn(animated && collapseMotion, className)}
      {...props}
    >
      {children}
    </CollapsiblePrimitive.Content>
  );
}
