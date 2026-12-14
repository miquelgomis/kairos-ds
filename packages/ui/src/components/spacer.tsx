import * as React from "react";
import { cn } from "../lib/cn.ts";
import { responsiveLayout, spaceValue, toBreakpoints, type Responsive, type ResponsiveTable, type Space } from "./box.tsx";

const sizeTable = {
  size: { "base": "basis-(--k-space)", "sm": "sm:basis-(--k-space-sm)", "md": "md:basis-(--k-space-md)", "lg": "lg:basis-(--k-space-lg)", "xl": "xl:basis-(--k-space-xl)", "2xl": "2xl:basis-(--k-space-2xl)", "@sm": "@sm:basis-(--k-space-csm)", "@md": "@md:basis-(--k-space-cmd)", "@lg": "@lg:basis-(--k-space-clg)", "@xl": "@xl:basis-(--k-space-cxl)", "@2xl": "@2xl:basis-(--k-space-c2xl)" },
} as const satisfies { size: ResponsiveTable };

export interface SpacerProps extends React.ComponentProps<"div"> {
  /**
   * Fixed space along the parent's main axis. Omit it to push siblings apart:
   * the spacer then takes all free space (e.g. actions to the far end of a toolbar).
   */
  size?: Responsive<Space>;
}

/**
 * Empty space inside a flex container. Without `size` it grows and pushes the
 * next siblings to the end; with `size` it reserves a fixed gap. Decorative:
 * hidden from assistive technology.
 */
export function Spacer({ size, className, style, ...props }: SpacerProps) {
  const r = responsiveLayout(size, "space", sizeTable.size, spaceValue);
  const fixed = Object.keys(toBreakpoints(size)).length > 0;
  return (
    <div
      data-slot="spacer"
      data-size={fixed ? "fixed" : "flexible"}
      aria-hidden="true"
      className={cn("self-stretch", fixed ? "shrink-0 grow-0" : "min-w-0 flex-1", r.className, className)}
      style={{ ...r.style, ...style }}
      {...props}
    />
  );
}
