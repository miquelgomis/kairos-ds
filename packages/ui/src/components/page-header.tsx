import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";

export interface PageHeaderProps extends React.ComponentProps<"header"> {
  /** Draw a hairline under the header (tabs then sit on it). Default false. */
  bordered?: boolean;
  /** Title size: "default" for app pages, "large" for landing and settings roots. */
  size?: "default" | "large";
}

/**
 * The top of a page: breadcrumb, eyebrow, title, description, metadata,
 * actions and tabs, each in a slot. Actions sit beside the title on wide
 * screens and drop below it on narrow ones.
 */
export function PageHeader({ bordered = false, size = "default", className, ...props }: PageHeaderProps) {
  return (
    <header
      data-slot="page-header"
      data-size={size}
      className={cn(
        "group/page-header grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-4",
        "[grid-template-areas:'breadcrumb'_'content'_'actions'_'tabs']",
        "sm:grid-cols-[minmax(0,1fr)_auto] sm:[grid-template-areas:'breadcrumb_breadcrumb'_'content_actions'_'tabs_tabs']",
        bordered && "border-b border-border has-[[data-slot=page-header-tabs]]:pb-0 pb-6",
        className,
      )}
      {...props}
    />
  );
}

/** Slot for a Breadcrumb (or a back link). */
export function PageHeaderBreadcrumb({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="page-header-breadcrumb" className={cn("[grid-area:breadcrumb] min-w-0", className)} {...props} />;
}

/** Wraps eyebrow, title, description and meta: the left column. */
export function PageHeaderContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="page-header-content" className={cn("[grid-area:content] grid min-w-0 content-start gap-2", className)} {...props} />;
}

/** A short sentence-case tag above the title: the section, a status. Put IDs in an InlineCode or a mono span. */
export function PageHeaderEyebrow({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="page-header-eyebrow"
      className={cn(
        "inline-flex items-center gap-1.5 text-overline text-muted-foreground",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&_[data-icon]]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

export interface PageHeaderTitleProps extends React.ComponentProps<"h1"> {
  /** Render your own heading element (e.g. an h2 inside a sub-page). */
  asChild?: boolean;
  /** Heading element. Default "h1"; use "h2" for a section header under the page's h1. */
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
}

/** The page's h1. */
export function PageHeaderTitle({ asChild = false, as = "h1", className, ...props }: PageHeaderTitleProps) {
  const Comp = asChild ? Slot : as;
  return (
    <Comp
      data-slot="page-header-title"
      className={cn("font-display text-heading-2 text-balance text-foreground group-data-[size=large]/page-header:text-heading-1", className)}
      {...props}
    />
  );
}

export function PageHeaderDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="page-header-description" className={cn("max-w-[68ch] text-body text-muted-foreground text-pretty", className)} {...props} />;
}

/** A row of metadata under the description: badges, owners, timestamps. */
export function PageHeaderMeta({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="page-header-meta" className={cn(
        "mt-1 flex flex-wrap items-center gap-x-4 gap-y-2 text-body-sm text-muted-foreground",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0",
        className,
      )} {...props} />;
}

/** Buttons for the page: one primary at most. Top-aligned with the title on wide screens. */
export function PageHeaderActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="page-header-actions"
      className={cn("[grid-area:actions] flex flex-wrap items-center gap-2 sm:justify-end sm:self-start", className)}
      {...props}
    />
  );
}

/** Slot for page-level Tabs or a nav of links. Sits on the bottom rule when the header is bordered. */
export function PageHeaderTabs({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="page-header-tabs" className={cn("[grid-area:tabs] -mb-px min-w-0 overflow-x-auto", className)} {...props} />;
}
