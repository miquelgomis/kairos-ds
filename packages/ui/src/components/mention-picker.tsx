"use client";

import * as React from "react";
import { PluginKey } from "@tiptap/pm/state";
import Mention from "@tiptap/extension-mention";
import type { AnyExtension } from "@tiptap/react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.tsx";
import { initialsOf } from "../lib/initials.ts";
import {
  createSuggestionRenderer,
  suggestionListClasses,
  suggestionOptionClasses,
  useActiveDescendant,
  useListKeys,
  type SuggestionListProps,
} from "./slash-command-menu.tsx";

export interface MentionItem {
  id: string;
  /** Inserted after the trigger: "@Ana López", "#Pricing". */
  label: string;
  /** A second line: a handle, a role, a page path. */
  description?: string;
  /** Picture URL; initials are drawn when it is missing. */
  avatar?: string;
  /** Any icon instead of an avatar (pages, channels). */
  icon?: React.ReactNode;
}

export interface MentionSource {
  /** The trigger: "@" for people, "#" for pages or tags. */
  char: string;
  /** Name of the list, read by screen readers: "People", "Pages". */
  label: string;
  /** Items for a query. May be async: the list shows "Searching" meanwhile. */
  items: (
    query: string
  ) => readonly MentionItem[] | Promise<readonly MentionItem[]>;
  /** People get round avatars; pages get their icon. Default "person" for "@", "page" otherwise. */
  kind?: "person" | "page";
  /** Strings of this list's picker and announcements, for translation. */
  labels?: Partial<MentionPickerLabels>;
}

export interface MentionPickerLabels {
  /** Name of the list; the `label` prop (or the source's label) wins. */
  suggestions: string;
  searching: string;
  noMatch: (query: string) => string;
  typeToSearch: string;
  /** Announced when results arrive; `list` is the source's label ("People"). */
  found: (count: number, list: string) => string;
  notFound: (list: string) => string;
}

export const defaultMentionPickerLabels: MentionPickerLabels = {
  suggestions: "Suggestions",
  searching: "Searching…",
  noMatch: (query) => `No match for “${query}”.`,
  typeToSearch: "Type to search.",
  found: (count, list) => `${count} ${list.toLowerCase()} found`,
  notFound: (list) => `No ${list.toLowerCase()} found`,
};

export interface MentionPickerProps
  extends Omit<React.ComponentProps<"div">, "onSelect"> {
  items: readonly MentionItem[];
  /** "People", "Pages". */
  label?: string;
  kind?: "person" | "page";
  query?: string;
  loading?: boolean;
  activeIndex?: number;
  onActiveIndexChange?: (index: number) => void;
  onSelect: (item: MentionItem) => void;
  /** Every string, for translation. Defaults in defaultMentionPickerLabels. */
  labels?: Partial<MentionPickerLabels>;
}

/**
 * The list behind "@" and "#": avatars or page icons, a second line, an
 * async "Searching" state and an empty state. The text field keeps focus.
 */
export function MentionPicker({
  items,
  label,
  kind = "person",
  query = "",
  loading = false,
  activeIndex = 0,
  onActiveIndexChange,
  onSelect,
  labels,
  className,
  id,
  ...props
}: MentionPickerProps) {
  const t: MentionPickerLabels = { ...defaultMentionPickerLabels, ...labels };
  const autoId = React.useId().replace(/[^\w-]/g, "");
  const listId = id ?? `mention-${autoId}`;
  return (
    <div
      data-slot="mention-picker"
      data-kind={kind}
      aria-busy={loading || undefined}
      className={cn(
        suggestionListClasses,
        "w-[min(18rem,calc(100vw-1rem))]",
        className
      )}
      {...props}
    >
      {items.length === 0 ? (
        <p
          data-slot="mention-picker-empty"
          className="px-2 py-2.5 text-body-sm text-muted-foreground"
        >
          {loading ? t.searching : query ? t.noMatch(query) : t.typeToSearch}
        </p>
      ) : (
        <div id={listId} role="listbox" aria-label={label ?? t.suggestions}>
          {items.map((item, index) => (
            <div
              key={item.id}
              id={`${listId}-opt-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              data-highlighted={index === activeIndex ? "" : undefined}
              data-slot="mention-picker-item"
              className={suggestionOptionClasses}
              onMouseDown={(event) => event.preventDefault()}
              onMouseMove={() =>
                index !== activeIndex && onActiveIndexChange?.(index)
              }
              onClick={() => onSelect(item)}
            >
              {kind === "person" && !item.icon ? (
                <Avatar size="sm" aria-hidden="true">
                  {item.avatar ? (
                    <AvatarImage src={item.avatar} alt="" />
                  ) : null}
                  <AvatarFallback>{initialsOf(item.label)}</AvatarFallback>
                </Avatar>
              ) : (
                <span
                  aria-hidden="true"
                  className="grid size-6 shrink-0 place-items-center text-muted-foreground [&_[data-icon]]:size-4 [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0"
                >
                  {item.icon ?? "#"}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{item.label}</span>
                {item.description ? (
                  <span className="block truncate text-caption text-muted-foreground">
                    {item.description}
                  </span>
                ) : null}
              </span>
            </div>
          ))}
          {loading ? (
            <p className="px-2 pt-1 pb-0.5 text-caption text-muted-foreground">
              {t.searching}
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}

function makePopup(source: MentionSource) {
  const kind = source.kind ?? (source.char === "@" ? "person" : "page");
  const t: MentionPickerLabels = { ...defaultMentionPickerLabels, ...source.labels };
  return function MentionPopup({
    items,
    query,
    command,
    editor,
    loading,
    ref,
  }: SuggestionListProps<MentionItem>) {
    const listId = `mention-${React.useId().replace(/[^\w-]/g, "")}`;
    const pick = (item: MentionItem | undefined) =>
      item && command({ id: item.id, label: item.label } as MentionItem);
    const [active, setActive] = useListKeys(
      items.length,
      (i) => pick(items[i]),
      ref
    );
    useActiveDescendant(
      editor,
      listId,
      items.length ? `${listId}-opt-${active}` : null
    );
    React.useEffect(() => {
      if (!loading)
        announce(items.length ? t.found(items.length, source.label) : t.notFound(source.label));
    }, [items.length, loading]);
    return (
      <MentionPicker
        id={listId}
        items={items}
        label={source.label}
        kind={kind}
        query={query}
        loading={loading}
        activeIndex={active}
        onActiveIndexChange={setActive}
        onSelect={pick}
        labels={source.labels}
      />
    );
  };
}

/**
 * Tiptap Mention configured with one suggestion list per trigger ("@" people,
 * "#" pages). Inserted mentions render as quiet chips with `data-type="mention"`.
 */
export function createMentionExtension(
  sources: readonly MentionSource[]
): AnyExtension {
  return Mention.configure({
    HTMLAttributes: { class: "kairos-mention" },
    deleteTriggerWithBackspace: true,
    suggestions: sources.map((source) => ({
      char: source.char,
      pluginKey: new PluginKey(`mention-${source.char}`),
      decorationClass: "kairos-suggestion",
      placement: "bottom-start" as const,
      offset: { mainAxis: 6 },
      debounce: 120,
      items: async ({ query }: { query: string }) =>
        [...(await source.items(query))].slice(0, 8),
      render: createSuggestionRenderer(makePopup(source)),
    })),
  });
}
