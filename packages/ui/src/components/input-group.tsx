"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { Button, type ButtonProps } from "./button.tsx";
import { useFieldControl } from "./field.tsx";

export const inputGroupVariants = cva(
  [
    "group/input-group relative flex w-full min-w-0 items-center rounded-lg border border-input bg-card text-body-sm text-foreground shadow-xs",
    "transition-[border-color,box-shadow] motion-hover hover:border-foreground",
    // the group carries the focus ring, never the bare input inside it
    "has-[[data-slot=input-group-control]:focus-visible]:border-ring",
    "has-[[data-slot=input-group-control]:focus-visible]:outline-2 has-[[data-slot=input-group-control]:focus-visible]:outline-offset-2 has-[[data-slot=input-group-control]:focus-visible]:outline-ring",
    "has-[[data-slot=input-group-control][aria-invalid=true]]:border-destructive",
    "has-[[data-slot=input-group-control][aria-invalid=true]:focus-visible]:outline-destructive",
    "has-[[data-slot=input-group-control]:disabled]:cursor-not-allowed has-[[data-slot=input-group-control]:disabled]:opacity-50",
    "has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col",
    "has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col",
    "has-[>textarea]:h-auto",
  ],
  {
    variants: {
      size: {
        sm: "h-8",
        md: "h-9",
        lg: "h-11 text-body",
      },
    },
    defaultVariants: { size: "md" },
  },
);

export interface InputGroupProps extends React.ComponentProps<"div">, VariantProps<typeof inputGroupVariants> {}

/**
 * One control made of an input and its addons: icons, units, buttons,
 * keyboard hints. The border and focus ring belong to the group.
 */
export function InputGroup({ className, size, ...props }: InputGroupProps) {
  return (
    <div
      data-slot="input-group"
      data-size={size ?? "md"}
      role="group"
      className={cn(inputGroupVariants({ size }), className)}
      {...props}
    />
  );
}

export const inputGroupAddonVariants = cva(
  [
    "flex h-auto cursor-text items-center justify-center gap-2 py-1.5 text-muted-foreground select-none",
    // icons from any source: svg, or an icon font / img wrapped in [data-icon]
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4",
    "group-has-[[data-slot=input-group-control]:disabled]/input-group:opacity-50",
  ],
  {
    variants: {
      align: {
        // an icon right next to the text gets breathing room; text prefixes (https://) stay flush
        "inline-start": "order-first ps-3 has-[>button]:ps-1.5 [&>svg:last-child]:me-1 [&>[data-icon]:last-child]:me-1",
        "inline-end": "order-last pe-3 has-[>button]:pe-1.5 [&>svg:first-child]:ms-1 [&>[data-icon]:first-child]:ms-1",
        "block-start": "order-first w-full justify-start px-3 pt-2.5 [.border-b]:pb-2.5",
        "block-end": "order-last w-full justify-start px-3 pb-2.5 [.border-t]:pt-2.5",
      },
    },
    defaultVariants: { align: "inline-start" },
  },
);

export interface InputGroupAddonProps extends React.ComponentProps<"div">, VariantProps<typeof inputGroupAddonVariants> {}

/** Content beside the control. Clicking it (outside a button) focuses the control. */
export function InputGroupAddon({ className, align = "inline-start", onClick, ...props }: InputGroupAddonProps) {
  return (
    <div
      data-slot="input-group-addon"
      data-align={align}
      className={cn(inputGroupAddonVariants({ align }), className)}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || (event.target as HTMLElement).closest("button, a, input, select, textarea")) return;
        event.currentTarget.parentElement?.querySelector<HTMLElement>("[data-slot=input-group-control]")?.focus();
      }}
      {...props}
    />
  );
}

export interface InputGroupButtonProps extends Omit<ButtonProps, "size"> {
  size?: "xs" | "sm" | "icon-xs" | "icon-sm";
}

const buttonSizes = {
  xs: "h-6 gap-1 rounded-full px-2.5 text-caption",
  sm: "h-7 gap-1.5 rounded-full px-3 text-body-sm",
  "icon-xs": "size-6 rounded-full p-0 [&_svg:not([class*='size-'])]:size-3.5",
  "icon-sm": "size-7 rounded-full p-0",
} as const;

export function InputGroupButton({ className, size = "xs", variant = "ghost", type = "button", ...props }: InputGroupButtonProps) {
  return (
    <Button
      data-slot="input-group-button"
      data-size={size}
      type={type}
      variant={variant}
      className={cn(buttonSizes[size], "shadow-none", className)}
      {...props}
    />
  );
}

/** Static text in an addon: a unit, a protocol, a currency sign. */
export function InputGroupText({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="input-group-text"
      className={cn("flex items-center gap-2 text-label font-medium whitespace-nowrap text-muted-foreground [&_svg:not([class*='size-'])]:size-4", className)}
      {...props}
    />
  );
}

export function InputGroupInput({ className, type = "text", ...props }: React.ComponentProps<"input">) {
  const field = useFieldControl(props);
  return (
    <input
      data-slot="input-group-control"
      type={type}
      className={cn(
        "h-full w-full min-w-0 flex-1 rounded-none border-0 bg-transparent px-3 text-inherit text-foreground outline-none",
        "placeholder:text-muted-foreground disabled:cursor-not-allowed",
        "group-has-[>[data-align=inline-start]]/input-group:ps-0 group-has-[>[data-align=inline-end]]/input-group:pe-0",
        className,
      )}
      {...props}
      {...field}
    />
  );
}

export function InputGroupTextarea({ className, ...props }: React.ComponentProps<"textarea">) {
  const field = useFieldControl(props);
  return (
    <textarea
      data-slot="input-group-control"
      className={cn(
        "field-sizing-content min-h-16 w-full flex-1 resize-none rounded-none border-0 bg-transparent px-3 py-2.5 text-foreground outline-none",
        "placeholder:text-muted-foreground disabled:cursor-not-allowed",
        className,
      )}
      {...props}
      {...field}
    />
  );
}
