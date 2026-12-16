"use client";

import * as React from "react";
import { ContextMenu as MenuPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { slottable } from "../lib/slot.tsx";
import { CheckIcon, ChevronRightIcon, DotIcon } from "../lib/icons.tsx";
import { anchoredMotion, menuItem, popoverSurface } from "../lib/surface.ts";

export const ContextMenu = MenuPrimitive.Root;

/** Non-SVG icons (icon fonts, images) wrapped in an element with data-icon get the same 16px box as SVGs. */
const iconHost = "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4";
export function ContextMenuTrigger({ className, ...props }: React.ComponentProps<typeof MenuPrimitive.Trigger>) {
  return <MenuPrimitive.Trigger data-slot="context-menu-trigger" className={cn("select-none", className)} {...props} />;
}
export function ContextMenuGroup(props: React.ComponentProps<typeof MenuPrimitive.Group>) {
  return <MenuPrimitive.Group data-slot="context-menu-group" {...props} />;
}
export const ContextMenuSub = MenuPrimitive.Sub;
export function ContextMenuRadioGroup(props: React.ComponentProps<typeof MenuPrimitive.RadioGroup>) {
  return <MenuPrimitive.RadioGroup data-slot="context-menu-radio-group" {...props} />;
}
export const ContextMenuPortal = MenuPrimitive.Portal;

export function ContextMenuContent({ className, ...props }: React.ComponentProps<typeof MenuPrimitive.Content>) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Content
        data-slot="context-menu-content"
        className={cn(
          popoverSurface,
          anchoredMotion,
          "max-h-(--radix-context-menu-content-available-height) min-w-40 overflow-y-auto p-1.5",
          "origin-(--radix-context-menu-content-transform-origin)",
          className,
        )}
        {...props}
      />
    </MenuPrimitive.Portal>
  );
}

export interface ContextMenuItemProps extends React.ComponentProps<typeof MenuPrimitive.Item> {
  variant?: "default" | "destructive";
  inset?: boolean;
}

export function ContextMenuItem({ className, variant = "default", inset, ...props }: ContextMenuItemProps) {
  return (
    <MenuPrimitive.Item
      data-slot="context-menu-item"
      data-variant={variant}
      className={cn(
        menuItem,
        iconHost,
        inset && "ps-8",
        "data-[variant=destructive]:text-destructive data-[variant=destructive]:data-highlighted:bg-destructive/10",
        className,
      )}
      {...props}
    />
  );
}

export function ContextMenuCheckboxItem({ className, children, asChild, ...props }: React.ComponentProps<typeof MenuPrimitive.CheckboxItem>) {
  return (
    <MenuPrimitive.CheckboxItem data-slot="context-menu-checkbox-item" className={cn(menuItem, iconHost, "ps-8", className)} asChild={asChild} {...props}>
      <span className="absolute start-2 flex size-4 items-center justify-center">
        <MenuPrimitive.ItemIndicator>
          <CheckIcon className="text-primary" />
        </MenuPrimitive.ItemIndicator>
      </span>
      {slottable(asChild, children)}
    </MenuPrimitive.CheckboxItem>
  );
}

export function ContextMenuRadioItem({ className, children, asChild, ...props }: React.ComponentProps<typeof MenuPrimitive.RadioItem>) {
  return (
    <MenuPrimitive.RadioItem data-slot="context-menu-radio-item" className={cn(menuItem, iconHost, "ps-8", className)} asChild={asChild} {...props}>
      <span className="absolute start-2 flex size-4 items-center justify-center">
        <MenuPrimitive.ItemIndicator>
          <DotIcon className="text-primary" />
        </MenuPrimitive.ItemIndicator>
      </span>
      {slottable(asChild, children)}
    </MenuPrimitive.RadioItem>
  );
}

export function ContextMenuLabel({ className, inset, ...props }: React.ComponentProps<typeof MenuPrimitive.Label> & { inset?: boolean }) {
  return (
    <MenuPrimitive.Label
      data-slot="context-menu-label"
      className={cn("px-2.5 pt-2 pb-1 text-caption font-semibold text-muted-foreground", inset && "ps-8", className)}
      {...props}
    />
  );
}

export function ContextMenuSeparator({ className, ...props }: React.ComponentProps<typeof MenuPrimitive.Separator>) {
  return <MenuPrimitive.Separator data-slot="context-menu-separator" className={cn("-mx-1.5 my-1.5 h-px bg-border", className)} {...props} />;
}

export function ContextMenuShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="context-menu-shortcut"
      className={cn("ms-auto ps-4 font-mono text-caption text-muted-foreground", className)}
      {...props}
    />
  );
}

export function ContextMenuSubTrigger({ className, inset, children, asChild, ...props }: React.ComponentProps<typeof MenuPrimitive.SubTrigger> & { inset?: boolean }) {
  return (
    <MenuPrimitive.SubTrigger
      data-slot="context-menu-sub-trigger"
      className={cn(menuItem, iconHost, "data-[state=open]:bg-accent", inset && "ps-8", className)}
      asChild={asChild}
      {...props}
    >
      {slottable(asChild, children)}
      <ChevronRightIcon className="ms-auto rtl:rotate-180" />
    </MenuPrimitive.SubTrigger>
  );
}

export function ContextMenuSubContent({ className, ...props }: React.ComponentProps<typeof MenuPrimitive.SubContent>) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.SubContent
        data-slot="context-menu-sub-content"
        className={cn(popoverSurface, anchoredMotion, "min-w-36 p-1.5", className)}
        {...props}
      />
    </MenuPrimitive.Portal>
  );
}
