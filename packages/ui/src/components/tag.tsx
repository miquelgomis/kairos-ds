"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { CheckIcon, CloseIcon } from "../lib/icons.tsx";
import { iconHostSm, iconHostXs } from "./icon.tsx";
import { useLocale } from "./locale-provider.tsx";

export const tagVariants = cva(
  [
    "group/tag inline-flex max-w-full shrink-0 items-center rounded-full border font-medium whitespace-nowrap",
    "transition-[background-color,border-color,color] motion-hover",
    "data-disabled:opacity-50",
  ],
  {
    variants: {
      variant: {
        // quiet fill on the canvas and on cards
        neutral: "border-transparent bg-foreground/10 text-foreground",
        outline: "border-input bg-transparent text-foreground",
      },
      size: {
        sm: cn("h-7 gap-1 text-caption", iconHostXs),
        md: cn("h-8 gap-1.5 text-body-sm", iconHostSm),
      },
    },
    defaultVariants: { variant: "neutral", size: "md" },
  },
);

export interface TagProps extends Omit<React.ComponentProps<"span">, "onSelect">, VariantProps<typeof tagVariants> {
  /** Selectable (filter chip): pass selected, and the tag becomes a toggle button (aria-pressed). */
  selected?: boolean;
  onSelectedChange?: (selected: boolean) => void;
  /** Removable: shows a remove button and lets Backspace/Delete remove a focused tag. */
  onRemove?: () => void;
  /** Accessible name of the remove button. Default "Remove {text}". */
  removeLabel?: string;
  /** Icon before the text, from any source. Decorative. */
  startIcon?: React.ReactNode;
  /** An Avatar (or image) before the text. */
  avatar?: React.ReactNode;
  disabled?: boolean;
}

function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (React.isValidElement(node)) return textOf((node.props as { children?: React.ReactNode }).children);
  return "";
}

/**
 * An interactive chip: removable (a person, an email, a filter in use),
 * selectable (filter chips), with an icon or avatar. Static labels are Badge.
 */
export function Tag({
  className,
  variant,
  size,
  selected,
  onSelectedChange,
  onRemove,
  removeLabel,
  startIcon,
  avatar,
  disabled = false,
  children,
  ...props
}: TagProps) {
  const selectable = selected !== undefined || onSelectedChange !== undefined;
  const isSelected = Boolean(selected);
  const small = size === "sm";
  const lead = avatar ? (
    <span data-slot="tag-avatar" className={cn("-ms-1 inline-flex shrink-0 overflow-hidden rounded-full [&>*]:size-full", small ? "size-5" : "size-6")}>
      {avatar}
    </span>
  ) : startIcon != null ? (
    <span data-slot="tag-icon" aria-hidden="true" className="inline-flex shrink-0 items-center">
      {startIcon}
    </span>
  ) : selectable && isSelected ? (
    <CheckIcon data-slot="tag-check" className={cn("animate-snap-in", small ? "size-3" : "size-3.5")} />
  ) : null;

  const label = (
    <>
      {lead}
      <span data-slot="tag-label" className="min-w-0 truncate">
        {children}
      </span>
    </>
  );
  const pad = small ? "px-2.5" : "px-3";

  return (
    <span
      data-slot="tag"
      data-state={selectable ? (isSelected ? "on" : "off") : undefined}
      data-disabled={disabled || undefined}
      className={cn(
        tagVariants({ variant, size }),
        // selected is a human choice: the pink highlight pill
        isSelected && "border-transparent bg-highlight text-highlight-foreground",
        !selectable && pad,
        !selectable && onRemove && (small ? "pe-0.5" : "pe-1"),
        selectable && onRemove && (small ? "pe-0.5" : "pe-1"),
        className,
      )}
      {...props}
    >
      {selectable ? (
        <button
          type="button"
          data-slot="tag-toggle"
          aria-pressed={isSelected}
          disabled={disabled}
          onClick={() => onSelectedChange?.(!isSelected)}
          className={cn(
            "inline-flex h-full min-w-0 items-center gap-[inherit] rounded-full outline-none pressable focus-ring",
            pad,
            onRemove && "pe-1",
            !isSelected && "hover:text-foreground",
          )}
        >
          {label}
        </button>
      ) : (
        label
      )}
      {onRemove ? (
        <button
          type="button"
          data-slot="tag-remove"
          aria-label={removeLabel ?? `Remove ${textOf(children)}`.trim()}
          disabled={disabled}
          onClick={onRemove}
          onKeyDown={(e) => {
            if (e.key === "Backspace" || e.key === "Delete") {
              e.preventDefault();
              onRemove();
            }
          }}
          className={cn(
            "ms-0.5 inline-grid shrink-0 place-content-center rounded-full text-current opacity-70 pressable focus-ring hover:bg-foreground/10 hover:opacity-100",
            "group-data-[state=on]/tag:hover:bg-highlight-foreground/15",
            small ? "size-6" : "size-6",
          )}
        >
          <CloseIcon className="size-3" />
        </button>
      ) : null}
    </span>
  );
}

export interface TagGroupProps extends React.ComponentProps<"div"> {
  /** Names the group for assistive technology ("Filters", "Recipients"). */
  label?: string;
  /** Show at most this many tags, then a "+N" button that reveals the rest. */
  max?: number;
  /** Label of the overflow button. Default "+{count}". */
  moreLabel?: (count: number) => string;
  /** Every string, for translation. Defaults in defaultTagGroupLabels. */
  labels?: Partial<TagGroupLabels>;
}

export interface TagGroupLabels {
  /** Name of the overflow button: the count formatted in the locale. */
  showMore: (count: string, n: number) => string;
}

export const defaultTagGroupLabels: TagGroupLabels = {
  showMore: (count) => `Show ${count} more`,
};

/** A wrapping row of tags with an optional "+N more" overflow. */
export function TagGroup({ label, max, moreLabel, labels, className, children, ...props }: TagGroupProps) {
  const { locale } = useLocale();
  const showMore = labels?.showMore ?? defaultTagGroupLabels.showMore;
  const [expanded, setExpanded] = React.useState(false);
  const items = React.Children.toArray(children);
  const hidden = max !== undefined && !expanded ? Math.max(0, items.length - max) : 0;
  const visible = hidden > 0 ? items.slice(0, max) : items;
  return (
    <div data-slot="tag-group" role="group" aria-label={label} className={cn("flex flex-wrap items-center gap-1.5", className)} {...props}>
      {visible}
      {hidden > 0 ? (
        <button
          type="button"
          data-slot="tag-group-more"
          onClick={() => setExpanded(true)}
          aria-label={showMore(formatNumber(hidden, locale), hidden)}
          className="inline-flex h-8 items-center rounded-full border border-dashed border-input px-3 text-body-sm font-medium text-muted-foreground pressable focus-ring hover:border-foreground hover:text-foreground"
        >
          {moreLabel ? moreLabel(hidden) : `+${formatNumber(hidden, locale)}`}
        </button>
      ) : null}
    </div>
  );
}
