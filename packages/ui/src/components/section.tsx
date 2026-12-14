import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import { Container, type ContainerProps } from "./container.tsx";

/**
 * Vertical rhythm for pages. Each step grows at md so sections breathe on wide
 * screens without wasting a phone's height. Steps come from the spacing scale.
 */
export const sectionVariants = cva("relative w-full", {
  variants: {
    spacing: {
      none: "py-0",
      sm: "py-8 md:py-10",
      md: "py-12 md:py-16",
      lg: "py-16 md:py-24",
      xl: "py-24 md:py-32",
    },
    tone: {
      default: "",
      muted: "bg-muted text-foreground",
      card: "bg-card text-card-foreground",
      /** The deep pine slab, the same in both themes: a closing band, a footer-like section. */
      ink: "bg-ink text-ink-foreground",
    },
    rule: {
      none: "",
      top: "border-t border-border",
      bottom: "border-b border-border",
      both: "border-y border-border",
    },
  },
  defaultVariants: { spacing: "lg", tone: "default", rule: "none" },
});

export interface SectionProps extends React.ComponentProps<"section">, VariantProps<typeof sectionVariants> {
  /** The element to render. Default "section" (give it aria-labelledby pointing at its heading). */
  as?: React.ElementType;
  asChild?: boolean;
  /**
   * Wrap the children in a Container of this size, so the tone runs edge to
   * edge while the content keeps the page measure. `false` for full-bleed content. Default "xl".
   */
  container?: ContainerProps["size"] | false;
  /** Container gutter. Default "md". */
  gutter?: ContainerProps["gutter"];
}

/** A band of a page with consistent vertical spacing, an optional tone and a contained measure. */
export function Section({
  as: Tag = "section",
  asChild = false,
  spacing,
  tone,
  rule,
  container = "xl",
  gutter,
  className,
  children,
  ...props
}: SectionProps) {
  const Comp = asChild ? Slot : Tag;
  return (
    <Comp
      data-slot="section"
      data-spacing={spacing ?? "lg"}
      data-tone={tone ?? "default"}
      // the ink slab always reads as the dark theme, so every token inside keeps its contrast
      data-theme={tone === "ink" ? "dark" : undefined}
      className={cn(sectionVariants({ spacing, tone, rule }), className)}
      {...props}
    >
      {container === false || asChild ? children : (
        <Container data-slot="section-container" size={container} gutter={gutter}>
          {children}
        </Container>
      )}
    </Comp>
  );
}
