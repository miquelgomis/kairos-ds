import * as React from "react";
import { cn } from "../lib/cn.ts";

/**
 * A placeholder for content that is on its way. It is decorative: announce
 * loading once on the region that is loading (aria-busy), not per skeleton.
 */
export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn(
        "relative overflow-hidden rounded-md bg-muted",
        "after:absolute after:inset-0 after:w-1/3 after:animate-progress after:bg-linear-to-r after:from-transparent after:via-foreground/5 after:to-transparent",
        className,
      )}
      {...props}
    />
  );
}
