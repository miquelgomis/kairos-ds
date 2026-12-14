"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";

export interface FeatureSectionProps extends React.ComponentProps<"section"> {
  contained?: boolean;
}

/** A titled section that explains what a product does, one feature at a time. */
export function FeatureSection({ contained = true, className, children, ...props }: FeatureSectionProps) {
  return (
    <section
      data-slot="feature-section"
      className={cn("@container/features w-full py-16 text-foreground @3xl/features:py-24", className)}
      {...props}
    >
      <div className={cn("grid gap-10 px-5 @3xl/features:gap-14 @3xl/features:px-8", contained && "mx-auto max-w-7xl")}>
        {children}
      </div>
    </section>
  );
}

export interface FeatureSectionHeaderProps extends React.ComponentProps<"div"> {
  align?: "start" | "center";
}

export function FeatureSectionHeader({ align = "start", className, ...props }: FeatureSectionHeaderProps) {
  return (
    <div
      data-slot="feature-section-header"
      data-align={align}
      className={cn("grid max-w-2xl gap-4", align === "center" && "mx-auto justify-items-center text-center", className)}
      {...props}
    />
  );
}

export function FeatureSectionEyebrow({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="feature-section-eyebrow"
      className={cn(
        "inline-flex items-center gap-2 text-label text-muted-foreground",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

export function FeatureSectionTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return <h2 data-slot="feature-section-title" className={cn("font-display text-heading-2 tracking-[-0.04em] text-balance @3xl/features:text-[3rem] @3xl/features:leading-[0.98]", className)} {...props} />;
}

export function FeatureSectionDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="feature-section-description" className={cn("max-w-[60ch] text-pretty text-body-lg text-muted-foreground", className)} {...props} />;
}

export type FeatureListLayout = "columns" | "list" | "rows";

const FeatureListContext = React.createContext<FeatureListLayout>("columns");

export interface FeatureListProps extends React.ComponentProps<"ul"> {
  /**
   * columns: a grid of short features, each on its own card.
   * list: icon beside text, one per line; good beside a screenshot.
   * rows: title on the left, explanation on the right, like a specification sheet.
   */
  layout?: FeatureListLayout;
  /** Columns at full width for the columns layout. Default 3. */
  columns?: 2 | 3 | 4;
}

const columnClasses = {
  2: "@xl/features:grid-cols-2",
  3: "@xl/features:grid-cols-2 @4xl/features:grid-cols-3",
  4: "@xl/features:grid-cols-2 @5xl/features:grid-cols-4",
} as const;

export function FeatureList({ layout = "columns", columns = 3, className, ...props }: FeatureListProps) {
  return (
    <FeatureListContext value={layout}>
      <ul
        data-slot="feature-list"
        data-layout={layout}
        className={cn(
          "grid",
          layout === "columns" && cn("gap-3", columnClasses[columns]),
          layout === "list" && "gap-7",
          layout === "rows" && "border-t border-border",
          className,
        )}
        {...props}
      />
    </FeatureListContext>
  );
}

/** One feature. Put FeatureIcon (or FeatureIndex), FeatureTitle and FeatureDescription inside. */
export function Feature({ className, ...props }: React.ComponentProps<"li">) {
  const layout = React.use(FeatureListContext);
  return (
    <li
      data-slot="feature"
      className={cn(
        layout === "columns" && "grid content-start gap-3 rounded-2xl border border-border bg-card p-5 @3xl/features:p-6 [&>[data-slot=feature-icon]]:mb-3 [&>[data-slot=feature-index]]:mb-2",
        layout === "list" && "grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 [&>:not([data-slot=feature-icon]):not([data-slot=feature-index])]:col-start-2",
        layout === "rows" &&
          "grid gap-2 border-b border-border py-6 @3xl/features:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @3xl/features:gap-8 [&>[data-slot=feature-icon]]:hidden",
        className,
      )}
      {...props}
    />
  );
}

/**
 * An icon on a solid rounded-square tile (the core family shape). Takes any
 * icon: an SVG from any set, an icon-font span with data-icon, or an <img>.
 * Decorative: the title names the feature.
 */
export function FeatureIcon({ className, ...props }: React.ComponentProps<"span">) {
  const layout = React.use(FeatureListContext);
  return (
    <span
      data-slot="feature-icon"
      aria-hidden="true"
      className={cn(
        "grid size-11 shrink-0 place-content-center rounded-xl bg-foreground text-background",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5 [&_[data-icon]]:shrink-0 [&_img]:size-5",
        layout === "list" && "row-span-2",
        className,
      )}
      {...props}
    />
  );
}

/** A big display numeral instead of an icon: 1, 2, 3. */
export function FeatureIndex({ className, ...props }: React.ComponentProps<"span">) {
  const layout = React.use(FeatureListContext);
  return (
    <span
      data-slot="feature-index"
      aria-hidden="true"
      className={cn("font-display text-heading-2 leading-none tabular-nums text-muted-foreground", layout === "list" && "row-span-2 min-w-8", className)}
      {...props}
    />
  );
}

export function FeatureTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 data-slot="feature-title" className={cn("font-display text-heading-4", className)} {...props} />;
}

export function FeatureDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="feature-description" className={cn("text-pretty text-body-sm text-muted-foreground", className)} {...props} />;
}
