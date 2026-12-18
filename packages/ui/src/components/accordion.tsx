"use client";

import * as React from "react";
import { Accordion as AccordionPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { slottable } from "../lib/slot.tsx";
import { ChevronDownIcon } from "../lib/icons.tsx";
import { collapseMotion } from "./collapsible.tsx";

export function Accordion({ className, ...props }: React.ComponentProps<typeof AccordionPrimitive.Root>) {
  return <AccordionPrimitive.Root data-slot="accordion" className={cn("w-full", className)} {...props} />;
}

export function AccordionItem({ className, ...props }: React.ComponentProps<typeof AccordionPrimitive.Item>) {
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      className={cn("border-b border-border last:border-b-0", className)}
      {...props}
    />
  );
}

export interface AccordionTriggerProps extends React.ComponentProps<typeof AccordionPrimitive.Trigger> {
  /** Replace the chevron. Pass `null` to hide it. */
  icon?: React.ReactNode;
  /** A leading icon before the label (any source: svg, icon font, img). Decorative. */
  startIcon?: React.ReactNode;
}

export function AccordionTrigger({ className, children, icon, startIcon, asChild, ...props }: AccordionTriggerProps) {
  return (
    <AccordionPrimitive.Header data-slot="accordion-header" className="flex">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          "group/accordion-trigger flex flex-1 items-center justify-between gap-4 rounded-md py-4 text-start text-label text-foreground",
          "transition-colors motion-hover hover:text-foreground/80",
          "focus-ring",
          "disabled:pointer-events-none disabled:opacity-50",
          // icons from any source: svg or an element marked data-icon
          "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
          "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4",
          className,
        )}
        asChild={asChild}
        {...props}
      >
        {startIcon ? (
          <span data-slot="accordion-start-icon" aria-hidden className="-me-1.5 flex shrink-0 items-center text-muted-foreground">
            {startIcon}
          </span>
        ) : null}
        {asChild ? slottable(asChild, children) : <span data-slot="accordion-label" className="flex-1">{children}</span>}
        {icon === undefined ? (
          <ChevronDownIcon
            data-slot="accordion-icon"
            className="size-4 shrink-0 text-muted-foreground transition-[rotate] motion-release group-data-[state=open]/accordion-trigger:rotate-180"
          />
        ) : (
          icon
        )}
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

export function AccordionContent({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Content>) {
  return (
    <AccordionPrimitive.Content data-slot="accordion-content" className={cn(collapseMotion, "text-body-sm")} {...props}>
      <div className={cn("pb-4 text-foreground", className)}>{children}</div>
    </AccordionPrimitive.Content>
  );
}
