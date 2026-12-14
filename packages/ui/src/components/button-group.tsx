import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";

export const buttonGroupVariants = cva(
  [
    "flex w-fit items-stretch",
    "*:focus-visible:relative *:focus-visible:z-10",
    "has-[>[data-slot=button-group]]:gap-2",
  ],
  {
    variants: {
      orientation: {
        horizontal: [
          "[&>*:not(:first-child)]:rounded-s-none [&>*:not(:last-child)]:rounded-e-none",
          "[&>[data-variant=outline]:not(:first-child)]:border-s-0",
          "[&>[data-slot=input]:not(:first-child)]:border-s-0 [&>[data-slot=select-trigger]:not(:first-child)]:border-s-0 [&>[data-slot=button-group-text]:not(:first-child)]:border-s-0",
        ],
        vertical: [
          "flex-col",
          "[&>*:not(:first-child)]:rounded-t-none [&>*:not(:last-child)]:rounded-b-none",
          "[&>[data-variant=outline]:not(:first-child)]:border-t-0",
        ],
      },
    },
    defaultVariants: { orientation: "horizontal" },
  },
);

export interface ButtonGroupProps extends React.ComponentProps<"div">, VariantProps<typeof buttonGroupVariants> {}

/**
 * Related actions attached into one object: a split button, a toolbar
 * segment, an input with its action. Nest groups to space them apart.
 */
export function ButtonGroup({ className, orientation, ...props }: ButtonGroupProps) {
  return (
    <div
      data-slot="button-group"
      data-orientation={orientation ?? "horizontal"}
      role="group"
      className={cn(buttonGroupVariants({ orientation }), className)}
      {...props}
    />
  );
}

export interface ButtonGroupTextProps extends React.ComponentProps<"div"> {
  asChild?: boolean;
}

/** A label or value attached to the group, such as a count or a prefix. */
export function ButtonGroupText({ className, asChild = false, ...props }: ButtonGroupTextProps) {
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="button-group-text"
      className={cn(
        "flex items-center gap-2 rounded-full border border-input bg-secondary px-4 text-label font-medium whitespace-nowrap text-secondary-foreground",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

export interface ButtonGroupSeparatorProps extends React.ComponentProps<"div"> {
  orientation?: "horizontal" | "vertical";
}

/** A thin divider between filled buttons, where borders would not show the seam. */
export function ButtonGroupSeparator({ className, orientation = "vertical", ...props }: ButtonGroupSeparatorProps) {
  return (
    <div
      data-slot="button-group-separator"
      role="separator"
      aria-orientation={orientation}
      className={cn(
        "relative z-10 shrink-0 self-stretch bg-primary-foreground/25",
        orientation === "vertical" ? "-mx-px w-px" : "-my-px h-px",
        // Between outline or ghost buttons the seam should be a border, not a light rule.
        "[[data-slot=button-group]:has(>[data-variant=outline],>[data-variant=ghost])_&]:bg-border",
        "[[data-slot=button-group]:has(>[data-variant=secondary])_&]:bg-border",
        className,
      )}
      {...props}
    />
  );
}
