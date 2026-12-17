"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  closestCenter,
  defaultDropAnimationSideEffects,
  useSensor,
  useSensors,
  type Announcements,
  type DraggableAttributes,
  type DragEndEvent,
  type DragStartEvent,
  type DropAnimation,
  type Modifier,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy,
  rectSortingStrategy,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { restrictToHorizontalAxis, restrictToVerticalAxis, restrictToWindowEdges } from "@dnd-kit/modifiers";
import { CSS } from "@dnd-kit/utilities";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { Slot } from "../lib/slot.tsx";
import { DragHandle, type DragHandleProps } from "./drag-handle.tsx";
import { useLocale } from "./locale-provider.tsx";

export { arrayMove };
export type SortableId = UniqueIdentifier;
export type SortableKey = SortableId | { id: SortableId };
export type SortableStrategy = "vertical" | "horizontal" | "grid";

export interface ReorderDetail {
  id: SortableId;
  from: number;
  to: number;
  /** "move": a keyboard step (the list previews it); "drop": the final order; "cancel": the original order is restored. */
  phase: "move" | "drop" | "cancel";
  source: "pointer" | "keyboard";
}

export function getSortableId(item: SortableKey): SortableId {
  return typeof item === "object" ? item.id : item;
}

// ── Shared drag machinery, reused by SortableGrid, Kanban, TransferList and SortableTree ──

/**
 * Mouse lifts after 4px of travel, so clicks still click. Touch lifts after a
 * 200ms press, so a swipe still scrolls the page.
 */
export function useDragSensors() {
  return useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
  );
}

function readMs(value: string) {
  const v = value.trim();
  if (!v) return NaN;
  return v.endsWith("ms") ? parseFloat(v) : v.endsWith("s") ? parseFloat(v) * 1000 : parseFloat(v);
}

/** The layout motion token as numbers, read where it applies, so data-motion tiers (full, reduced, off) are honoured. */
export function readLayoutMotion(el?: Element | null): { duration: number; easing: string } {
  if (typeof document === "undefined") return { duration: 0, easing: "linear" };
  const style = getComputedStyle(el ?? document.documentElement);
  const duration = readMs(style.getPropertyValue("--motion-layout-duration"));
  return {
    duration: duration > 0 ? duration : 0,
    easing: style.getPropertyValue("--motion-layout-easing").trim() || "cubic-bezier(0.2, 0, 0, 1)",
  };
}

/**
 * Smooth reflow for moves that re-render in a new order (keyboard moves,
 * buttons, cross-list moves): each node glides from where it was. Uses the
 * independent `translate` property, so it never fights a drag transform.
 * `enabled` can be a function, read when the layout effect runs (for flags kept in refs).
 */
export function useFlip(getNodes: () => Iterable<[SortableId, HTMLElement | null | undefined]>, enabled: boolean | (() => boolean), deps: React.DependencyList) {
  const previous = React.useRef(new Map<SortableId, DOMRect>());
  React.useLayoutEffect(() => {
    const next = new Map<SortableId, DOMRect>();
    const nodes = [...getNodes()];
    const on = typeof enabled === "function" ? enabled() : enabled;
    const { duration, easing } = on ? readLayoutMotion(nodes[0]?.[1]) : { duration: 0, easing: "" };
    for (const [id, el] of nodes) {
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      next.set(id, rect);
      const old = previous.current.get(id);
      if (!old || !duration || typeof el.animate !== "function") continue;
      const dx = old.left - rect.left;
      const dy = old.top - rect.top;
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        el.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0px 0px" }], { duration, easing });
      }
    }
    previous.current = next;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** The settle animation of a dropped item, on the layout motion token: instant under reduced and off. */
export function getDropAnimation(): DropAnimation | null {
  const { duration, easing } = readLayoutMotion();
  if (!duration) return null;
  return {
    duration,
    easing,
    sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: "0" }, dragOverlay: { scale: "1" } } }),
  };
}

/** The reflow of neighbours follows the layout motion token, so data-motion tiers apply. */
export function layoutTransition(transition: string | undefined) {
  if (!transition) return undefined;
  if (/\b0m?s\b/.test(transition)) return transition;
  return "transform var(--motion-layout-duration) var(--motion-layout-easing)";
}

/** A raised surface, a touch larger: the item is in the hand. Scale follows the press token, so it is 1 under reduced motion. */
export const liftedClasses = cn(
  "relative z-10 bg-card text-card-foreground shadow-lg ring-1 ring-border",
  "[scale:calc(2-var(--kairos-press-scale,0.97))] starting:[scale:1] transition-[scale,box-shadow] motion-release",
);

/** The slot the item will land in: a recessed well with a drawn drop line. */
export function placeholderClasses(axis: "x" | "y" | "both") {
  return cn(
    "relative text-transparent *:invisible bg-foreground/[0.06] outline-2 -outline-offset-2 outline-dashed outline-input shadow-none",
    "after:pointer-events-none after:absolute after:rounded-full after:bg-primary after:content-['']",
    axis === "y"
      ? "after:inset-x-1 after:top-1/2 after:h-0.5 after:-translate-y-1/2"
      : "after:inset-y-1 after:start-1/2 after:w-0.5 after:-translate-x-1/2 rtl:after:translate-x-1/2",
  );
}

export const overlayClasses = cn(liftedClasses, "pointer-events-none cursor-grabbing list-none");

const DndInstructionsContext = React.createContext<string | undefined>(undefined);

/**
 * The keyboard instructions every draggable inside points at with aria-describedby,
 * rendered by us on the server and the client. dnd-kit renders its own copy only
 * after mount, so its aria-describedby would point at nothing in the server HTML.
 */
export function DndInstructions({ id, instructions, children }: { id: string; instructions: string; children?: React.ReactNode }) {
  return (
    <DndInstructionsContext value={id}>
      {children}
      <div id={id} hidden data-slot="dnd-instructions">
        {instructions}
      </div>
    </DndInstructionsContext>
  );
}

/** dnd-kit's draggable attributes, described by the nearest DndInstructions. */
export function useDndAttributes<T extends { "aria-describedby"?: string }>(attributes: T): T {
  const id = React.useContext(DndInstructionsContext);
  return id ? { ...attributes, "aria-describedby": id } : attributes;
}

/** Default spoken instructions for anything that lifts with the keyboard. */
export const sortableInstructions =
  "To pick this item up, press Space or Enter. Use the arrow keys to move it, Space or Enter to drop it, or Escape to cancel.";

/**
 * Words SortableList speaks. `item` is the item's label; positions arrive
 * formatted in the locale (`index` counts from 1).
 */
export interface SortableLabels {
  /** Spoken once when a handle gets focus, when `instructions` is not given. */
  instructions: string;
  pickedUp: (item: string, index: string, total: string) => string;
  /** A keyboard step. */
  moved: (item: string, index: string, total: string) => string;
  /** A keyboard step that hit the start or the end. */
  atEdge: (item: string, edge: "start" | "end", index: string, total: string) => string;
  dropped: (item: string, index: string, total: string) => string;
  cancelled: (item: string, index: string, total: string) => string;
  /** A move from useSortableList().move (buttons such as "Move up"). */
  movedTo: (item: string, index: string, total: string) => string;
  /** Pointer drags. `index` is undefined when the pointer is outside the list. */
  dragStart: (item: string, index: string, total: string) => string;
  dragOver: (item: string, index: string | undefined, total: string) => string;
  dragEnd: (item: string, index: string | undefined, total: string) => string;
  dragCancel: (item: string, index: string, total: string) => string;
  /** Name of a SortableHandle. */
  handle: (item: string) => string;
  /** Names of ReorderItemMoveButtons. */
  moveUp: (item: string) => string;
  moveDown: (item: string) => string;
}

export const defaultSortableLabels: SortableLabels = {
  instructions: sortableInstructions,
  pickedUp: (item, i, n) => `Picked up ${item}, position ${i} of ${n}. Use the arrow keys to move it, Space to drop it, Escape to cancel.`,
  moved: (item, i, n) => `${item}, position ${i} of ${n}.`,
  atEdge: (item, edge, i, n) => `${item} is already at the ${edge}, position ${i} of ${n}.`,
  dropped: (item, i, n) => `${item} dropped at position ${i} of ${n}.`,
  cancelled: (item, i, n) => `Move cancelled. ${item} is back at position ${i} of ${n}.`,
  movedTo: (item, i, n) => `${item} moved to position ${i} of ${n}.`,
  dragStart: (item, i, n) => `Picked up ${item}, position ${i} of ${n}.`,
  dragOver: (item, i, n) => (i ? `${item} is over position ${i} of ${n}.` : `${item} is outside the list.`),
  dragEnd: (item, i, n) => (i ? `${item} dropped at position ${i} of ${n}.` : `${item} dropped. Its position did not change.`),
  dragCancel: (item, i, n) => `Move cancelled. ${item} is back at position ${i} of ${n}.`,
  handle: (item) => `Reorder ${item}`,
  moveUp: (item) => `Move ${item} up`,
  moveDown: (item) => `Move ${item} down`,
};

const noopSubscribe = () => () => {};

/** False on the server and while hydrating, true after: gate anything that needs document. */
export function useMounted() {
  return React.useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/** Portals the drag overlay to the body so no overflow or transform clips the lifted item. */
export function SortableOverlay({ activeId, children, modifiers }: { activeId: SortableId | null; children: React.ReactNode; modifiers?: Modifier[] }) {
  const mounted = useMounted();
  // The motion token is read once per drag start and once per drop, not on every render.
  const [drop, setDrop] = React.useState(() => ({ activeId, animation: getDropAnimation() }));
  if (drop.activeId !== activeId) setDrop({ activeId, animation: getDropAnimation() });
  const dropAnimation = drop.animation;
  if (!mounted) return null;
  return createPortal(
    <DragOverlay dropAnimation={dropAnimation} modifiers={modifiers} style={{ zIndex: "var(--z-popover)" }}>
      {children}
    </DragOverlay>,
    document.body,
  );
}

function isRtl(el: Element | null | undefined) {
  return !!el && typeof getComputedStyle === "function" && getComputedStyle(el).direction === "rtl";
}

/** Columns of a wrapped grid, read from the rendered rows. */
export function measureColumns(nodes: (HTMLElement | null | undefined)[]): number {
  const els = nodes.filter((n): n is HTMLElement => !!n);
  if (els.length === 0) return 1;
  const top = els[0]!.offsetTop;
  let count = 0;
  for (const el of els) {
    if (el.offsetTop !== top) break;
    count++;
  }
  return Math.max(1, count);
}

/** Index a lifted item moves to for a key, or null when the key is not a move. */
export function keyboardTarget(
  key: string,
  index: number,
  count: number,
  strategy: SortableStrategy,
  options: { rtl?: boolean; columns?: number } = {},
): number | null {
  const prev = options.rtl ? "ArrowRight" : "ArrowLeft";
  const next = options.rtl ? "ArrowLeft" : "ArrowRight";
  const cols = Math.max(1, options.columns ?? 1);
  let to: number | null = null;
  if (key === "Home") to = 0;
  else if (key === "End") to = count - 1;
  else if (strategy === "vertical") to = key === "ArrowUp" ? index - 1 : key === "ArrowDown" ? index + 1 : null;
  else if (strategy === "horizontal") to = key === prev ? index - 1 : key === next ? index + 1 : null;
  else {
    if (key === prev) to = index - 1;
    else if (key === next) to = index + 1;
    else if (key === "ArrowUp") to = index - cols;
    else if (key === "ArrowDown") to = index + cols;
  }
  if (to === null) return null;
  return Math.min(count - 1, Math.max(0, to));
}

// ── SortableList ─────────────────────────────────────────────────────────

interface ItemInfo {
  label: string;
  node: HTMLElement | null;
  activator: HTMLElement | null;
  children: React.ReactNode;
  className?: string;
  asChild: boolean;
  disabled: boolean;
}

interface SortableListContextValue {
  ids: SortableId[];
  strategy: SortableStrategy;
  registry: React.RefObject<Map<SortableId, ItemInfo>>;
  liftedId: SortableId | null;
  activeId: SortableId | null;
  disabled: boolean;
  onActivatorKeyDown: (id: SortableId, event: React.KeyboardEvent<HTMLElement>) => void;
  onActivatorBlur: (id: SortableId) => void;
  move: (id: SortableId, to: number) => void;
  labels: SortableLabels;
}

const SortableListContext = React.createContext<SortableListContextValue | null>(null);

function useListContext(part: string) {
  const ctx = React.useContext(SortableListContext);
  if (!ctx) throw new Error(`<${part}> must be used inside <SortableList>.`);
  return ctx;
}

/** Order, positions and a move function, for custom controls ("Move up", "Move to top") inside a SortableList. */
export function useSortableList() {
  const ctx = useListContext("useSortableList");
  return {
    ids: ctx.ids,
    liftedId: ctx.liftedId,
    activeId: ctx.activeId,
    /** Moves an item to an index and announces where it landed. */
    move: ctx.move,
    indexOf: (id: SortableId) => ctx.ids.indexOf(id),
    /** The list's words, for custom controls. */
    labels: ctx.labels,
  };
}

export interface SortableListProps<T extends SortableKey> extends Omit<React.ComponentProps<"ul">, "children" | "onChange"> {
  /** The items in their current order: ids, or objects with an `id`. */
  items: readonly T[];
  /**
   * Called with the new order. Pointer drags call it once on drop. Keyboard
   * moves call it on every step (phase "move", so the list previews the
   * move), then once with phase "drop", or with the original order and
   * phase "cancel" after Escape. Persist on "drop".
   */
  onReorder: (items: T[], detail: ReorderDetail) => void;
  /** How items flow: a column, a row, or a wrapped grid. Default "vertical". */
  strategy?: SortableStrategy;
  /** Keep the dragged item on the list's axis. Default true for vertical and horizontal lists. */
  lockAxis?: boolean;
  /** Columns for grid keyboard moves when they cannot be measured. Default: read from the layout. */
  columns?: number;
  disabled?: boolean;
  /** Spoken once when a handle gets focus. */
  instructions?: string;
  /** Every spoken string and the handle names, for translation. Defaults in defaultSortableLabels. */
  labels?: Partial<SortableLabels>;
  asChild?: boolean;
  children?: React.ReactNode;
}

/**
 * Reorder anything by dragging it, or by keyboard: Space or Enter lifts the
 * focused item, the arrow keys move it, Space or Enter drops it and Escape
 * puts it back. Mouse, touch and keyboard all announce where the item is.
 */
export function SortableList<T extends SortableKey>({
  items,
  onReorder,
  strategy = "vertical",
  lockAxis,
  columns,
  disabled = false,
  instructions: instructionsProp,
  labels: labelsProp,
  asChild = false,
  className,
  children,
  ...props
}: SortableListProps<T>) {
  const { locale } = useLocale();
  const labels = React.useMemo(() => ({ ...defaultSortableLabels, ...labelsProp }), [labelsProp]);
  const instructions = instructionsProp ?? labels.instructions;
  const n = (value: number) => formatNumber(value, locale);
  const ids = React.useMemo(() => items.map(getSortableId), [items]);
  const registry = React.useRef(new Map<SortableId, ItemInfo>());
  const listRef = React.useRef<HTMLUListElement>(null);
  const [activeId, setActiveId] = React.useState<SortableId | null>(null);
  const [liftedId, setLiftedId] = React.useState<SortableId | null>(null);
  const lift = React.useRef<{ id: SortableId; from: number; original: readonly T[] } | null>(null);
  const sensors = useDragSensors();
  // Button moves (useSortableList().move) also glide.
  const flipNext = React.useRef(false);

  const label = (id: SortableId) => registry.current.get(id)?.label ?? String(id);
  const at = (id: SortableId) => n(ids.indexOf(id) + 1);
  const total = n(ids.length);

  const reorder = (to: number, id: SortableId, phase: ReorderDetail["phase"], source: ReorderDetail["source"]) => {
    const from = ids.indexOf(id);
    if (from < 0) return;
    const next = arrayMove([...items], from, to);
    onReorder(next, { id, from, to, phase, source });
  };

  const drop = () => {
    const current = lift.current;
    if (!current) return;
    lift.current = null;
    setLiftedId(null);
    const to = ids.indexOf(current.id);
    onReorder([...items], { id: current.id, from: current.from, to, phase: "drop", source: "keyboard" });
    announce(labels.dropped(label(current.id), at(current.id), total));
  };

  const cancel = () => {
    const current = lift.current;
    if (!current) return;
    lift.current = null;
    setLiftedId(null);
    onReorder([...current.original], { id: current.id, from: ids.indexOf(current.id), to: current.from, phase: "cancel", source: "keyboard" });
    announce(labels.cancelled(label(current.id), n(current.from + 1), total));
  };

  const onActivatorKeyDown = (id: SortableId, event: React.KeyboardEvent<HTMLElement>) => {
    if (disabled || registry.current.get(id)?.disabled || activeId !== null) return;
    const key = event.key;
    if (liftedId === null) {
      if (key === " " || key === "Enter") {
        event.preventDefault();
        lift.current = { id, from: ids.indexOf(id), original: items };
        setLiftedId(id);
        announce(labels.pickedUp(label(id), at(id), total));
      }
      return;
    }
    if (liftedId !== id) return;
    if (key === " " || key === "Enter") {
      event.preventDefault();
      drop();
      return;
    }
    if (key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      cancel();
      return;
    }
    const index = ids.indexOf(id);
    const cols =
      strategy === "grid" ? (columns ?? measureColumns(ids.map((i) => registry.current.get(i)?.node))) : undefined;
    const to = keyboardTarget(key, index, ids.length, strategy, { rtl: isRtl(listRef.current), columns: cols });
    if (to === null) return;
    event.preventDefault();
    if (to === index) {
      announce(labels.atEdge(label(id), to === 0 ? "start" : "end", at(id), total));
      return;
    }
    reorder(to, id, "move", "keyboard");
    announce(labels.moved(label(id), n(to + 1), total));
  };

  const onActivatorBlur = (id: SortableId) => {
    if (lift.current?.id !== id) return;
    // A DOM move blurs the handle for an instant; only a real departure (Tab, click away) drops.
    requestAnimationFrame(() => {
      const el = registry.current.get(id)?.activator;
      if (lift.current?.id === id && el && document.activeElement !== el) drop();
    });
  };

  // Keep focus on the lifted item's handle as it moves through the DOM.
  React.useLayoutEffect(() => {
    if (liftedId === null) return;
    const el = registry.current.get(liftedId)?.activator;
    if (el && document.activeElement !== el) el.focus({ preventScroll: true });
    el?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [ids, liftedId]);

  useFlip(() => ids.map((id) => [id, registry.current.get(id)?.node] as [SortableId, HTMLElement | null | undefined]), () => liftedId !== null || flipNext.current, [ids]);

  const move = (id: SortableId, to: number) => {
    const from = ids.indexOf(id);
    const target = Math.min(ids.length - 1, Math.max(0, to));
    if (from < 0 || from === target) return;
    flipNext.current = true;
    requestAnimationFrame(() => (flipNext.current = false));
    reorder(target, id, "drop", "keyboard");
    announce(labels.movedTo(label(id), n(target + 1), total));
  };

  const announcements: Announcements = {
    onDragStart: ({ active }) => labels.dragStart(label(active.id), at(active.id), total),
    onDragOver: ({ active, over }) => labels.dragOver(label(active.id), over ? at(over.id) : undefined, total),
    onDragEnd: ({ active, over }) => labels.dragEnd(label(active.id), over ? at(over.id) : undefined, total),
    onDragCancel: ({ active }) => labels.dragCancel(label(active.id), at(active.id), total),
  };

  // The overlay draws the item as it was when the drag started.
  const [activeInfo, setActiveInfo] = React.useState<ItemInfo | undefined>(undefined);
  const onDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id);
    setActiveInfo(registry.current.get(event.active.id));
  };
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null);
    if (!over || active.id === over.id) return;
    const to = ids.indexOf(over.id);
    if (to >= 0) reorder(to, active.id, "drop", "pointer");
  };

  const axisLock = lockAxis ?? strategy !== "grid";
  const modifiers: Modifier[] = [
    ...(axisLock && strategy === "vertical" ? [restrictToVerticalAxis] : []),
    ...(axisLock && strategy === "horizontal" ? [restrictToHorizontalAxis] : []),
    restrictToWindowEdges,
  ];

  const value: SortableListContextValue = {
    ids,
    strategy,
    registry,
    liftedId,
    activeId,
    disabled,
    onActivatorKeyDown,
    onActivatorBlur,
    move,
    labels,
  };

  const active = activeId !== null ? activeInfo : undefined;
  const Comp = asChild ? Slot : "ul";
  const sortingStrategy =
    strategy === "vertical" ? verticalListSortingStrategy : strategy === "horizontal" ? horizontalListSortingStrategy : rectSortingStrategy;

  // A stable id from React keeps dnd-kit's aria-describedby the same on server and client (no hydration mismatch).
  const dndId = React.useId();
  return (
    <SortableListContext value={value}>
      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={() => setActiveId(null)}
        accessibility={{ announcements, screenReaderInstructions: { draggable: instructions } }}
      >
        <DndInstructions id={`${dndId}-instructions`} instructions={instructions}>
        <SortableContext items={ids} strategy={sortingStrategy} disabled={disabled}>
          <Comp
            ref={listRef as React.Ref<HTMLUListElement & HTMLElement>}
            data-slot="sortable-list"
            data-strategy={strategy}
            data-state={activeId !== null ? "dragging" : liftedId !== null ? "lifted" : "idle"}
            data-disabled={disabled || undefined}
            className={cn(
              strategy === "vertical" && "flex flex-col",
              strategy === "horizontal" && "flex flex-row",
              strategy === "grid" && "grid",
              className,
            )}
            {...props}
          >
            {children}
          </Comp>
        </SortableContext>
        <SortableOverlay activeId={activeId} modifiers={modifiers}>
          {active && activeId !== null ? <OverlayItem id={activeId} info={active} /> : null}
        </SortableOverlay>
        </DndInstructions>
      </DndContext>
    </SortableListContext>
  );
}

interface SortableItemContextValue {
  id: SortableId;
  label: string;
  lifted: boolean;
  overlay: boolean;
  disabled: boolean;
  attributes?: DraggableAttributes;
  listeners?: Record<string, unknown>;
  setActivator: (el: HTMLElement | null) => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => void;
  onBlur: () => void;
}

const SortableItemContext = React.createContext<SortableItemContextValue | null>(null);

/** The item a SortableHandle (or a custom activator) belongs to. */
export function useSortableItem() {
  const ctx = React.useContext(SortableItemContext);
  if (!ctx) throw new Error("useSortableItem must be used inside <SortableItem>.");
  return ctx;
}

function OverlayItem({ id, info }: { id: SortableId; info: ItemInfo }) {
  const Comp = info.asChild ? Slot : "div";
  const ctx: SortableItemContextValue = {
    id,
    label: info.label,
    lifted: true,
    overlay: true,
    disabled: true,
    setActivator: () => {},
    onKeyDown: () => {},
    onBlur: () => {},
  };
  return (
    <SortableItemContext value={ctx}>
      <Comp data-slot="sortable-item" data-state="overlay" aria-hidden="true" className={cn("size-full", info.className, overlayClasses)}>
        {info.children}
      </Comp>
    </SortableItemContext>
  );
}

export interface SortableItemProps extends Omit<React.ComponentProps<"li">, "id"> {
  id: SortableId;
  /** Names the item in announcements: "Picked up Write the migration". Default: the id. */
  label?: string;
  disabled?: boolean;
  /**
   * What the person grabs. "handle" (default): a SortableHandle inside the
   * item, so the item can hold links and buttons. "item": the whole item is
   * the handle; use it only when the item holds nothing interactive.
   */
  dragFrom?: "handle" | "item";
  asChild?: boolean;
}

/** One reorderable item. Its neighbours make room as it moves. */
export function SortableItem({
  id,
  label,
  disabled = false,
  dragFrom = "handle",
  asChild = false,
  className,
  style,
  children,
  onKeyDown,
  onBlur,
  ...props
}: SortableItemProps) {
  const list = useListContext("SortableItem");
  const sortable = useSortable({ id, disabled: disabled || list.disabled });
  const attributes = useDndAttributes(sortable.attributes);
  const name = label ?? String(id);
  const lifted = list.liftedId === id;
  const placeholder = sortable.isDragging;
  const activator = React.useRef<HTMLElement | null>(null);

  React.useLayoutEffect(() => {
    list.registry.current.set(id, {
      label: name,
      node: sortable.node.current,
      activator: activator.current,
      children,
      className,
      asChild,
      disabled,
    });
  });
  const { registry } = list;
  React.useEffect(() => () => void registry.current.delete(id), [registry, id]);

  const { setActivatorNodeRef } = sortable;
  const setActivator = React.useCallback(
    (el: HTMLElement | null) => {
      activator.current = el;
      setActivatorNodeRef(el);
    },
    [setActivatorNodeRef],
  );

  const itemContext: SortableItemContextValue = {
    id,
    label: name,
    lifted,
    overlay: false,
    disabled: disabled || list.disabled,
    attributes,
    listeners: sortable.listeners,
    setActivator,
    onKeyDown: (event) => list.onActivatorKeyDown(id, event),
    onBlur: () => list.onActivatorBlur(id),
  };

  const axis = list.strategy === "vertical" ? "y" : list.strategy === "horizontal" ? "x" : "both";
  const asActivator = dragFrom === "item";
  const Comp = asChild ? Slot : "li";

  return (
    <SortableItemContext value={itemContext}>
      <Comp
        ref={(el: HTMLElement | null) => {
          sortable.setNodeRef(el);
          if (asActivator) setActivator(el);
        }}
        data-slot="sortable-item"
        data-state={placeholder ? "placeholder" : lifted ? "lifted" : "idle"}
        data-disabled={disabled || undefined}
        style={{ ...style, transform: CSS.Translate.toString(sortable.transform), transition: layoutTransition(sortable.transition) }}
        className={cn(
          "relative list-none",
          asActivator && "cursor-grab touch-manipulation select-none [-webkit-touch-callout:none] focus-ring",
          className,
          lifted && liftedClasses,
          placeholder && placeholderClasses(axis),
        )}
        {...(asActivator
          ? { ...attributes, ...sortable.listeners, "aria-pressed": lifted, "aria-label": props["aria-label"] ?? name }
          : {})}
        onKeyDown={(event: React.KeyboardEvent<HTMLLIElement>) => {
          onKeyDown?.(event);
          if (asActivator && !event.defaultPrevented && event.target === event.currentTarget) list.onActivatorKeyDown(id, event);
        }}
        onBlur={(event: React.FocusEvent<HTMLLIElement>) => {
          onBlur?.(event);
          if (asActivator && event.target === event.currentTarget) list.onActivatorBlur(id);
        }}
        {...props}
      >
        {children}
      </Comp>
    </SortableItemContext>
  );
}

export type SortableHandleProps = DragHandleProps;

/**
 * The grip inside a SortableItem. Drag it with a mouse or a finger, or
 * focus it and press Space to lift.
 */
export function SortableHandle({ label, onKeyDown, onBlur, ...props }: SortableHandleProps) {
  const { setActivator, ...item } = useSortableItem();
  const words = React.useContext(SortableListContext)?.labels ?? defaultSortableLabels;
  if (item.overlay) {
    return <DragHandle label={label ?? words.handle(item.label)} tabIndex={-1} aria-pressed data-state="lifted" {...props} />;
  }
  return (
    <DragHandle
      ref={setActivator as React.Ref<HTMLButtonElement>}
      label={label ?? words.handle(item.label)}
      {...item.attributes}
      {...(item.listeners as React.DOMAttributes<HTMLButtonElement>)}
      aria-pressed={item.lifted}
      data-state={item.lifted ? "lifted" : "idle"}
      disabled={item.disabled}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!event.defaultPrevented) item.onKeyDown(event);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        item.onBlur();
      }}
      {...props}
    />
  );
}
