"use client";

import * as React from "react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { iconHost } from "./icon.tsx";

export function Tabs({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return <TabsPrimitive.Root data-slot="tabs" className={cn("flex flex-col gap-3 data-[orientation=vertical]:flex-row", className)} {...props} />;
}

/** The tab row. The active tab is marked by a pink pill under its label: selecting is a human act. */
export function TabsList({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(
        "inline-flex w-fit items-center gap-5 border-b border-border",
        "data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch data-[orientation=vertical]:gap-0 data-[orientation=vertical]:border-b-0 data-[orientation=vertical]:border-l",
        className,
      )}
      {...props}
    />
  );
}

export interface TabsTriggerProps extends React.ComponentProps<typeof TabsPrimitive.Trigger> {
  /** Icon before the label, from any source. Decorative. For an icon-only tab, put the icon in children and add aria-label. */
  startIcon?: React.ReactNode;
  /** Icon or count after the label (an unread dot, a "12"). Decorative unless it carries text. */
  endIcon?: React.ReactNode;
}

export function TabsTrigger({ className, startIcon, endIcon, children, ...props }: TabsTriggerProps) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "relative -mb-px inline-flex items-center gap-1.5 rounded-t-md py-2.5 text-label whitespace-nowrap text-muted-foreground",
        "transition-colors motion-hover hover:text-foreground data-[state=active]:text-foreground",
        // the active mark: a 3px pink pill that springs out from the centre (from the top when vertical)
        "after:absolute after:inset-x-0 after:-bottom-px after:h-[3px] after:scale-x-0 after:rounded-full after:bg-primary after:transition-[scale] after:motion-release after:content-['']",
        "hover:after:scale-x-[0.3] hover:after:bg-input data-[state=active]:after:scale-x-100 data-[state=active]:after:bg-primary",
        "data-[orientation=vertical]:mb-0 data-[orientation=vertical]:-ml-px data-[orientation=vertical]:rounded-none data-[orientation=vertical]:px-3",
        "data-[orientation=vertical]:after:inset-x-auto data-[orientation=vertical]:after:inset-y-1 data-[orientation=vertical]:after:-left-px data-[orientation=vertical]:after:h-auto data-[orientation=vertical]:after:w-[3px] data-[orientation=vertical]:after:scale-x-100 data-[orientation=vertical]:after:scale-y-0 data-[orientation=vertical]:data-[state=active]:after:scale-y-100",
        "focus-ring",
        "disabled:pointer-events-none disabled:opacity-50",
        iconHost,
        className,
      )}
      {...props}
    >
      {startIcon != null ? (
        <span data-slot="tabs-trigger-icon" data-position="start" aria-hidden="true" className="inline-flex shrink-0 items-center">
          {startIcon}
        </span>
      ) : null}
      {children}
      {endIcon != null ? (
        <span data-slot="tabs-trigger-icon" data-position="end" className="inline-flex shrink-0 items-center">
          {endIcon}
        </span>
      ) : null}
    </TabsPrimitive.Trigger>
  );
}

export function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn(
        "flex-1 outline-none data-[state=active]:animate-fade-in",
        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
        className,
      )}
      {...props}
    />
  );
}
