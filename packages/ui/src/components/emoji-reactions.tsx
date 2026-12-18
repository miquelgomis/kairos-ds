"use client";

import * as React from "react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { SmilePlus } from "lucide-react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { exitNonModalOnTab } from "../lib/popover-tab.ts";
import { formatCompact, formatList, formatNumber } from "../lib/format.ts";
import { anchoredMotion, popoverSurface } from "../lib/surface.ts";
import { confetti } from "./confetti.tsx";
import { emojiFontClass, resolveEmojiImage, useEmojiContext } from "./emoji.tsx";
import { EmojiPickerPopover, type EmojiPickerProps, type EmojiSelection } from "./emoji-picker.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip.tsx";

export interface Reaction {
  /** The glyph ("👍"), or a custom emoji's id when `src` is set. Also the key. */
  emoji: string;
  count: number;
  /** The current person is among those who reacted. */
  reacted?: boolean;
  /** Names of people who reacted, most relevant first; the tooltip names the first few. */
  users?: readonly string[];
  /** Image of a custom emoji. */
  src?: string;
  /** Spoken name: "thumbs up". Default: the glyph itself. */
  label?: string;
}

export interface EmojiReactionsLabels {
  /** Group name. */
  group: string;
  add: string;
  /** "+3" overflow button. */
  more: (hidden: number) => string;
  /** Accessible name of one pill: "Thumbs up: 4 reactions, including you". */
  pill: (reaction: Reaction, countText: string) => string;
  /** Tooltip: "Ana, Leo and 3 others reacted with thumbs up". */
  reactedBy: (names: readonly string[], others: number, reaction: Reaction, locale: string) => string;
  added: (reaction: Reaction) => string;
  removed: (reaction: Reaction) => string;
  failed: string;
}

const nameOf = (r: Reaction) => r.label ?? r.emoji;

export const defaultEmojiReactionsLabels: EmojiReactionsLabels = {
  group: "Reactions",
  add: "Add reaction",
  more: (n) => `Show ${n} more ${n === 1 ? "reaction" : "reactions"}`,
  pill: (r, count) => `${nameOf(r)}: ${count} ${r.count === 1 ? "reaction" : "reactions"}${r.reacted ? ", including you" : ""}`,
  reactedBy: (names, others, r, locale) => {
    const rule = new Intl.PluralRules(locale).select(others);
    const people = others > 0 ? [...names, `${formatNumber(others, locale)} ${rule === "one" ? "other" : "others"}`] : [...names];
    return `${formatList(people, locale)} reacted with ${nameOf(r)}`;
  },
  added: (r) => `Reacted with ${nameOf(r)}`,
  removed: (r) => `Removed ${nameOf(r)} reaction`,
  failed: "Could not save your reaction. It was undone.",
};

export interface EmojiReactionsProps extends Omit<React.ComponentProps<"div">, "defaultValue" | "onToggle"> {
  /** Controlled reactions. */
  reactions?: readonly Reaction[];
  defaultReactions?: readonly Reaction[];
  /** Called with the next list on every change, optimistic ones included. */
  onReactionsChange?: (reactions: Reaction[]) => void;
  /**
   * Persist a toggle. The pill updates at once; return a promise and a
   * rejection rolls it back and says so.
   */
  onToggle?: (emoji: string, reacted: boolean, reaction: Reaction) => void | Promise<unknown>;
  /** The current person's display name, added to `users` when they react. Default "You". */
  currentUser?: string;
  /** Pills shown before the "+n" overflow. Default 8. */
  max?: number;
  /** Show the add-reaction button (opens the emoji picker). Default true. */
  addable?: boolean;
  /** Replace the add button's icon, from any source. */
  addIcon?: React.ReactNode;
  /** Options for the picker behind the add button (custom emoji, categories, labels). */
  pickerProps?: Omit<EmojiPickerProps, "onSelect">;
  /** People named in the tooltip before "and n others". Default 3. */
  namesShown?: number;
  /** Fire a small burst of the emoji when someone reacts. Follows the motion tiers. Default false. */
  burst?: boolean;
  size?: "sm" | "md";
  disabled?: boolean;
  labels?: Partial<EmojiReactionsLabels>;
}

function toggleIn(list: readonly Reaction[], key: string, currentUser: string, extra?: Partial<Reaction>): Reaction[] {
  const at = list.findIndex((r) => r.emoji === key);
  if (at < 0) return [...list, { emoji: key, count: 1, reacted: true, users: [currentUser], ...extra }];
  const r = list[at]!;
  const reacted = !r.reacted;
  const count = Math.max(0, r.count + (reacted ? 1 : -1));
  const users = reacted ? [currentUser, ...(r.users ?? []).filter((u) => u !== currentUser)] : r.users?.filter((u) => u !== currentUser);
  const next = [...list];
  if (count === 0) next.splice(at, 1);
  else next[at] = { ...r, reacted, count, users };
  return next;
}

/**
 * Counts as people: a count that isn't a finite whole number of reactions (NaN, Infinity, -3 from a
 * corrupt API) is never shown or announced: it is floored to a whole count, at least 1 when you
 * reacted, and the pill is left out when that leaves 0.
 */
function usableReactions(list: readonly Reaction[]): readonly Reaction[] {
  const valid = (r: Reaction) => typeof r.count === "number" && Number.isInteger(r.count) && r.count >= 0;
  if (list.every(valid)) return list;
  return list.flatMap((r) => {
    if (valid(r)) return [r];
    const raw = Number.isFinite(r.count) ? Math.max(0, Math.floor(r.count)) : 0;
    const count = r.reacted ? Math.max(1, raw) : raw;
    return count === 0 ? [] : [{ ...r, count }];
  });
}

const sizes = {
  sm: { pill: "h-7 gap-1 px-2 text-caption", glyph: "text-body", img: "size-4", add: "size-7 [&_svg:not([class*='size-'])]:size-3.5" },
  md: { pill: "h-8 gap-1.5 px-2.5 text-body-sm", glyph: "text-body-lg", img: "size-[1.125rem]", add: "size-8 [&_svg:not([class*='size-'])]:size-4" },
} as const;

/**
 * Slack- and GitHub-style reactions under a message or comment: pills with
 * counts, your own reactions in pink, a tooltip naming who reacted, an
 * overflow for long lists and a button that opens the emoji picker.
 */
export function EmojiReactions({
  reactions: reactionsProp,
  defaultReactions = [],
  onReactionsChange,
  onToggle,
  currentUser = "You",
  max = 8,
  addable = true,
  addIcon,
  pickerProps,
  namesShown = 3,
  burst = false,
  size = "md",
  disabled = false,
  labels: labelsProp,
  className,
  ...props
}: EmojiReactionsProps) {
  const labels = { ...defaultEmojiReactionsLabels, ...labelsProp };
  const { locale } = useLocale();
  const context = useEmojiContext();
  const [uncontrolled, setUncontrolled] = React.useState<readonly Reaction[]>(defaultReactions);
  // Optimistic overlay for controlled use: shown until the parent passes new reactions.
  const [optimistic, setOptimistic] = React.useState<{ base: readonly Reaction[] | undefined; list: readonly Reaction[] } | null>(null);
  const controlledList = reactionsProp ?? uncontrolled;
  const list = React.useMemo(
    () => usableReactions(optimistic && optimistic.base === reactionsProp ? optimistic.list : controlledList),
    [optimistic, reactionsProp, controlledList],
  );
  const [overflowOpen, setOverflowOpen] = React.useState(false);
  const s = sizes[size];
  const addRef = React.useRef<HTMLButtonElement>(null);

  const commit = (next: Reaction[]) => {
    if (reactionsProp === undefined) setUncontrolled(next);
    else setOptimistic({ base: reactionsProp, list: next });
    onReactionsChange?.(next);
  };

  const toggle = (key: string, origin?: HTMLElement | null, extra?: Partial<Reaction>) => {
    if (disabled) return;
    const before = list;
    const next = toggleIn(before, key, currentUser, extra);
    const after = next.find((r) => r.emoji === key);
    const reacted = Boolean(after?.reacted);
    const reaction = after ?? before.find((r) => r.emoji === key) ?? { emoji: key, count: 0, ...extra };
    commit(next);
    announce(reacted ? labels.added(reaction) : labels.removed(reaction));
    if (reacted && burst && origin) {
      const glyph = after?.src ? undefined : key;
      if (glyph) void confetti({ preset: "pop", origin: origin, shapes: [{ text: glyph }], particleCount: 10, scalar: 1.4, spread: 70, colors: ["foreground"] });
    }
    const result = onToggle?.(key, reacted, reaction);
    if (result && typeof (result as Promise<unknown>).then === "function") {
      (result as Promise<unknown>).catch(() => {
        commit([...before]);
        announce(labels.failed, "assertive");
      });
    }
  };

  const onPick = (selection: EmojiSelection) => {
    const key = selection.native ?? selection.id;
    const existing = list.find((r) => r.emoji === key);
    if (existing?.reacted) return;
    toggle(key, addRef.current, { label: selection.name.toLowerCase(), src: selection.src });
  };

  const visible = list.slice(0, max);
  const hidden = list.slice(max);

  const pill = (r: Reaction) => {
    const countText = formatCompact(r.count, locale);
    const names = (r.users ?? []).slice(0, namesShown);
    const others = r.count - names.length;
    const tip = names.length ? labels.reactedBy(names, Math.max(0, others), r, locale) : undefined;
    const image = r.src ?? resolveEmojiImage(context.imageUrl, r.emoji);
    const button = (
      <button
        type="button"
        data-slot="emoji-reactions-pill"
        data-state={r.reacted ? "on" : "off"}
        aria-pressed={Boolean(r.reacted)}
        aria-label={labels.pill(r, countText)}
        disabled={disabled}
        onClick={(event) => toggle(r.emoji, event.currentTarget)}
        className={cn(
          "inline-flex shrink-0 items-center rounded-full border font-medium leading-none pressable focus-ring",
          "transition-[background-color,border-color,color] motion-hover disabled:pointer-events-none disabled:opacity-50",
          s.pill,
          // your own reaction is a human act: the highlight pill
          r.reacted
            ? "border-transparent bg-highlight text-highlight-foreground hover:bg-highlight/85"
            : "border-border bg-card text-foreground hover:border-foreground/40 hover:bg-accent",
        )}
      >
        <span aria-hidden="true" className={cn("leading-none", emojiFontClass, s.glyph)}>
          {image ? <img src={image} alt="" draggable={false} className={cn("object-contain", s.img)} /> : r.emoji}
        </span>
        <span aria-hidden="true" className="tabular-nums">
          {countText}
        </span>
      </button>
    );
    if (!tip) return <React.Fragment key={r.emoji}>{button}</React.Fragment>;
    return (
      <Tooltip key={r.emoji}>
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent>{tip}</TooltipContent>
      </Tooltip>
    );
  };

  const roundButton = cn(
    "inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-input text-muted-foreground pressable focus-ring",
    "transition-colors motion-hover hover:border-foreground hover:bg-accent hover:text-accent-foreground",
    "disabled:pointer-events-none disabled:opacity-50 data-[state=open]:border-solid data-[state=open]:border-foreground data-[state=open]:text-foreground",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_[data-icon]]:shrink-0",
  );

  return (
    <TooltipProvider delayDuration={400}>
      <div
        role="group"
        aria-label={labels.group}
        data-slot="emoji-reactions"
        data-size={size}
        className={cn("flex flex-wrap items-center gap-1.5", className)}
        {...props}
      >
        {visible.map(pill)}
        {hidden.length ? (
          <PopoverPrimitive.Root open={overflowOpen} onOpenChange={setOverflowOpen}>
            <PopoverPrimitive.Trigger asChild>
              <button
                type="button"
                data-slot="emoji-reactions-more"
                aria-label={labels.more(hidden.length)}
                className={cn(roundButton, "border-solid border-border px-2.5 text-label tabular-nums", s.pill)}
              >
                +{formatNumber(hidden.length, locale)}
              </button>
            </PopoverPrimitive.Trigger>
            <PopoverPrimitive.Portal>
              <PopoverPrimitive.Content
                data-slot="emoji-reactions-overflow"
                onKeyDownCapture={exitNonModalOnTab}
                side="top"
                align="start"
                sideOffset={6}
                collisionPadding={8}
                className={cn(popoverSurface, anchoredMotion, "flex max-w-[min(20rem,calc(100vw-1rem))] flex-wrap gap-1.5 p-2")}
              >
                <TooltipProvider delayDuration={400}>{hidden.map(pill)}</TooltipProvider>
              </PopoverPrimitive.Content>
            </PopoverPrimitive.Portal>
          </PopoverPrimitive.Root>
        ) : null}
        {addable ? (
          <EmojiPickerPopover side="top" {...pickerProps} onSelect={onPick}>
            <button
              type="button"
              data-slot="emoji-reactions-add"
              ref={addRef}
              aria-label={labels.add}
              disabled={disabled}
              className={cn(roundButton, s.add)}
            >
              {addIcon ?? <SmilePlus strokeWidth={1.75} />}
            </button>
          </EmojiPickerPopover>
        ) : null}
      </div>
    </TooltipProvider>
  );
}
