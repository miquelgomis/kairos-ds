import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";

export const textVariants = cva("", {
  variants: {
    size: {
      lg: "text-body-lg",
      md: "text-body",
      sm: "text-body-sm",
      xs: "text-caption",
      label: "text-label",
      /** A small sentence-case tag: "Decision needed". */
      overline: "text-overline",
      inherit: "",
    },
    tone: {
      default: "text-foreground",
      /** A step down from foreground: secondary reading text. */
      subtle: "text-foreground/80",
      /** Supporting text, metadata, helper copy. */
      muted: "text-muted-foreground",
      danger: "text-destructive",
      success: "text-success",
      info: "text-info",
      inherit: "",
    },
    weight: {
      regular: "font-normal",
      medium: "font-medium",
      semibold: "font-semibold",
      bold: "font-bold",
    },
    font: {
      sans: "font-sans",
      /** Funnel Display: titles and big numbers. */
      display: "font-display",
      /** Machine text only: code, IDs, keys, durations. */
      mono: "font-mono",
      /** Kept for compatibility. Kairos has no serif face: renders the display face. */
      serif: "font-display",
    },
    align: {
      start: "text-start",
      center: "text-center",
      end: "text-end",
    },
    wrap: {
      balance: "text-balance",
      pretty: "text-pretty",
      nowrap: "text-nowrap",
    },
  },
  defaultVariants: { size: "md", tone: "default" },
});

const clampClass = {
  1: "line-clamp-1",
  2: "line-clamp-2",
  3: "line-clamp-3",
  4: "line-clamp-4",
  5: "line-clamp-5",
  6: "line-clamp-6",
} as const;

export interface TextProps extends Omit<React.ComponentProps<"p">, "color">, VariantProps<typeof textVariants> {
  /** The element to render. Default "p"; use "span" inline, "div" for blocks with children, "time", "label"… */
  as?: React.ElementType;
  asChild?: boolean;
  /** Cut to one line with an ellipsis. */
  truncate?: boolean;
  /** Cut after this many lines with an ellipsis. */
  lineClamp?: keyof typeof clampClass;
  /** Tabular figures, so numbers line up and counters do not jitter. */
  tabular?: boolean;
}

/** Body text on the type scale: size, tone, weight and voice as props, any element via `as`. */
export function Text({ as: Tag = "p", asChild = false, size, tone, weight, font, align, wrap, truncate = false, lineClamp, tabular = false, className, ...props }: TextProps) {
  const Comp = asChild ? Slot : Tag;
  return (
    <Comp
      data-slot="text"
      data-size={size ?? "md"}
      data-tone={tone ?? "default"}
      className={cn(
        textVariants({ size, tone, weight, font, align, wrap }),
        truncate && "truncate",
        lineClamp && clampClass[lineClamp],
        tabular && "tabular-nums",
        className,
      )}
      {...props}
    />
  );
}
