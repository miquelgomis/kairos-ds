"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { GripIcon } from "../lib/icons.tsx";
import {
  SortableHandle,
  SortableItem,
  SortableList,
  useSortableItem,
  useSortableList,
  type SortableHandleProps,
  type SortableItemProps,
  type SortableKey,
  type SortableListProps,
} from "./sortable.tsx";

export interface SortableGridProps<T extends SortableKey> extends Omit<SortableListProps<T>, "strategy" | "lockAxis"> {
  /**
   * Smallest tile width; the grid fits as many columns as the width allows.
   * Any CSS length. Default "9rem".
   */
  minItemWidth?: string;
}

/**
 * Cards or images in a wrapping grid, reordered by dragging or by keyboard
 * (arrows move by one, Up and Down by a row). For product photos, dashboard
 * tiles, mood boards.
 */
export function SortableGrid<T extends SortableKey>({ minItemWidth = "9rem", className, style, ...props }: SortableGridProps<T>) {
  return (
    <SortableList
      data-slot="sortable-grid"
      strategy="grid"
      className={cn("grid grid-cols-[repeat(auto-fill,minmax(min(var(--kairos-tile),100%),1fr))] gap-3", className)}
      style={{ "--kairos-tile": minItemWidth, ...style } as React.CSSProperties}
      {...props}
    />
  );
}

export interface SortableGridItemProps extends SortableItemProps {
  /** Width over height of the tile, e.g. 1, 4/3, 3/4. Default 1. `null` lets content set the height. */
  ratio?: number | null;
}

/** A tile. Put media in it; it clips to the tile's radius. */
export function SortableGridItem({ ratio = 1, className, style, ...props }: SortableGridItemProps) {
  return (
    <SortableItem
      data-slot="sortable-grid-item"
      className={cn(
        "group/tile overflow-hidden rounded-xl border border-border bg-card shadow-xs",
        "has-[[data-slot=drag-handle]:focus-visible]:outline-2 has-[[data-slot=drag-handle]:focus-visible]:outline-offset-2 has-[[data-slot=drag-handle]:focus-visible]:outline-ring",
        className,
      )}
      style={{ ...(ratio === null ? {} : { aspectRatio: String(ratio) }), ...style }}
      {...props}
    />
  );
}

/**
 * The tile's grip. By default it covers the whole tile, so a press anywhere
 * on the picture lifts it; the visible grip sits in a corner. Pass
 * `cover={false}` for a corner grip only.
 */
export function SortableGridHandle({ cover = true, className, children, ...props }: SortableHandleProps & { cover?: boolean }) {
  if (!cover) {
    return (
      <SortableHandle
        size="sm"
        className={cn("absolute start-2 top-2 z-[1] bg-popover text-foreground shadow-sm", className)}
        {...props}
      />
    );
  }
  return (
    <SortableHandle
      asChild
      className={cn("absolute inset-0 z-0 block cursor-grab outline-none active:cursor-grabbing", className)}
      {...props}
    >
      <button type="button">
        {children}
        <span
          aria-hidden="true"
          className={cn(
            "absolute start-2 top-2 grid h-7 w-6 place-content-center rounded-full bg-popover text-foreground shadow-sm",
            "opacity-0 transition-opacity motion-hover group-hover/tile:opacity-100 group-focus-within/tile:opacity-100 pointer-coarse:opacity-100",
            "group-data-[state=lifted]/tile:opacity-100",
          )}
        >
          <GripIcon className="size-3.5" />
        </span>
      </button>
    </SortableHandle>
  );
}

/** A corner for tile actions (remove, set cover). Sits above the handle. */
export function SortableGridItemActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sortable-grid-item-actions"
      className={cn("absolute end-2 top-2 z-[1] flex gap-1", className)}
      {...props}
    />
  );
}

/** A caption strip at the foot of the tile. */
export function SortableGridItemFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sortable-grid-item-footer"
      className={cn("absolute inset-x-0 bottom-0 z-[1] flex items-center gap-1.5 bg-card/92 px-2.5 py-1.5 text-caption font-medium [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5", className)}
      {...props}
    />
  );
}

/** Position of the current tile, 1-based: "1" for the cover photo. */
export function useSortableGridPosition() {
  const item = useSortableItem();
  const list = useSortableList();
  return { position: list.indexOf(item.id) + 1, total: list.ids.length };
}
