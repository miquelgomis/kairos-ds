import * as React from "react";
import { cn } from "../lib/cn.ts";

export interface BlockquoteProps extends React.ComponentProps<"blockquote"> {
  /**
   * "default": a quote in running text, behind a 2px ink rule. "pull": a large
   * pull quote set in the display face, for testimonials and editorial callouts.
   */
  variant?: "default" | "pull";
  /** Who said it, and where: rendered as a figcaption (put titles of works in <cite>). Wraps the quote in a <figure>. */
  attribution?: React.ReactNode;
}

/** A quotation, with an optional attribution. Pass `cite` with the source URL. */
export function Blockquote({ variant = "default", attribution, className, children, ...props }: BlockquoteProps) {
  const quote = (
    <blockquote
      data-slot="blockquote"
      data-variant={variant}
      className={cn(
        "text-foreground text-pretty",
        variant === "default" && "border-s-2 border-foreground ps-4 text-body-lg",
        variant === "pull" && "font-display text-statement tracking-[-0.03em] sm:text-heading-2",
        !attribution && className,
      )}
      {...props}
    >
      {children}
    </blockquote>
  );
  if (!attribution) return quote;
  return (
    <figure data-slot="blockquote-figure" data-variant={variant} className={cn("grid gap-3", className)}>
      {quote}
      <figcaption
        data-slot="blockquote-attribution"
        className={cn("text-body-sm text-muted-foreground [&_cite]:font-semibold [&_cite]:not-italic [&_cite]:text-foreground", variant === "default" && "ps-4.5")}
      >
        <span aria-hidden="true">— </span>
        {attribution}
      </figcaption>
    </figure>
  );
}
