"use client";

import * as React from "react";
import {
  DndContext,
  pointerWithin,
  rectIntersection,
  useDroppable,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { restrictToWindowEdges } from "@dnd-kit/modifiers";
import { CSS } from "@dnd-kit/utilities";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, SearchIcon } from "../lib/icons.tsx";
import { Input } from "./input.tsx";
import { SortableOverlay, layoutTransition, overlayClasses, placeholderClasses, useDragSensors, useFlip, type SortableId } from "./sortable.tsx";

export interface TransferItem {
  id: SortableId;
  label: string;
  description?: string;
  disabled?: boolean;
}

export type TransferSide = "source" | "target";

export interface TransferListProps<T extends TransferItem> extends Omit<React.ComponentProps<"div">, "onChange"> {
  /** Items not chosen yet. */
  source: T[];
  /** Items chosen, in their order. */
  target: T[];
  onChange: (source: T[], target: T[], detail: { ids: SortableId[]; to: TransferSide }) => void;
  sourceTitle?: string;
  targetTitle?: string;
  /** Show a search field above each list. Default true. */
  searchable?: boolean;
  /** Match an item against the search text. Default: label and description, case-insensitive. */
  filter?: (item: T, query: string) => boolean;
  /** Row content. Default: the label and description. */
  renderItem?: (item: T) => React.ReactNode;
  /** Every string, for translation: titles, buttons, counts, search, empty states and announcements. Defaults in defaultTransferListLabels. */
  labels?: Partial<TransferListLabels>;
}

export interface TransferListLabels {
  /** Titles; sourceTitle and targetTitle win. */
  sourceTitle: string;
  targetTitle: string;
  /** `first` is the label of the first item moved; `total` the size of `to` afterwards. */
  moved: (count: number, first: string, to: string, total: number) => string;
  /** `position` is 1-based. */
  position: (item: string, position: number, total: number) => string;
  pickedUp: (item: string) => string;
  notOverList: (item: string) => string;
  overList: (item: string, list: string) => string;
  dropped: (item: string) => string;
  droppedOutside: (item: string) => string;
  dragCancelled: (item: string) => string;
  dragInstructions: string;
  /** `filtered` when a search narrows the list. */
  moveAll: (to: string, filtered: boolean) => string;
  /** `count` is 0 when nothing is selected. */
  moveSelected: (count: number, to: string) => string;
  moveItems: string;
  /** Pane count while searching. */
  shownOf: (shown: number, total: number) => string;
  /** Screen reader word after the pane count. */
  countSelected: string;
  countItems: string;
  searchPlaceholder: (list: string) => string;
  search: (list: string) => string;
  noMatch: (query: string) => string;
  emptyTarget: string;
  emptySource: string;
}

export const defaultTransferListLabels: TransferListLabels = {
  sourceTitle: "Available",
  targetTitle: "Selected",
  moved: (count, first, to, total) => `${count === 1 ? first : `${count} items`} moved to ${to}. ${to} has ${total}.`,
  position: (item, position, total) => `${item}, position ${position} of ${total}.`,
  pickedUp: (item) => `Picked up ${item}.`,
  notOverList: (item) => `${item} is not over a list.`,
  overList: (item, list) => `${item} is over ${list}.`,
  dropped: (item) => `${item} dropped.`,
  droppedOutside: (item) => `${item} dropped outside the lists. Nothing moved.`,
  dragCancelled: (item) => `Move cancelled. ${item} stayed where it was.`,
  dragInstructions: "Press Space to select this item, then Enter or the move buttons to send it to the other list. Alt with Up or Down reorders it.",
  moveAll: (to, filtered) => `Move all ${filtered ? "shown " : ""}to ${to}`,
  moveSelected: (count, to) => (count ? `Move ${count} selected to ${to}` : `Move selected to ${to}`),
  moveItems: "Move items",
  shownOf: (shown, total) => `${shown} of ${total}`,
  countSelected: " selected",
  countItems: " items",
  searchPlaceholder: (list) => `Search ${list.toLowerCase()}`,
  search: (list) => `Search ${list}`,
  noMatch: (query) => `Nothing matches “${query}”.`,
  emptyTarget: "Nothing chosen yet. Drag items here or use the buttons.",
  emptySource: "Everything has been moved.",
};

const defaultFilter = (item: TransferItem, query: string) =>
  `${item.label} ${item.description ?? ""}`.toLowerCase().includes(query.trim().toLowerCase());

const paneKey = (side: TransferSide) => `pane:${side}`;
const optKey = (id: SortableId) => `opt:${id}`;

/**
 * Two lists and the buttons between them: pick what moves across. Select
 * rows with click or Space, then use the buttons, press Enter, or drag the
 * rows over. Alt with Up or Down reorders a row in its own list.
 */
export function TransferList<T extends TransferItem>({
  source,
  target,
  onChange,
  sourceTitle,
  targetTitle,
  searchable = true,
  filter = defaultFilter,
  renderItem,
  labels,
  className,
  ...props
}: TransferListProps<T>) {
  const t: TransferListLabels = { ...defaultTransferListLabels, ...labels };
  const [selected, setSelected] = React.useState<Record<TransferSide, Set<SortableId>>>({ source: new Set(), target: new Set() });
  const [query, setQuery] = React.useState<Record<TransferSide, string>>({ source: "", target: "" });
  const [active, setActive] = React.useState<{ id: SortableId; side: TransferSide; count: number } | null>(null);
  // Button, Enter and Alt+Arrow moves glide; a pointer reorder has already been shown by the drag.
  const glide = React.useRef(false);
  const nodes = React.useRef(new Map<SortableId, HTMLElement>());
  const sensors = useDragSensors();
  const lists = { source, target };
  const titles = { source: sourceTitle ?? t.sourceTitle, target: targetTitle ?? t.targetTitle };
  const other = (side: TransferSide): TransferSide => (side === "source" ? "target" : "source");
  const visible = (side: TransferSide) => lists[side].filter((i) => !query[side] || filter(i, query[side]));
  const sideOf = (id: SortableId): TransferSide | null =>
    source.some((i) => i.id === id) ? "source" : target.some((i) => i.id === id) ? "target" : null;

  useFlip(() => nodes.current.entries(), () => glide.current, [source, target]);

  const transfer = (from: TransferSide, ids: SortableId[], at?: number) => {
    const moving = lists[from].filter((i) => ids.includes(i.id) && !i.disabled);
    if (moving.length === 0) return;
    const remaining = lists[from].filter((i) => !moving.includes(i));
    const destination = [...lists[other(from)]];
    destination.splice(at ?? destination.length, 0, ...moving);
    glide.current = true;
    if (from === "source") onChange(remaining, destination, { ids: moving.map((i) => i.id), to: "target" });
    else onChange(destination, remaining, { ids: moving.map((i) => i.id), to: "source" });
    setSelected((s) => ({ ...s, [from]: new Set() }));
    announce(t.moved(moving.length, moving[0]!.label, titles[other(from)], destination.length));
  };

  const reorder = (side: TransferSide, id: SortableId, to: number, pointer = false) => {
    const list = lists[side];
    const from = list.findIndex((i) => i.id === id);
    if (from < 0 || to < 0 || to >= list.length || from === to) return;
    const next = arrayMove(list, from, to);
    glide.current = !pointer;
    if (side === "source") onChange(next, target, { ids: [id], to: "source" });
    else onChange(source, next, { ids: [id], to: "target" });
    announce(t.position(list[from]!.label, to + 1, list.length));
  };

  const toggle = (side: TransferSide, id: SortableId, mode: "toggle" | "only" | "add" = "toggle") =>
    setSelected((s) => {
      const next = new Set(mode === "only" ? [] : s[side]);
      if (mode === "add" || !s[side].has(id) || mode === "only") next.add(id);
      else next.delete(id);
      return { ...s, [side]: next };
    });

  // ── Pointer ──
  const collisionDetection: CollisionDetection = (args) => {
    const pointer = pointerWithin(args);
    const hits = pointer.length ? pointer : rectIntersection(args);
    const option = hits.find((h) => String(h.id).startsWith("opt:"));
    return option ? [option] : hits.slice(0, 1);
  };

  const onDragStart = ({ active: a }: DragStartEvent) => {
    const id = a.data.current?.id as SortableId;
    const side = sideOf(id)!;
    const count = selected[side].has(id) ? selected[side].size : 1;
    setActive({ id, side, count });
  };

  const onDragEnd = ({ over }: DragEndEvent) => {
    const drag = active;
    setActive(null);
    if (!drag || !over) return;
    const overKey = String(over.id);
    const toSide: TransferSide | null = overKey.startsWith("pane:")
      ? (overKey.slice(5) as TransferSide)
      : sideOf(over.data.current?.id as SortableId);
    if (!toSide) return;
    const overIndex = overKey.startsWith("opt:") ? lists[toSide].findIndex((i) => i.id === over.data.current?.id) : -1;
    if (toSide === drag.side) {
      if (overIndex >= 0) reorder(toSide, drag.id, overIndex, true);
      return;
    }
    const ids = selected[drag.side].has(drag.id) ? [...selected[drag.side]] : [drag.id];
    transfer(drag.side, ids, overIndex >= 0 ? overIndex : undefined);
  };

  const labelOf = (key: UniqueIdentifier) => {
    const id = String(key).slice(4);
    return [...source, ...target].find((i) => String(i.id) === id)?.label ?? id;
  };
  const announcements: Announcements = {
    onDragStart: ({ active: a }) => t.pickedUp(labelOf(a.id)),
    onDragOver: ({ active: a, over }) => {
      if (!over) return t.notOverList(labelOf(a.id));
      const k = String(over.id);
      const side = k.startsWith("pane:") ? (k.slice(5) as TransferSide) : sideOf(over.data.current?.id as SortableId);
      return side ? t.overList(labelOf(a.id), titles[side]) : undefined;
    },
    onDragEnd: ({ active: a, over }) => (over ? t.dropped(labelOf(a.id)) : t.droppedOutside(labelOf(a.id))),
    onDragCancel: ({ active: a }) => t.dragCancelled(labelOf(a.id)),
  };

  const activeItem = active ? lists[active.side].find((i) => i.id === active.id) : undefined;

  const pane = (side: TransferSide) => (
    <TransferPane
      side={side}
      title={titles[side]}
      items={lists[side]}
      visible={visible(side)}
      selected={selected[side]}
      query={query[side]}
      searchable={searchable}
      renderItem={renderItem}
      t={t}
      onQuery={(q) => setQuery((s) => ({ ...s, [side]: q }))}
      onToggle={(id, mode) => toggle(side, id, mode)}
      onSelectAll={(ids) => setSelected((s) => ({ ...s, [side]: new Set(ids) }))}
      onCommit={(ids) => transfer(side, ids)}
      onReorder={(id, to) => reorder(side, id, to)}
      registerNode={(id, el) => (el ? nodes.current.set(id, el) : nodes.current.delete(id))}
      focusNode={(id) => nodes.current.get(id)?.focus()}
    />
  );

  const moveButton = (from: TransferSide, all: boolean) => {
    const ids = all ? visible(from).filter((i) => !i.disabled).map((i) => i.id) : [...selected[from]];
    const disabled = ids.length === 0;
    const to = titles[other(from)];
    const Icon = from === "source" ? ChevronRightIcon : ChevronLeftIcon;
    return (
      <button
        type="button"
        data-slot="transfer-list-move"
        aria-disabled={disabled || undefined}
        aria-label={all ? t.moveAll(to, Boolean(query[from])) : t.moveSelected(ids.length, to)}
        onClick={() => !disabled && transfer(from, ids)}
        className={cn(
          "grid h-9 min-w-10 place-content-center rounded-full border border-input px-3 text-muted-foreground pressable focus-ring pointer-coarse:h-11",
          "hover:border-foreground hover:bg-accent hover:text-foreground aria-disabled:pointer-events-none aria-disabled:opacity-40",
        )}
      >
        <span className="flex max-md:rotate-90 rtl:-scale-x-100" aria-hidden="true">
          <Icon className="size-4" />
          {all && <Icon className="-ms-2.5 size-4" />}
        </span>
      </button>
    );
  };

  // A stable id from React keeps dnd-kit's aria-describedby the same on server and client (no hydration mismatch).
  const dndId = React.useId();
  return (
    <DndContext
      id={dndId}
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActive(null)}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: t.dragInstructions,
        },
      }}
    >
      <div
        data-slot="transfer-list"
        data-state={active ? "dragging" : "idle"}
        className={cn("grid items-stretch gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]", className)}
        {...props}
      >
        {pane("source")}
        <div data-slot="transfer-list-actions" role="group" aria-label={t.moveItems} className="flex items-center justify-center gap-2 md:flex-col">
          {moveButton("source", false)}
          {moveButton("source", true)}
          {moveButton("target", false)}
          {moveButton("target", true)}
        </div>
        {pane("target")}
      </div>
      <SortableOverlay activeId={active ? optKey(active.id) : null} modifiers={[restrictToWindowEdges]}>
        {active && activeItem ? (
          <div aria-hidden="true" className={cn(optionClasses, overlayClasses, "rounded-lg")}>
            <span className="min-w-0 flex-1 truncate">{activeItem.label}</span>
            {active.count > 1 && <span className="grid h-5 min-w-5 place-content-center rounded-full bg-foreground px-1.5 text-caption font-semibold text-background tabular-nums">{active.count}</span>}
          </div>
        ) : null}
      </SortableOverlay>
    </DndContext>
  );
}

const optionClasses = cn(
  "relative flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-body-sm outline-none select-none",
  "[&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0",
  "cursor-default touch-manipulation [-webkit-touch-callout:none] transition-colors motion-hover",
);

interface PaneProps<T extends TransferItem> {
  side: TransferSide;
  title: string;
  items: T[];
  visible: T[];
  selected: Set<SortableId>;
  query: string;
  searchable: boolean;
  renderItem?: (item: T) => React.ReactNode;
  t: TransferListLabels;
  onQuery: (q: string) => void;
  onToggle: (id: SortableId, mode?: "toggle" | "only" | "add") => void;
  onSelectAll: (ids: SortableId[]) => void;
  onCommit: (ids: SortableId[]) => void;
  onReorder: (id: SortableId, to: number) => void;
  registerNode: (id: SortableId, el: HTMLElement | null) => void;
  /** Focuses an option in either pane (after a move empties this one). */
  focusNode: (id: SortableId) => void;
}

function TransferPane<T extends TransferItem>({
  side,
  title,
  items,
  visible,
  selected,
  query,
  searchable,
  renderItem,
  t,
  onQuery,
  onToggle,
  onSelectAll,
  onCommit,
  onReorder,
  registerNode,
  focusNode,
}: PaneProps<T>) {
  const id = React.useId();
  const [focused, setFocused] = React.useState<SortableId | null>(null);
  const refs = React.useRef(new Map<SortableId, HTMLElement>());
  const anchor = React.useRef<SortableId | null>(null);
  const { setNodeRef, isOver } = useDroppable({ id: paneKey(side) });
  const current = visible.some((i) => i.id === focused) ? focused : (visible[0]?.id ?? null);

  const focusItem = (itemId: SortableId | undefined) => {
    if (itemId === undefined) return;
    setFocused(itemId);
    refs.current.get(itemId)?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>, item: T) => {
    const index = visible.findIndex((i) => i.id === item.id);
    const key = event.key;
    if (event.altKey && (key === "ArrowUp" || key === "ArrowDown")) {
      event.preventDefault();
      const full = items.findIndex((i) => i.id === item.id);
      onReorder(item.id, full + (key === "ArrowUp" ? -1 : 1));
      requestAnimationFrame(() => refs.current.get(item.id)?.focus());
      return;
    }
    const step = key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : 0;
    if (step) {
      event.preventDefault();
      const next = visible[Math.max(0, Math.min(visible.length - 1, index + step))];
      if (next && event.shiftKey && !next.disabled) onToggle(next.id, "add");
      focusItem(next?.id);
    } else if (key === "Home" || key === "End") {
      event.preventDefault();
      focusItem((key === "Home" ? visible[0] : visible[visible.length - 1])?.id);
    } else if (key === " ") {
      event.preventDefault();
      if (!item.disabled) onToggle(item.id);
      anchor.current = item.id;
    } else if (key === "Enter") {
      event.preventDefault();
      const ids = selected.size > 0 ? [...selected] : [item.id];
      const moves = (i: T) => ids.includes(i.id) && !i.disabled;
      if (!visible.some(moves)) return;
      // Focus stays in this pane on the next item that stays (or the one before); with none left, it follows the move.
      const stay = !moves(item) ? item : visible.slice(index + 1).find((i) => !moves(i)) ?? visible.slice(0, index).reverse().find((i) => !moves(i));
      const follow = moves(item) ? item.id : ids.find((x) => visible.some((i) => i.id === x && moves(i)))!;
      const from = event.currentTarget;
      onCommit(ids);
      requestAnimationFrame(() => {
        // Only take focus back if the move lost it (focus went to body); never steal it from where the person went since.
        const now = document.activeElement;
        if (now && now !== document.body && now !== from) return;
        if (stay && refs.current.has(stay.id)) focusItem(stay.id);
        else focusNode(follow);
      });
    } else if ((event.metaKey || event.ctrlKey) && key.toLowerCase() === "a") {
      event.preventDefault();
      onSelectAll(visible.filter((i) => !i.disabled).map((i) => i.id));
    }
  };

  const shown = visible.length;
  const total = items.length;

  return (
    <section
      data-slot="transfer-list-pane"
      data-side={side}
      aria-labelledby={`${id}-title`}
      className="flex min-h-72 min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground"
    >
      <header className="flex items-baseline justify-between gap-2 border-b border-border px-4 py-3">
        <h3 id={`${id}-title`} className="font-display text-heading-4 text-foreground">
          {title}
        </h3>
        <span data-slot="transfer-list-count" className="text-caption font-medium text-muted-foreground tabular-nums">
          {selected.size > 0 ? `${selected.size}/` : ""}
          {query ? t.shownOf(shown, total) : total}
          <span className="sr-only">{selected.size > 0 ? t.countSelected : t.countItems}</span>
        </span>
      </header>
      {searchable && (
        <div className="border-b border-border p-2">
          {/* A plain search field, not a search landmark: two panes must not add two unnamed landmarks. */}
          <div className="relative">
            <SearchIcon aria-hidden="true" className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(event) => onQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape" && query) {
                  event.preventDefault();
                  onQuery("");
                }
              }}
              placeholder={t.searchPlaceholder(title)}
              aria-label={t.search(title)}
              autoComplete="off"
              className="h-9 rounded-full ps-9"
            />
          </div>
        </div>
      )}
      <SortableContext items={visible.map((i) => optKey(i.id))} strategy={verticalListSortingStrategy}>
        <ul
          ref={setNodeRef}
          role="listbox"
          aria-multiselectable="true"
          aria-labelledby={`${id}-title`}
          data-slot="transfer-list-options"
          data-over={isOver || undefined}
          className={cn(
            "flex min-h-24 flex-1 flex-col gap-px overflow-y-auto p-1.5 transition-colors motion-hover",
            "data-over:bg-foreground/[0.06] data-over:outline-2 data-over:-outline-offset-4 data-over:outline-dashed data-over:outline-input",
          )}
        >
          {visible.map((item) => (
            <TransferOption
              key={String(item.id)}
              item={item}
              selected={selected.has(item.id)}
              tabbable={current === item.id}
              renderItem={renderItem}
              register={(el) => {
                if (el) refs.current.set(item.id, el);
                else refs.current.delete(item.id);
                registerNode(item.id, el);
              }}
              onFocus={() => setFocused(item.id)}
              onClick={(event) => {
                if (item.disabled) return;
                if (event.shiftKey && anchor.current !== null) {
                  const a = visible.findIndex((i) => i.id === anchor.current);
                  const b = visible.findIndex((i) => i.id === item.id);
                  onSelectAll(visible.slice(Math.min(a, b), Math.max(a, b) + 1).filter((i) => !i.disabled).map((i) => i.id));
                } else {
                  onToggle(item.id, event.metaKey || event.ctrlKey ? "toggle" : selected.has(item.id) && selected.size === 1 ? "toggle" : "only");
                  anchor.current = item.id;
                }
              }}
              onKeyDown={(event) => onKeyDown(event, item)}
            />
          ))}
          {visible.length === 0 && (
            <li role="presentation" className="grid flex-1 place-content-center px-3 py-6 text-center text-caption text-muted-foreground">
              {query ? t.noMatch(query) : side === "target" ? t.emptyTarget : t.emptySource}
            </li>
          )}
        </ul>
      </SortableContext>
    </section>
  );
}

function TransferOption<T extends TransferItem>({
  item,
  selected,
  tabbable,
  renderItem,
  register,
  onFocus,
  onClick,
  onKeyDown,
}: {
  item: T;
  selected: boolean;
  tabbable: boolean;
  renderItem?: (item: T) => React.ReactNode;
  register: (el: HTMLElement | null) => void;
  onFocus: () => void;
  onClick: (event: React.MouseEvent<HTMLElement>) => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => void;
}) {
  const sortable = useSortable({ id: optKey(item.id), data: { id: item.id }, disabled: item.disabled });
  return (
    <li
      ref={(el) => {
        sortable.setNodeRef(el);
        register(el);
      }}
      role="option"
      aria-selected={selected}
      aria-disabled={item.disabled || undefined}
      tabIndex={tabbable ? 0 : -1}
      data-slot="transfer-list-option"
      data-state={sortable.isDragging ? "placeholder" : selected ? "selected" : "idle"}
      style={{ transform: CSS.Translate.toString(sortable.transform), transition: layoutTransition(sortable.transition) }}
      className={cn(
        optionClasses,
        "focus-ring hover:bg-accent hover:text-accent-foreground aria-selected:bg-highlight/20 aria-disabled:opacity-50",
        sortable.isDragging && placeholderClasses("y"),
      )}
      {...sortable.listeners}
      onFocus={onFocus}
      onClick={onClick}
      onKeyDown={onKeyDown}
    >
      <span
        aria-hidden="true"
        className={cn(
          "grid size-4 shrink-0 place-content-center rounded-sm border border-input bg-background transition-colors motion-hover",
          selected && "border-primary bg-primary text-primary-foreground",
        )}
      >
        {selected && <CheckIcon className="size-3 animate-snap-in" />}
      </span>
      <span className="grid min-w-0 flex-1">
        {renderItem ? (
          renderItem(item)
        ) : (
          <>
            <span className="truncate">{item.label}</span>
            {item.description && <span className="truncate text-caption text-muted-foreground">{item.description}</span>}
          </>
        )}
      </span>
    </li>
  );
}
