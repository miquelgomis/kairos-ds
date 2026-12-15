"use client";

import * as React from "react";
import {
  DndContext,
  closestCenter,
  getFirstCollision,
  pointerWithin,
  rectIntersection,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, horizontalListSortingStrategy, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { restrictToWindowEdges } from "@dnd-kit/modifiers";
import { CSS } from "@dnd-kit/utilities";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { PlusIcon } from "../lib/icons.tsx";
import { DragHandle } from "./drag-handle.tsx";
import { useLocale } from "./locale-provider.tsx";
import {
  DndInstructions,
  SortableOverlay,
  layoutTransition,
  liftedClasses,
  overlayClasses,
  placeholderClasses,
  sortableInstructions,
  useDragSensors,
  useDndAttributes,
  useFlip,
  type SortableId,
} from "./sortable.tsx";

export interface KanbanColumnData<T extends { id: SortableId }> {
  id: SortableId;
  title: string;
  items: T[];
  /** Work-in-progress limit. The count turns to a warning past it; drops are still allowed. */
  limit?: number;
}

export interface KanbanMoveDetail {
  type: "card" | "column";
  id: SortableId;
  from: { column: SortableId; index: number };
  to: { column: SortableId; index: number };
  source: "pointer" | "keyboard";
}

export interface KanbanProps<T extends { id: SortableId }> extends Omit<React.ComponentProps<"div">, "onChange" | "children"> {
  columns: KanbanColumnData<T>[];
  /** Called once per drop with the whole board. A drag previews internally and commits here. */
  onChange: (columns: KanbanColumnData<T>[], detail: KanbanMoveDetail) => void;
  /** The card's content. Wrap it in KanbanCardTitle and friends, or render your own. */
  renderCard: (item: T, column: KanbanColumnData<T>) => React.ReactNode;
  /** Names a card in announcements. Default: `item.title`, else the id. */
  getCardLabel?: (item: T) => string;
  /** Shows "Add card" at the foot of each column. */
  onAddCard?: (columnId: SortableId) => void;
  /** Actions for a column header (a menu, a filter). */
  renderColumnActions?: (column: KanbanColumnData<T>) => React.ReactNode;
  /** Let people reorder columns. Default true. */
  reorderColumns?: boolean;
  /** Text in an empty column. Default "No cards". */
  emptyText?: React.ReactNode;
  /** Accessible name of the board. Default labels.board ("Board"). */
  "aria-label"?: string;
  /** Every spoken string and button name, for translation; numbers arrive formatted in the locale. Defaults in defaultKanbanLabels. */
  labels?: Partial<KanbanLabels>;
}

/** Words the Kanban speaks and shows. `card` is the card's label, `column` a column title; numbers formatted. */
export interface KanbanLabels {
  /** Spoken once when a grip gets focus. */
  instructions: string;
  board: string;
  /** Text in an empty column, when `emptyText` is not given. */
  empty: string;
  pickedUpCard: (card: string, column: string, index: string, total: string) => string;
  pickedUpColumn: (column: string, index: string, total: string) => string;
  /** A keyboard step of a column, or of a card in its own column. */
  columnMoved: (column: string, index: string, total: string) => string;
  cardMoved: (card: string, index: string, total: string) => string;
  cardMovedTo: (card: string, column: string, index: string, total: string) => string;
  edgeColumn: (column: string, edge: "first" | "last") => string;
  cardDropped: (card: string, column: string, index: string, total: string) => string;
  columnDropped: (column: string, index: string, total: string) => string;
  cardCancelled: (card: string, column: string) => string;
  columnCancelled: (column: string, index: string) => string;
  /** Added after a move or drop into a column over its limit (start it with a space). */
  overLimit: (column: string, count: string, limit: string) => string;
  /** Pointer drags: `name` from cardName / columnName, `where` from cardPlace / columnPlace (undefined outside the board). */
  columnName: (column: string) => string;
  cardPlace: (column: string, index: string, total: string) => string;
  columnPlace: (index: string, total: string) => string;
  dragStart: (name: string, where: string) => string;
  dragOver: (name: string, where?: string) => string;
  dragEnd: (name: string, where?: string) => string;
  dragCancel: (name: string) => string;
  /** After the count badge, for screen readers: " cards, limit 5, over the limit". */
  count: (limit: string | undefined, over: boolean) => string;
  moveColumn: (column: string) => string;
  moveCard: (card: string) => string;
  addCard: string;
  /** After "Add card", for screen readers: " to Doing". */
  addCardTo: (column: string) => string;
}

export const defaultKanbanLabels: KanbanLabels = {
  instructions: sortableInstructions,
  board: "Board",
  empty: "No cards",
  pickedUpCard: (card, column, i, n) =>
    `Picked up ${card}, in ${column}, position ${i} of ${n}. Up and Down move it within the column, Left and Right to another column. Space drops it, Escape cancels.`,
  pickedUpColumn: (column, i, n) => `Picked up column ${column}, position ${i} of ${n}. Left and Right move it. Space drops it, Escape cancels.`,
  columnMoved: (column, i, n) => `Column ${column}, position ${i} of ${n}.`,
  cardMoved: (card, i, n) => `${card}, position ${i} of ${n}.`,
  cardMovedTo: (card, column, i, n) => `${card} moved to ${column}, position ${i} of ${n}.`,
  edgeColumn: (column, edge) => `${column} is the ${edge} column.`,
  cardDropped: (card, column, i, n) => `${card} dropped in ${column}, position ${i} of ${n}.`,
  columnDropped: (column, i, n) => `Column ${column} dropped at position ${i} of ${n}.`,
  cardCancelled: (card, column) => `Move cancelled. ${card} is back in ${column}.`,
  columnCancelled: (column, i) => `Move cancelled. Column ${column} is back at position ${i}.`,
  overLimit: (column, count, limit) => ` ${column} is over its limit: ${count} of ${limit}.`,
  columnName: (column) => `column ${column}`,
  cardPlace: (column, i, n) => `${column}, position ${i} of ${n}`,
  columnPlace: (i, n) => `position ${i} of ${n}`,
  dragStart: (name, where) => `Picked up ${name}, in ${where}.`,
  dragOver: (name, where) => (where !== undefined ? `${name} is in ${where}.` : `${name} is outside the board.`),
  dragEnd: (name, where) => (where !== undefined ? `${name} dropped in ${where}.` : `${name} dropped. Nothing moved.`),
  dragCancel: (name) => `Move cancelled. ${name} is back where it was.`,
  count: (limit, over) => (limit !== undefined ? ` cards, limit ${limit}${over ? ", over the limit" : ""}` : " cards"),
  moveColumn: (column) => `Move column ${column}`,
  moveCard: (card) => `Move ${card}`,
  addCard: "Add card",
  addCardTo: (column) => ` to ${column}`,
};

const KanbanLabelsContext = React.createContext<{ labels: KanbanLabels; locale: string }>({ labels: defaultKanbanLabels, locale: "en" });

const col = (id: SortableId) => `column:${id}`;
const card = (id: SortableId) => `card:${id}`;
const isColumnKey = (key: UniqueIdentifier) => String(key).startsWith("column:");

type Lift = { type: "card" | "column"; id: SortableId; from: { column: SortableId; index: number } } | null;

/**
 * A board of columns. Cards move within and across columns, columns
 * reorder, and every move works by keyboard: Space lifts a card, Up and
 * Down move it in its column, Left and Right carry it to the next column,
 * Space drops, Escape puts it back.
 */
export function Kanban<T extends { id: SortableId }>({
  columns,
  onChange,
  renderCard,
  getCardLabel = (item) => String((item as { title?: unknown }).title ?? item.id),
  onAddCard,
  renderColumnActions,
  reorderColumns = true,
  emptyText: emptyTextProp,
  className,
  "aria-label": ariaLabelProp,
  labels: labelsProp,
  ...props
}: KanbanProps<T>) {
  const { locale } = useLocale();
  const labels = React.useMemo(() => ({ ...defaultKanbanLabels, ...labelsProp }), [labelsProp]);
  const words = React.useMemo(() => ({ labels, locale }), [labels, locale]);
  const n = (value: number) => formatNumber(value, locale);
  const emptyText = emptyTextProp ?? labels.empty;
  const ariaLabel = ariaLabelProp ?? labels.board;
  const [draft, setDraft] = React.useState<KanbanColumnData<T>[] | null>(null);
  const [active, setActive] = React.useState<{ type: "card" | "column"; id: SortableId } | null>(null);
  const [lifted, setLifted] = React.useState<Lift>(null);
  const board = draft ?? columns;
  const boardRef = React.useRef<HTMLDivElement>(null);
  const handles = React.useRef(new Map<string, HTMLElement>());
  const nodes = React.useRef(new Map<string, HTMLElement>());
  const origin = React.useRef<Lift>(null);
  const movedAcross = React.useRef(false);
  const sensors = useDragSensors();

  const locate = (cols: KanbanColumnData<T>[], id: SortableId) => {
    for (const c of cols) {
      const index = c.items.findIndex((i) => i.id === id);
      if (index >= 0) return { column: c, index };
    }
    return null;
  };
  const columnOf = (cols: KanbanColumnData<T>[], key: UniqueIdentifier) => {
    const s = String(key);
    if (s.startsWith("column:")) return cols.find((c) => col(c.id) === s) ?? null;
    return cols.find((c) => c.items.some((i) => card(i.id) === s)) ?? null;
  };
  const cardLabel = (id: SortableId, cols = board) => {
    const hit = locate(cols, id);
    return hit ? getCardLabel(hit.column.items[hit.index]!) : String(id);
  };
  const columnTitle = (id: SortableId, cols = board) => cols.find((c) => c.id === id)?.title ?? String(id);
  const limitNote = (c: KanbanColumnData<T>) => (c.limit !== undefined && c.items.length > c.limit ? labels.overLimit(c.title, n(c.items.length), n(c.limit)) : "");

  const moveCard = (cols: KanbanColumnData<T>[], id: SortableId, toColumn: SortableId, toIndex: number) => {
    const from = locate(cols, id);
    if (!from) return cols;
    const item = from.column.items[from.index]!;
    if (from.column.id === toColumn) {
      return cols.map((c) => (c.id === toColumn ? { ...c, items: arrayMove(c.items, from.index, Math.min(toIndex, c.items.length - 1)) } : c));
    }
    return cols.map((c) => {
      if (c.id === from.column.id) return { ...c, items: c.items.filter((i) => i.id !== id) };
      if (c.id === toColumn) {
        const items = [...c.items];
        items.splice(Math.min(toIndex, items.length), 0, item);
        return { ...c, items };
      }
      return c;
    });
  };

  const commit = (cols: KanbanColumnData<T>[], lift: NonNullable<Lift>, source: KanbanMoveDetail["source"]) => {
    let to = lift.from;
    if (lift.type === "card") {
      const hit = locate(cols, lift.id);
      if (hit) to = { column: hit.column.id, index: hit.index };
    } else {
      to = { column: lift.id, index: cols.findIndex((c) => c.id === lift.id) };
    }
    if (to.column !== lift.from.column || to.index !== lift.from.index) {
      onChange(cols, { type: lift.type, id: lift.id, from: lift.from, to, source });
    }
    return to;
  };

  // ── Keyboard ──
  const rtl = () => !!boardRef.current && getComputedStyle(boardRef.current).direction === "rtl";

  const keyDown = (type: "card" | "column", id: SortableId, event: React.KeyboardEvent<HTMLElement>) => {
    if (active) return;
    const key = event.key;
    if (!lifted) {
      if (key !== " " && key !== "Enter") return;
      event.preventDefault();
      const from =
        type === "card"
          ? (() => {
              const hit = locate(columns, id)!;
              return { column: hit.column.id, index: hit.index };
            })()
          : { column: id, index: columns.findIndex((c) => c.id === id) };
      const lift = { type, id, from };
      origin.current = lift;
      setLifted(lift);
      setDraft(columns);
      if (type === "card") {
        const c = columns.find((x) => x.id === from.column)!;
        announce(labels.pickedUpCard(cardLabel(id, columns), c.title, n(from.index + 1), n(c.items.length)));
      } else {
        announce(labels.pickedUpColumn(columnTitle(id, columns), n(from.index + 1), n(columns.length)));
      }
      return;
    }
    if (lifted.id !== id || lifted.type !== type) return;
    if (key === " " || key === "Enter") {
      event.preventDefault();
      drop("keyboard");
      return;
    }
    if (key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      cancel();
      return;
    }
    const back = rtl() ? "ArrowRight" : "ArrowLeft";
    const forward = rtl() ? "ArrowLeft" : "ArrowRight";
    if (type === "column") {
      const index = board.findIndex((c) => c.id === id);
      const to = key === back ? index - 1 : key === forward ? index + 1 : key === "Home" ? 0 : key === "End" ? board.length - 1 : null;
      if (to === null) return;
      event.preventDefault();
      const clamped = Math.max(0, Math.min(board.length - 1, to));
      if (clamped === index) return;
      setDraft(arrayMove(board, index, clamped));
      announce(labels.columnMoved(columnTitle(id), n(clamped + 1), n(board.length)));
      return;
    }
    const hit = locate(board, id);
    if (!hit) return;
    const ci = board.indexOf(hit.column);
    let next: { column: number; index: number } | null = null;
    if (key === "ArrowUp") next = { column: ci, index: hit.index - 1 };
    else if (key === "ArrowDown") next = { column: ci, index: hit.index + 1 };
    else if (key === "Home") next = { column: ci, index: 0 };
    else if (key === "End") next = { column: ci, index: hit.column.items.length - 1 };
    else if (key === back) next = { column: ci - 1, index: hit.index };
    else if (key === forward) next = { column: ci + 1, index: hit.index };
    if (!next) return;
    event.preventDefault();
    if (next.column < 0 || next.column >= board.length) {
      announce(labels.edgeColumn(hit.column.title, next.column < 0 ? "first" : "last"));
      return;
    }
    const target = board[next.column]!;
    const max = target.id === hit.column.id ? target.items.length - 1 : target.items.length;
    const index = Math.max(0, Math.min(max, next.index));
    if (target.id === hit.column.id && index === hit.index) return;
    const cols = moveCard(board, id, target.id, index);
    setDraft(cols);
    const landed = cols.find((c) => c.id === target.id)!;
    announce(
      target.id === hit.column.id
        ? labels.cardMoved(cardLabel(id, cols), n(index + 1), n(landed.items.length))
        : labels.cardMovedTo(cardLabel(id, cols), landed.title, n(index + 1), n(landed.items.length)) + limitNote(landed),
    );
  };

  const drop = (source: KanbanMoveDetail["source"]) => {
    const lift = origin.current;
    if (!lift) return;
    const cols = draft ?? columns;
    const to = commit(cols, lift, source);
    origin.current = null;
    setLifted(null);
    setDraft(null);
    if (lift.type === "card") {
      const c = cols.find((x) => x.id === to.column)!;
      announce(labels.cardDropped(cardLabel(lift.id, cols), c.title, n(to.index + 1), n(c.items.length)) + limitNote(c));
    } else {
      announce(labels.columnDropped(columnTitle(lift.id, cols), n(to.index + 1), n(cols.length)));
    }
  };

  const cancel = () => {
    const lift = origin.current;
    if (!lift) return;
    origin.current = null;
    setLifted(null);
    setDraft(null);
    announce(
      lift.type === "card"
        ? labels.cardCancelled(cardLabel(lift.id, columns), columnTitle(lift.from.column, columns))
        : labels.columnCancelled(columnTitle(lift.id, columns), n(lift.from.index + 1)),
    );
  };

  const blur = (type: "card" | "column", id: SortableId) => {
    if (origin.current?.id !== id) return;
    requestAnimationFrame(() => {
      const el = handles.current.get(type === "card" ? card(id) : col(id));
      if (origin.current?.id === id && document.activeElement !== el) drop("keyboard");
    });
  };

  // Keep focus on the lifted handle while its card changes column (it remounts).
  React.useLayoutEffect(() => {
    if (!lifted) return;
    const el = handles.current.get(lifted.type === "card" ? card(lifted.id) : col(lifted.id));
    if (el && document.activeElement !== el) el.focus({ preventScroll: true });
    el?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [board, lifted]);

  useFlip(() => nodes.current.entries(), lifted !== null, [board]);

  // ── Pointer ──
  const collisionDetection: CollisionDetection = (args) => {
    if (active?.type === "column") {
      return closestCenter({ ...args, droppableContainers: args.droppableContainers.filter((c) => isColumnKey(c.id)) });
    }
    const pointer = pointerWithin(args);
    const hits = pointer.length > 0 ? pointer : rectIntersection(args);
    let overId = getFirstCollision(hits, "id");
    if (overId == null) return [];
    if (isColumnKey(overId)) {
      const column = columnOf(board, overId);
      if (column && column.items.length > 0) {
        const inColumn = args.droppableContainers.filter((c) => column.items.some((i) => card(i.id) === c.id));
        overId = closestCenter({ ...args, droppableContainers: inColumn })[0]?.id ?? overId;
      }
    }
    return [{ id: overId }];
  };

  const onDragStart = ({ active: a }: DragStartEvent) => {
    const type = isColumnKey(a.id) ? "column" : "card";
    const id = a.data.current?.id as SortableId;
    setActive({ type, id });
    setDraft(columns);
    const from =
      type === "card"
        ? (() => {
            const hit = locate(columns, id)!;
            return { column: hit.column.id, index: hit.index };
          })()
        : { column: id, index: columns.findIndex((c) => c.id === id) };
    origin.current = { type, id, from };
  };

  const onDragOver = ({ active: a, over }: DragOverEvent) => {
    if (!over || isColumnKey(a.id)) return;
    const id = a.data.current?.id as SortableId;
    const from = columnOf(board, a.id);
    const to = columnOf(board, over.id);
    if (!from || !to || from.id === to.id) return;
    const overIndex = isColumnKey(over.id) ? to.items.length : to.items.findIndex((i) => card(i.id) === over.id);
    const below =
      over.rect && a.rect.current.translated ? a.rect.current.translated.top > over.rect.top + over.rect.height / 2 : false;
    movedAcross.current = true;
    setDraft(moveCard(board, id, to.id, overIndex < 0 ? to.items.length : overIndex + (below ? 1 : 0)));
  };

  const onDragEnd = ({ active: a, over }: DragEndEvent) => {
    const lift = origin.current;
    setActive(null);
    movedAcross.current = false;
    if (!lift || !over) {
      origin.current = null;
      setDraft(null);
      return;
    }
    let cols = board;
    if (lift.type === "column") {
      const from = cols.findIndex((c) => col(c.id) === a.id);
      const to = cols.findIndex((c) => col(c.id) === over.id);
      if (from >= 0 && to >= 0 && from !== to) cols = arrayMove(cols, from, to);
    } else if (!isColumnKey(over.id)) {
      const column = columnOf(cols, over.id);
      const at = column?.items.findIndex((i) => card(i.id) === over.id) ?? -1;
      if (column && at >= 0) cols = moveCard(cols, lift.id, column.id, at);
    }
    commit(cols, lift, "pointer");
    origin.current = null;
    setDraft(null);
  };

  const onDragCancel = () => {
    origin.current = null;
    setActive(null);
    setDraft(null);
  };

  const describe = (key: UniqueIdentifier) => {
    const column = columnOf(board, key);
    if (isColumnKey(key)) return { name: labels.columnName(column?.title ?? ""), where: labels.columnPlace(n(board.indexOf(column!) + 1), n(board.length)) };
    const id = String(key).slice(5);
    const hit = column?.items.findIndex((i) => String(i.id) === id) ?? -1;
    return {
      name: column ? getCardLabel(column.items[hit]!) : id,
      where: column ? labels.cardPlace(column.title, n(hit + 1), n(column.items.length)) : "",
    };
  };
  const announcements: Announcements = {
    onDragStart: ({ active: a }) => labels.dragStart(describe(a.id).name, describe(a.id).where),
    onDragOver: ({ active: a, over }) => labels.dragOver(describe(a.id).name, over ? describe(a.id).where : undefined),
    onDragEnd: ({ active: a, over }) => labels.dragEnd(describe(a.id).name, over ? describe(a.id).where : undefined),
    onDragCancel: ({ active: a }) => labels.dragCancel(describe(a.id).name),
  };

  const overlay = (() => {
    if (!active) return null;
    if (active.type === "card") {
      const hit = locate(board, active.id);
      if (!hit) return null;
      return (
        <div data-slot="kanban-card" data-state="overlay" aria-hidden="true" className={cn(cardClasses, overlayClasses)}>
          <DragHandle size="sm" tabIndex={-1} label="" className="-ms-1 mt-0.5" />
          <div className="min-w-0 flex-1">{renderCard(hit.column.items[hit.index]!, hit.column)}</div>
        </div>
      );
    }
    const column = board.find((c) => c.id === active.id);
    if (!column) return null;
    return (
      <div aria-hidden="true" className={cn(columnClasses, overlayClasses, "h-full")}>
        <ColumnHeader column={column} handle={<DragHandle size="sm" tabIndex={-1} label="" />} />
        <div className="grid gap-2 p-2">
          {column.items.map((item) => (
            <div key={String(item.id)} className={cardClasses}>
              <div className="min-w-0 flex-1">{renderCard(item, column)}</div>
            </div>
          ))}
        </div>
      </div>
    );
  })();

  // A stable id from React keeps dnd-kit's aria-describedby the same on server and client (no hydration mismatch).
  const dndId = React.useId();
  return (
    <KanbanLabelsContext value={words}>
      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={collisionDetection}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={onDragCancel}
        accessibility={{ announcements, screenReaderInstructions: { draggable: labels.instructions } }}
      >
        <DndInstructions id={`${dndId}-instructions`} instructions={labels.instructions}>
        <div
          ref={boardRef}
          role="region"
          aria-label={ariaLabel}
          data-slot="kanban"
          data-state={active ? "dragging" : lifted ? "lifted" : "idle"}
          className={cn(
            "relative flex max-w-full min-w-0 items-start gap-3 overflow-x-auto overscroll-x-contain pb-3",
            "snap-x snap-mandatory scroll-px-4 md:snap-none",
            className,
          )}
          {...props}
        >
          <SortableContext items={board.map((c) => col(c.id))} strategy={horizontalListSortingStrategy} disabled={!reorderColumns}>
            {board.map((column) => (
              <KanbanColumnView
                key={String(column.id)}
                column={column}
                reorderable={reorderColumns}
                lifted={lifted?.type === "column" && lifted.id === column.id}
                liftedCard={lifted?.type === "card" ? lifted.id : null}
                emptyText={emptyText}
                renderCard={renderCard}
                getCardLabel={getCardLabel}
                renderColumnActions={renderColumnActions}
                onAddCard={onAddCard}
                registerHandle={(key, el) => (el ? handles.current.set(key, el) : handles.current.delete(key))}
                registerNode={(key, el) => (el ? nodes.current.set(key, el) : nodes.current.delete(key))}
                onKeyDown={keyDown}
                onBlur={blur}
              />
            ))}
          </SortableContext>
        </div>
        <SortableOverlay activeId={active ? (active.type === "card" ? card(active.id) : col(active.id)) : null} modifiers={[restrictToWindowEdges]}>
          {overlay}
        </SortableOverlay>
        </DndInstructions>
      </DndContext>
    </KanbanLabelsContext>
  );
}

const columnClasses = cn(
  "relative flex max-h-[inherit] w-[min(18rem,80vw)] shrink-0 snap-start flex-col rounded-2xl bg-foreground/[0.06]",
);
const cardClasses = cn(
  "group/card relative flex items-start gap-1.5 rounded-xl border border-border bg-card p-3 text-body-sm text-card-foreground shadow-xs transition-shadow motion-hover hover:shadow-sm",
  "[&_svg]:shrink-0 [&_[data-icon]]:shrink-0",
  "cursor-grab touch-manipulation select-none [-webkit-touch-callout:none] active:cursor-grabbing",
);

interface ColumnViewProps<T extends { id: SortableId }> {
  column: KanbanColumnData<T>;
  reorderable: boolean;
  lifted: boolean;
  liftedCard: SortableId | null;
  emptyText: React.ReactNode;
  renderCard: KanbanProps<T>["renderCard"];
  getCardLabel: (item: T) => string;
  renderColumnActions?: KanbanProps<T>["renderColumnActions"];
  onAddCard?: KanbanProps<T>["onAddCard"];
  registerHandle: (key: string, el: HTMLElement | null) => void;
  registerNode: (key: string, el: HTMLElement | null) => void;
  onKeyDown: (type: "card" | "column", id: SortableId, event: React.KeyboardEvent<HTMLElement>) => void;
  onBlur: (type: "card" | "column", id: SortableId) => void;
}

function ColumnHeader<T extends { id: SortableId }>({
  column,
  handle,
  actions,
  titleId,
}: {
  column: KanbanColumnData<T>;
  handle?: React.ReactNode;
  actions?: React.ReactNode;
  titleId?: string;
}) {
  const over = column.limit !== undefined && column.items.length > column.limit;
  const { labels, locale } = React.useContext(KanbanLabelsContext);
  return (
    <header data-slot="kanban-column-header" className="flex items-center gap-1.5 px-3 pt-3 pb-1">
      {handle}
      <h3 id={titleId} className="min-w-0 flex-1 truncate font-display text-heading-4 text-foreground">
        {column.title}
      </h3>
      <span
        data-slot="kanban-column-count"
        data-over-limit={over || undefined}
        className={cn(
          "grid h-6 min-w-6 place-content-center rounded-full bg-foreground/10 px-2 text-caption font-semibold text-foreground tabular-nums",
          // over the limit: the warning fill (warning is never text on the canvas)
          over && "bg-warning text-warning-foreground",
        )}
      >
        {formatNumber(column.items.length, locale)}
        {column.limit !== undefined && <span className="font-medium opacity-70">/{formatNumber(column.limit, locale)}</span>}
        <span className="sr-only">{labels.count(column.limit !== undefined ? formatNumber(column.limit, locale) : undefined, over)}</span>
      </span>
      {actions}
    </header>
  );
}

function KanbanColumnView<T extends { id: SortableId }>({
  column,
  reorderable,
  lifted,
  liftedCard,
  emptyText,
  renderCard,
  getCardLabel,
  renderColumnActions,
  onAddCard,
  registerHandle,
  registerNode,
  onKeyDown,
  onBlur,
}: ColumnViewProps<T>) {
  const titleId = React.useId();
  const { labels } = React.useContext(KanbanLabelsContext);
  const sortable = useSortable({ id: col(column.id), data: { type: "column", id: column.id }, disabled: { draggable: !reorderable, droppable: false } });
  const attributes = useDndAttributes(sortable.attributes);
  const key = col(column.id);
  return (
    <section
      ref={(el) => {
        sortable.setNodeRef(el);
        registerNode(key, el);
      }}
      aria-labelledby={titleId}
      data-slot="kanban-column"
      data-state={sortable.isDragging ? "placeholder" : lifted ? "lifted" : "idle"}
      style={{ transform: CSS.Translate.toString(sortable.transform), transition: layoutTransition(sortable.transition) }}
      className={cn(columnClasses, lifted && liftedClasses, sortable.isDragging && placeholderClasses("x"))}
    >
      <ColumnHeader
        column={column}
        titleId={titleId}
        actions={renderColumnActions?.(column)}
        handle={
          reorderable ? (
            <DragHandle
              ref={(el) => {
                sortable.setActivatorNodeRef(el);
                registerHandle(key, el);
              }}
              size="sm"
              orientation="horizontal"
              label={labels.moveColumn(column.title)}
              {...attributes}
              {...sortable.listeners}
              aria-pressed={lifted}
              data-state={lifted ? "lifted" : "idle"}
              onKeyDown={(event) => onKeyDown("column", column.id, event)}
              onBlur={() => onBlur("column", column.id)}
            />
          ) : null
        }
      />
      <SortableContext items={column.items.map((i) => card(i.id))} strategy={verticalListSortingStrategy}>
        <ul data-slot="kanban-column-body" aria-labelledby={titleId} className="grid min-h-16 content-start gap-2 overflow-y-auto overscroll-contain p-2">
          {column.items.map((item, index) => (
            <KanbanCardView
              key={String(item.id)}
              item={item}
              column={column}
              index={index}
              lifted={liftedCard === item.id}
              renderCard={renderCard}
              label={getCardLabel(item)}
              registerHandle={registerHandle}
              registerNode={registerNode}
              onKeyDown={onKeyDown}
              onBlur={onBlur}
            />
          ))}
          {column.items.length === 0 && (
            <li
              data-slot="kanban-column-empty"
              className="grid min-h-20 place-content-center rounded-xl border-2 border-dashed border-border px-3 text-center text-caption text-muted-foreground"
            >
              {emptyText}
            </li>
          )}
        </ul>
      </SortableContext>
      {onAddCard && (
        <button
          type="button"
          data-slot="kanban-add-card"
          onClick={() => onAddCard(column.id)}
          className="m-2 mt-0 flex h-9 items-center gap-1.5 rounded-full px-3 text-label text-muted-foreground pressable focus-ring hover:bg-accent hover:text-foreground pointer-coarse:h-11"
        >
          <PlusIcon className="size-3.5" />
          {labels.addCard}
          <span className="sr-only">{labels.addCardTo(column.title)}</span>
        </button>
      )}
    </section>
  );
}

function KanbanCardView<T extends { id: SortableId }>({
  item,
  column,
  index,
  lifted,
  renderCard,
  label,
  registerHandle,
  registerNode,
  onKeyDown,
  onBlur,
}: {
  item: T;
  column: KanbanColumnData<T>;
  index: number;
  lifted: boolean;
  renderCard: KanbanProps<T>["renderCard"];
  label: string;
  registerHandle: (key: string, el: HTMLElement | null) => void;
  registerNode: (key: string, el: HTMLElement | null) => void;
  onKeyDown: ColumnViewProps<T>["onKeyDown"];
  onBlur: ColumnViewProps<T>["onBlur"];
}) {
  const key = card(item.id);
  const { labels } = React.useContext(KanbanLabelsContext);
  const sortable = useSortable({ id: key, data: { type: "card", id: item.id } });
  const attributes = useDndAttributes(sortable.attributes);
  return (
    <li
      ref={(el) => {
        sortable.setNodeRef(el);
        registerNode(key, el);
      }}
      data-slot="kanban-card"
      data-state={sortable.isDragging ? "placeholder" : lifted ? "lifted" : "idle"}
      aria-posinset={index + 1}
      aria-setsize={column.items.length}
      style={{ transform: CSS.Translate.toString(sortable.transform), transition: layoutTransition(sortable.transition) }}
      className={cn(cardClasses, lifted && liftedClasses, sortable.isDragging && placeholderClasses("y"))}
      {...sortable.listeners}
    >
      <DragHandle
        ref={(el) => {
          sortable.setActivatorNodeRef(el);
          registerHandle(key, el);
        }}
        size="sm"
        className="-ms-1 mt-0.5"
        label={labels.moveCard(label)}
        {...attributes}
        aria-pressed={lifted}
        data-state={lifted ? "lifted" : "idle"}
        onKeyDown={(event) => onKeyDown("card", item.id, event)}
        onBlur={() => onBlur("card", item.id)}
      />
      <div className="min-w-0 flex-1">{renderCard(item, column)}</div>
    </li>
  );
}

export function KanbanCardTitle({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="kanban-card-title" className={cn("text-body-sm font-medium text-foreground", className)} {...props} />;
}

export function KanbanCardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="kanban-card-description" className={cn("mt-0.5 line-clamp-2 text-caption text-muted-foreground", className)} {...props} />;
}

export function KanbanCardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="kanban-card-footer" className={cn("mt-2 flex flex-wrap items-center gap-1.5 text-caption text-muted-foreground", className)} {...props} />;
}
