import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";

/**
 * Rows of things: files, members, orders, integrations, conversations. Each
 * row composes media, a title, a description, trailing meta and actions.
 */
export interface ListProps extends React.ComponentProps<"ul"> {
  /** "plain" rows on the page; "outline" a bordered, ruled group. Default "plain". */
  variant?: "plain" | "outline";
  asChild?: boolean;
}

export function List({ variant = "plain", asChild = false, className, ...props }: ListProps) {
  const Comp = asChild ? Slot : "ul";
  return (
    <Comp
      data-slot="list"
      data-variant={variant}
      className={cn(
        "group/list grid",
        variant === "plain" && "gap-0.5",
        variant === "outline" && "divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card text-card-foreground",
        className,
      )}
      {...(props as React.HTMLAttributes<HTMLElement>)}
    />
  );
}

export const listItemVariants = cva(
  [
    "group/list-item relative flex w-full min-w-0 items-center gap-3 text-start text-body-sm",
    "transition-colors motion-hover",
    // rows that are links or buttons get hover and focus; static rows do not pretend to be clickable
    // plain rows are rounded so their hover and selected fills read as pills of the list
    "group-data-[variant=plain]/list:rounded-xl",
    "[a&]:hover:bg-accent [a&]:hover:text-accent-foreground [button&]:hover:bg-accent [button&]:hover:text-accent-foreground",
    "focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring",
    // the selected or current row is the pink highlight fill
    "aria-[current=page]:bg-highlight aria-[current=page]:text-highlight-foreground data-[state=selected]:bg-highlight data-[state=selected]:text-highlight-foreground",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0",
  ],
  {
    variants: {
      size: {
        sm: "min-h-9 px-2 py-1.5",
        md: "min-h-12 px-3 py-2.5",
        lg: "min-h-16 px-4 py-3.5",
      },
    },
    defaultVariants: { size: "md" },
  },
);

export interface ListItemProps extends React.ComponentProps<"li">, VariantProps<typeof listItemVariants> {
  /**
   * Render the row as its child, e.g. an <a> or <button>, inside an li.
   * The whole row becomes the hit target.
   */
  asChild?: boolean;
}

export function ListItem({ size, asChild = false, className, children, ...props }: ListItemProps) {
  if (asChild) {
    return (
      <li data-slot="list-item-wrapper" className="flex" {...props}>
        <Slot data-slot="list-item" data-size={size ?? "md"} className={cn(listItemVariants({ size }), "rounded-[inherit]", className)}>
          {children}
        </Slot>
      </li>
    );
  }
  return (
    <li data-slot="list-item" data-size={size ?? "md"} className={cn(listItemVariants({ size }), className)} {...props}>
      {children}
    </li>
  );
}

export interface ListItemMediaProps extends React.ComponentProps<"div"> {
  /** "icon" draws a quiet tile around an icon; "image" crops a thumbnail; "avatar" leaves an Avatar as is. */
  variant?: "icon" | "image" | "avatar";
}

export function ListItemMedia({ variant = "avatar", className, ...props }: ListItemMediaProps) {
  return (
    <div
      data-slot="list-item-media"
      data-variant={variant}
      className={cn(
        "flex shrink-0 items-center justify-center self-start group-data-[size=sm]/list-item:self-center",
        variant === "icon" && "size-9 rounded-xl bg-raised text-foreground [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]:not([class*='size-'])]:size-4 [&>img]:size-5",
        variant === "image" && "size-10 overflow-hidden rounded-lg bg-foreground/15 [&_img]:size-full [&_img]:object-cover",
        className,
      )}
      {...props}
    />
  );
}

export function ListItemContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="list-item-content" className={cn("grid min-w-0 flex-1 gap-0.5", className)} {...props} />;
}

export function ListItemTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="list-item-title" className={cn("flex min-w-0 items-center gap-2 truncate font-medium text-foreground group-aria-[current=page]/list-item:text-current group-data-[state=selected]/list-item:text-current", className)} {...props} />;
}

export function ListItemDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="list-item-description" className={cn("line-clamp-2 text-muted-foreground group-aria-[current=page]/list-item:text-current group-aria-[current=page]/list-item:opacity-80 group-data-[state=selected]/list-item:text-current group-data-[state=selected]/list-item:opacity-80", className)} {...props} />;
}

/** Trailing facts: a time, a size, a count. Tabular figures so they line up. */
export function ListItemMeta({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="list-item-meta"
      className={cn("flex shrink-0 items-center gap-1 text-caption font-medium tabular-nums text-muted-foreground group-aria-[current=page]/list-item:text-current group-data-[state=selected]/list-item:text-current", className)}
      {...props}
    />
  );
}

/** Buttons for the row. Keep them out of a row that is itself a link or button: nested controls are not allowed. */
export function ListItemActions({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="list-item-actions" className={cn("flex shrink-0 items-center gap-1", className)} {...props} />;
}

/** A label above a run of rows: "Today", "Connected", "Pending invites". */
export function ListGroupLabel({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="list-group-label"
      className={cn("px-3 pt-5 pb-1.5 text-overline text-muted-foreground first:pt-1", className)}
      {...props}
    />
  );
}
