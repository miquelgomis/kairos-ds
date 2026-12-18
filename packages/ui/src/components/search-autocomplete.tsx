"use client";

import { sanitizeUrl } from "../lib/url.ts";
import * as React from "react";
import { flushSync } from "react-dom";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { ArrowRightIcon, ClockIcon, CloseIcon, ReloadIcon, SearchIcon, TrashIcon } from "../lib/icons.tsx";
import { menuItem, popoverSurface } from "../lib/surface.ts";
import { useFieldControl } from "./field.tsx";
import { HighlightText, type HighlightProps } from "./highlight.tsx";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "./input-group.tsx";
import { useLocale } from "./locale-provider.tsx";

/** One row in the suggestions: a page, a product, a category, a place. */
export interface SearchSuggestion {
  /** Unique within one result set. */
  id: string;
  /** The text matched against the query and shown with the matches marked. */
  label: string;
  /** Groups rows under one heading ("product", "doc", "person"). Match it with `groups`. */
  kind?: string;
  /** Where choosing the row goes. Without it, provide `onSelect`. */
  href?: string;
  /** The sub-line: a short description, a parent section, a path, a role. */
  description?: React.ReactNode;
  /** Leading visual from any source: an SVG icon, an icon-font span with data-icon, a logo <img>, a flag. Falls back to the group's icon. */
  icon?: React.ReactNode;
  /** Trailing detail: a count ("42 items"), a price, a shortcut. */
  meta?: React.ReactNode;
  /** Extra words `filterSuggestions` matches (aliases, old names). */
  keywords?: readonly string[];
  disabled?: boolean;
}

export interface SearchSuggestionGroup {
  kind: string;
  /** Heading above the group, sentence case: "Categories". */
  label: string;
  /** Icon for rows of this kind that bring none. */
  icon?: React.ReactNode;
  /** Most rows shown for this kind. */
  limit?: number;
}

/** The async source. Throw (or reject) to show the error state; the signal aborts when the query changes. */
export type GetSuggestions = (
  query: string,
  signal: AbortSignal,
) => Promise<readonly SearchSuggestion[]> | readonly SearchSuggestion[];

export interface SearchAutocompleteMessages {
  /** Heading of the recent searches group. */
  recent: string;
  clearRecent: string;
  loading: string;
  error: string;
  retry: string;
  empty: (query: string) => string;
  seeAll: (query: string) => React.ReactNode;
  /** Spoken when results arrive. */
  results: (count: number, formatted: string) => string;
  /** Accessible name of the suggestions list. */
  listLabel: string;
  clear: string;
  /** Announced after Clear recent searches. */
  recentCleared: string;
}

export const defaultSearchAutocompleteMessages: SearchAutocompleteMessages = {
  recent: "Recent searches",
  clearRecent: "Clear recent searches",
  loading: "Searching…",
  error: "Suggestions are not available right now. Press Enter to search anyway.",
  retry: "Try again",
  empty: (q) => `No quick matches for “${q}”.`,
  seeAll: (q) => (
    <>
      See all results for <span className="font-semibold text-foreground">“{q}”</span>
    </>
  ),
  results: (count, formatted) => (count === 1 ? "1 suggestion" : `${formatted} suggestions`),
  listLabel: "Suggestions",
  clear: "Clear search",
  recentCleared: "Recent searches cleared",
};

export interface SearchAutocompleteProps
  extends Omit<React.ComponentProps<"form">, "onSubmit" | "children" | "action" | "method" | "onSelect"> {
  /** Where the form goes without JavaScript, and on Enter: a GET to `action?name=query`. */
  action?: string;
  /** Query parameter name. */
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The async source of suggestions. Without it the field is a plain search form. */
  getSuggestions?: GetSuggestions;
  /** Order, headings and icons of the kinds. Kinds not listed follow in the order they arrive. */
  groups?: readonly SearchSuggestionGroup[];
  /** Milliseconds to wait after the last keystroke. */
  debounce?: number;
  /** Characters needed before asking for suggestions. */
  minLength?: number;
  /** Most suggestion rows in total. */
  limit?: number;
  /** localStorage key for recent searches; null turns them off. */
  recentKey?: string | null;
  maxRecent?: number;
  /** Called when a suggestion is chosen. When set, it replaces the default navigation to `href`. */
  onSelect?: (suggestion: SearchSuggestion) => void;
  /** How to follow a suggestion's href. Pass your router's push; default is a full page load. */
  onNavigate?: (href: string) => void;
  /** Handle the search yourself (client routing). When set, the native form post is prevented. */
  onSearch?: (query: string) => void;
  /** Accessible name of the field. */
  label?: string;
  placeholder?: string;
  size?: "md" | "lg";
  /** Replace the leading glyph, from any source; null hides it. */
  icon?: React.ReactNode;
  /** Tone of the marked matches. */
  highlightTone?: HighlightProps["tone"];
  messages?: Partial<SearchAutocompleteMessages>;
  /** Class for the input group. */
  groupClassName?: string;
  /** Class for the floating list. */
  popupClassName?: string;
  /** Extra props for the input (autoFocus, aria-describedby…). */
  inputProps?: Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "name" | "type" | "size">;
}

type Option =
  | { type: "suggestion"; suggestion: SearchSuggestion }
  | { type: "recent"; query: string }
  | { type: "clear-recent" }
  | { type: "retry" }
  | { type: "see-all" };

type Status = "idle" | "loading" | "ready" | "error";

const iconSlot = cn(
  "grid size-7 shrink-0 place-items-center overflow-hidden rounded-md text-muted-foreground",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  "[&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4",
  "[&>img]:size-full [&>img]:object-cover",
);

const noopSubscribe = () => () => {};

function readRecent(key: string | null): string[] {
  if (!key || typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function writeRecent(key: string | null, list: string[]) {
  if (!key || typeof window === "undefined") return;
  try {
    if (list.length) window.localStorage.setItem(key, JSON.stringify(list));
    else window.localStorage.removeItem(key);
  } catch {
    // storage full or blocked (private mode): recent searches are a nicety
  }
}

/** Orders suggestions into headed groups, honouring per-kind and total limits. */
export function groupSuggestions(
  items: readonly SearchSuggestion[],
  groups: readonly SearchSuggestionGroup[] = [],
  limit = Infinity,
): { kind: string; label: string; icon?: React.ReactNode; items: SearchSuggestion[] }[] {
  const byKind = new Map<string, SearchSuggestion[]>();
  for (const item of items) {
    const kind = item.kind ?? "";
    const list = byKind.get(kind) ?? [];
    list.push(item);
    byKind.set(kind, list);
  }
  const known = groups.filter((g) => byKind.has(g.kind));
  const rest = [...byKind.keys()].filter((k) => !groups.some((g) => g.kind === k)).map((kind) => ({ kind, label: kind }));
  let left = limit;
  const out: { kind: string; label: string; icon?: React.ReactNode; items: SearchSuggestion[] }[] = [];
  for (const group of [...known, ...rest] as SearchSuggestionGroup[]) {
    if (left <= 0) break;
    const take = (byKind.get(group.kind) ?? []).slice(0, Math.min(group.limit ?? Infinity, left));
    left -= take.length;
    if (take.length) out.push({ kind: group.kind, label: group.label, icon: group.icon, items: take });
  }
  return out;
}

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * A plain local matcher: prefix of the label first, then the start of a word,
 * then anywhere; keywords count too. Accents and case are ignored.
 */
export function filterSuggestions(
  items: readonly SearchSuggestion[],
  query: string,
  { limitPerKind = 5 }: { limitPerKind?: number } = {},
): SearchSuggestion[] {
  const q = fold(query.trim());
  if (!q) return [];
  const scored: { item: SearchSuggestion; score: number; index: number }[] = [];
  items.forEach((item, index) => {
    const label = fold(item.label);
    let score = label.startsWith(q) ? 3 : new RegExp(`(^|[\\s\\-/(])${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(label) ? 2 : label.includes(q) ? 1 : 0;
    if (!score && item.keywords?.some((k) => fold(k).includes(q))) score = 0.5;
    if (score) scored.push({ item, score, index });
  });
  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  const perKind = new Map<string, number>();
  return scored
    .filter(({ item }) => {
      const n = perKind.get(item.kind ?? "") ?? 0;
      perKind.set(item.kind ?? "", n + 1);
      return n < limitPerKind;
    })
    .map((s) => s.item);
}

/**
 * Turns a lazily loaded index (a JSON file, an import) into a `getSuggestions`
 * source. The index loads on the first keystroke, once; a failed load retries
 * on the next query.
 */
export function createLocalSuggestions(
  load: () => readonly SearchSuggestion[] | Promise<readonly SearchSuggestion[]>,
  options: { limitPerKind?: number } = {},
): GetSuggestions {
  let cache: Promise<readonly SearchSuggestion[]> | null = null;
  return async (query, signal) => {
    cache ??= Promise.resolve().then(load);
    let items: readonly SearchSuggestion[];
    try {
      items = await cache;
    } catch (error) {
      cache = null;
      throw error;
    }
    if (signal.aborted) throw new DOMException("Aborted", "AbortError");
    return filterSuggestions(items, query, options);
  };
}

/**
 * Site search that is a plain GET form first (it works before and without
 * JavaScript) and becomes an ARIA combobox once hydrated: grouped
 * suggestions with icons and sub-lines, marked matches, recent searches,
 * and "See all results" for the full page.
 */
export function SearchAutocomplete({
  action = "/search",
  name = "q",
  value: valueProp,
  defaultValue = "",
  onValueChange,
  getSuggestions,
  groups,
  debounce = 150,
  minLength = 1,
  limit = 8,
  recentKey = "kairos:recent-searches",
  maxRecent = 5,
  onSelect,
  onNavigate,
  onSearch,
  label = "Search",
  placeholder = "Search",
  size = "md",
  icon,
  highlightTone = "muted",
  messages: messagesProp,
  className,
  groupClassName,
  popupClassName,
  inputProps,
  onBlur,
  ...props
}: SearchAutocompleteProps) {
  const messages = { ...defaultSearchAutocompleteMessages, ...messagesProp };
  const { locale } = useLocale();
  const baseId = React.useId();
  // Inside a Field the input takes the Field's id, so its FieldLabel targets it.
  const field = useFieldControl({ id: inputProps?.id, "aria-label": inputProps?.["aria-label"], "aria-labelledby": inputProps?.["aria-labelledby"] });
  const inputId = inputProps?.id ?? field.id ?? `${baseId}-input`;
  const listId = `${baseId}-list`;
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const sourceRef = React.useRef(getSuggestions);
  // Read when results arrive; re-running the fetch on their identity would refetch every render.
  const resolveRef = React.useRef({ messages, limit, locale });
  React.useLayoutEffect(() => {
    sourceRef.current = getSuggestions;
    resolveRef.current = { messages, limit, locale };
  });

  const [internal, setInternal] = React.useState(defaultValue);
  const query = valueProp ?? internal;
  // Enhanced after hydration: the server and the hydrating render show a plain search field.
  const enhanced = React.useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [focused, setFocused] = React.useState(false);
  const [dismissed, setDismissed] = React.useState(false);
  const [status, setStatus] = React.useState<Status>("idle");
  const [results, setResults] = React.useState<readonly SearchSuggestion[]>([]);
  const [resultQuery, setResultQuery] = React.useState("");
  const [recent, setRecent] = React.useState<string[]>([]);
  const [active, setActive] = React.useState(-1);
  const [retry, setRetry] = React.useState(0);

  // Recent searches are read once enhanced, and again when the key changes.
  const [recentRead, setRecentRead] = React.useState<{ key: typeof recentKey } | null>(null);
  if (enhanced && (!recentRead || recentRead.key !== recentKey)) {
    setRecentRead({ key: recentKey });
    setRecent(readRecent(recentKey));
  }

  const setQuery = (next: string) => {
    if (valueProp === undefined) setInternal(next);
    onValueChange?.(next);
  };

  const trimmed = query.trim();
  const wantsSuggestions = enhanced && !!getSuggestions && trimmed.length >= minLength;

  // Too short (or no source): back to idle, with nothing listed.
  if (!wantsSuggestions && (status !== "idle" || results.length)) {
    setStatus("idle");
    setResults([]);
  }

  React.useEffect(() => {
    if (!wantsSuggestions || !focused) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setStatus("loading");
      try {
        const next = await sourceRef.current!(trimmed, controller.signal);
        if (controller.signal.aborted) return;
        setResults(next);
        setResultQuery(trimmed);
        setStatus("ready");
        setActive(-1);
        const { messages, limit, locale } = resolveRef.current;
        const shown = Math.min(next.length, limit);
        announce(shown ? messages.results(shown, formatNumber(shown, locale)) : messages.empty(trimmed));
      } catch (error) {
        if (controller.signal.aborted || (error as { name?: string })?.name === "AbortError") return;
        setStatus("error");
        setActive(-1);
        announce(resolveRef.current.messages.error);
      }
    }, debounce);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, wantsSuggestions, focused, debounce, retry]);

  const grouped = React.useMemo(
    () => (status === "ready" || (status === "loading" && results.length) ? groupSuggestions(results, groups, limit) : []),
    [status, results, groups, limit],
  );
  const showRecent = enhanced && !trimmed && recent.length > 0;

  // The flat option list, in visual order, for arrow keys and aria-activedescendant.
  const options: Option[] = [];
  if (showRecent) {
    for (const r of recent) options.push({ type: "recent", query: r });
    options.push({ type: "clear-recent" });
  } else if (wantsSuggestions) {
    for (const g of grouped) for (const s of g.items) options.push({ type: "suggestion", suggestion: s });
    if (status === "error") options.push({ type: "retry" });
    options.push({ type: "see-all" });
  }
  const indexOf = (match: (o: Option) => boolean) => options.findIndex(match);
  const optionId = (i: number) => `${baseId}-opt-${i}`;

  const statusLine =
    wantsSuggestions && status === "loading" && !results.length
      ? messages.loading
      : wantsSuggestions && status === "error"
        ? messages.error
        : wantsSuggestions && status === "ready" && !results.length
          ? messages.empty(resultQuery || trimmed)
          : null;

  const open = enhanced && focused && !dismissed && options.length > 0 && (showRecent || status !== "idle");
  const activeIndex = open && active < options.length ? active : -1;

  const activeOptionId = activeIndex < 0 ? null : optionId(activeIndex);
  React.useEffect(() => {
    if (activeOptionId) document.getElementById(activeOptionId)?.scrollIntoView({ block: "nearest" });
  }, [activeOptionId]);

  const remember = (q: string) => {
    if (!q || recentKey === null) return;
    const next = [q, ...recent.filter((r) => r.toLowerCase() !== q.toLowerCase())].slice(0, maxRecent);
    setRecent(next);
    writeRecent(recentKey, next);
  };


  const choose = (option: Option, from: Element) => {
    // The form is found from the element that chose (so the options read no ref while they
    // render), and before the re-render below can unmount that element.
    const form = from.closest("form");
    const submit = () => form?.requestSubmit();
    switch (option.type) {
      case "suggestion": {
        const s = option.suggestion;
        if (s.disabled) return;
        remember(trimmed);
        setDismissed(true);
        if (onSelect) onSelect(s);
        else if (s.href) {
          // The default navigation never follows javascript: or data: URLs; onNavigate gets the href as given.
          const safe = onNavigate ? s.href : sanitizeUrl(s.href);
          if (safe) (onNavigate ?? ((href: string) => window.location.assign(href)))(safe);
        }
        return;
      }
      case "recent":
        flushSync(() => setQuery(option.query));
        submit();
        return;
      case "clear-recent":
        setRecent([]);
        writeRecent(recentKey, []);
        setActive(-1);
        announce(messages.recentCleared);
        return;
      case "retry":
        setRetry((n) => n + 1);
        return;
      case "see-all":
        submit();
        return;
    }
  };

  const move = (to: number) => {
    if (!options.length) return;
    setDismissed(false);
    setActive(((to % options.length) + options.length) % options.length);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    inputProps?.onKeyDown?.(event);
    if (event.defaultPrevented || !enhanced || event.nativeEvent.isComposing) return;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (!open) {
          setDismissed(false);
          if (!event.altKey) setActive(0);
        } else move(activeIndex + 1);
        break;
      case "ArrowUp":
        event.preventDefault();
        if (!open) {
          setDismissed(false);
          setActive(options.length - 1);
        } else move(activeIndex <= 0 ? options.length - 1 : activeIndex - 1);
        break;
      case "Home":
        if (open && activeIndex >= 0) {
          event.preventDefault();
          move(0);
        }
        break;
      case "End":
        if (open && activeIndex >= 0) {
          event.preventDefault();
          move(options.length - 1);
        }
        break;
      case "Enter": {
        const option = options[activeIndex];
        if (open && option) {
          event.preventDefault();
          choose(option, event.currentTarget);
        }
        break;
      }
      case "Escape":
        if (open) {
          event.preventDefault();
          setDismissed(true);
          setActive(-1);
        } else if (query) {
          event.preventDefault();
          setQuery("");
        }
        break;
      case "Tab":
        setDismissed(true);
        break;
    }
  };

  const renderOption = (option: Option, content: React.ReactNode, extra?: { disabled?: boolean; className?: string; slot?: string }) => {
    // Its place in `options`, which lists them in the order they render.
    const index = indexOf(
      (o) =>
        o.type === option.type &&
        (o.type !== "recent" || o.query === (option as { query: string }).query) &&
        (o.type !== "suggestion" || o.suggestion === (option as { suggestion: SearchSuggestion }).suggestion),
    );
    const selected = index === activeIndex;
    return (
      <div
        key={optionId(index)}
        id={optionId(index)}
        role="option"
        aria-selected={selected}
        aria-disabled={extra?.disabled || undefined}
        data-slot={extra?.slot ?? "search-autocomplete-option"}
        data-highlighted={selected ? "" : undefined}
        data-disabled={extra?.disabled ? "" : undefined}
        className={cn(menuItem, "min-h-10 cursor-pointer gap-2.5 py-1.5", extra?.className)}
        onMouseDown={(event) => event.preventDefault()}
        onMouseMove={() => active !== index && setActive(index)}
        onClick={(event) => choose(option, event.currentTarget)}
      >
        {content}
      </div>
    );
  };

  return (
    <form
      role="search"
      action={action}
      method="get"
      data-slot="search-autocomplete"
      data-state={open ? "open" : "closed"}
      data-status={status}
      // text-start: inside a centred hero the suggestions would inherit text-align: center.
      className={cn("relative w-full text-start", className)}
      onSubmit={(event) => {
        if (!trimmed) {
          event.preventDefault();
          inputRef.current?.focus();
          return;
        }
        remember(trimmed);
        setDismissed(true);
        if (onSearch) {
          event.preventDefault();
          onSearch(trimmed);
        }
      }}
      onBlur={(event) => {
        onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFocused(false);
          setActive(-1);
        }
      }}
      {...props}
    >
      {field["aria-labelledby"] ? null : (
        <label htmlFor={inputId} className="sr-only">
          {label}
        </label>
      )}
      <InputGroup size={size} className={cn("overflow-hidden", groupClassName)}>
        {icon !== null && (
          <InputGroupAddon align="inline-start" aria-hidden="true">
            {icon ?? <SearchIcon />}
          </InputGroupAddon>
        )}
        <InputGroupInput
          {...inputProps}
          ref={inputRef}
          id={inputId}
          type="search"
          name={name}
          value={query}
          placeholder={placeholder}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="search"
          aria-busy={(wantsSuggestions && status === "loading") || undefined}
          {...(enhanced
            ? {
                role: "combobox",
                "aria-expanded": open,
                "aria-controls": listId,
                "aria-autocomplete": "list" as const,
                "aria-haspopup": "listbox" as const,
                "aria-activedescendant": activeIndex >= 0 ? optionId(activeIndex) : undefined,
              }
            : {})}
          onChange={(event) => {
            setQuery(event.target.value);
            setDismissed(false);
            setActive(-1);
          }}
          onFocus={(event) => {
            inputProps?.onFocus?.(event);
            setFocused(true);
            setDismissed(false);
          }}
          onKeyDown={onKeyDown}
          className={cn("[&::-webkit-search-cancel-button]:appearance-none", inputProps?.className)}
        />
        {enhanced && query ? (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-xs"
              aria-label={messages.clear}
              data-slot="search-autocomplete-clear"
              onClick={() => {
                setQuery("");
                setDismissed(false);
                inputRef.current?.focus();
              }}
            >
              <CloseIcon aria-hidden className="size-3.5" />
            </InputGroupButton>
          </InputGroupAddon>
        ) : null}
        {wantsSuggestions && status === "loading" && (
          <span
            aria-hidden="true"
            data-slot="search-autocomplete-progress"
            className="pointer-events-none absolute inset-x-3 bottom-0 h-0.5 overflow-hidden rounded-full"
          >
            <span className="block h-full w-1/3 rounded-full animate-progress bg-foreground" />
          </span>
        )}
      </InputGroup>

      {enhanced && (
        <div
          data-slot="search-autocomplete-popup"
          data-state={open ? "open" : "closed"}
          hidden={!open}
          className={cn(
            popoverSurface,
            "absolute inset-x-0 top-full mt-1.5 overflow-hidden p-1.5",
            open && "animate-snap-in",
            popupClassName,
          )}
        >
          {statusLine && !showRecent ? (
            <p data-slot="search-autocomplete-status" className="px-2.5 py-2 text-body-sm text-pretty text-muted-foreground">
              {statusLine}
            </p>
          ) : null}
          <div
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label={showRecent ? messages.recent : messages.listLabel}
            data-slot="search-autocomplete-list"
            className="max-h-[min(26rem,60vh)] overflow-y-auto overscroll-contain"
          >
            {showRecent ? (
              <div role="group" aria-labelledby={`${baseId}-recent`} data-slot="search-autocomplete-group">
                <div id={`${baseId}-recent`} role="presentation" className="px-2.5 pt-1.5 pb-1 text-caption text-muted-foreground">
                  {messages.recent}
                </div>
                {recent.map((r) =>
                  renderOption(
                    { type: "recent", query: r },
                    <>
                      <span className={iconSlot} aria-hidden="true">
                        <ClockIcon />
                      </span>
                      <span className="min-w-0 flex-1 truncate">{r}</span>
                    </>,
                    { slot: "search-autocomplete-recent" },
                  ),
                )}
                {renderOption(
                  { type: "clear-recent" },
                  <>
                    <span className={iconSlot} aria-hidden="true">
                      <TrashIcon />
                    </span>
                    <span className="text-muted-foreground">{messages.clearRecent}</span>
                  </>,
                  { slot: "search-autocomplete-clear-recent" },
                )}
              </div>
            ) : (
              <>
                {grouped.map((group) => (
                  <div
                    key={group.kind || "_"}
                    role="group"
                    aria-labelledby={group.label ? `${baseId}-g-${group.kind}` : undefined}
                    data-slot="search-autocomplete-group"
                    data-kind={group.kind || undefined}
                    className="not-first:mt-1"
                  >
                    {group.label ? (
                      <div
                        id={`${baseId}-g-${group.kind}`}
                        role="presentation"
                        className="px-2.5 pt-1.5 pb-1 text-caption text-muted-foreground"
                      >
                        {group.label}
                      </div>
                    ) : null}
                    {group.items.map((s) =>
                      renderOption(
                        { type: "suggestion", suggestion: s },
                        <>
                          {s.icon ?? group.icon ? (
                            <span className={iconSlot} aria-hidden="true" data-slot="search-autocomplete-icon">
                              {s.icon ?? group.icon}
                            </span>
                          ) : null}
                          <span className="grid min-w-0 flex-1">
                            <HighlightText
                              text={s.label}
                              query={resultQuery || trimmed}
                              tone={highlightTone}
                              className="truncate font-medium text-foreground"
                            />
                            {s.description ? (
                              <span data-slot="search-autocomplete-description" className="truncate text-caption text-muted-foreground">
                                {s.description}
                              </span>
                            ) : null}
                          </span>
                          {s.meta ? (
                            <span data-slot="search-autocomplete-meta" className="shrink-0 text-caption text-muted-foreground tabular-nums">
                              {s.meta}
                            </span>
                          ) : null}
                        </>,
                        { disabled: s.disabled },
                      ),
                    )}
                  </div>
                ))}
                {status === "error" &&
                  renderOption(
                    { type: "retry" },
                    <>
                      <span className={iconSlot} aria-hidden="true">
                        <ReloadIcon />
                      </span>
                      <span>{messages.retry}</span>
                    </>,
                    { slot: "search-autocomplete-retry" },
                  )}
                {wantsSuggestions && (
                  <div role="presentation" className={cn(grouped.length > 0 && "mt-1 border-t border-border pt-1")}>
                    {renderOption(
                      { type: "see-all" },
                      <>
                        <span className={iconSlot} aria-hidden="true">
                          <SearchIcon />
                        </span>
                        <span className="min-w-0 flex-1 truncate text-muted-foreground">{messages.seeAll(trimmed)}</span>
                        <ArrowRightIcon aria-hidden className="text-muted-foreground rtl:-scale-x-100" />
                      </>,
                      { slot: "search-autocomplete-see-all" },
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </form>
  );
}
