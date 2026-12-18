import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import { ChevronRightIcon, MoreHorizontalIcon } from "../lib/icons.tsx";

export interface BreadcrumbProps extends React.ComponentProps<"nav"> {
  /** inverse: on a dark surface (bg-ink, a dark hero). Links, the current page and separators switch to ink-foreground. */
  tone?: "default" | "inverse";
}

export function Breadcrumb({ "aria-label": label = "Breadcrumb", tone = "default", className, ...props }: BreadcrumbProps) {
  return <nav data-slot="breadcrumb" data-tone={tone} aria-label={label} className={cn("group/breadcrumb", className)} {...props} />;
}

export function BreadcrumbList({ className, ...props }: React.ComponentProps<"ol">) {
  return (
    <ol
      data-slot="breadcrumb-list"
      className={cn(
        "flex flex-wrap items-center gap-1.5 text-body-sm break-words text-muted-foreground group-data-[tone=inverse]/breadcrumb:text-ink-foreground/75",
        // icons from any source sit at 16px, aligned with the label
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

export function BreadcrumbItem({ className, ...props }: React.ComponentProps<"li">) {
  return <li data-slot="breadcrumb-item" className={cn("inline-flex min-w-0 items-center gap-1.5", className)} {...props} />;
}

export interface BreadcrumbLinkProps extends React.ComponentProps<"a"> {
  /** Render your router's link component with these styles. */
  asChild?: boolean;
}

export function BreadcrumbLink({ asChild = false, className, ...props }: BreadcrumbLinkProps) {
  const Comp = asChild ? Slot : "a";
  return (
    <Comp
      data-slot="breadcrumb-link"
      className={cn(
        "inline-flex min-w-0 items-center gap-1.5 truncate rounded-xs transition-colors motion-hover hover:text-foreground group-data-[tone=inverse]/breadcrumb:hover:text-ink-foreground",
        "underline decoration-transparent decoration-2 underline-offset-4 hover:decoration-primary",
        "focus-ring",
        className,
      )}
      {...props}
    />
  );
}

/** The current page: not a link, marked with aria-current. */
export function BreadcrumbPage({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="breadcrumb-page"
      aria-current="page"
      className={cn("inline-flex min-w-0 items-center gap-1.5 truncate font-semibold text-foreground group-data-[tone=inverse]/breadcrumb:text-ink-foreground", className)}
      {...props}
    />
  );
}

/** Defaults to a small chevron. Pass any glyph (a slash, your own icon) as children. */
export function BreadcrumbSeparator({ children, className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="breadcrumb-separator"
      role="presentation"
      aria-hidden="true"
      className={cn("flex items-center text-muted-foreground/70 select-none group-data-[tone=inverse]/breadcrumb:text-ink-foreground/50 [&>svg:not([class*='size-'])]:size-3.5 rtl:[&>svg]:rotate-180", className)}
      {...props}
    >
      {children ?? <ChevronRightIcon />}
    </li>
  );
}

/** Stands in for collapsed levels. Wrap it in a menu trigger to reveal them. */
export function BreadcrumbEllipsis({ className, label = "More levels", ...props }: React.ComponentProps<"span"> & { label?: string }) {
  return (
    <span
      data-slot="breadcrumb-ellipsis"
      className={cn("flex size-6 items-center justify-center", className)}
      {...props}
    >
      <MoreHorizontalIcon aria-hidden className="size-4" />
      <span className="sr-only">{label}</span>
    </span>
  );
}
