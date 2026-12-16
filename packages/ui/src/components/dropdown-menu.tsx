"use client";

import * as React from "react";
import { DropdownMenu as MenuPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { slottable } from "../lib/slot.tsx";
import { CheckIcon, ChevronRightIcon, DotIcon } from "../lib/icons.tsx";
import { anchoredMotion, menuItem as menuItemBase, popoverSurface } from "../lib/surface.ts";
import { iconHost } from "./icon.tsx";

// Menu rows host icons from any source (svg, icon fonts, images marked data-icon).
const menuItem = cn(menuItemBase, iconHost);

/** Icon props shared by every menu row. Icons are decorative: the row's text names it. */
export interface MenuItemIconProps {
  /** Icon before the label, from any source (lucide, an inline SVG, <Icon name font />…). */
  startIcon?: React.ReactNode;
  /** Icon after the label (an external-link mark). Sits before any DropdownMenuShortcut. */
  endIcon?: React.ReactNode;
}

function RowIcon({ position, children }: { position: "start" | "end"; children: React.ReactNode }) {
  if (children == null) return null;
  return (
    <span
      data-slot="dropdown-menu-item-icon"
      data-position={position}
      aria-hidden="true"
      className={cn("inline-flex shrink-0 items-center text-muted-foreground group-data-[variant=destructive]/item:text-current", position === "end" && "ms-auto")}
    >
      {children}
    </span>
  );
}

export const DropdownMenu = MenuPrimitive.Root;
export const DropdownMenuTrigger = MenuPrimitive.Trigger;
export const DropdownMenuGroup = MenuPrimitive.Group;
export const DropdownMenuSub = MenuPrimitive.Sub;
export const DropdownMenuRadioGroup = MenuPrimitive.RadioGroup;

export function DropdownMenuContent({ className, sideOffset = 6, ...props }: React.ComponentProps<typeof MenuPrimitive.Content>) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Content
        data-slot="dropdown-menu-content"
        sideOffset={sideOffset}
        className={cn(
          popoverSurface,
          anchoredMotion,
          "max-h-(--radix-dropdown-menu-content-available-height) min-w-44 overflow-y-auto p-1.5",
          "origin-(--radix-dropdown-menu-content-transform-origin)",
          className,
        )}
        {...props}
      />
    </MenuPrimitive.Portal>
  );
}

export interface DropdownMenuItemProps extends React.ComponentProps<typeof MenuPrimitive.Item>, MenuItemIconProps {
  variant?: "default" | "destructive";
  inset?: boolean;
}

export function DropdownMenuItem({ className, variant = "default", inset, startIcon, endIcon, children, asChild, ...props }: DropdownMenuItemProps) {
  return (
    <MenuPrimitive.Item
      data-slot="dropdown-menu-item"
      data-variant={variant}
      className={cn(
        menuItem,
        "group/item",
        inset && "ps-8",
        "data-[variant=destructive]:text-destructive data-[variant=destructive]:data-highlighted:bg-destructive/10",
        className,
      )}
      asChild={asChild}
      {...props}
    >
      <RowIcon position="start">{startIcon}</RowIcon>
      {slottable(asChild, children)}
      <RowIcon position="end">{endIcon}</RowIcon>
    </MenuPrimitive.Item>
  );
}

export function DropdownMenuCheckboxItem({ className, children, startIcon, endIcon, asChild, ...props }: React.ComponentProps<typeof MenuPrimitive.CheckboxItem> & MenuItemIconProps) {
  return (
    <MenuPrimitive.CheckboxItem data-slot="dropdown-menu-checkbox-item" className={cn(menuItem, "ps-8", className)} asChild={asChild} {...props}>
      <span className="absolute start-2 flex size-4 items-center justify-center">
        <MenuPrimitive.ItemIndicator>
          <CheckIcon />
        </MenuPrimitive.ItemIndicator>
      </span>
      <RowIcon position="start">{startIcon}</RowIcon>
      {slottable(asChild, children)}
      <RowIcon position="end">{endIcon}</RowIcon>
    </MenuPrimitive.CheckboxItem>
  );
}

export function DropdownMenuRadioItem({ className, children, startIcon, endIcon, asChild, ...props }: React.ComponentProps<typeof MenuPrimitive.RadioItem> & MenuItemIconProps) {
  return (
    <MenuPrimitive.RadioItem data-slot="dropdown-menu-radio-item" className={cn(menuItem, "ps-8", className)} asChild={asChild} {...props}>
      <span className="absolute start-2 flex size-4 items-center justify-center">
        <MenuPrimitive.ItemIndicator>
          <DotIcon />
        </MenuPrimitive.ItemIndicator>
      </span>
      <RowIcon position="start">{startIcon}</RowIcon>
      {slottable(asChild, children)}
      <RowIcon position="end">{endIcon}</RowIcon>
    </MenuPrimitive.RadioItem>
  );
}

export function DropdownMenuLabel({ className, inset, ...props }: React.ComponentProps<typeof MenuPrimitive.Label> & { inset?: boolean }) {
  return (
    <MenuPrimitive.Label
      data-slot="dropdown-menu-label"
      className={cn("px-2.5 pt-2 pb-1 text-caption font-semibold text-muted-foreground", inset && "ps-8", className)}
      {...props}
    />
  );
}

export function DropdownMenuSeparator({ className, ...props }: React.ComponentProps<typeof MenuPrimitive.Separator>) {
  return <MenuPrimitive.Separator data-slot="dropdown-menu-separator" className={cn("-mx-1.5 my-1.5 h-px bg-border", className)} {...props} />;
}

export function DropdownMenuShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn("ms-auto ps-4 font-mono text-caption text-muted-foreground", className)}
      {...props}
    />
  );
}

export function DropdownMenuSubTrigger({ className, inset, children, startIcon, asChild, ...props }: React.ComponentProps<typeof MenuPrimitive.SubTrigger> & { inset?: boolean; startIcon?: React.ReactNode }) {
  return (
    <MenuPrimitive.SubTrigger
      data-slot="dropdown-menu-sub-trigger"
      className={cn(menuItem, "data-[state=open]:bg-accent", inset && "ps-8", className)}
      asChild={asChild}
      {...props}
    >
      <RowIcon position="start">{startIcon}</RowIcon>
      {slottable(asChild, children)}
      <ChevronRightIcon className="ms-auto rtl:rotate-180" />
    </MenuPrimitive.SubTrigger>
  );
}

export function DropdownMenuSubContent({ className, ...props }: React.ComponentProps<typeof MenuPrimitive.SubContent>) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.SubContent
        data-slot="dropdown-menu-sub-content"
        className={cn(popoverSurface, anchoredMotion, "min-w-36 p-1.5", className)}
        {...props}
      />
    </MenuPrimitive.Portal>
  );
}
