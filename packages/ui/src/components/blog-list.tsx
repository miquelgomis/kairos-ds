import * as React from "react";
import { cn } from "../lib/cn.ts";

export interface BlogListProps extends React.ComponentProps<"ul"> {
  /**
   * grid: equal cards in columns.
   * list: one article per row, image beside text.
   * featured: the first article spans the full width, the rest form a grid.
   */
  layout?: "grid" | "list" | "featured";
  /** Columns at full width for grid and featured. Default 3. */
  columns?: 2 | 3;
}

const columnClasses = {
  2: "@xl/blog:grid-cols-2",
  3: "@xl/blog:grid-cols-2 @4xl/blog:grid-cols-3",
} as const;

/** A list of BlogCards. Lays itself out on its own width. */
export function BlogList({ layout = "grid", columns = 3, className, ...props }: BlogListProps) {
  return (
    <div className="@container/blog w-full">
      <ul
        data-slot="blog-list"
        data-layout={layout}
        className={cn(
          "grid gap-x-6 gap-y-12",
          layout !== "list" && columnClasses[columns],
          layout === "list" && "gap-y-0 divide-y divide-border [&>li]:py-8 [&>li:first-child]:pt-0",
          layout === "featured" && "[&>li:first-child]:col-span-full [&>li:first-child]:border-b-2 [&>li:first-child]:border-foreground [&>li:first-child]:pb-12",
          className,
        )}
        {...props}
      />
    </div>
  );
}

export function BlogListItem({ className, ...props }: React.ComponentProps<"li">) {
  return <li data-slot="blog-list-item" className={cn("min-w-0", className)} {...props} />;
}
