"use client";

import * as React from "react";
import { Toolbar as ToolbarPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { buttonVariants, type ButtonProps } from "./button.tsx";
import { toggleVariants } from "./toggle.tsx";

export interface ToolbarProps extends React.ComponentProps<typeof ToolbarPrimitive.Root> {
  /** "plain" sits in the page; "outline" is a bordered strip (editor, table controls); "raised" floats over content. */
  variant?: "plain" | "outline" | "raised";
  /** Control height. Default "sm" (32px). */
  size?: "sm" | "md";
}

/**
 * A row of controls that acts as one tab stop: Tab enters and leaves it, the
 * arrow keys move between controls (WAI-ARIA toolbar). Give it an aria-label.
 */
export function Toolbar({ variant = "plain", size = "sm", orientation = "horizontal", className, ...props }: ToolbarProps) {
  return (
    <ToolbarPrimitive.Root
      data-slot="toolbar"
      data-variant={variant}
      data-size={size}
      orientation={orientation}
      className={cn(
        "group/toolbar flex min-w-0 gap-1",
        orientation === "vertical" ? "w-fit flex-col items-stretch" : "flex-wrap items-center",
        variant === "outline" && "rounded-xl border border-border bg-background p-1",
        variant === "raised" && "rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-md",
        "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

/** Related controls; separated from other groups by ToolbarSeparator or spacing. */
export function ToolbarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      role="group"
      data-slot="toolbar-group"
      className={cn("flex items-center gap-0.5 group-data-[orientation=vertical]/toolbar:flex-col group-data-[orientation=vertical]/toolbar:items-stretch", className)}
      {...props}
    />
  );
}

export interface ToolbarButtonProps extends React.ComponentProps<typeof ToolbarPrimitive.Button> {
  /** Button style. Default "ghost"; use "primary" for the one action that matters. */
  variant?: ButtonProps["variant"];
  /** Square, icon-only button: give it an aria-label. */
  icon?: boolean;
}

export function ToolbarButton({ variant = "ghost", icon = false, className, ...props }: ToolbarButtonProps) {
  return (
    <ToolbarPrimitive.Button
      data-slot="toolbar-button"
      className={cn(
        buttonVariants({ variant }),
        "group-data-[size=sm]/toolbar:h-8 group-data-[size=md]/toolbar:h-9",
        icon
          ? "px-0 group-data-[size=sm]/toolbar:w-8 group-data-[size=md]/toolbar:w-9"
          : "group-data-[size=sm]/toolbar:px-2.5 group-data-[size=md]/toolbar:px-3",
        className,
      )}
      {...props}
    />
  );
}

export function ToolbarLink({ className, ...props }: React.ComponentProps<typeof ToolbarPrimitive.Link>) {
  return (
    <ToolbarPrimitive.Link
      data-slot="toolbar-link"
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-body-sm font-medium text-muted-foreground underline-offset-4",
        "decoration-primary decoration-2 transition-colors motion-hover hover:text-foreground hover:underline focus-ring",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

export function ToolbarSeparator({ className, ...props }: React.ComponentProps<typeof ToolbarPrimitive.Separator>) {
  return (
    <ToolbarPrimitive.Separator
      data-slot="toolbar-separator"
      className={cn(
        "shrink-0 bg-border",
        "group-data-[orientation=horizontal]/toolbar:mx-1 group-data-[orientation=horizontal]/toolbar:h-5 group-data-[orientation=horizontal]/toolbar:w-px",
        "group-data-[orientation=vertical]/toolbar:my-1 group-data-[orientation=vertical]/toolbar:h-px group-data-[orientation=vertical]/toolbar:w-full",
        className,
      )}
      {...props}
    />
  );
}

export function ToolbarToggleGroup({ className, ...props }: React.ComponentProps<typeof ToolbarPrimitive.ToggleGroup>) {
  return (
    <ToolbarPrimitive.ToggleGroup
      data-slot="toolbar-toggle-group"
      className={cn("flex items-center gap-0.5 group-data-[orientation=vertical]/toolbar:flex-col", className)}
      {...props}
    />
  );
}

export interface ToolbarToggleItemProps extends React.ComponentProps<typeof ToolbarPrimitive.ToggleItem> {
  /** Square, icon-only: give it an aria-label. */
  icon?: boolean;
}

export function ToolbarToggleItem({ icon = false, className, ...props }: ToolbarToggleItemProps) {
  return (
    <ToolbarPrimitive.ToggleItem
      data-slot="toolbar-toggle-item"
      className={cn(
        toggleVariants({ size: "sm" }),
        "group-data-[size=md]/toolbar:h-9 group-data-[size=md]/toolbar:min-w-9",
        icon && "px-0 group-data-[size=sm]/toolbar:w-8 group-data-[size=md]/toolbar:w-9",
        className,
      )}
      {...props}
    />
  );
}

/** Pushes the following controls to the far end. */
export function ToolbarSpacer({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="toolbar-spacer" aria-hidden="true" className={cn("flex-1", className)} {...props} />;
}

/** Plain text inside a toolbar: a count, a status, a selection summary. */
export function ToolbarText({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="toolbar-text" className={cn("px-2 text-body-sm text-muted-foreground tabular-nums", className)} {...props} />;
}
