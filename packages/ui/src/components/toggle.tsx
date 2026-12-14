"use client";

import * as React from "react";
import { Toggle as TogglePrimitive } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";

export const toggleVariants = cva(
  [
    "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full text-label whitespace-nowrap text-muted-foreground select-none",
    "pressable focus-ring",
    "hover:bg-accent hover:text-accent-foreground",
    // pressed: the pink selected fill, a person switched it on
    "data-[state=on]:bg-highlight data-[state=on]:text-highlight-foreground data-[state=on]:hover:bg-highlight/90",
    "disabled:pointer-events-none disabled:opacity-50",
    // icons from any source: svg, or an icon font / img wrapped in [data-icon]
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      variant: {
        default: "bg-transparent",
        outline: "border border-input bg-transparent hover:border-foreground data-[state=on]:border-highlight",
      },
      size: {
        sm: "h-8 min-w-8 px-3",
        md: "h-9 min-w-9 px-3.5",
        lg: "h-11 min-w-11 px-5 [&_svg:not([class*='size-'])]:size-5",
      },
    },
    defaultVariants: { variant: "default", size: "md" },
  },
);

export interface ToggleProps extends React.ComponentProps<typeof TogglePrimitive.Root>, VariantProps<typeof toggleVariants> {}

/** A two-state button (aria-pressed). Use Switch for settings that apply immediately. */
export function Toggle({ className, variant, size, ...props }: ToggleProps) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      data-variant={variant ?? "default"}
      className={cn(toggleVariants({ variant, size }), className)}
      {...props}
    />
  );
}
