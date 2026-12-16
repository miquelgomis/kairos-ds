"use client";

import * as React from "react";
import { Menubar as MenuPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { slottable } from "../lib/slot.tsx";
import { CheckIcon, ChevronRightIcon, DotIcon } from "../lib/icons.tsx";
import { anchoredMotion, menuItem, popoverSurface } from "../lib/surface.ts";

/** Non-SVG icons (icon fonts, images) wrapped in an element with data-icon get the same 16px box as SVGs. */
const iconHost = "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4";

export function Menubar({ className, ...props }: React.ComponentProps<typeof MenuPrimitive.Root>) {
  return (
    <MenuPrimitive.Root
      data-slot="menubar"
      className={cn("flex h-10 w-fit max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-border bg-card p-1", className)}
      {...props}
    />
  );
}

export function MenubarMenu(props: React.ComponentProps<typeof MenuPrimitive.Menu>) {
  return <MenuPrimitive.Menu {...props} />;
}
export const MenubarPortal = MenuPrimitive.Portal;

export function MenubarTrigger({ className, ...props }: React.ComponentProps<typeof MenuPrimitive.Trigger>) {
  return (
    <MenuPrimitive.Trigger
      data-slot="menubar-trigger"
      className={cn(
        "flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-label whitespace-nowrap outline-none select-none",
        "pressable hover:bg-accent hover:text-accent-foreground focus-ring",
        "data-[state=open]:bg-accent data-[state=open]:text-accent-foreground data-highlighted:bg-accent",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        iconHost,
        className,
      )}
      {...props}
    />
  );
}
export function MenubarGroup(props: React.ComponentProps<typeof MenuPrimitive.Group>) {
  return <MenuPrimitive.Group data-slot="menubar-group" {...props} />;
}
export const MenubarSub = MenuPrimitive.Sub;
export function MenubarRadioGroup(props: React.ComponentProps<typeof MenuPrimitive.RadioGroup>) {
  return <MenuPrimitive.RadioGroup data-slot="menubar-radio-group" {...props} />;
}

export function MenubarContent({ className, sideOffset = 6, align = "start", alignOffset = -4, ...props }: React.ComponentProps<typeof MenuPrimitive.Content>) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Content
        data-slot="menubar-content"
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        className={cn(
          popoverSurface,
          anchoredMotion,
          "max-h-(--radix-menubar-content-available-height) min-w-40 overflow-y-auto p-1.5",
          "origin-(--radix-menubar-content-transform-origin)",
          className,
        )}
        {...props}
      />
    </MenuPrimitive.Portal>
  );
}

export interface MenubarItemProps extends React.ComponentProps<typeof MenuPrimitive.Item> {
  variant?: "default" | "destructive";
  inset?: boolean;
}

export function MenubarItem({ className, variant = "default", inset, ...props }: MenubarItemProps) {
  return (
    <MenuPrimitive.Item
      data-slot="menubar-item"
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

export function MenubarCheckboxItem({ className, children, asChild, ...props }: React.ComponentProps<typeof MenuPrimitive.CheckboxItem>) {
  return (
    <MenuPrimitive.CheckboxItem data-slot="menubar-checkbox-item" className={cn(menuItem, iconHost, "ps-8", className)} asChild={asChild} {...props}>
      <span className="absolute start-2 flex size-4 items-center justify-center">
        <MenuPrimitive.ItemIndicator>
          <CheckIcon className="text-primary" />
        </MenuPrimitive.ItemIndicator>
      </span>
      {slottable(asChild, children)}
    </MenuPrimitive.CheckboxItem>
  );
}

export function MenubarRadioItem({ className, children, asChild, ...props }: React.ComponentProps<typeof MenuPrimitive.RadioItem>) {
  return (
    <MenuPrimitive.RadioItem data-slot="menubar-radio-item" className={cn(menuItem, iconHost, "ps-8", className)} asChild={asChild} {...props}>
      <span className="absolute start-2 flex size-4 items-center justify-center">
        <MenuPrimitive.ItemIndicator>
          <DotIcon className="text-primary" />
        </MenuPrimitive.ItemIndicator>
      </span>
      {slottable(asChild, children)}
    </MenuPrimitive.RadioItem>
  );
}

export function MenubarLabel({ className, inset, ...props }: React.ComponentProps<typeof MenuPrimitive.Label> & { inset?: boolean }) {
  return (
    <MenuPrimitive.Label
      data-slot="menubar-label"
      className={cn("px-2.5 pt-2 pb-1 text-caption font-semibold text-muted-foreground", inset && "ps-8", className)}
      {...props}
    />
  );
}

export function MenubarSeparator({ className, ...props }: React.ComponentProps<typeof MenuPrimitive.Separator>) {
  return <MenuPrimitive.Separator data-slot="menubar-separator" className={cn("-mx-1.5 my-1.5 h-px bg-border", className)} {...props} />;
}

export function MenubarShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="menubar-shortcut"
      className={cn("ms-auto ps-4 font-mono text-caption text-muted-foreground", className)}
      {...props}
    />
  );
}

export function MenubarSubTrigger({ className, inset, children, asChild, ...props }: React.ComponentProps<typeof MenuPrimitive.SubTrigger> & { inset?: boolean }) {
  return (
    <MenuPrimitive.SubTrigger
      data-slot="menubar-sub-trigger"
      className={cn(menuItem, iconHost, "data-[state=open]:bg-accent", inset && "ps-8", className)}
      asChild={asChild}
      {...props}
    >
      {slottable(asChild, children)}
      <ChevronRightIcon className="ms-auto rtl:rotate-180" />
    </MenuPrimitive.SubTrigger>
  );
}

export function MenubarSubContent({ className, ...props }: React.ComponentProps<typeof MenuPrimitive.SubContent>) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.SubContent
        data-slot="menubar-sub-content"
        className={cn(popoverSurface, anchoredMotion, "min-w-36 p-1.5", className)}
        {...props}
      />
    </MenuPrimitive.Portal>
  );
}
