import * as React from "react";
import { cn } from "../lib/cn.ts";

export interface StatsSectionProps extends React.ComponentProps<"section"> {
  contained?: boolean;
}

/** A few measured facts about a product or company, with their sources. */
export function StatsSection({ contained = true, className, children, ...props }: StatsSectionProps) {
  return (
    <section data-slot="stats-section" className={cn("@container/stats w-full py-16 text-foreground @3xl/stats:py-24", className)} {...props}>
      <div className={cn("grid gap-10 px-5 @3xl/stats:gap-14 @3xl/stats:px-8", contained && "mx-auto max-w-7xl")}>{children}</div>
    </section>
  );
}

export function StatsSectionHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="stats-section-header" className={cn("grid max-w-2xl gap-4", className)} {...props} />;
}

export function StatsSectionTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return <h2 data-slot="stats-section-title" className={cn("font-display text-heading-2 tracking-[-0.04em] text-balance @3xl/stats:text-[3rem] @3xl/stats:leading-[0.98]", className)} {...props} />;
}

export function StatsSectionDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="stats-section-description" className={cn("max-w-[56ch] text-pretty text-body-lg text-muted-foreground", className)} {...props} />;
}

export interface StatsSectionListProps extends React.ComponentProps<"dl"> {
  /** Columns at full width. Default 4. */
  columns?: 2 | 3 | 4;
}

const columnClasses = {
  2: "@xl/stats:grid-cols-2",
  3: "@xl/stats:grid-cols-3",
  4: "grid-cols-2 @4xl/stats:grid-cols-4",
} as const;

/** A description list: each figure is the value of its label, for screen readers too. */
export function StatsSectionList({ columns = 4, className, ...props }: StatsSectionListProps) {
  return <dl data-slot="stats-section-list" className={cn("grid gap-x-6 gap-y-10", columnClasses[columns], className)} {...props} />;
}

/** One statistic. Put StatsSectionLabel first in the source; it is drawn under the value. */
export function StatsSectionItem({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="stats-section-item" className={cn(
        "flex flex-col-reverse justify-end gap-2 border-t-2 border-foreground pt-5",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5 [&_[data-icon]]:shrink-0",
        className,
      )} {...props} />;
}

export function StatsSectionLabel({ className, ...props }: React.ComponentProps<"dt">) {
  return <dt data-slot="stats-section-label" className={cn("text-body-sm font-medium text-foreground", className)} {...props} />;
}

/** The figure: big display numerals, tabular so they line up. */
export function StatsSectionValue({ className, ...props }: React.ComponentProps<"dd">) {
  return <dd data-slot="stats-section-value" className={cn("font-display text-[2.75rem] leading-none font-bold tracking-[-0.05em] tabular-nums @3xl/stats:text-[4.5rem]", className)} {...props} />;
}

/** Where the number comes from, and when. A statistic without a source is a claim. */
export function StatsSectionSource({ className, ...props }: React.ComponentProps<"dd">) {
  return <dd data-slot="stats-section-source" className={cn("order-first text-caption text-muted-foreground", className)} {...props} />;
}
