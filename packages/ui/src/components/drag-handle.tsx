"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { GripIcon } from "../lib/icons.tsx";
import { Slot } from "../lib/slot.tsx";

export const dragHandleVariants = cva(
  [
    "inline-grid shrink-0 cursor-grab place-content-center rounded-full text-muted-foreground select-none",
    // touch: a long press lifts, so the page keeps scrolling and no callout or text selection gets in the way
    "touch-manipulation [-webkit-touch-callout:none] [-webkit-user-select:none]",
    "pressable focus-ring hover:bg-accent hover:text-foreground active:cursor-grabbing",
    "aria-pressed:bg-accent aria-pressed:text-foreground aria-pressed:cursor-grabbing",
    "data-[state=lifted]:bg-accent data-[state=lifted]:text-foreground",
    "disabled:pointer-events-none disabled:opacity-40 aria-disabled:cursor-not-allowed aria-disabled:opacity-40",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0",
  ],
  {
    variants: {
      size: {
        sm: "h-6 w-5 [&_svg:not([class*='size-'])]:size-3.5 pointer-coarse:h-9 pointer-coarse:w-7",
        md: "h-8 w-6 [&_svg:not([class*='size-'])]:size-4 pointer-coarse:h-10 pointer-coarse:w-8",
        lg: "size-10 [&_svg:not([class*='size-'])]:size-5",
      },
      orientation: {
        vertical: "",
        horizontal: "[&_svg]:rotate-90",
      },
    },
    defaultVariants: { size: "md", orientation: "vertical" },
  },
);

export interface DragHandleProps extends React.ComponentProps<"button">, VariantProps<typeof dragHandleVariants> {
  /** Render the child element as the handle (a card, an image) with the handle's behaviour. */
  asChild?: boolean;
  /** Accessible name. Say what moves: "Reorder Write the migration". Default "Drag to reorder". */
  label?: string;
}

const INTERACTIVE = new Set(["button", "input", "select", "textarea", "summary", "option"]);

/** A host element that is not focusable or operable by itself: a div, an img, a li. */
function needsButtonRole(child: React.ReactNode): boolean {
  if (!React.isValidElement(child) || typeof child.type !== "string") return false;
  const p = child.props as { role?: string; tabIndex?: number; href?: string; contentEditable?: unknown };
  if (INTERACTIVE.has(child.type) || p.role !== undefined || p.tabIndex !== undefined || p.contentEditable !== undefined) return false;
  return !((child.type === "a" || child.type === "area") && p.href !== undefined);
}

/**
 * The grip a person grabs to move something. A real button, so it is in the
 * tab order and can carry the keyboard alternative to dragging. On touch it
 * leaves scrolling alone: lifting takes a short press. With asChild on an
 * element that is not interactive (a card, an image), that element becomes a
 * button: role="button", in the tab order, Enter and Space activate it.
 */
export function DragHandle({ className, size, orientation, asChild = false, label = "Drag to reorder", children, ...props }: DragHandleProps) {
  const Comp = asChild ? Slot : "button";
  const asButton = asChild && needsButtonRole(children);
  const { onKeyDown, onKeyUp } = props;
  const buttonProps = asButton
    ? {
        role: "button",
        tabIndex: 0,
        "aria-disabled": props.disabled || props["aria-disabled"] || undefined,
        // What a <button> does natively: Enter clicks on press, Space on release (without scrolling the page).
        onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.target !== event.currentTarget) return;
          if (event.key === "Enter") {
            event.preventDefault();
            if (!props.disabled) event.currentTarget.click();
          } else if (event.key === " ") event.preventDefault();
        },
        onKeyUp: (event: React.KeyboardEvent<HTMLButtonElement>) => {
          onKeyUp?.(event);
          if (event.defaultPrevented || event.target !== event.currentTarget || event.key !== " ") return;
          if (!props.disabled) event.currentTarget.click();
        },
      }
    : null;
  return (
    <Comp
      type={asChild ? undefined : "button"}
      data-slot="drag-handle"
      data-orientation={orientation ?? "vertical"}
      aria-label={label}
      className={cn(asChild ? "touch-manipulation select-none [-webkit-touch-callout:none]" : dragHandleVariants({ size, orientation }), className)}
      {...props}
      {...buttonProps}
    >
      {children ?? <GripIcon />}
    </Comp>
  );
}
