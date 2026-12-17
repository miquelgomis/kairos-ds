"use client";

import * as React from "react";
import { NavigationMenu as NavigationMenuPrimitive } from "radix-ui";
import { cva } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { ChevronDownIcon } from "../lib/icons.tsx";

export interface NavigationMenuProps extends React.ComponentProps<typeof NavigationMenuPrimitive.Root> {
  /** Render panels in one shared viewport that resizes between them. Default true. */
  viewport?: boolean;
}

export function NavigationMenu({ className, children, viewport = true, ...props }: NavigationMenuProps) {
  return (
    <NavigationMenuPrimitive.Root
      data-slot="navigation-menu"
      data-viewport={viewport}
      className={cn("group/navigation-menu relative flex max-w-full flex-1 items-center justify-center", className)}
      {...props}
    >
      {children}
      {viewport ? <NavigationMenuViewport /> : null}
    </NavigationMenuPrimitive.Root>
  );
}

export function NavigationMenuList({ className, ...props }: React.ComponentProps<typeof NavigationMenuPrimitive.List>) {
  return (
    <NavigationMenuPrimitive.List
      data-slot="navigation-menu-list"
      className={cn("group flex flex-1 list-none flex-wrap items-center justify-center gap-1", className)}
      {...props}
    />
  );
}

export function NavigationMenuItem({ className, ...props }: React.ComponentProps<typeof NavigationMenuPrimitive.Item>) {
  return <NavigationMenuPrimitive.Item data-slot="navigation-menu-item" className={cn("relative", className)} {...props} />;
}

export const navigationMenuTriggerStyle = cva([
  "group inline-flex h-9 w-max items-center justify-center gap-1.5 rounded-full px-4 text-label text-muted-foreground outline-none",
  "pressable hover:bg-accent hover:text-accent-foreground focus-ring",
  "data-[state=open]:bg-accent data-[state=open]:text-foreground",
  // the current page: a pink pill, selecting is a human act
  "data-[active]:bg-highlight data-[active]:text-highlight-foreground",
  "disabled:pointer-events-none disabled:opacity-50",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4",
]);

export function NavigationMenuTrigger({ className, children, ...props }: React.ComponentProps<typeof NavigationMenuPrimitive.Trigger>) {
  return (
    <NavigationMenuPrimitive.Trigger
      data-slot="navigation-menu-trigger"
      className={cn(navigationMenuTriggerStyle(), className)}
      {...props}
    >
      {children}
      <ChevronDownIcon
        className="size-3.5 transition-[rotate] motion-release group-data-[state=open]:rotate-180"
        aria-hidden="true"
      />
    </NavigationMenuPrimitive.Trigger>
  );
}

/*
 * Panels slide horizontally in the direction of travel (Radix sets
 * data-motion=from-start|from-end|to-start|to-end), using the shared
 * enter/exit keyframes so motion tiers apply.
 */
export function NavigationMenuContent({ className, ...props }: React.ComponentProps<typeof NavigationMenuPrimitive.Content>) {
  return (
    <NavigationMenuPrimitive.Content
      data-slot="navigation-menu-content"
      className={cn(
        "top-0 left-0 w-full p-2 md:absolute md:w-auto",
        "[--kairos-enter-scale:1] [--kairos-from-y:0]",
        "data-[motion^=from-]:animate-enter-popover data-[motion^=to-]:animate-exit-popover",
        "data-[motion=from-end]:[--kairos-from-x:8] data-[motion=from-start]:[--kairos-from-x:-8]",
        "data-[motion=to-end]:[--kairos-from-x:8] data-[motion=to-start]:[--kairos-from-x:-8]",
        // Without the shared viewport, each panel is its own floating surface.
        "group-data-[viewport=false]/navigation-menu:top-full group-data-[viewport=false]/navigation-menu:mt-1.5",
        "group-data-[viewport=false]/navigation-menu:rounded-xl group-data-[viewport=false]/navigation-menu:border group-data-[viewport=false]/navigation-menu:border-border",
        "group-data-[viewport=false]/navigation-menu:bg-popover group-data-[viewport=false]/navigation-menu:text-popover-foreground group-data-[viewport=false]/navigation-menu:shadow-md",
        "group-data-[viewport=false]/navigation-menu:data-[state=open]:animate-enter-popover group-data-[viewport=false]/navigation-menu:data-[state=closed]:animate-exit-popover",
        "group-data-[viewport=false]/navigation-menu:[--kairos-from-x:0] group-data-[viewport=false]/navigation-menu:[--kairos-from-y:-1]",
        className,
      )}
      {...props}
    />
  );
}

export function NavigationMenuViewport({ className, ...props }: React.ComponentProps<typeof NavigationMenuPrimitive.Viewport>) {
  return (
    <div className="absolute top-full left-0 isolate z-popover flex justify-center">
      <NavigationMenuPrimitive.Viewport
        data-slot="navigation-menu-viewport"
        className={cn(
          "relative mt-1.5 h-(--radix-navigation-menu-viewport-height) w-full overflow-hidden",
          "rounded-xl border border-border bg-popover text-popover-foreground shadow-md",
          "origin-top-left transition-[width,height] motion-layout md:w-(--radix-navigation-menu-viewport-width)",
          "[--kairos-from-y:-1] data-[state=open]:animate-enter-popover data-[state=closed]:animate-exit-popover",
          className,
        )}
        {...props}
      />
    </div>
  );
}

export function NavigationMenuLink({ className, ...props }: React.ComponentProps<typeof NavigationMenuPrimitive.Link>) {
  return (
    <NavigationMenuPrimitive.Link
      data-slot="navigation-menu-link"
      className={cn(
        "flex flex-col gap-1 rounded-md p-2.5 text-body-sm outline-none",
        "transition-colors motion-hover hover:bg-accent hover:text-accent-foreground",
        "focus-ring",
        "data-[active=true]:bg-highlight data-[active=true]:text-highlight-foreground",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
        "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4",
        "data-[active=true]:[&_svg]:text-highlight-foreground",
        className,
      )}
      {...props}
    />
  );
}

/** A short pill mark that tracks the open trigger. */
export function NavigationMenuIndicator({ className, ...props }: React.ComponentProps<typeof NavigationMenuPrimitive.Indicator>) {
  return (
    <NavigationMenuPrimitive.Indicator
      data-slot="navigation-menu-indicator"
      className={cn(
        "top-full z-10 flex h-1.5 items-end justify-center overflow-hidden",
        "transition-[width,transform] motion-layout data-[state=visible]:animate-fade-in data-[state=hidden]:animate-fade-out",
        className,
      )}
      {...props}
    >
      <div className="h-[3px] w-6 rounded-full bg-foreground" />
    </NavigationMenuPrimitive.Indicator>
  );
}
