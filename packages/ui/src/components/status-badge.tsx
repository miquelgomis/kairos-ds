"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { sanitizeUrl } from "../lib/url.ts";
import {
  type ComponentStatus,
  type StatusPageLabelsInput,
} from "../lib/status-page.ts";
import { useStatusPageLabels } from "./status-page-provider.tsx";
import { ComponentStatusGlyph } from "./status-legend.tsx";

export interface StatusBadgeProps extends React.ComponentProps<"a"> {
  status: ComponentStatus;
  /** Replace the words. Default "All systems normal" when operational, the state otherwise. */
  children?: React.ReactNode;
  /** Render your own link (a router Link) with the badge's styles. */
  asChild?: boolean;
  labels?: StatusPageLabelsInput;
}

/**
 * A small pill for footers, user menus and help panels: the system state as
 * glyph and words, linking to the status page. Quiet when all is well.
 */
export function StatusBadge({ status, children, asChild = false, href: hrefProp, labels: labelsProp, className, ...props }: StatusBadgeProps) {
  // javascript:, data:, vbscript: and other schemes are dropped: the badge renders without a link.
  const href = sanitizeUrl(hrefProp) ?? undefined;
  const labels = useStatusPageLabels(labelsProp);
  const text = children ?? (status === "operational" ? labels.badgeOperational : labels.overall[status]);
  const classes = cn(
    "inline-flex h-7 w-fit items-center gap-1.5 rounded-full border border-border bg-card px-2.5 text-caption font-semibold whitespace-nowrap text-foreground",
    (href || asChild) && "pressable hover:border-input hover:bg-accent focus-ring",
    className,
  );
  const glyph = <ComponentStatusGlyph status={status} className={cn("size-3.5", status === "operational" && "text-muted-foreground")} />;
  if (asChild && React.isValidElement<{ className?: string; children?: React.ReactNode }>(children)) {
    // Your link keeps its own element and props; the badge adds the glyph and its styles.
    return React.cloneElement(
      children,
      { ...(props as object), "data-slot": "status-badge", "data-status": status, className: cn(classes, children.props.className) } as object,
      glyph,
      <span>{children.props.children}</span>,
    );
  }
  const Comp = href ? "a" : "span";
  return (
    <Comp data-slot="status-badge" data-status={status} href={href} className={classes} {...props}>
      {glyph}
      <span>{text}</span>
    </Comp>
  );
}
