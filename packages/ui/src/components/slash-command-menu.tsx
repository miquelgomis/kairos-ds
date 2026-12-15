"use client";

import * as React from "react";
import {
  Extension,
  ReactRenderer,
  type Editor,
  type Range,
} from "@tiptap/react";
import { PluginKey } from "@tiptap/pm/state";
import Suggestion, {
  type SuggestionOptions,
  type SuggestionProps,
} from "@tiptap/suggestion";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { popoverSurface } from "../lib/surface.ts";
import { useLocale } from "./locale-provider.tsx";
import { scrollRegionFocus, useScrollRegion } from "./scroll-area.tsx";
import {
  commandAllowed,
  editorCommands,
  type EditorCommandId,
  type EditorFeatures,
} from "./rich-text-editor.tsx";

export interface SlashCommandItem {
  id: string;
  label: string;
  description?: string;
  /** Any icon: lucide, an inline SVG, an icon-font span, an <img>. */
  icon?: React.ReactNode;
  /** Heading the item is listed under. */
  group: string;
  /** Extra words the filter matches. */
  keywords?: readonly string[];
  /** The Markdown a writer could type instead, shown at the end of the row. */
  hint?: string;
  /** Runs after the "/query" text has been removed. */
  run: (editor: Editor) => void;
}

const groupOf: Partial<Record<EditorCommandId, string>> = {
  image: "Media",
  embed: "Media",
  table: "Advanced",
  codeBlock: "Advanced",
  horizontalRule: "Advanced",
};

/** The built-in blocks, grouped, filtered by the editor's features. */
export function defaultSlashCommandItems(
  features: EditorFeatures
): SlashCommandItem[] {
  const ids: EditorCommandId[] = [
    "paragraph",
    "heading2",
    "heading3",
    "heading4",
    "bulletList",
    "orderedList",
    "taskList",
    "blockquote",
    "image",
    "embed",
    "table",
    "codeBlock",
    "horizontalRule",
  ];
  if (features.headings !== false && features.headings.includes(1))
    ids.splice(1, 0, "heading1");
  return ids
    .filter((id) => commandAllowed(id, features))
    .map((id) => {
      const c = editorCommands[id];
      return {
        id,
        label: c.label,
        description: c.description,
        icon: c.icon,
        group: groupOf[id] ?? "Basic blocks",
        keywords: c.keywords,
        hint: c.markdown?.trim(),
        run: c.run,
      };
    });
}

/** Rank items for a query: label prefix, then word prefix, then anywhere, then keywords. */
export function filterSlashCommandItems<
  T extends { label: string; keywords?: readonly string[]; id: string }
>(items: readonly T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...items];
  const score = (it: T) => {
    const label = it.label.toLowerCase();
    if (label.startsWith(q)) return 4;
    if (label.split(/\s+/).some((w) => w.startsWith(q))) return 3;
    if (label.includes(q)) return 2;
    if (
      it.keywords?.some((k) => k.toLowerCase().startsWith(q)) ||
      it.id.toLowerCase().startsWith(q)
    )
      return 1;
    return 0;
  };
  return items
    .map((it, i) => ({ it, s: score(it), i }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.it);
}

/* -------------------------------------------------------------------------------------------------
 * A suggestion popup rendered by React and positioned by the suggestion plugin
 * -----------------------------------------------------------------------------------------------*/

export interface SuggestionListHandle {
  onKeyDown: (event: KeyboardEvent) => boolean;
}

export type SuggestionListProps<I> = SuggestionProps<I, I> & {
  ref?: React.Ref<SuggestionListHandle>;
};

/** The `render` option for a Tiptap suggestion: mounts `Component` in a floating element next to the caret. */
export function createSuggestionRenderer<I>(
  Component: React.ComponentType<SuggestionListProps<I>>
): NonNullable<SuggestionOptions<I, I>["render"]> {
  return () => {
    let renderer: ReactRenderer<
      SuggestionListHandle,
      SuggestionListProps<I>
    > | null = null;
    let unmount: (() => void) | null = null;
    return {
      onStart: (props) => {
        renderer = new ReactRenderer(Component, {
          props,
          editor: props.editor,
          className: "z-50",
        });
        unmount = props.mount(renderer.element);
      },
      onUpdate: (props) => renderer?.updateProps(props),
      onKeyDown: ({ event }) =>
        event.key === "Escape"
          ? false
          : renderer?.ref?.onKeyDown(event) ?? false,
      onExit: () => {
        unmount?.();
        renderer?.destroy();
        unmount = null;
        renderer = null;
      },
    };
  };
}

/** Points the editor's textbox at the highlighted option while a suggestion list is open. */
export function useActiveDescendant(
  editor: Editor,
  listId: string,
  optionId: string | null
) {
  React.useEffect(() => {
    const dom = editor.view.dom;
    dom.setAttribute("aria-controls", listId);
    return () => {
      dom.removeAttribute("aria-controls");
      dom.removeAttribute("aria-activedescendant");
    };
  }, [editor, listId]);
  React.useEffect(() => {
    const dom = editor.view.dom;
    if (optionId) dom.setAttribute("aria-activedescendant", optionId);
    else dom.removeAttribute("aria-activedescendant");
  }, [editor, optionId]);
}

/** Up, Down, Enter and Tab for a list of `count` rows. */
export function useListKeys(
  count: number,
  onPick: (index: number) => void,
  ref: React.Ref<SuggestionListHandle> | undefined
) {
  const [active, setActive] = React.useState(0);
  // A new list starts again from the top.
  const [listCount, setListCount] = React.useState(count);
  if (count !== listCount) {
    setListCount(count);
    setActive(0);
  }
  React.useImperativeHandle(ref, () => ({
    onKeyDown: (event) => {
      if (!count) return false;
      if (event.key === "ArrowDown") {
        setActive((i) => (i + 1) % count);
        return true;
      }
      if (event.key === "ArrowUp") {
        setActive((i) => (i - 1 + count) % count);
        return true;
      }
      if (event.key === "Home") {
        setActive(0);
        return true;
      }
      if (event.key === "End") {
        setActive(count - 1);
        return true;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        onPick(active);
        return true;
      }
      return false;
    },
  }));
  return [active, setActive] as const;
}

export const suggestionListClasses = cn(
  popoverSurface,
  "max-h-[min(22rem,60vh)] w-[min(20rem,calc(100vw-1rem))] overflow-y-auto p-1.5 animate-enter-popover"
);

export const suggestionOptionClasses = cn(
  "flex w-full cursor-default items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-body-sm outline-none select-none",
  "transition-colors motion-hover data-highlighted:bg-accent data-highlighted:text-accent-foreground"
);

/* -------------------------------------------------------------------------------------------------
 * The slash menu
 * -----------------------------------------------------------------------------------------------*/

export interface SlashCommandMenuLabels {
  /** Name of the list. */
  insertBlock: string;
  /** Shown when nothing matches; `query` is the text after "/". */
  noMatch: (query: string) => string;
  /** Announced as the list filters. `fmt` formats a number in the locale. */
  count: (count: number, fmt: (n: number) => string) => string;
  noMatchAnnouncement: string;
}

export const defaultSlashCommandMenuLabels: SlashCommandMenuLabels = {
  insertBlock: "Insert block",
  noMatch: (query) => `No blocks match “${query}”.`,
  count: (n, f) => `${f(n)} block${n === 1 ? "" : "s"}`,
  noMatchAnnouncement: "No blocks match",
};

export interface SlashCommandMenuProps
  extends Omit<React.ComponentProps<"div">, "children" | "onSelect"> {
  items: readonly SlashCommandItem[];
  /** The text after "/". */
  query?: string;
  /** Called with the chosen item. */
  onSelect: (item: SlashCommandItem) => void;
  /** Index of the highlighted row (controlled). */
  activeIndex?: number;
  onActiveIndexChange?: (index: number) => void;
  /** Every string, for translation. Defaults in defaultSlashCommandMenuLabels. */
  labels?: Partial<SlashCommandMenuLabels>;
}

/**
 * The block list itself: grouped rows with icon, label, description and the
 * Markdown shortcut. The editor keeps focus; the list follows
 * aria-activedescendant. Usable outside an editor for previews and tests.
 */
export function SlashCommandMenu({
  items,
  query = "",
  onSelect,
  activeIndex = 0,
  onActiveIndexChange,
  labels: labelsProp,
  className,
  id,
  ...props
}: SlashCommandMenuProps) {
  const t = { ...defaultSlashCommandMenuLabels, ...labelsProp };
  const autoId = React.useId().replace(/[^\w-]/g, "");
  const listId = id ?? `slash-${autoId}`;
  const groups: {
    name: string;
    rows: { item: SlashCommandItem; index: number }[];
  }[] = [];
  items.forEach((item, index) => {
    let g = groups.find((x) => x.name === item.group);
    if (!g) groups.push((g = { name: item.group, rows: [] }));
    g.rows.push({ item, index });
  });
  const listRef = React.useRef<HTMLDivElement>(null);
  // Keyboard users who reach a long list outside the editor can scroll it.
  const region = useScrollRegion(listRef, { axis: "y", label: t.insertBlock });
  React.useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  return (
    <div
      ref={listRef}
      data-slot="slash-command-menu"
      {...region}
      className={cn(suggestionListClasses, scrollRegionFocus, className)}
      {...props}
    >
      {items.length === 0 ? (
        <p
          data-slot="slash-command-menu-empty"
          className="px-2 py-3 text-body-sm text-muted-foreground"
        >
          {t.noMatch(query)}
        </p>
      ) : (
        <div id={listId} role="listbox" aria-label={t.insertBlock}>
          {groups.map((g, gi) => (
            <div
              key={g.name}
              role="group"
              aria-labelledby={`${listId}-g${gi}`}
              data-slot="slash-command-menu-group"
              className="not-first:mt-1.5"
            >
              <div
                id={`${listId}-g${gi}`}
                className="px-2 pt-1.5 pb-1 text-caption font-semibold text-muted-foreground"
              >
                {g.name}
              </div>
              {g.rows.map(({ item, index }) => (
                <div
                  key={item.id}
                  id={`${listId}-opt-${index}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  data-index={index}
                  data-slot="slash-command-menu-item"
                  data-highlighted={index === activeIndex ? "" : undefined}
                  className={suggestionOptionClasses}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseMove={() =>
                    index !== activeIndex && onActiveIndexChange?.(index)
                  }
                  onClick={() => onSelect(item)}
                >
                  <span
                    aria-hidden="true"
                    className="grid size-8 shrink-0 place-items-center rounded-md border border-border bg-background text-foreground [&_[data-icon]]:size-4 [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0"
                  >
                    {item.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">
                      {item.label}
                    </span>
                    {item.description ? (
                      <span className="block truncate text-caption text-muted-foreground">
                        {item.description}
                      </span>
                    ) : null}
                  </span>
                  {item.hint ? (
                    <span className="shrink-0 font-mono text-caption text-muted-foreground">
                      {item.hint}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SlashCommandPopup({
  items,
  query,
  command,
  editor,
  ref,
  labels,
}: SuggestionListProps<SlashCommandItem> & { labels?: Partial<SlashCommandMenuLabels> }) {
  const t = { ...defaultSlashCommandMenuLabels, ...labels };
  const { locale } = useLocale();
  const wording = React.useRef({ t, locale });
  wording.current = { t, locale };
  const listId = `slash-${React.useId().replace(/[^\w-]/g, "")}`;
  const [active, setActive] = useListKeys(
    items.length,
    (i) => items[i] && command(items[i]),
    ref
  );
  useActiveDescendant(
    editor,
    listId,
    items.length ? `${listId}-opt-${active}` : null
  );
  React.useEffect(() => {
    const { t: w, locale: l } = wording.current;
    announce(
      items.length
        ? w.count(items.length, (n) => formatNumber(n, l))
        : w.noMatchAnnouncement
    );
  }, [items.length]);
  return (
    <SlashCommandMenu
      id={listId}
      items={items}
      query={query}
      activeIndex={active}
      onActiveIndexChange={setActive}
      onSelect={(item) => command(item)}
      labels={labels}
    />
  );
}

export interface SlashCommandOptions {
  /** Every item the menu offers; the query filters them. */
  items: readonly SlashCommandItem[];
  /** The trigger character. Default "/". */
  char: string;
  /** The menu's strings, for translation. Defaults in defaultSlashCommandMenuLabels. */
  labels?: Partial<SlashCommandMenuLabels>;
}

/**
 * Tiptap extension: "/" at the start of a word opens the block menu. Arrow
 * keys move, Enter or Tab inserts, Escape closes and keeps the text.
 */
export const SlashCommand = Extension.create<SlashCommandOptions>({
  name: "slashCommand",
  addOptions() {
    return { items: [], char: "/" };
  },
  addProseMirrorPlugins() {
    const options = this.options;
    return [
      Suggestion<SlashCommandItem, SlashCommandItem>({
        editor: this.editor,
        pluginKey: new PluginKey("slashCommand"),
        char: options.char,
        allowedPrefixes: [" ", " "],
        decorationClass: "kairos-suggestion",
        placement: "bottom-start",
        offset: { mainAxis: 6 },
        allow: ({ editor }) =>
          !editor.isActive("codeBlock") && !editor.isActive("code"),
        items: ({ query }) => filterSlashCommandItems(options.items, query),
        command: ({
          editor,
          range,
          props: item,
        }: {
          editor: Editor;
          range: Range;
          props: SlashCommandItem;
        }) => {
          editor.chain().focus().deleteRange(range).run();
          item.run(editor);
        },
        render: createSuggestionRenderer<SlashCommandItem>((props) => (
          <SlashCommandPopup {...props} labels={options.labels} />
        )),
      }),
    ];
  },
});
