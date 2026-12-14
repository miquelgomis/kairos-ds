"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../lib/cn.ts";
import { ArrowUpIcon } from "../lib/icons.tsx";
import { Slot } from "../lib/slot.tsx";

interface SuggestionsContextValue {
  onSelect?: (value: string) => void;
  layout: "inline" | "list";
}

const SuggestionsContext = React.createContext<SuggestionsContextValue>({ layout: "inline" });

const suggestionsVariants = cva("", {
  variants: {
    layout: {
      /** Chips that wrap: follow-ups under an answer. */
      inline: "flex flex-wrap gap-2",
      /** Full-width rows: starter prompts in an empty conversation. */
      list: "grid gap-2",
    },
  },
  defaultVariants: { layout: "inline" },
});

export interface SuggestionsProps extends Omit<React.ComponentProps<"div">, "onSelect">, VariantProps<typeof suggestionsVariants> {
  /** Receives the chosen suggestion's value. */
  onSelect?: (value: string) => void;
  /** Name of the group for assistive tech. Default "Suggested prompts". */
  label?: string;
}

/**
 * Prompts the person can send with one press. One tab stop for the whole
 * set; arrow keys move between suggestions, Home and End jump to the ends.
 */
export function Suggestions({ onSelect, label = "Suggested prompts", layout = "inline", className, onKeyDown, ...props }: SuggestionsProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const ctx = React.useMemo(() => ({ onSelect, layout: layout ?? "inline" }), [onSelect, layout]);

  // Keep exactly one suggestion in the tab order (roving tabindex).
  React.useLayoutEffect(() => {
    const items = getItems(ref.current);
    if (items.length && !items.some((i) => i.tabIndex === 0)) items[0]!.tabIndex = 0;
  });

  return (
    <SuggestionsContext value={ctx}>
      <div
        ref={ref}
        role="toolbar"
        aria-label={label}
        aria-orientation={layout === "list" ? "vertical" : "horizontal"}
        data-slot="suggestions"
        data-layout={layout}
        className={cn(suggestionsVariants({ layout }), className)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          const items = getItems(ref.current);
          const index = items.indexOf(document.activeElement as HTMLElement);
          if (index === -1) return;
          const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
          const next: Record<string, number> = {
            ArrowRight: rtl ? index - 1 : index + 1,
            ArrowLeft: rtl ? index + 1 : index - 1,
            ArrowDown: index + 1,
            ArrowUp: index - 1,
            Home: 0,
            End: items.length - 1,
          };
          const target = next[event.key];
          if (target === undefined) return;
          event.preventDefault();
          const to = items[(target + items.length) % items.length]!;
          for (const item of items) item.tabIndex = item === to ? 0 : -1;
          to.focus();
        }}
        {...props}
      />
    </SuggestionsContext>
  );
}

function getItems(root: HTMLElement | null) {
  return root ? Array.from(root.querySelectorAll<HTMLElement>('[data-slot="suggestion"]:not([disabled])')) : [];
}

export interface SuggestionProps extends Omit<React.ComponentProps<"button">, "value"> {
  /** Sent to `onSelect`. Defaults to the text content when it is a string. */
  value?: string;
  /** Render your own element (e.g. a link) with suggestion styles. */
  asChild?: boolean;
  /** Leading icon from any source (SVG, icon font span with `data-icon`, `<img>`). Decorative. */
  icon?: React.ReactNode;
}

export function Suggestion({ value, asChild = false, icon, className, children, onClick, onFocus, ...props }: SuggestionProps) {
  const { onSelect, layout } = React.useContext(SuggestionsContext);
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      type={asChild ? undefined : "button"}
      data-slot="suggestion"
      tabIndex={-1}
      onFocus={(event: React.FocusEvent<HTMLButtonElement>) => {
        onFocus?.(event);
        // Whichever suggestion was last focused is where Tab returns.
        const root = event.currentTarget.closest('[data-slot="suggestions"]') as HTMLElement | null;
        for (const item of getItems(root)) item.tabIndex = item === event.currentTarget ? 0 : -1;
      }}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        const text = value ?? (typeof children === "string" ? children : event.currentTarget.textContent ?? "");
        onSelect?.(text);
      }}
      className={cn(
        "group/suggestion text-left text-body-sm text-foreground pressable focus-ring disabled:pointer-events-none disabled:opacity-50",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_img]:size-4",
        layout === "inline"
          ? "inline-flex min-h-9 items-center gap-2 rounded-full border border-input bg-transparent px-4 py-1.5 hover:border-foreground hover:bg-accent hover:text-accent-foreground animate-snap-in"
          : "flex w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 hover:bg-accent hover:text-accent-foreground",
        className,
      )}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {icon ? (
            <span data-slot="suggestion-icon" aria-hidden="true" className="contents text-muted-foreground">
              {icon}
            </span>
          ) : null}
          <span className={cn(layout === "list" && "min-w-0 flex-1")}>{children}</span>
          {layout === "list" ? (
            <ArrowUpIcon aria-hidden="true" className="size-3.5 shrink-0 rotate-45 text-muted-foreground transition-colors motion-hover group-hover/suggestion:text-foreground" />
          ) : null}
        </>
      )}
    </Comp>
  );
}
