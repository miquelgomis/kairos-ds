"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { ArrowDownIcon, ArrowUpIcon } from "../lib/icons.tsx";
import {
  SortableHandle,
  SortableItem,
  SortableList,
  useSortableItem,
  useSortableList,
  type SortableItemProps,
  type SortableKey,
  type SortableListProps,
} from "./sortable.tsx";

const ReorderListContext = React.createContext<{ numbered: boolean; variant: "rows" | "cards" }>({ numbered: false, variant: "rows" });

export const reorderListVariants = cva("", {
  variants: {
    variant: {
      rows: "rounded-2xl border border-border bg-card text-card-foreground [&>[data-slot=reorder-item]+[data-slot=reorder-item]]:border-t",
      cards: "gap-2",
    },
  },
  defaultVariants: { variant: "rows" },
});

export interface ReorderListProps<T extends SortableKey>
  extends Omit<SortableListProps<T>, "strategy">,
    VariantProps<typeof reorderListVariants> {
  /** Shows each item's position, 1, 2, 3: useful when order is the point (steps, priorities). */
  numbered?: boolean;
}

/**
 * A styled vertical list to reorder: a grip, the content, and room for
 * actions. For prompts, plan steps, priorities, playlists, menu entries.
 */
export function ReorderList<T extends SortableKey>({ variant = "rows", numbered = false, className, ...props }: ReorderListProps<T>) {
  const v = variant ?? "rows";
  return (
    <ReorderListContext value={{ numbered, variant: v }}>
      <SortableList
        data-slot="reorder-list"
        data-variant={v}
        strategy="vertical"
        className={cn(reorderListVariants({ variant: v }), className)}
        {...props}
      />
    </ReorderListContext>
  );
}

export interface ReorderItemProps extends SortableItemProps {
  /** Render the grip. Turn off to place a SortableHandle yourself. Default true. */
  handle?: boolean;
}

/** One row: grip, optional position, content, actions. */
export function ReorderItem({ handle = true, className, children, ...props }: ReorderItemProps) {
  const { numbered, variant } = React.useContext(ReorderListContext);
  return (
    <SortableItem
      data-slot="reorder-item"
      className={cn(
        "group/reorder flex min-h-13 items-center gap-2 border-border px-2 py-2",
        "[&_svg]:shrink-0 [&_[data-icon]]:shrink-0",
        variant === "cards" ? "rounded-2xl border bg-card text-card-foreground shadow-xs" : "first:rounded-t-2xl last:rounded-b-2xl",
        "data-[state=lifted]:rounded-2xl data-[state=placeholder]:rounded-2xl",
        className,
      )}
      {...props}
    >
      {handle && <SortableHandle size="md" />}
      {numbered && <ReorderItemIndex />}
      {children}
    </SortableItem>
  );
}

function ReorderItemIndex() {
  const item = useSortableItem();
  const index = useSortableList().indexOf(item.id);
  return (
    <span data-slot="reorder-item-index" aria-hidden="true" className="grid size-6 shrink-0 place-content-center rounded-full bg-foreground/10 text-caption font-semibold text-foreground tabular-nums">
      {index >= 0 ? index + 1 : "·"}
    </span>
  );
}

export function ReorderItemContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="reorder-item-content" className={cn("grid min-w-0 flex-1 gap-0.5", className)} {...props} />;
}

export function ReorderItemTitle({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="reorder-item-title" className={cn("flex min-w-0 items-center gap-1.5 truncate text-body-sm font-medium text-foreground [&_svg:not([class*='size-'])]:size-4", className)} {...props} />;
}

export function ReorderItemDescription({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="reorder-item-description" className={cn("truncate text-caption text-muted-foreground", className)} {...props} />;
}

export function ReorderItemActions({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="reorder-item-actions" className={cn("ms-auto flex shrink-0 items-center gap-1", className)} {...props} />;
}

const moveButton = cn(
  "grid size-7 place-content-center rounded-full text-muted-foreground pressable focus-ring pointer-coarse:size-10",
  "hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-30 [&_svg]:size-3.5",
);

/**
 * "Move up" and "Move down" buttons: a one-tap alternative to dragging,
 * for touch screen readers and anyone who prefers buttons.
 */
export function ReorderItemMoveButtons({ className, ...props }: React.ComponentProps<"div">) {
  const item = useSortableItem();
  const list = useSortableList();
  if (item.overlay) return <div aria-hidden="true" className={cn("flex gap-0.5", className)} />;
  const index = list.indexOf(item.id);
  const last = list.ids.length - 1;
  return (
    <div data-slot="reorder-item-move" className={cn("flex gap-0.5", className)} {...props}>
      <button type="button" className={moveButton} aria-label={list.labels.moveUp(item.label)} disabled={index <= 0 || item.disabled} onClick={() => list.move(item.id, index - 1)}>
        <ArrowUpIcon />
      </button>
      <button type="button" className={moveButton} aria-label={list.labels.moveDown(item.label)} disabled={index >= last || item.disabled} onClick={() => list.move(item.id, index + 1)}>
        <ArrowDownIcon />
      </button>
    </div>
  );
}
