import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";

/**
 * Widths follow the breakpoint tokens (sm 40rem … 2xl 96rem), so a container
 * named "lg" is exactly as wide as the lg breakpoint. "prose" is a reading
 * measure (about 68 characters); "full" only adds the gutters.
 */
export const containerVariants = cva("mx-auto w-full min-w-0", {
  variants: {
    size: {
      xs: "max-w-[32rem]",
      sm: "max-w-[40rem]",
      md: "max-w-[48rem]",
      lg: "max-w-[64rem]",
      xl: "max-w-[80rem]",
      "2xl": "max-w-[96rem]",
      prose: "max-w-[68ch]",
      full: "max-w-none",
    },
    gutter: {
      none: "px-0",
      sm: "px-4",
      md: "px-4 sm:px-6 lg:px-8",
      lg: "px-5 sm:px-8 lg:px-12",
    },
  },
  defaultVariants: { size: "xl", gutter: "md" },
});

export interface ContainerProps extends React.ComponentProps<"div">, VariantProps<typeof containerVariants> {
  /** The element to render. Default "div". */
  as?: React.ElementType;
  /** Merge onto the single child (e.g. a <main>) instead of rendering an element. */
  asChild?: boolean;
  /** Make the container a CSS container, so children can use container breakpoints ("@md"). */
  query?: boolean;
}

/** Centres content at a maximum width with responsive side gutters. The outer frame of every page. */
export function Container({ as: Tag = "div", asChild = false, size, gutter, query = false, className, ...props }: ContainerProps) {
  const Comp = asChild ? Slot : Tag;
  return (
    <Comp
      data-slot="container"
      data-size={size ?? "xl"}
      className={cn(containerVariants({ size, gutter }), query && "@container", className)}
      {...props}
    />
  );
}
