"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatCompact, formatNumber } from "../lib/format.ts";
import { iconHost, iconHostSm } from "./icon.tsx";
import { useLocale } from "./locale-provider.tsx";

export interface VoteButtonLabels {
  /** The action, also the button name: "Upvote". */
  action: string;
  /** Short word shown in the box when the count is hidden: "Vote". */
  short: string;
  /** "128 upvotes". */
  count: (count: number, formatted: string) => string;
  /** Spoken after a vote is added: "Upvoted Northwind". */
  added: (name?: string) => string;
  /** Spoken after a vote is removed. */
  removed: (name?: string) => string;
  /** Spoken when the vote could not be saved and was rolled back. */
  failed: string;
}

const defaultLabels: VoteButtonLabels = {
  action: "Upvote",
  short: "Vote",
  count: (n, f) => `${f} ${n === 1 ? "upvote" : "upvotes"}`,
  added: (name) => (name ? `Upvoted ${name}` : "Upvoted"),
  removed: (name) => (name ? `Removed your upvote for ${name}` : "Upvote removed"),
  failed: "Your vote could not be saved. Try again.",
};

export interface VoteButtonProps extends Omit<React.ComponentProps<"button">, "onChange"> {
  /**
   * Total votes for the state given by `pressed` (or `defaultPressed`). The
   * button adds or removes the person's own vote on top while they toggle, and
   * follows new values when you push live counts in.
   */
  count: number;
  pressed?: boolean;
  defaultPressed?: boolean;
  /**
   * Called with the new state. Return a promise to make the vote optimistic:
   * the count moves at once, the button is busy until it settles, and a
   * rejection rolls it back and says so.
   */
  onPressedChange?: (pressed: boolean) => void | Promise<unknown>;
  /** "box": a tall tile for list rows. "compact": a small pill. "inline": a labelled button for a page head. Default "box". */
  size?: "box" | "compact" | "inline";
  /** Hide the number until it reaches this many, so a new item does not open with a lonely "0". Default 0 (always shown). */
  minVisible?: number;
  /** Shows the count with no control: closed voting, signed-out views, server-rendered lists. */
  readOnly?: boolean;
  /** The item: completes the name, "Upvote Northwind". */
  itemName?: string;
  /** Replace the arrow with any icon (lucide, inline SVG, a [data-icon] span, an <img>). Filled SVGs follow the pressed state. */
  icon?: React.ReactNode;
  labels?: Partial<VoteButtonLabels>;
  /** Abbreviate large counts ("12K"). Default true from 10,000. */
  compactFrom?: number | false;
  locale?: string;
}

function VoteGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" width={16} height={16} aria-hidden="true" focusable="false" className={className}>
      <path d="M8 3.25 13.25 10.5H2.75Z" fill="var(--kairos-vote-fill, none)" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" />
    </svg>
  );
}

/**
 * An upvote with its count. Pressed is the person's own vote, so it takes the
 * pink selected fill; everything else stays quiet. The button's name starts
 * with what it shows ("128, Upvote Northwind, toggle button, pressed"); the
 * spelled-out count is its description and every change is announced.
 */
export function VoteButton({
  count,
  pressed: pressedProp,
  defaultPressed = false,
  onPressedChange,
  size = "box",
  minVisible = 0,
  readOnly = false,
  itemName,
  icon,
  labels: labelsProp,
  compactFrom = 10000,
  locale: localeProp,
  disabled,
  className,
  onClick,
  ...props
}: VoteButtonProps) {
  const labels = { ...defaultLabels, ...labelsProp };
  const { locale } = useLocale(localeProp);
  const descId = React.useId();
  const [internal, setInternal] = React.useState(defaultPressed);
  const [optimistic, setOptimistic] = React.useState<boolean | null>(null);
  const [pending, setPending] = React.useState(false);
  const controlled = pressedProp !== undefined;
  const base = controlled ? pressedProp : internal;
  // The state `count` describes: the controlled value, or the initial one.
  const anchor = controlled ? pressedProp : defaultPressed;
  const pressed = optimistic ?? base;
  // A count that is not a finite number (NaN from an API) counts as 0: NaN
  // never equals itself, so the change check below would re-render forever.
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.round(count)) : 0;
  const total = Math.max(0, safeCount + Number(pressed) - Number(anchor));

  const formatted = compactFrom !== false && total >= compactFrom ? formatCompact(total, locale) : formatNumber(total, locale);
  const visible = total >= minVisible;
  const description = labels.count(total, formatNumber(total, locale));
  // The name starts with the visible text (WCAG 2.5.3): "128, Upvote Northwind" on a tile,
  // "Upvote 128, Northwind" on the inline button. The spelled-out count stays the description.
  const item = itemName ? ` ${itemName}` : "";
  const name =
    size === "inline"
      ? visible
        ? `${labels.action} ${formatted}${itemName ? `, ${itemName}` : ""}`
        : `${labels.action}${item}`
      : visible
        ? `${formatted}, ${labels.action}${item}`
        : size === "box"
          ? `${labels.short}, ${labels.action}${item}`
          : `${labels.action}${item}`;

  // Replay the snap only when the number changes after the first paint.
  const [shownTotal, setShownTotal] = React.useState(total);
  const [changed, setChanged] = React.useState(false);
  if (total !== shownTotal) {
    setShownTotal(total);
    setChanged(true);
  }

  const glyph = icon ?? <VoteGlyph className="transition-[scale] motion-release group-active/vote:scale-90" />;

  const number = visible ? (
    <span
      key={total}
      data-slot="vote-button-count"
      aria-hidden="true"
      className={cn("tabular-nums", changed && "animate-snap-in")}
    >
      {formatted}
    </span>
  ) : null;

  const shape = cn(
    "group/vote relative inline-flex shrink-0 select-none items-center justify-center font-semibold",
    "data-[state=on]:[--kairos-vote-fill:currentColor] data-[state=on]:[&_svg]:fill-current",
    size === "box" && cn("h-14 w-12 flex-col gap-0.5 rounded-2xl border text-label", iconHost),
    size === "compact" && cn("h-8 min-w-14 gap-1.5 rounded-full border px-3 text-body-sm", iconHostSm),
    size === "inline" && cn("h-11 gap-2 rounded-full border px-5 text-body", iconHost, "[&_svg:not([class*='size-'])]:size-5"),
  );

  if (readOnly) {
    return (
      <span
        data-slot="vote-button"
        data-size={size}
        data-readonly=""
        data-state={pressed ? "on" : "off"}
        aria-hidden={visible ? undefined : true}
        className={cn(shape, "border-border bg-transparent text-muted-foreground", className)}
        {...(props as React.ComponentProps<"span">)}
      >
        <span aria-hidden="true" className="inline-flex">{glyph}</span>
        {number ?? (size === "inline" ? null : <span aria-hidden="true" className="text-caption">{labels.short}</span>)}
        {visible ? <span className="sr-only">{description}</span> : null}
      </span>
    );
  }

  const toggle = async () => {
    const next = !pressed;
    if (!controlled) setInternal(next);
    const result = onPressedChange?.(next);
    announce(next ? labels.added(itemName) : labels.removed(itemName));
    if (result && typeof (result as Promise<unknown>).then === "function") {
      setOptimistic(next);
      setPending(true);
      try {
        await result;
      } catch {
        if (!controlled) setInternal(!next);
        announce(labels.failed, "assertive");
      } finally {
        setOptimistic(null);
        setPending(false);
      }
    }
  };

  return (
    <button
      type="button"
      data-slot="vote-button"
      data-size={size}
      data-state={pressed ? "on" : "off"}
      data-pending={pending || undefined}
      aria-pressed={pressed}
      aria-label={name}
      aria-describedby={descId}
      aria-busy={pending || undefined}
      disabled={disabled}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || pending) return;
        void toggle();
      }}
      className={cn(
        shape,
        "pressable focus-ring transition-[background-color,border-color,color] motion-hover",
        "border-input bg-card text-foreground hover:border-foreground hover:bg-accent hover:text-accent-foreground",
        "disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-progress",
        // pressed: the person's own vote, the selected-item pill
        "data-[state=on]:border-transparent data-[state=on]:bg-highlight data-[state=on]:text-highlight-foreground data-[state=on]:hover:bg-highlight/90 data-[state=on]:hover:text-highlight-foreground",
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" className="inline-flex">{glyph}</span>
      {size === "inline" ? <span data-slot="vote-button-label">{labels.action}</span> : null}
      {size === "inline" ? " " : null}
      {size === "inline" && number ? <span aria-hidden="true" className="h-4 w-px bg-current opacity-30" /> : null}
      {number ?? (size === "box" ? <span aria-hidden="true" className="text-caption">{labels.short}</span> : null)}
      <span id={descId} className="sr-only">
        {visible ? description : ""}
      </span>
    </button>
  );
}
