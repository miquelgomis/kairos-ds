"use client";

import * as React from "react";
import { Command as CommandPrimitive, useCommandState } from "cmdk";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { useFormReset } from "../lib/form-reset.ts";
import { CheckIcon, ChevronsUpDownIcon, CloseIcon, SearchIcon } from "../lib/icons.tsx";
import { omit } from "../lib/omit.ts";
import { menuItem } from "../lib/surface.ts";
import { useFieldControl } from "./field.tsx";
import { controlClasses } from "./input.tsx";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "./popover.tsx";

/**
 * Scores an option against the search: 0 hides it, higher sorts first.
 * `keywords` is `[label, ...option.keywords]`.
 */
export type ComboboxFilter = (value: string, search: string, keywords?: string[]) => number;

/** Lowercase, accent-free, single-spaced text: "Österreich" → "osterreich". */
export function normalizeSearchText(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
}

const wordStart = (text: string, query: string) => {
  let index = text.indexOf(query);
  while (index !== -1) {
    if (index === 0 || /[^\p{L}\p{N}]/u.test(text[index - 1]!)) return true;
    index = text.indexOf(query, index + 1);
  }
  return false;
};

/** How well one text matches: 1 starts with the query, 0.75 a word starts with it, 0.4 contains it (2+ characters), else 0. */
function textScore(text: string, query: string): number {
  if (!text) return 0;
  if (text.startsWith(query)) return 1;
  if (wordStart(text, query)) return 0.75;
  if (query.length >= 2 && text.includes(query)) return 0.4;
  // Several words: each must start a word somewhere ("new zea" → "New Zealand").
  const words = query.split(" ");
  if (words.length > 1 && words.every((word) => wordStart(text, word))) return 0.3;
  return 0;
}

/**
 * The default Combobox search. Accent- and case-insensitive; matches the
 * label and keywords by prefix, word prefix or (two characters or more)
 * substring, and the value by prefix. Prefix matches rank first and the
 * label outranks keywords. No fuzzy matching: "osterr" finds "Österreich",
 * not every option sharing those letters.
 */
export const comboboxFilter: ComboboxFilter = (value, search, keywords = []) => {
  const query = normalizeSearchText(search);
  if (!query) return 1;
  const [label = "", ...rest] = keywords;
  let best = textScore(normalizeSearchText(label), query);
  for (const keyword of rest) {
    if (best >= 1) break;
    best = Math.max(best, textScore(normalizeSearchText(keyword), query) * 0.9);
  }
  if (normalizeSearchText(value).startsWith(query)) best = Math.max(best, 0.6);
  return best;
};

export interface ComboboxOption {
  value: string;
  label: string;
  /** A second line in the list, e.g. a model's context size or a team's handle. */
  description?: string;
  /** Options with the same group are listed under one heading. */
  group?: string;
  /** Leading visual: an avatar, a flag, a provider logo. */
  icon?: React.ReactNode;
  /** Extra words the search matches, e.g. aliases. */
  keywords?: string[];
  disabled?: boolean;
}

interface ComboboxBaseProps
  extends Omit<React.ComponentProps<"button">, "value" | "defaultValue" | "onChange" | "children"> {
  options: readonly ComboboxOption[];
  /** Trigger text while nothing is selected. */
  placeholder?: string;
  /** Placeholder and accessible name of the search field. */
  searchPlaceholder?: string;
  /** Shown when the search matches nothing. */
  emptyText?: React.ReactNode;
  /** Custom row content. The check mark is drawn for you. */
  renderOption?: (option: ComboboxOption) => React.ReactNode;
  /** Trigger height. */
  size?: "sm" | "md" | "lg";
  /** Name for hidden inputs, for native form posts. */
  name?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Class for the popover surface. */
  contentClassName?: string;
  /**
   * Custom search scoring, `(value, search, keywords) => number` where
   * keywords is `[label, ...option.keywords]`; 0 hides, higher sorts first.
   * Default `comboboxFilter`: accent-insensitive prefix and substring match.
   */
  filter?: ComboboxFilter;
  /** Every string, for translation: placeholders, empty text, chips and announcements. placeholder, searchPlaceholder and emptyText win. Defaults in defaultComboboxLabels. */
  labels?: Partial<ComboboxLabels>;
}

export interface ComboboxLabels {
  placeholder: string;
  searchPlaceholder: string;
  emptyText: string;
  /** Multiple mode, after a pick; `count` is the selection size afterwards. */
  toggled: (option: string, added: boolean, count: number) => string;
  removed: (option: string) => string;
  /** Screen reader text of the multiple trigger (keep the trailing space). */
  selectedCount: (count: number) => string;
  /** Name of the chip list. */
  selected: string;
  remove: (option: string) => string;
}

export const defaultComboboxLabels: ComboboxLabels = {
  placeholder: "Select…",
  searchPlaceholder: "Search…",
  emptyText: "No matches.",
  toggled: (option, added, count) => `${option} ${added ? "added" : "removed"}. ${count} selected.`,
  removed: (option) => `${option} removed.`,
  selectedCount: (count) => `${count} selected. `,
  selected: "Selected",
  remove: (option) => `Remove ${option}`,
};

export interface ComboboxSingleProps extends ComboboxBaseProps {
  multiple?: false;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}

export interface ComboboxMultipleProps extends ComboboxBaseProps {
  multiple: true;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Most values that can be picked. Further options are disabled. */
  maxSelected?: number;
}

export type ComboboxProps = ComboboxSingleProps | ComboboxMultipleProps;

/** Icon hosts: SVGs and non-SVG icons wrapped in [data-icon] get a 16px box. */
const iconHost =
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:pointer-events-none [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4";

/** cmdk writes data-disabled="false" on enabled items, so drop menuItem's presence-based disabled styles; data-[disabled=true] below handles it. */
const itemBase = menuItem.replace(/data-disabled:\S+/g, "");

const sizes = { sm: "min-h-8 text-body-sm", md: "min-h-9 text-body-sm", lg: "min-h-11 text-body" } as const;

const tabbableSelector =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

/** Focuses the first tabbable element after `from` in document order (or `from` itself if none). */
function focusAfter(from: HTMLElement) {
  const all = Array.from(from.ownerDocument.querySelectorAll<HTMLElement>(tabbableSelector)).filter(
    (el) => el.tabIndex >= 0 && !el.closest("[hidden], [inert], [data-radix-popper-content-wrapper]"),
  );
  const next = all.find((el) => from.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING && !from.contains(el));
  (next ?? from).focus();
}

/**
 * cmdk computes the input's aria-activedescendant once, on mount, and gives the list its own id
 * whatever id it is passed. This keeps both pointers on the live elements: the input and the list
 * name the highlighted option, and the trigger controls the list cmdk rendered.
 */
function ComboboxAria({ listRef, triggerRef }: { listRef: React.RefObject<HTMLDivElement | null>; triggerRef: React.RefObject<HTMLButtonElement | null> }) {
  const value = useCommandState((state) => state.value);
  const search = useCommandState((state) => state.search);
  React.useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const trigger = triggerRef.current;
    trigger?.setAttribute("aria-controls", list.id);
    const item = value
      ? Array.from(list.querySelectorAll<HTMLElement>("[cmdk-item]")).find(
          (el) => el.dataset.value === value || el.dataset.value === encodeURIComponent(value),
        )
      : undefined;
    const input = list.closest("[cmdk-root]")?.querySelector<HTMLElement>("[cmdk-input]");
    for (const el of [input, list]) {
      if (!el) continue;
      if (item?.id) el.setAttribute("aria-activedescendant", item.id);
      else el.removeAttribute("aria-activedescendant");
    }
    return () => trigger?.removeAttribute("aria-controls");
  }, [value, search, listRef, triggerRef]);
  return null;
}

/**
 * A searchable select. Single mode looks and behaves like Select with a
 * search field; multiple mode keeps the picks as removable chips.
 */
export function Combobox(props: ComboboxProps) {
  const {
    options,
    placeholder: placeholderProp,
    searchPlaceholder: searchPlaceholderProp,
    emptyText: emptyTextProp,
    labels,
    renderOption,
    size = "md",
    name,
    open: openProp,
    onOpenChange,
    contentClassName,
    filter = comboboxFilter,
    className,
    disabled,
    multiple,
    ...rest
  } = props;
  const t: ComboboxLabels = { ...defaultComboboxLabels, ...labels };
  const placeholder = placeholderProp ?? t.placeholder;
  const searchPlaceholder = searchPlaceholderProp ?? t.searchPlaceholder;
  const emptyText = emptyTextProp ?? t.emptyText;
  // The selection props are read from `props` below, where their single/multiple types still narrow.
  const { maxSelected, ...triggerProps } = omit(rest as typeof rest & { maxSelected?: number }, ["value", "defaultValue", "onValueChange"]);
  const field = useFieldControl(triggerProps);
  const listLabelledBy = triggerProps["aria-labelledby"] ?? field["aria-labelledby"];
  const { "aria-label": ariaLabel, "aria-labelledby": ariaLabelledBy } = triggerProps;
  // The trigger gets the field wiring and the label; the wrapper only the rest.
  const wrapperProps = omit(triggerProps, ["id", "aria-describedby", "aria-invalid", "aria-label", "aria-labelledby"]);

  const [internal, setInternal] = React.useState<string[]>(() => {
    if (props.multiple) return props.defaultValue ?? [];
    return props.defaultValue != null ? [props.defaultValue] : [];
  });
  // A form reset brings an uncontrolled combobox back to defaultValue.
  const resetRef = useFormReset(() => {
    if (props.value !== undefined) return;
    if (props.multiple) setInternal(props.defaultValue ?? []);
    else setInternal(props.defaultValue != null ? [props.defaultValue] : []);
  });
  const requested: string[] = props.multiple
    ? (props.value ?? internal)
    : props.value !== undefined
      ? props.value === null
        ? []
        : [props.value]
      : internal;
  const setSelected = (next: string[]) => {
    if (props.value === undefined) setInternal(next);
    if (props.multiple) props.onValueChange?.(next);
    else props.onValueChange?.(next[0] ?? null);
  };

  const [openState, setOpenState] = React.useState(false);
  // Disabled while open (a form that starts sending): close, so nothing can still be picked.
  if (disabled && openState) setOpenState(false);
  const open = !disabled && (openProp ?? openState);
  const setOpen = (next: boolean) => {
    setOpenState(next);
    onOpenChange?.(next);
    if (!next) setSearch("");
  };
  const [search, setSearch] = React.useState("");
  const listRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  // The trigger is always there (name or not) and is form-associated, so the reset follows its form.
  const setTriggerRef = React.useCallback(
    (node: HTMLButtonElement | null) => {
      triggerRef.current = node;
      resetRef(node);
    },
    [resetRef],
  );
  const tabTarget = React.useRef<"trigger" | "next" | null>(null);

  const byValue = new Map(options.map((o) => [o.value, o]));
  // Only ids that are among the options count: a deleted (or not yet loaded) one is neither shown, nor
  // submitted, nor counted towards maxSelected. It shows up once its option arrives.
  const selected = requested.filter((v) => byValue.has(v));
  const selectedOptions = selected.map((v) => byValue.get(v)).filter((o): o is ComboboxOption => !!o);
  const groups = new Map<string, ComboboxOption[]>();
  for (const option of options) {
    const key = option.group ?? "";
    groups.set(key, [...(groups.get(key) ?? []), option]);
  }
  const full = multiple && maxSelected !== undefined && selected.length >= maxSelected;

  const toggle = (option: ComboboxOption) => {
    if (!multiple) {
      setSelected([option.value]);
      setOpen(false);
      return;
    }
    const has = selected.includes(option.value);
    setSelected(has ? selected.filter((v) => v !== option.value) : [...selected, option.value]);
    announce(t.toggled(option.label, !has, has ? selected.length - 1 : selected.length + 1));
  };
  const remove = (option: ComboboxOption) => {
    setSelected(selected.filter((v) => v !== option.value));
    announce(t.removed(option.label));
  };

  const trigger = (
    <PopoverTrigger asChild>
      <button
        ref={setTriggerRef}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        // Set to the list's real id by ComboboxAria while it is open.
        aria-controls={undefined}
        data-slot="combobox-trigger"
        data-placeholder={selectedOptions.length === 0 || undefined}
        disabled={disabled}
        onKeyDown={(event) => {
          // Like Select and the APG combobox: the arrows open the list from the closed trigger.
          if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
            event.preventDefault();
            setOpen(true);
            return;
          }
          if (multiple && !open && event.key === "Backspace" && selectedOptions.length > 0) {
            event.preventDefault();
            remove(selectedOptions[selectedOptions.length - 1]!);
          }
        }}
        className={cn(
          multiple
            ? cn("flex flex-1 items-center justify-between gap-2 self-stretch rounded-md px-1.5 text-start outline-none", selectedOptions.length ? "min-w-8" : "min-w-16")
            : cn(controlClasses, sizes[size], "flex items-center justify-between gap-2 px-3 text-start data-[state=open]:border-foreground read-only:bg-card read-only:shadow-xs", className),
          "data-placeholder:text-muted-foreground",
          iconHost,
        )}
        {...(multiple ? { "aria-label": ariaLabel, "aria-labelledby": ariaLabelledBy } : triggerProps)}
        {...field}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          {multiple ? (
            selectedOptions.length === 0 ? placeholder : <span className="sr-only">{t.selectedCount(selectedOptions.length)}</span>
          ) : selectedOptions[0] ? (
            <>
              {selectedOptions[0].icon}
              <span className="truncate">{selectedOptions[0].label}</span>
            </>
          ) : (
            placeholder
          )}
        </span>
        <ChevronsUpDownIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      </button>
    </PopoverTrigger>
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      {multiple ? (
        <PopoverAnchor asChild>
          <div
            data-slot="combobox"
            data-multiple=""
            data-disabled={disabled || undefined}
            onPointerDown={(event) => {
              if (event.target === event.currentTarget && !disabled) {
                event.preventDefault();
                triggerRef.current?.focus();
                setOpen(true);
              }
            }}
            className={cn(
              controlClasses,
              sizes[size],
              "flex flex-wrap items-center gap-1 px-1.5 py-1",
              // ring the whole group when the inner trigger or a chip has keyboard focus
              "has-focus-visible:border-ring has-focus-visible:outline-2 has-focus-visible:outline-solid has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
              "has-aria-invalid:border-destructive data-disabled:cursor-not-allowed data-disabled:opacity-50",
              className,
            )}
            {...(wrapperProps as React.ComponentProps<"div">)}
          >
            {selectedOptions.length > 0 && (
              <ul data-slot="combobox-chips" aria-label={t.selected} className="contents">
                {selectedOptions.map((option) => (
                  <li
                    key={option.value}
                    data-slot="combobox-chip"
                    className={cn("inline-flex h-6 max-w-full items-center gap-1 rounded-full bg-secondary ps-2.5 pe-0.5 text-caption font-semibold text-secondary-foreground animate-snap-in", iconHost, "[&_svg:not([class*='size-'])]:size-3.5")}
                  >
                    {option.icon}
                    <span className="truncate">{option.label}</span>
                    <button
                      type="button"
                      data-slot="combobox-chip-remove"
                      aria-label={t.remove(option.label)}
                      disabled={disabled}
                      onClick={() => {
                        remove(option);
                        triggerRef.current?.focus();
                      }}
                      className="grid size-5 place-content-center rounded-full text-muted-foreground pressable hover:bg-foreground/10 hover:text-foreground focus-ring"
                    >
                      <CloseIcon aria-hidden className="size-3" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {trigger}
          </div>
        </PopoverAnchor>
      ) : (
        trigger
      )}
      {name &&
        (selected.length ? selected : [""]).map((v, i) => <input key={i} type="hidden" name={name} value={v} disabled={disabled} />)}
      <PopoverContent
        data-slot="combobox-content"
        aria-label={ariaLabel ?? placeholder}
        align="start"
        onCloseAutoFocus={(event) => {
          const target = tabTarget.current;
          tabTarget.current = null;
          if (target === "next" && triggerRef.current) {
            event.preventDefault();
            focusAfter(triggerRef.current);
          }
        }}
        className={cn("w-(--radix-popover-trigger-width) min-w-56 p-0", contentClassName)}
      >
        <CommandPrimitive
          data-slot="combobox-command"
          label={searchPlaceholder}
          loop
          filter={filter}
          // Opens on the current value, so the highlighted option (cmdk's aria-selected) starts on it.
          defaultValue={selected[0]}
          className="flex flex-col"
        >
          <div data-slot="combobox-search" className="flex items-center gap-2 border-b border-border px-3">
            <SearchIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <CommandPrimitive.Input
              data-slot="combobox-input"
              value={search}
              onValueChange={setSearch}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              onKeyDown={(event) => {
                // Tab leaves the list instead of staying in it: close, then go on from the trigger.
                if (event.key === "Tab") {
                  event.preventDefault();
                  const back = event.shiftKey;
                  setOpen(false);
                  // Radix sends focus back to the trigger on close; onCloseAutoFocus redirects it.
                  tabTarget.current = back ? "trigger" : "next";
                  return;
                }
                if (multiple && event.key === "Backspace" && search === "" && selectedOptions.length > 0) {
                  remove(selectedOptions[selectedOptions.length - 1]!);
                }
              }}
              className="h-9 w-full bg-transparent text-body-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          <ComboboxAria listRef={listRef} triggerRef={triggerRef} />
          <CommandPrimitive.List
            ref={listRef}
            data-slot="combobox-list"
            // Named like the field: its aria-label, else its label (FieldLabel or aria-labelledby), else the placeholder.
            label={ariaLabel ?? (listLabelledBy || typeof placeholder !== "string" ? undefined : placeholder)}
            aria-labelledby={ariaLabel ? undefined : listLabelledBy}
            className="max-h-72 scroll-py-1.5 overflow-y-auto overscroll-contain p-1.5"
          >
            <CommandPrimitive.Empty data-slot="combobox-empty" className="py-6 text-center text-body-sm text-muted-foreground">
              {emptyText}
            </CommandPrimitive.Empty>
            {[...groups].map(([group, items]) => (
              <CommandPrimitive.Group
                key={group || "__ungrouped"}
                heading={group || undefined}
                data-slot="combobox-group"
                className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-caption [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted-foreground"
              >
                {items.map((option) => {
                  const checked = selected.includes(option.value);
                  return (
                    <CommandPrimitive.Item
                      key={option.value}
                      value={option.value}
                      keywords={[option.label, ...(option.keywords ?? [])]}
                      disabled={option.disabled || (full && !checked)}
                      onSelect={() => toggle(option)}
                      onMouseDown={(event) => event.preventDefault()}
                      data-slot="combobox-item"
                      data-state={checked ? "checked" : "unchecked"}
                      aria-checked={checked}
                      className={cn(
                        itemBase,
                        iconHost,
                        "pe-8 data-[state=checked]:font-semibold data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground",
                        "forced-colors:data-[selected=true]:forced-color-adjust-none forced-colors:data-[selected=true]:bg-[Highlight] forced-colors:data-[selected=true]:text-[HighlightText]",
                        "data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50",
                      )}
                    >
                      {renderOption ? (
                        renderOption(option)
                      ) : (
                        <>
                          {option.icon}
                          <span className="flex min-w-0 flex-col">
                            <span className="truncate">{option.label}</span>
                            {option.description && (
                              <span className="truncate text-caption font-normal text-muted-foreground">{option.description}</span>
                            )}
                          </span>
                        </>
                      )}
                      <CheckIcon
                        className={cn("absolute end-2.5 size-4 text-primary transition-opacity motion-press", checked ? "opacity-100" : "opacity-0")}
                      />
                    </CommandPrimitive.Item>
                  );
                })}
              </CommandPrimitive.Group>
            ))}
          </CommandPrimitive.List>
        </CommandPrimitive>
      </PopoverContent>
    </Popover>
  );
}
