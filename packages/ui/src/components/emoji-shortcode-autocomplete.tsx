"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import {
  emojiDisplayName,
  emojiWithSkin,
  findEmoji,
  indexEmojiData,
  normalizeEmojiQuery,
  recordEmojiUse,
  searchEmoji,
  type EmojiData,
  type EmojiItem,
  type EmojiSkinTone,
} from "../lib/emoji.ts";
import { Slot } from "../lib/slot.tsx";
import { popoverSurface } from "../lib/surface.ts";
import { customEmojiItems, emojiFontClass, resolveEmojiImage, useEmojiContext, useEmojiDataState, useEmojiPreferences, type CustomEmoji } from "./emoji.tsx";

type TextField = HTMLInputElement | HTMLTextAreaElement;

// ── Caret position ───────────────────────────────────────────────────────

const MIRRORED = [
  "boxSizing", "width", "height", "overflowX", "overflowY", "borderTopWidth", "borderRightWidth", "borderBottomWidth", "borderLeftWidth",
  "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "fontStyle", "fontVariant", "fontWeight", "fontStretch", "fontSize",
  "fontSizeAdjust", "lineHeight", "fontFamily", "textAlign", "textTransform", "textIndent", "letterSpacing", "wordSpacing", "tabSize", "direction",
] as const;

/** Viewport rectangle of the caret at `position` in an input or textarea (a mirror element measures it). */
export function getCaretRect(field: TextField, position = field.selectionStart ?? 0): { top: number; left: number; height: number } {
  const style = getComputedStyle(field);
  const mirror = document.createElement("div");
  const s = mirror.style;
  for (const key of MIRRORED) s[key] = style[key];
  s.position = "absolute";
  s.visibility = "hidden";
  s.top = "0";
  s.left = "-9999px";
  s.whiteSpace = field instanceof HTMLTextAreaElement ? "pre-wrap" : "pre";
  s.overflowWrap = "break-word";
  mirror.textContent = field.value.slice(0, position);
  const marker = document.createElement("span");
  marker.textContent = field.value.slice(position) || ".";
  mirror.append(marker);
  document.body.append(mirror);
  const rect = field.getBoundingClientRect();
  const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.4 || 18;
  const result = {
    top: rect.top + (parseFloat(style.borderTopWidth) || 0) + marker.offsetTop - field.scrollTop,
    left: rect.left + (parseFloat(style.borderLeftWidth) || 0) + marker.offsetLeft - field.scrollLeft,
    height: lineHeight,
  };
  mirror.remove();
  return result;
}

// ── Hook ─────────────────────────────────────────────────────────────────

export interface UseEmojiShortcodesOptions {
  /** Your data or a loader. Default: EmojiProvider's, else the built-in set, loaded the first time the field gets focus. */
  data?: EmojiData | (() => Promise<EmojiData>);
  /** Custom image emoji; they insert as ":id:" since a text field cannot hold images. */
  custom?: readonly CustomEmoji[];
  /** Characters after ":" before suggestions open. Default 2, like Slack. */
  minChars?: number;
  /** Suggestions shown. Default 8. */
  limit?: number;
  /** Insert the glyph ("emoji", default) or the ":shortcode:" text. */
  insert?: "emoji" | "shortcode";
  /** Turn a complete ":tada:" into 🎉 as the closing colon is typed. Default true. */
  autoReplace?: boolean;
  /** Skin tone for inserted glyphs. Default: the stored picker preference. */
  skinTone?: EmojiSkinTone;
  maxVersion?: number;
  /** Do not record inserts as recent or frequent. */
  noHistory?: boolean;
  /** Called after an insert, with what went in. */
  onInsert?: (inserted: { item: EmojiItem; text: string }) => void;
  disabled?: boolean;
  /** Every string, for translation: the list name and the announcements. Defaults in defaultEmojiShortcodeLabels. */
  labels?: Partial<EmojiShortcodeLabels>;
}

export interface EmojiShortcodeLabels {
  /** Name of the suggestion list; listLabel / label props win. */
  list: string;
  /** Spoken when suggestions open or change count. */
  suggestions: (count: number) => string;
  /** `name` is the emoji's display name. */
  inserted: (name: string) => string;
}

export const defaultEmojiShortcodeLabels: EmojiShortcodeLabels = {
  list: "Emoji suggestions",
  suggestions: (count) => `${count} emoji ${count === 1 ? "suggestion" : "suggestions"}. Arrows to choose, Enter to insert.`,
  inserted: (name) => `Inserted ${name}`,
};

export interface EmojiShortcodeState {
  open: boolean;
  query: string;
  items: readonly EmojiItem[];
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  /** Inserts items[index] in place of the typed ":query". */
  select: (index: number) => void;
  close: () => void;
  /** Where the list goes, in viewport coordinates. */
  position: { top?: number; bottom?: number; left: number } | null;
  listId: string;
  optionId: (index: number) => string;
  /** Spread on the input or textarea (or pass through Slot). No ref and no onChange, so wrapped fields keep theirs. */
  inputProps: {
    onKeyDown: React.KeyboardEventHandler<TextField>;
    onInput: React.FormEventHandler<TextField>;
    onSelect: React.ReactEventHandler<TextField>;
    onFocus: React.FocusEventHandler<TextField>;
    onBlur: React.FocusEventHandler<TextField>;
    "aria-autocomplete": "list";
    "aria-controls": string | undefined;
    "aria-activedescendant": string | undefined;
  };
  skinTone: EmojiSkinTone;
}

const EMPTY: EmojiData = { categories: [] };
const QUERY = /(?:^|[\s([{"'])(:([\p{L}\p{N}_+-]*))$/u;
const COMPLETE = /(?:^|[\s([{"']):([\p{L}\p{N}_+-]+):$/u;

/** Writes into a field the way typing does, so React's onChange and undo still see it. */
function replaceRange(field: TextField, text: string, start: number, end: number) {
  field.focus();
  field.setRangeText(text, start, end, "end");
  field.dispatchEvent(new Event("input", { bubbles: true }));
}

/**
 * ":smi" autocomplete for any input or textarea. Returns props for the field
 * and the state of the suggestion list; render the list yourself or use
 * EmojiShortcodeAutocomplete.
 */
export function useEmojiShortcodes(options: UseEmojiShortcodesOptions = {}): EmojiShortcodeState {
  const { minChars = 2, limit = 8, insert = "emoji", autoReplace = true, noHistory, onInsert, disabled } = options;
  const labels: EmojiShortcodeLabels = { ...defaultEmojiShortcodeLabels, ...options.labels };
  // Read by the count announcement's effect, so new labels objects do not re-run it.
  const labelsRef = React.useRef(labels);
  React.useLayoutEffect(() => {
    labelsRef.current = labels;
  });
  const context = useEmojiContext();
  const [wanted, setWanted] = React.useState(false);
  // A failed loader leaves no suggestions (and no unhandled rejection); the next focus tries again.
  const { data, status: dataStatus, retry: retryData } = useEmojiDataState(wanted ? options.data : EMPTY);
  const prefs = useEmojiPreferences();
  const skinTone = options.skinTone ?? prefs.skinTone;
  const maxVersion = options.maxVersion ?? context.maxVersion ?? 15;
  const customSource = options.custom ?? context.custom;
  const customItems = React.useMemo(() => customEmojiItems(customSource), [customSource]);
  const index = React.useMemo(() => (data ? indexEmojiData(data, customItems) : null), [data, customItems]);

  const fieldRef = React.useRef<TextField | null>(null);
  const [match, setMatch] = React.useState<{ query: string; start: number; end: number } | null>(null);
  const [dismissed, setDismissed] = React.useState<number | null>(null);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [position, setPosition] = React.useState<EmojiShortcodeState["position"]>(null);
  const uid = React.useId().replace(/[^\w-]/g, "");
  const listId = `emoji-shortcodes-${uid}`;

  const items = React.useMemo(
    () => (index && match && match.query.length >= minChars ? searchEmoji(index.all, match.query, { limit, maxVersion }) : []),
    [index, match, minChars, limit, maxVersion],
  );
  const open = !disabled && Boolean(match) && dismissed !== match?.start && items.length > 0;

  const place = React.useCallback(() => {
    const field = fieldRef.current;
    if (!field || !match) return;
    const caret = getCaretRect(field, match.start);
    const width = Math.min(288, window.innerWidth - 16);
    const left = Math.max(8, Math.min(caret.left, window.innerWidth - width - 8));
    const below = caret.top + caret.height + 6;
    const fitsBelow = below + 280 < window.innerHeight || caret.top < 280;
    setPosition(fitsBelow ? { top: below, left } : { bottom: window.innerHeight - caret.top + 6, left });
  }, [match]);

  React.useLayoutEffect(() => {
    if (open) place();
  }, [open, place, items.length]);

  React.useEffect(() => {
    if (!open) return;
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open, place]);

  // A new query starts again from the first suggestion.
  const [activeQuery, setActiveQuery] = React.useState(match?.query);
  if (match?.query !== activeQuery) {
    setActiveQuery(match?.query);
    setActiveIndex(0);
  }

  const lastCount = React.useRef(-1);
  React.useEffect(() => {
    const count = open ? items.length : 0;
    if (count === lastCount.current) return;
    lastCount.current = count;
    if (count) announce(labelsRef.current.suggestions(count));
  }, [open, items.length]);

  const read = (field: TextField) => {
    fieldRef.current = field;
    const caret = field.selectionStart ?? 0;
    let next: { query: string; start: number; end: number } | null = null;
    if (caret === field.selectionEnd) {
      const m = QUERY.exec(field.value.slice(0, caret));
      if (m) next = { query: normalizeEmojiQuery(m[2]!), start: caret - m[1]!.length, end: caret };
    }
    setMatch(next);
    return next;
  };

  const textFor = (item: EmojiItem) =>
    insert === "shortcode" || !item.native ? `:${item.shortcodes[0] ?? item.id}:` : emojiWithSkin(item, skinTone, maxVersion)!;

  const select = (i: number) => {
    const field = fieldRef.current;
    const item = items[i];
    if (!field || !item || !match) return;
    const text = textFor(item);
    // A trailing space after shortcodes keeps the next word apart; glyphs need none.
    const after = field.value.slice(match.end);
    const value = insert === "shortcode" || !item.native ? (after.startsWith(" ") ? text : `${text} `) : text;
    replaceRange(field, value, match.start, match.end);
    if (!noHistory) recordEmojiUse(item.id);
    setMatch(null);
    onInsert?.({ item, text });
    announce(labels.inserted(emojiDisplayName(item.name)));
  };

  const close = () => {
    if (match) setDismissed(match.start);
  };

  const inputProps: EmojiShortcodeState["inputProps"] = {
    onKeyDown: (event) => {
      if (!open || event.nativeEvent.isComposing) return;
      const n = items.length;
      if (event.key === "ArrowDown") setActiveIndex((activeIndex + 1) % n);
      else if (event.key === "ArrowUp") setActiveIndex((activeIndex - 1 + n) % n);
      else if (event.key === "Enter" || event.key === "Tab") select(activeIndex);
      else if (event.key === "Escape") {
        close();
        event.stopPropagation();
      } else return;
      event.preventDefault();
    },
    onInput: (event) => {
      const field = event.currentTarget;
      const typed = (event.nativeEvent as InputEvent).data;
      if (autoReplace && typed === ":" && index) {
        const caret = field.selectionStart ?? 0;
        const m = COMPLETE.exec(field.value.slice(0, caret));
        const item = m ? findEmoji(index, m[1]!.toLowerCase()) : undefined;
        if (m && item?.native && insert === "emoji") {
          replaceRange(field, textFor(item), caret - m[1]!.length - 2, caret);
          if (!noHistory) recordEmojiUse(item.id);
          setMatch(null);
          onInsert?.({ item, text: textFor(item) });
          return;
        }
      }
      // Escape dismisses the list for this shortcode: typing on in it keeps it closed; a new ":" opens again.
      const next = read(field);
      setDismissed((d) => (next && next.start === d ? d : null));
    },
    onSelect: (event) => read(event.currentTarget),
    onFocus: (event) => {
      fieldRef.current = event.currentTarget;
      setWanted(true);
      if (dataStatus === "error") retryData();
    },
    onBlur: () => setMatch(null),
    "aria-autocomplete": "list",
    "aria-controls": open ? listId : undefined,
    "aria-activedescendant": open ? `${listId}-${activeIndex}` : undefined,
  };

  return {
    open,
    query: match?.query ?? "",
    items,
    activeIndex,
    setActiveIndex,
    select,
    close,
    position,
    listId,
    optionId: (i) => `${listId}-${i}`,
    inputProps,
    skinTone,
  };
}

// ── List and component ───────────────────────────────────────────────────

export interface EmojiShortcodeListProps extends Omit<React.ComponentProps<"div">, "onSelect"> {
  state: EmojiShortcodeState;
  /** Accessible name of the list. Default defaultEmojiShortcodeLabels.list ("Emoji suggestions"). */
  label?: string;
}

/** The suggestion list, fixed at the caret. Rendered in a portal; the field keeps focus. */
export function EmojiShortcodeList({ state, label = defaultEmojiShortcodeLabels.list, className, style, ...props }: EmojiShortcodeListProps) {
  const context = useEmojiContext();
  if (!state.open || !state.position || typeof document === "undefined") return null;
  const { items, activeIndex, query } = state;
  return createPortal(
    <div
      id={state.listId}
      role="listbox"
      aria-label={label}
      data-slot="emoji-shortcode-list"
      data-side={state.position.top !== undefined ? "bottom" : "top"}
      className={cn(popoverSurface, "fixed w-[min(18rem,calc(100vw-1rem))] p-1.5 animate-enter-popover", className)}
      style={{ ...state.position, ...style }}
      onMouseDown={(e) => e.preventDefault()}
      {...props}
    >
      {items.map((item, i) => {
        const code = item.shortcodes.find((c) => c.startsWith(query)) ?? item.shortcodes[0] ?? item.id;
        const native = emojiWithSkin(item, state.skinTone);
        const src = item.src ?? resolveEmojiImage(context.imageUrl, native);
        return (
          <div
            key={item.id}
            id={state.optionId(i)}
            role="option"
            aria-selected={i === activeIndex}
            data-slot="emoji-shortcode-option"
            data-highlighted={i === activeIndex ? "" : undefined}
            onMouseMove={() => i !== activeIndex && state.setActiveIndex(i)}
            onClick={() => state.select(i)}
            className="flex cursor-default items-center gap-2.5 rounded-md px-2 py-1.5 text-body-sm transition-colors motion-hover select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
          >
            <span aria-hidden="true" className={cn("grid size-6 shrink-0 place-items-center text-body-lg leading-none", emojiFontClass)}>
              {src ? <img src={src} alt="" className="size-5 object-contain" /> : native}
            </span>
            <span className="min-w-0 flex-1 truncate">{emojiDisplayName(item.name)}</span>
            <span className="max-w-[45%] shrink-0 truncate font-mono text-caption text-muted-foreground">:{code}:</span>
          </div>
        );
      })}
    </div>,
    document.body,
  );
}

export interface EmojiShortcodeAutocompleteProps extends UseEmojiShortcodesOptions {
  /** One input or textarea: Input, Textarea, PromptInputTextarea, or your own. */
  children: React.ReactElement;
  /** Accessible name of the suggestion list. */
  listLabel?: string;
  listClassName?: string;
}

/**
 * Wraps a text field so ":smi" opens emoji suggestions at the caret. Arrows
 * choose, Enter or Tab inserts, Escape dismisses. A complete ":tada:" turns
 * into 🎉 by itself.
 */
export function EmojiShortcodeAutocomplete({ children, listLabel, listClassName, ...options }: EmojiShortcodeAutocompleteProps) {
  const state = useEmojiShortcodes(options);
  return (
    <>
      <Slot data-emoji-shortcodes={state.open ? "open" : "closed"} {...(state.inputProps as unknown as React.HTMLAttributes<HTMLElement>)}>
        {children}
      </Slot>
      <EmojiShortcodeList state={state} label={listLabel ?? options.labels?.list} className={listClassName} />
    </>
  );
}
