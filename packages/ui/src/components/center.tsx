import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";

export interface CenterProps extends React.ComponentProps<"div"> {
  as?: React.ElementType;
  asChild?: boolean;
  /** Which axes to centre on. Default "both". */
  axis?: "both" | "horizontal" | "vertical";
  /** Minimum height of the centring box: "full" fills the parent, "screen" the viewport (dvh). */
  minHeight?: "none" | "full" | "screen";
  /** Centre the text lines too. Default false. */
  text?: boolean;
  /** Render inline (inline-grid), e.g. to centre an icon in a badge. */
  inline?: boolean;
}

/**
 * Centres its content: an empty state in a panel, a sign-in card on a page, an
 * icon in a tile. Grid-based, so it centres one child or a column of children.
 */
export function Center({ as: Tag = "div", asChild = false, axis = "both", minHeight = "none", text = false, inline = false, className, ...props }: CenterProps) {
  const Comp = asChild ? Slot : Tag;
  return (
    <Comp
      data-slot="center"
      data-axis={axis}
      className={cn(
        inline ? "inline-grid" : "grid",
        axis === "both" && "place-items-center content-center",
        axis === "horizontal" && "justify-items-center",
        axis === "vertical" && "content-center",
        minHeight === "full" && "min-h-full",
        minHeight === "screen" && "min-h-dvh",
        text && "text-center",
        className,
      )}
      {...props}
    />
  );
}
