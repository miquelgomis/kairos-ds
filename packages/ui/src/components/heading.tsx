import * as React from "react";
import { cva } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type HeadingSize = "display" | "statement" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

/**
 * Visual sizes mapped to the type-scale tokens. Display to h4 are set in the
 * display face (Funnel Display); h5 and h6 are body sizes in semibold sans for
 * deep outlines. Display steps down to the h1 size on phones.
 */
export const headingVariants = cva("text-foreground", {
  variants: {
    size: {
      display: "font-display text-heading-1 sm:text-display",
      statement: "font-display text-statement",
      h1: "font-display text-heading-1",
      h2: "font-display text-heading-2",
      h3: "font-display text-heading-3",
      h4: "font-display text-heading-4",
      h5: "text-body font-semibold",
      h6: "text-body-sm font-semibold",
    },
    tone: {
      default: "",
      muted: "text-muted-foreground",
    },
    wrap: {
      balance: "text-balance",
      pretty: "text-pretty",
      none: "",
    },
  },
  defaultVariants: { size: "h2", tone: "default", wrap: "balance" },
});

export interface HeadingProps extends React.ComponentProps<"h2"> {
  /** Document outline level: renders h1–h6. Default 2. */
  level?: HeadingLevel;
  /** Visual size, independent of the level. Defaults to the level's size. */
  size?: HeadingSize;
  /** Render another element (e.g. "p" for a display line that is not part of the outline). Overrides level. */
  as?: React.ElementType;
  /** Merge onto the single child (e.g. a link or a Radix Title). */
  asChild?: boolean;
  tone?: "default" | "muted";
  /** Line breaking. Default "balance". */
  wrap?: "balance" | "pretty" | "none";
  /** Cut to one line with an ellipsis. */
  truncate?: boolean;
}

/**
 * A heading with its semantic level and its visual size set separately, so
 * the outline stays correct while the design picks the size.
 */
export function Heading({ level: rawLevel = 2, size, as, asChild = false, tone, wrap, truncate = false, className, ...props }: HeadingProps) {
  // A level computed from data (0, 7, NaN, 2.5) would render an unknown element outside the outline: keep it h1–h6.
  const level = (Number.isFinite(rawLevel) ? Math.min(6, Math.max(1, Math.round(rawLevel))) : 2) as HeadingLevel;
  const Comp = asChild ? Slot : (as ?? (`h${level}` as const));
  const resolvedSize = size ?? (`h${level}` as HeadingSize);
  return (
    <Comp
      data-slot="heading"
      data-level={as ? undefined : level}
      data-size={resolvedSize}
      className={cn(headingVariants({ size: resolvedSize, tone, wrap: truncate ? "none" : wrap }), truncate && "truncate", className)}
      {...props}
    />
  );
}
