"use client";

import * as React from "react";
import { HeartIcon } from "lucide-react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";

export interface WishlistButtonProps extends Omit<React.ComponentProps<"button">, "onChange"> {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  /** Names the product: "Save Field Notebook". */
  productName?: string;
  /**
   * "icon": a round icon button (over product images).
   * "button": icon and text ("Save" / "Saved"), for product pages.
   * Default "icon".
   */
  variant?: "icon" | "button";
  /** Over imagery the icon button sits on a solid disc so it stays legible. Default true for "icon". */
  onMedia?: boolean;
  labels?: { save?: string; saved?: string; added?: string; removed?: string };
  /**
   * Replace the heart with any icon: lucide, an inline SVG, an icon font span with
   * data-icon, an <img>. SVG fills follow the pressed state.
   */
  icon?: React.ReactNode;
}

/**
 * Saves a product for later. A toggle button (aria-pressed): screen readers
 * read "Save Field Notebook, toggle button, pressed". The labelled variant's
 * name follows its visible word ("Saved Field Notebook"). Pressed, it becomes a pink pill with a filled heart: the
 * shopper chose this, and that is what pink marks.
 */
export function WishlistButton({
  pressed: pressedProp,
  defaultPressed = false,
  onPressedChange,
  productName,
  variant = "icon",
  onMedia = variant === "icon",
  labels: labelsProp,
  icon,
  className,
  onClick,
  ...props
}: WishlistButtonProps) {
  const labels = { save: "Save", saved: "Saved", added: "Saved to your wishlist.", removed: "Removed from your wishlist.", ...labelsProp };
  const [internal, setInternal] = React.useState(defaultPressed);
  const pressed = pressedProp ?? internal;
  // The name starts with the visible word (WCAG 2.5.3): the button variant reads "Saved …" once pressed.
  const word = variant === "button" && pressed ? labels.saved : labels.save;
  const name = productName ? `${word} ${productName}` : `${word} to wishlist`;

  return (
    <button
      type="button"
      data-slot="wishlist-button"
      data-state={pressed ? "on" : "off"}
      data-variant={variant}
      aria-pressed={pressed}
      aria-label={name}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        const next = !pressed;
        if (pressedProp === undefined) setInternal(next);
        onPressedChange?.(next);
        announce(next ? labels.added : labels.removed);
      }}
      className={cn(
        "group/wishlist pressable focus-ring relative inline-flex shrink-0 items-center justify-center gap-2 rounded-full text-foreground",
        "transition-colors motion-hover disabled:pointer-events-none disabled:opacity-50",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_[data-icon]]:text-[1rem] [&_[data-icon]]:leading-none [&_img]:size-4",
        "data-[state=on]:[&_svg]:fill-current",
        variant === "icon"
          ? "size-9 hover:bg-accent hover:text-accent-foreground"
          : "h-9 border border-input px-4 text-label hover:border-foreground hover:bg-accent hover:text-accent-foreground",
        variant === "icon" && onMedia && "border border-border bg-card shadow-sm hover:bg-raised",
        // pressed: the selected-item pill
        "data-[state=on]:border-transparent data-[state=on]:bg-highlight data-[state=on]:text-highlight-foreground data-[state=on]:hover:bg-highlight/90 data-[state=on]:hover:text-highlight-foreground",
        className,
      )}
      {...props}
    >
      {icon ?? (
        <HeartIcon
          aria-hidden="true"
          strokeWidth={1.75}
          className="size-4 transition-[fill,scale] motion-release group-active/wishlist:scale-90"
        />
      )}
      {variant === "button" ? (
        <span data-slot="wishlist-button-label">{pressed ? labels.saved : labels.save}</span>
      ) : null}
    </button>
  );
}
