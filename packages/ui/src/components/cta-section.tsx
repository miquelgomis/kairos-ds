import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";

export const ctaSectionVariants = cva("@container/cta w-full text-foreground", {
  variants: {
    /**
     * plain: on the page, separated by whitespace.
     * framed: inside a bordered card panel.
     * inverted: a deep pine ink slab, the same in both themes.
     * highlight: a pink panel, the loudest "take this"; the primary button turns ink on it.
     */
    variant: {
      plain: "",
      framed: "",
      inverted: "",
      highlight: "",
    },
  },
  defaultVariants: { variant: "framed" },
});

const panel = {
  plain: "",
  framed: "rounded-3xl border border-border bg-card text-card-foreground",
  inverted: "rounded-3xl bg-ink text-ink-foreground @3xl/cta:rounded-[2.5rem]",
  highlight: [
    "rounded-3xl bg-highlight text-highlight-foreground @3xl/cta:rounded-[2.5rem] [--ring:var(--highlight-foreground)]",
    "[&_[data-slot=cta-section-description]]:text-highlight-foreground/80",
    // pink on pink is a bug: inside the panel the primary action turns to ink
    "[&_[data-slot=button][data-variant=primary]]:bg-highlight-foreground [&_[data-slot=button][data-variant=primary]]:text-highlight [&_[data-slot=button][data-variant=primary]:hover]:bg-highlight-foreground/90",
    "[&_[data-slot=button][data-variant=outline]]:border-highlight-foreground [&_[data-slot=button][data-variant=outline]:hover]:bg-highlight-foreground/10 [&_[data-slot=button][data-variant=outline]:hover]:text-highlight-foreground",
  ].join(" "),
} as const;

export interface CtaSectionProps extends React.ComponentProps<"section">, VariantProps<typeof ctaSectionVariants> {
  /** center: stacked and centred. split: copy left, actions right on wide screens. Default center. */
  align?: "center" | "split";
  contained?: boolean;
}

/** The closing ask of a page: one sentence, one primary action. */
export function CtaSection({ variant, align = "center", contained = true, className, children, ...props }: CtaSectionProps) {
  const v = variant ?? "framed";
  return (
    <section
      data-slot="cta-section"
      data-variant={v}
      data-align={align}
      className={cn(ctaSectionVariants({ variant }), "py-16 @3xl/cta:py-24", className)}
      {...props}
    >
      <div className={cn("px-4 @3xl/cta:px-6", contained && "mx-auto max-w-7xl")}>
        <div
          data-slot="cta-section-panel"
          // the ink slab always reads as the dark theme, so every token inside keeps its contrast
          data-theme={v === "inverted" ? "dark" : undefined}
          className={cn(
            "group/cta grid gap-6",
            panel[v],
            v !== "plain" && "px-6 py-12 @3xl/cta:px-14 @3xl/cta:py-20",
            align === "center" && "justify-items-center text-center",
            align === "split" && "@3xl/cta:grid-cols-[1fr_auto] @3xl/cta:items-center @3xl/cta:gap-12",
          )}
        >
          {children}
        </div>
      </div>
    </section>
  );
}

export function CtaSectionContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="cta-section-content" className={cn("grid max-w-2xl gap-4", className)} {...props} />;
}

export function CtaSectionTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return <h2 data-slot="cta-section-title" className={cn("font-display text-heading-1 tracking-[-0.045em] text-balance @3xl/cta:text-[3.5rem] @3xl/cta:leading-[0.95]", className)} {...props} />;
}

export function CtaSectionDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="cta-section-description" className={cn("max-w-[52ch] text-pretty text-body-lg text-muted-foreground", className)} {...props} />;
}

/** One primary action, at most one secondary. Stacks full width on phones. */
export function CtaSectionActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="cta-section-actions"
      className={cn("mt-2 flex w-full flex-col gap-3 @md/cta:w-auto @md/cta:flex-row @md/cta:flex-wrap @md/cta:items-center", className)}
      {...props}
    />
  );
}
