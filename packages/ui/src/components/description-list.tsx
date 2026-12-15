import * as React from "react";
import { cn } from "../lib/cn.ts";

export interface DescriptionListProps extends React.ComponentProps<"dl"> {
  /**
   * "inline": term and value side by side, rows divided by a 1px border (settings,
   * run metadata). "stacked": term above value, laid out in columns (summaries).
   */
  layout?: "inline" | "stacked";
}

/** Key/value pairs: the metadata of a run, an order, a model, a file. */
export function DescriptionList({ layout = "inline", className, ...props }: DescriptionListProps) {
  return (
    <dl
      data-slot="description-list"
      data-layout={layout}
      className={cn(
        "group/dl text-body-sm",
        layout === "inline" && "grid divide-y divide-border",
        layout === "stacked" && "grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-x-6 gap-y-4",
        className,
      )}
      {...props}
    />
  );
}

/** One pair. Wrapping a dt/dd pair in a div is valid HTML and keeps rows styleable. */
export function DescriptionItem({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="description-item"
      className={cn(
        "grid gap-1",
        // Inline: term and value side by side (about 1:2); when the row is too narrow for both, the value wraps under the
        // term instead of squeezing into a sliver. Wraps below about 17rem.
        "group-data-[layout=inline]/dl:flex group-data-[layout=inline]/dl:flex-wrap group-data-[layout=inline]/dl:items-baseline group-data-[layout=inline]/dl:gap-x-4 group-data-[layout=inline]/dl:gap-y-1 group-data-[layout=inline]/dl:py-3",
        "group-data-[layout=inline]/dl:[&>dt]:flex-[1_1_7rem] group-data-[layout=inline]/dl:[&>dd]:flex-[2_1_9rem]",
        className,
      )}
      {...props}
    />
  );
}

export function DescriptionTerm({ className, ...props }: React.ComponentProps<"dt">) {
  return <dt data-slot="description-term" className={cn("flex items-center gap-1.5 text-caption font-medium text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&_[data-icon]]:shrink-0", className)} {...props} />;
}

export function DescriptionDetails({ className, ...props }: React.ComponentProps<"dd">) {
  return <dd data-slot="description-details" className={cn("min-w-0 break-words text-foreground", className)} {...props} />;
}
