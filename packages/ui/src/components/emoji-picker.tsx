"use client";

import * as React from "react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { Apple, Clock, Flag, Hand, Lightbulb, PawPrint, Plane, Shapes, Smile, Star, Volleyball } from "lucide-react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { exitNonModalOnTab } from "../lib/popover-tab.ts";
import {
  EMOJI_CATEGORY_LABELS,
  emojiDisplayName,
  emojiWithSkin,
  indexEmojiData,
  rankEmojiUse,
  recordEmojiUse,
  searchEmoji,
  writeEmojiPreferences,
  type EmojiData,
  type EmojiItem,
  type EmojiSkinTone,
} from "../lib/emoji.ts";
import { SearchIcon } from "../lib/icons.tsx";
import { anchoredMotion, popoverSurface } from "../lib/surface.ts";
import {
  customEmojiItems,
  emojiFontClass,
  resolveEmojiImage,
  useEmojiContext,
  useEmojiDataState,
  useEmojiPreferences,
  type CustomEmoji,
  type EmojiImageUrl,
} from "./emoji.tsx";
import { Button } from "./button.tsx";
import { Input } from "./input.tsx";

// ── Types ────────────────────────────────────────────────────────────────

/** What a pick hands back. */
export interface EmojiSelection {
  id: string;
  /** Sentence-case name: "Thumbs up". */
  name: string;
  /** The glyph in the chosen skin tone. Absent for custom image emoji. */
  native?: string;
  /** Image of a custom emoji. */
  src?: string;
  /** ":thumbs_up:" */
  shortcode: string;
  skinTone: EmojiSkinTone;
  custom: boolean;
  item: EmojiItem;
}

export interface EmojiPickerLabels {
  /** Accessible name of the search field. */
  search: string;
  searchPlaceholder: string;
  /** Name of the category bar. */
  categoryNav: string;
  /** Name of the grid. */
  grid: string;
  searchResults: string;
  noResults: (query: string) => string;
  noResultsHint: string;
  loading: string;
  /** Shown (and announced) when the emoji data failed to load. */
  loadError: string;
  /** The button that loads the data again after an error. */
  retry: string;
  /** Spoken after a search: "12 emoji". */
  resultCount: (count: number) => string;
  skinTone: string;
  /** Default first, then light to dark. */
  skinTones: readonly [string, string, string, string, string, string];
  pickPrompt: string;
  /** Category names by id: frequent, custom, smileys, people, animals, food, travel, activities, objects, symbols, flags. */
  categories: Record<string, string>;
}

export const defaultEmojiPickerLabels: EmojiPickerLabels = {
  search: "Search emoji",
  searchPlaceholder: "Search",
  categoryNav: "Emoji categories",
  grid: "Emoji",
  searchResults: "Search results",
  noResults: (q) => `No emoji for “${q}”`,
  noResultsHint: "Try a shorter word or a shortcode like thumbs.",
  loading: "Loading emoji",
  loadError: "Emoji couldn’t load.",
  retry: "Try again",
  resultCount: (n) => (n === 1 ? "1 emoji" : `${n} emoji`),
  skinTone: "Skin tone",
  skinTones: ["Default", "Light", "Medium-light", "Medium", "Medium-dark", "Dark"],
  pickPrompt: "Pick an emoji",
  categories: EMOJI_CATEGORY_LABELS,
};

const defaultCategoryIcons: Record<string, React.ReactNode> = {
  frequent: <Clock strokeWidth={1.75} />,
  custom: <Star strokeWidth={1.75} />,
  smileys: <Smile strokeWidth={1.75} />,
  people: <Hand strokeWidth={1.75} />,
  animals: <PawPrint strokeWidth={1.75} />,
  food: <Apple strokeWidth={1.75} />,
  travel: <Plane strokeWidth={1.75} />,
  activities: <Volleyball strokeWidth={1.75} />,
  objects: <Lightbulb strokeWidth={1.75} />,
  symbols: <Shapes strokeWidth={1.75} />,
  flags: <Flag strokeWidth={1.75} />,
};

const DEFAULT_FREQUENT = ["👍", "❤️", "😂", "🎉", "🙏", "🔥", "👀", "✅", "😊", "🚀", "💯", "👏", "😍", "🤔", "😅", "🙌"];

export interface EmojiPickerProps extends Omit<React.ComponentProps<"div">, "onSelect"> {
  /** Called with the pick. Shift+Enter or Shift+click picks without closing a popover. */
  onSelect?: (selection: EmojiSelection, event: React.SyntheticEvent) => void;
  /** Your data, or a loader (localised names, a newer version). Default: EmojiProvider's, else the built-in set. */
  data?: EmojiData | (() => Promise<EmojiData>);
  /** Image emoji shown as their own category, after the frequent row. */
  custom?: readonly CustomEmoji[];
  /** Which built-in categories to show, and in what order. Default all. */
  categories?: readonly string[];
  /** Icons for the category bar by id, from any icon source. */
  categoryIcons?: Partial<Record<string, React.ReactNode>>;
  /** Cells per row. Default 8 (fits a 390px phone). */
  columns?: number;
  /** The first row: "frequent" (count and recency), "recent", or false. Default "frequent". */
  frequent?: "frequent" | "recent" | false;
  /** Rows of frequent emoji. Default 2. */
  frequentRows?: number;
  /** Shown in the frequent rows until the person has picked enough of their own. */
  defaultFrequent?: readonly string[];
  /** Controlled skin tone. Default: the stored preference, shared by every picker. */
  skinTone?: EmojiSkinTone;
  onSkinToneChange?: (tone: EmojiSkinTone) => void;
  /** Show the skin tone control. Default true. */
  skinTones?: boolean;
  /** Show the name and shortcode of the emoji under the pointer or the keyboard. Default true. */
  preview?: boolean;
  /** Show the search field. Default true. */
  search?: boolean;
  /** Focus the search field (or the grid) on mount. */
  autoFocus?: boolean;
  /** Hide emoji newer than this Emoji version. Default EmojiProvider's, else 15. */
  maxVersion?: number;
  /** Draw from an image set; "{code}" becomes "1f44d". Default EmojiProvider's, else the system font. */
  imageUrl?: EmojiImageUrl;
  /** localStorage key for recent, frequent and skin tone. */
  storageKey?: string;
  /** Do not record picks as recent or frequent. */
  noHistory?: boolean;
  /** Override any text, for localisation. */
  labels?: Partial<EmojiPickerLabels>;
}

// ── Layout model ─────────────────────────────────────────────────────────

const CELL = 40;
const HEADER = 30;
const VIEWPORT = 288;

type Row =
  | { kind: "header"; section: string; label: string; top: number }
  | { kind: "cells"; section: string; cells: number[]; top: number };

interface Section {
  id: string;
  label: string;
  items: readonly EmojiItem[];
}

function buildLayout(sections: readonly Section[], columns: number) {
  const rows: Row[] = [];
  const cells: { item: EmojiItem; row: number; col: number; section: string }[] = [];
  let top = 0;
  for (const section of sections) {
    if (!section.items.length) continue;
    rows.push({ kind: "header", section: section.id, label: section.label, top });
    top += HEADER;
    for (let i = 0; i < section.items.length; i += columns) {
      const row: Row = { kind: "cells", section: section.id, cells: [], top };
      section.items.slice(i, i + columns).forEach((item, col) => {
        row.cells.push(cells.length);
        cells.push({ item, row: rows.length, col, section: section.id });
      });
      rows.push(row);
      top += CELL;
    }
  }
  return { rows, cells, height: top };
}

// ── Picker ───────────────────────────────────────────────────────────────

/**
 * Search, browse and pick an emoji. Typing keeps focus in the search field
 * while the arrows walk the grid; Enter picks. About 1,900 emoji stay fast
 * because only the rows in view are rendered.
 */
export function EmojiPicker({
  onSelect,
  data: dataProp,
  custom: customProp,
  categories: categoriesProp,
  categoryIcons,
  columns = 8,
  frequent = "frequent",
  frequentRows = 2,
  defaultFrequent = DEFAULT_FREQUENT,
  skinTone: skinToneProp,
  onSkinToneChange,
  skinTones = true,
  preview = true,
  search = true,
  autoFocus,
  maxVersion: maxVersionProp,
  imageUrl: imageUrlProp,
  storageKey: storageKeyProp,
  noHistory,
  labels: labelsProp,
  className,
  style,
  ...props
}: EmojiPickerProps) {
  const context = useEmojiContext();
  const { data, status: dataStatus, retry: retryData } = useEmojiDataState(dataProp);
  const failed = dataStatus === "error";
  const storageKey = storageKeyProp ?? context.storageKey ?? "kairos-emoji";
  const prefs = useEmojiPreferences(storageKey);
  const maxVersion = maxVersionProp ?? context.maxVersion ?? 15;
  const imageUrl = imageUrlProp ?? context.imageUrl;
  const skinTone = skinToneProp ?? prefs.skinTone;
  const labels = React.useMemo(
    () => ({ ...defaultEmojiPickerLabels, ...labelsProp, categories: { ...EMOJI_CATEGORY_LABELS, ...labelsProp?.categories } }),
    [labelsProp],
  );
  const customSource = customProp ?? context.custom;
  const customItems = React.useMemo(() => customEmojiItems(customSource), [customSource]);

  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(-1);
  const [hovered, setHovered] = React.useState(-1);
  const [keyboard, setKeyboard] = React.useState(false);
  const [scrollTop, setScrollTop] = React.useState(0);
  const [viewport, setViewport] = React.useState(VIEWPORT);
  const [toneOpen, setToneOpen] = React.useState(false);
  const gridRef = React.useRef<HTMLDivElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const toneButtonRef = React.useRef<HTMLButtonElement>(null);
  const returnToneFocus = React.useRef(false);
  // Closing the tones hands focus back to their button, right after the commit.
  React.useEffect(() => {
    if (toneOpen || !returnToneFocus.current) return;
    returnToneFocus.current = false;
    toneButtonRef.current?.focus();
  }, [toneOpen]);
  const uid = React.useId().replace(/[^\w-]/g, "");
  const gridId = `emoji-grid-${uid}`;
  const cellId = (i: number) => `emoji-${uid}-${i}`;

  const index = React.useMemo(() => (data ? indexEmojiData(data, customItems) : null), [data, customItems]);
  const fits = React.useCallback((item: EmojiItem) => (item.version ?? 0) <= maxVersion, [maxVersion]);

  const browseSections = React.useMemo<Section[]>(() => {
    if (!data || !index) return [];
    const out: Section[] = [];
    if (frequent) {
      const ids = noHistory ? [] : rankEmojiUse(prefs, frequent);
      const picked: EmojiItem[] = [];
      const seen = new Set<string>();
      const add = (item: EmojiItem | undefined) => {
        if (item && fits(item) && !seen.has(item.id)) {
          seen.add(item.id);
          picked.push(item);
        }
      };
      for (const id of ids) add(index.byId.get(id));
      for (const native of defaultFrequent) add(index.byNative.get(native.replace(/️/g, "")));
      out.push({ id: "frequent", label: labels.categories.frequent ?? EMOJI_CATEGORY_LABELS.frequent!, items: picked.slice(0, columns * frequentRows) });
    }
    if (customItems.length) out.push({ id: "custom", label: labels.categories.custom ?? EMOJI_CATEGORY_LABELS.custom!, items: customItems });
    const wanted = categoriesProp ?? data.categories.map((c) => c.id);
    for (const id of wanted) {
      const cat = data.categories.find((c) => c.id === id);
      if (cat) out.push({ id, label: labels.categories[id] ?? cat.label, items: cat.emojis.filter(fits) });
    }
    return out;
  }, [data, index, frequent, noHistory, prefs, defaultFrequent, columns, frequentRows, customItems, categoriesProp, labels, fits]);

  const trimmed = query.trim();
  const results = React.useMemo(
    () => (index && trimmed ? searchEmoji(index.all, trimmed, { maxVersion, limit: 240 }) : []),
    [index, trimmed, maxVersion],
  );
  const sections = React.useMemo(
    () => (trimmed ? [{ id: "search", label: labels.searchResults, items: results }] : browseSections),
    [trimmed, labels.searchResults, results, browseSections],
  );
  const layout = React.useMemo(() => buildLayout(sections, columns), [sections, columns]);
  const { rows, cells } = layout;

  // Speak the number of results once typing settles.
  React.useEffect(() => {
    if (!trimmed || !index) return;
    const t = setTimeout(() => announce(results.length ? labels.resultCount(results.length) : labels.noResults(trimmed)), 400);
    return () => clearTimeout(t);
  }, [trimmed, results.length, index, labels]);

  // A new query starts on its best match, so Enter picks it at once.
  const changeQuery = (next: string) => {
    setQuery(next);
    setActive(next.trim() ? 0 : -1);
    setKeyboard(false);
    setHovered(-1);
    if (gridRef.current) gridRef.current.scrollTop = 0;
    setScrollTop(0);
  };

  React.useEffect(() => {
    const grid = gridRef.current;
    if (!grid || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => grid.clientHeight && setViewport(grid.clientHeight));
    ro.observe(grid);
    return () => ro.disconnect();
  }, [data]);

  React.useEffect(() => {
    if (autoFocus && data) (searchRef.current ?? gridRef.current)?.focus();
  }, [autoFocus, data]);

  const setTone = (tone: EmojiSkinTone) => {
    onSkinToneChange?.(tone);
    if (skinToneProp === undefined) writeEmojiPreferences((p) => ({ ...p, skinTone: tone }), storageKey);
    announce(`${labels.skinTone}: ${labels.skinTones[tone]}`);
  };

  const glyphFor = (item: EmojiItem) => emojiWithSkin(item, skinTone, maxVersion);

  const pick = (i: number, event: React.SyntheticEvent) => {
    const cell = cells[i];
    if (!cell) return;
    const { item } = cell;
    if (!noHistory) recordEmojiUse(item.id, storageKey);
    const native = glyphFor(item);
    onSelect?.(
      {
        id: item.id,
        name: emojiDisplayName(item.name),
        native,
        src: item.src,
        shortcode: `:${item.shortcodes[0] ?? item.id}:`,
        skinTone: item.skins ? skinTone : 0,
        custom: Boolean(item.src),
        item,
      },
      event,
    );
  };

  const scrollToRow = (rowIndex: number) => {
    const grid = gridRef.current;
    const row = rows[rowIndex];
    if (!grid || !row) return;
    const height = grid.clientHeight || viewport;
    // Keep the section header in view when the row is the first of its section.
    const prev = rows[rowIndex - 1];
    const top = prev?.kind === "header" ? prev.top : row.top;
    if (top < grid.scrollTop) grid.scrollTop = top;
    else if (row.top + CELL > grid.scrollTop + height) grid.scrollTop = row.top + CELL - height;
    setScrollTop(grid.scrollTop);
  };

  const move = (next: number) => {
    if (!cells.length) return;
    const clamped = Math.max(0, Math.min(cells.length - 1, next));
    setActive(clamped);
    setHovered(-1);
    setKeyboard(true);
    scrollToRow(cells[clamped]!.row);
  };

  const cellRowIndexes = React.useMemo(() => rows.flatMap((r, i) => (r.kind === "cells" ? [i] : [])), [rows]);

  const verticalMove = (delta: number) => {
    const cell = cells[active];
    if (!cell) return move(0);
    const position = cellRowIndexes.indexOf(cell.row);
    const target = cellRowIndexes[Math.max(0, Math.min(cellRowIndexes.length - 1, position + delta))];
    const row = target !== undefined ? rows[target] : undefined;
    if (!row || row.kind !== "cells") return;
    move(row.cells[Math.min(cell.col, row.cells.length - 1)]!);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.nativeEvent.isComposing) return;
    const inSearch = event.currentTarget === searchRef.current;
    const nav = !inSearch || keyboard || !query;
    const rtl = gridRef.current ? getComputedStyle(gridRef.current).direction === "rtl" : false;
    const pageRows = Math.max(1, Math.floor((gridRef.current?.clientHeight || viewport) / CELL) - 1);
    const current = cells[active];
    const row = current ? rows[current.row] : undefined;
    switch (event.key) {
      case "ArrowDown":
        verticalMove(1);
        break;
      case "ArrowUp":
        if (inSearch && current && cellRowIndexes.indexOf(current.row) === 0) {
          // Up from the first row hands the arrows back to the text.
          setKeyboard(false);
          if (!trimmed) setActive(-1);
          break;
        }
        verticalMove(-1);
        break;
      case "ArrowRight":
      case "ArrowLeft":
        if (!nav || (inSearch && !keyboard && query)) return;
        move(active < 0 ? 0 : active + ((event.key === "ArrowRight") !== rtl ? 1 : -1));
        break;
      case "PageDown":
        verticalMove(pageRows);
        break;
      case "PageUp":
        verticalMove(-pageRows);
        break;
      case "Home":
      case "End": {
        if (inSearch && !keyboard) return;
        const end = event.key === "End";
        if (event.ctrlKey || event.metaKey || !row || row.kind !== "cells") move(end ? cells.length - 1 : 0);
        else move(end ? row.cells[row.cells.length - 1]! : row.cells[0]!);
        break;
      }
      case "Enter":
        if (!current) return;
        pick(active, event);
        break;
      case "Escape":
        if (!query) return;
        changeQuery("");
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  // Rows in view, plus a screen above and below, plus the active row so aria-activedescendant always resolves.
  const height = viewport || VIEWPORT;
  const visible = rows
    .map((row, i) => ({ row, i }))
    .filter(({ row, i }) => {
      const h = row.kind === "header" ? HEADER : CELL;
      return (row.top + h >= scrollTop - height && row.top <= scrollTop + height * 2) || (active >= 0 && cells[active]?.row === i);
    });

  // The section at the top of the viewport drives the category bar.
  const currentSection = trimmed
    ? undefined
    : (rows.filter((r) => r.top <= scrollTop + 4).at(-1)?.section ?? sections.find((s) => s.items.length)?.id);

  const layoutRef = React.useRef(layout);
  React.useLayoutEffect(() => {
    layoutRef.current = layout;
  });
  const jumpTo = (sectionId: string) => {
    const go = () => {
      const header = layoutRef.current.rows.find((r) => r.kind === "header" && r.section === sectionId);
      if (!header || !gridRef.current) return;
      gridRef.current.scrollTop = header.top;
      setScrollTop(header.top);
    };
    if (query) {
      changeQuery("");
      requestAnimationFrame(go);
    } else go();
  };

  const shown = hovered >= 0 ? cells[hovered] : active >= 0 ? cells[active] : undefined;
  const navSections = browseSections.filter((s) => s.items.length);
  const activeId = active >= 0 && cells[active] ? cellId(active) : undefined;

  const renderGlyph = (item: EmojiItem, className?: string) => {
    const native = glyphFor(item);
    const src = item.src ?? resolveEmojiImage(imageUrl, native);
    return src ? (
      <img src={src} alt="" draggable={false} loading="lazy" className={cn("pointer-events-none rounded-xs object-contain", className ?? "size-7")} />
    ) : (
      native
    );
  };

  const toneGlyph = (tone: EmojiSkinTone) => (tone ? `✋${["", "\u{1F3FB}", "\u{1F3FC}", "\u{1F3FD}", "\u{1F3FE}", "\u{1F3FF}"][tone]}` : "✋");

  return (
    <div
      data-slot="emoji-picker"
      data-state={failed ? "error" : !data ? "loading" : trimmed ? "searching" : "browsing"}
      className={cn("inline-flex max-h-full max-w-full min-h-0 flex-col overflow-hidden text-foreground", className)}
      style={{ width: `min(100%, calc(${columns * CELL}px + 1rem + 2px))`, ...style }}
      {...props}
    >
      {search || navSections.length ? (
        <div data-slot="emoji-picker-header" className="grid gap-2 p-2 pb-1">
          {search ? (
            <Input
              ref={searchRef}
              data-slot="emoji-picker-search"
              type="search"
              role="combobox"
              aria-label={labels.search}
              aria-expanded="true"
              aria-haspopup="grid"
              aria-controls={gridId}
              aria-activedescendant={keyboard || trimmed ? activeId : undefined}
              aria-autocomplete="list"
              autoComplete="off"
              spellCheck={false}
              placeholder={labels.searchPlaceholder}
              startIcon={<SearchIcon />}
              value={query}
              disabled={!data}
              onChange={(e) => changeQuery(e.target.value)}
              onKeyDown={onKeyDown}
              className="h-9 rounded-full [&::-webkit-search-cancel-button]:hidden"
            />
          ) : null}
          {navSections.length > 1 ? (
            <div
              role="toolbar"
              aria-label={labels.categoryNav}
              data-slot="emoji-picker-categories"
              className="flex items-center justify-between"
              onKeyDown={(event) => {
                // Roving focus across the category buttons.
                const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
                const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
                const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
                let next = -1;
                if (event.key === (rtl ? "ArrowLeft" : "ArrowRight")) next = (at + 1) % buttons.length;
                else if (event.key === (rtl ? "ArrowRight" : "ArrowLeft")) next = (at - 1 + buttons.length) % buttons.length;
                else if (event.key === "Home") next = 0;
                else if (event.key === "End") next = buttons.length - 1;
                if (next < 0) return;
                event.preventDefault();
                buttons[next]?.focus();
              }}
            >
              {navSections.map((section) => {
                const current = section.id === currentSection;
                return (
                  <button
                    key={section.id}
                    type="button"
                    data-slot="emoji-picker-category"
                    data-category={section.id}
                    data-state={current ? "active" : "inactive"}
                    aria-label={section.label}
                    aria-current={current ? "true" : undefined}
                    title={section.label}
                    tabIndex={current || (!currentSection && section === navSections[0]) ? 0 : -1}
                    onClick={() => jumpTo(section.id)}
                    className={cn(
                      "grid h-7 max-w-7 min-w-6 flex-1 place-items-center rounded-full pressable focus-ring transition-colors motion-hover",
                      "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
                      "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4",
                      "[&_img]:size-4 [&_img]:object-contain",
                      current ? "bg-highlight text-highlight-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                    )}
                  >
                    {categoryIcons?.[section.id] ?? defaultCategoryIcons[section.id] ?? <Shapes strokeWidth={1.75} />}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}

      {failed ? (
        <div
          data-slot="emoji-picker-error"
          className="grid h-72 min-h-24 shrink place-content-center justify-items-center gap-3 px-4 text-center"
        >
          <p role="alert" className="text-body-sm text-pretty text-muted-foreground">
            {labels.loadError}
          </p>
          <Button type="button" variant="outline" size="sm" data-slot="emoji-picker-retry" onClick={retryData}>
            {labels.retry}
          </Button>
        </div>
      ) : (
        <div
          ref={gridRef}
          id={gridId}
          role="grid"
          aria-label={!data ? labels.loading : trimmed ? labels.searchResults : labels.grid}
          aria-rowcount={cellRowIndexes.length}
          aria-colcount={columns}
          aria-busy={!data || undefined}
          aria-activedescendant={search ? undefined : activeId}
          tabIndex={search ? -1 : 0}
          data-slot="emoji-picker-grid"
          data-keyboard={keyboard ? "" : undefined}
          onKeyDown={onKeyDown}
          onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
          onMouseLeave={() => setHovered(-1)}
          className="relative h-72 min-h-24 shrink overflow-x-hidden overflow-y-auto overscroll-contain px-2 outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring"
        >
          {!data ? (
            <div aria-hidden="true" className="grid gap-1 pt-2" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
              {Array.from({ length: columns * 5 }, (_, i) => (
                <span key={i} data-slot="emoji-picker-skeleton" className="m-1.5 size-7 rounded-full bg-foreground/15" />
              ))}
            </div>
          ) : trimmed && !results.length ? (
            <div data-slot="emoji-picker-empty" className="grid h-full place-content-center justify-items-center gap-2 px-4 text-center">
              <span aria-hidden="true" className={cn("text-heading-1 leading-none grayscale", emojiFontClass)}>
                🔎
              </span>
              <p className="text-label text-foreground">{labels.noResults(trimmed)}</p>
              <p className="max-w-[24ch] text-body-sm text-pretty text-muted-foreground">{labels.noResultsHint}</p>
            </div>
          ) : (
            <div role="presentation" className="relative" style={{ height: layout.height }}>
              {visible.map(({ row, i }) =>
                row.kind === "header" ? (
                  <div
                    key={`h-${row.section}`}
                    aria-hidden="true"
                    data-slot="emoji-picker-section"
                    className="absolute inset-x-0 flex items-end px-1 pb-1.5 text-caption text-muted-foreground"
                    style={{ top: row.top, height: HEADER }}
                  >
                    {row.label}
                  </div>
                ) : (
                  <div
                    key={`r-${i}`}
                    role="row"
                    aria-rowindex={cellRowIndexes.indexOf(i) + 1}
                    className="absolute inset-x-0 flex"
                    style={{ top: row.top, height: CELL }}
                  >
                    {row.cells.map((ci) => {
                      const { item, col } = cells[ci]!;
                      const isActive = ci === active;
                      return (
                        <div
                          key={item.id}
                          id={cellId(ci)}
                          role="gridcell"
                          aria-colindex={col + 1}
                          aria-selected={isActive}
                          aria-label={emojiDisplayName(item.name)}
                          data-slot="emoji-picker-cell"
                          data-active={isActive ? "" : undefined}
                          data-custom={item.src ? "" : undefined}
                          style={{ width: `${100 / columns}%` }}
                          onMouseMove={() => hovered !== ci && setHovered(ci)}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={(event) => {
                            setActive(ci);
                            pick(ci, event);
                          }}
                          className={cn(
                            "group/cell grid h-10 min-w-0 shrink-0 cursor-pointer place-items-center text-heading-3 leading-none select-none",
                            emojiFontClass,
                          )}
                        >
                          {/* The round mark stays round when narrow screens squeeze the columns. */}
                          <span
                            className={cn(
                              "grid size-9 max-w-full place-items-center rounded-full transition-[background-color,scale] motion-hover",
                              "group-hover/cell:bg-accent group-active/cell:scale-90",
                              isActive && "bg-accent",
                              isActive && keyboard && "outline-2 -outline-offset-2 outline-ring",
                            )}
                          >
                            {renderGlyph(item)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ),
              )}
            </div>
          )}
        </div>
      )}

      {preview || skinTones ? (
        <div data-slot="emoji-picker-footer" className="flex h-14 items-center gap-2.5 border-t border-border px-3">
          {toneOpen ? (
            <div
              role="radiogroup"
              aria-label={labels.skinTone}
              data-slot="emoji-picker-skin-tones"
              className="flex flex-1 items-center justify-between"
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  event.stopPropagation();
                  setToneOpen(false);
                  returnToneFocus.current = true;
                  return;
                }
                const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
                const step = event.key === "ArrowDown" || event.key === (rtl ? "ArrowLeft" : "ArrowRight") ? 1 : event.key === "ArrowUp" || event.key === (rtl ? "ArrowRight" : "ArrowLeft") ? -1 : 0;
                if (!step) return;
                event.preventDefault();
                const next = ((skinTone + step + 6) % 6) as EmojiSkinTone;
                setTone(next);
                event.currentTarget.querySelectorAll<HTMLElement>("[role=radio]")[next]?.focus();
              }}
            >
              {([0, 1, 2, 3, 4, 5] as const).map((tone) => (
                <button
                  key={tone}
                  type="button"
                  role="radio"
                  aria-checked={tone === skinTone}
                  aria-label={labels.skinTones[tone]}
                  tabIndex={tone === skinTone ? 0 : -1}
                  autoFocus={tone === skinTone}
                  data-slot="emoji-picker-skin-tone"
                  data-state={tone === skinTone ? "checked" : "unchecked"}
                  onClick={() => {
                    setTone(tone);
                    setToneOpen(false);
                    returnToneFocus.current = true;
                  }}
                  className={cn(
                    "grid size-9 place-items-center rounded-full text-heading-4 leading-none pressable focus-ring transition-colors motion-hover",
                    emojiFontClass,
                    tone === skinTone ? "bg-highlight" : "hover:bg-accent",
                  )}
                >
                  {toneGlyph(tone)}
                </button>
              ))}
            </div>
          ) : (
            <>
              {preview ? (
                <div data-slot="emoji-picker-preview" aria-hidden="true" className="flex min-w-0 flex-1 items-center gap-2.5">
                  {shown ? (
                    <>
                      <span className={cn("grid size-9 shrink-0 place-items-center text-heading-2 leading-none", emojiFontClass)}>
                        {renderGlyph(shown.item, "size-8")}
                      </span>
                      <span className="grid min-w-0">
                        <span className="truncate text-label">{emojiDisplayName(shown.item.name)}</span>
                        <span className="truncate font-mono text-caption text-muted-foreground">:{shown.item.shortcodes[0] ?? shown.item.id}:</span>
                      </span>
                    </>
                  ) : (
                    <span className="text-body-sm text-muted-foreground">{labels.pickPrompt}</span>
                  )}
                </div>
              ) : (
                <span className="flex-1" />
              )}
              {skinTones ? (
                <button
                  ref={toneButtonRef}
                  type="button"
                  data-slot="emoji-picker-skin-tone-trigger"
                  aria-label={`${labels.skinTone}: ${labels.skinTones[skinTone]}`}
                  aria-expanded={false}
                  onClick={() => setToneOpen(true)}
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-full text-heading-4 leading-none pressable focus-ring hover:bg-accent transition-colors motion-hover",
                    emojiFontClass,
                  )}
                >
                  {toneGlyph(skinTone)}
                </button>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

// ── Popover ──────────────────────────────────────────────────────────────

export interface EmojiPickerPopoverProps extends EmojiPickerProps {
  /** The trigger, rendered as is (asChild): an icon button, a reaction "+" pill. */
  children: React.ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Close after a pick. Shift-picks always keep it open. Default true. */
  closeOnSelect?: boolean;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  /** Class for the floating surface. */
  contentClassName?: string;
}

/** The picker in a popover, anchored to your trigger. The search field takes focus on open; focus returns to the trigger on close. */
export function EmojiPickerPopover({
  children,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  closeOnSelect = true,
  side = "bottom",
  align = "start",
  sideOffset = 6,
  contentClassName,
  onSelect,
  ...pickerProps
}: EmojiPickerPopoverProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setUncontrolled(next);
    onOpenChange?.(next);
  };
  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>{children}</PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          data-slot="emoji-picker-popover"
          onKeyDownCapture={exitNonModalOnTab}
          side={side}
          align={align}
          sideOffset={sideOffset}
          collisionPadding={8}
          onEscapeKeyDown={(event) => {
            // Escape first clears the search or closes the skin tones; only then the popover.
            const target = event.target as HTMLElement | null;
            if (target instanceof HTMLInputElement && target.value) event.preventDefault();
            if (target?.closest("[data-slot=emoji-picker-skin-tones]")) event.preventDefault();
          }}
          className={cn(
            popoverSurface,
            anchoredMotion,
            // On short screens the grid gives up height so the whole picker stays on screen.
            "flex max-h-(--radix-popover-content-available-height) max-w-[calc(100vw-1rem)] p-0",
            contentClassName,
          )}
        >
          <EmojiPicker
            autoFocus
            {...pickerProps}
            onSelect={(selection, event) => {
              onSelect?.(selection, event);
              const shift = "shiftKey" in event && (event as React.MouseEvent).shiftKey;
              if (closeOnSelect && !shift) setOpen(false);
            }}
          />
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
