import * as React from "react";
import { cn } from "../lib/cn.ts";

export interface DividerWithLabelProps extends React.ComponentProps<"div"> {
  /** Where the label sits on the rule. Default "center". */
  align?: "start" | "center" | "end";
  /** "horizontal" (default) draws rules left and right; "vertical" draws them above and below, for side-by-side panes. */
  orientation?: "horizontal" | "vertical";
  /** Label voice: "default" grotesk caption, "mono" machine overline (timecodes, dates in a log). */
  variant?: "default" | "mono";
}

/**
 * A hairline rule with words on it: "or" between sign-in methods, a date in a
 * conversation, "New" above unread items. The rules are decorative; the label
 * is ordinary text, so it is read in place.
 */
export function DividerWithLabel({ align = "center", orientation = "horizontal", variant = "default", className, children, ...props }: DividerWithLabelProps) {
  const vertical = orientation === "vertical";
  const rule = cn("bg-border", vertical ? "w-px min-h-4 flex-1" : "h-px min-w-4 flex-1");
  return (
    <div
      data-slot="divider-with-label"
      data-orientation={orientation}
      data-align={align}
      className={cn(
        "flex items-center gap-3",
        vertical ? "h-full flex-col self-stretch" : "w-full",
        // "mono" is kept for compatibility: labels are never mono, so it renders a firmer sentence-case tag
        variant === "mono" ? "text-overline text-foreground" : "text-caption text-muted-foreground",
        className,
      )}
      {...props}
    >
      <span data-slot="divider-with-label-rule" aria-hidden="true" className={cn(rule, align === "start" && (vertical ? "max-h-4" : "max-w-4"))} />
      <span data-slot="divider-with-label-label" className="shrink-0 text-balance text-center">
        {children}
      </span>
      <span data-slot="divider-with-label-rule" aria-hidden="true" className={cn(rule, align === "end" && (vertical ? "max-h-4" : "max-w-4"))} />
    </div>
  );
}
