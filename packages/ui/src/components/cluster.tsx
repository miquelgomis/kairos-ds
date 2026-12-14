import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import { flexLayout, type FlexLayoutProps } from "./flex.tsx";

export interface ClusterProps extends React.ComponentProps<"div">, Omit<FlexLayoutProps, "direction" | "wrap"> {
  /** The element to render. Default "div". Use "ul" for a list of tags or links. */
  as?: React.ElementType;
  asChild?: boolean;
}

/**
 * A wrapping row of items of different widths: tags, filter chips, buttons,
 * metadata. Items keep their natural width and flow onto new lines.
 */
export function Cluster({ as: Tag = "div", asChild = false, gap = 2, align = "center", justify, gapX, gapY, p, px, py, className, style, ...props }: ClusterProps) {
  const r = flexLayout({ direction: "row", wrap: true, gap, align, justify, gapX, gapY, p, px, py });
  const Comp = asChild ? Slot : Tag;
  return (
    <Comp
      data-slot="cluster"
      className={cn("flex", (Tag === "ul" || Tag === "ol") && "list-none", r.className, className)}
      style={{ ...r.style, ...style }}
      {...props}
    />
  );
}
