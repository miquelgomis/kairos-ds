"use client";

import * as React from "react";
import { Collapsible as CollapsiblePrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";

/**
 * Height keyframes for disclosure content. Radix measures the content and
 * exposes its height as a CSS variable; these animate to and from it, timed
 * by the motion tokens (so reduced and off tiers shorten or skip them).
 * React 19 hoists and de-duplicates this `<style>` by its `href`.
 */
const collapseKeyframes = `@keyframes kairos-collapse-open{from{height:0;opacity:0}to{height:var(--radix-collapsible-content-height);opacity:1}}@keyframes kairos-collapse-close{from{height:var(--radix-collapsible-content-height);opacity:1}to{height:0;opacity:0}}`;

export function CollapseKeyframes() {
  return (
    <style href="kairos-collapse-keyframes" precedence="default">
      {collapseKeyframes}
    </style>
  );
}

/** Classes that animate a Radix Collapsible/Accordion content's height. */
export const collapseMotion = [
  "overflow-hidden",
  "data-[state=open]:animate-[kairos-collapse-open_var(--motion-layout-duration)_var(--motion-layout-easing)]",
  "data-[state=closed]:animate-[kairos-collapse-close_var(--motion-exit-overlay-duration)_var(--motion-exit-overlay-easing)]",
].join(" ");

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
      {animated ? <CollapseKeyframes /> : null}
      {children}
    </CollapsiblePrimitive.Content>
  );
}
