"use client";

import * as React from "react";
import {
  DndContext,
  closestCenter,
  type Announcements,
  type DragEndEvent,
  type DragMoveEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { restrictToWindowEdges } from "@dnd-kit/modifiers";
import { CSS } from "@dnd-kit/utilities";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { ChevronRightIcon } from "../lib/icons.tsx";
import { DragHandle } from "./drag-handle.tsx";
import { useLocale } from "./locale-provider.tsx";
import {
  DndInstructions,
  SortableOverlay,
  layoutTransition,
  liftedClasses,
  overlayClasses,
  placeholderClasses,
  useDragSensors,
  useDndAttributes,
  useFlip,
  type SortableId,
} from "./sortable.tsx";

export interface SortableTreeNode {
  id: SortableId;
  label: string;
  children?: SortableTreeNode[];
}

export interface FlatTreeNode<T extends SortableTreeNode> {
  id: SortableId;
  node: T;
  parentId: SortableId | null;
  depth: number;
}

export interface TreeMoveDetail {
  id: SortableId;
  parentId: SortableId | null;
  index: number;
  depth: number;
  source: "pointer" | "keyboard";
}

/** Depth-first list of every node, with its parent and depth. */
export function flattenTree<T extends SortableTreeNode>(items: readonly T[], parentId: SortableId | null = null, depth = 0): FlatTreeNode<T>[] {
  return items.flatMap((node) => [
    { id: node.id, node, parentId, depth },
    ...flattenTree((node.children ?? []) as T[], node.id, depth + 1),
  ]);
}

/** Rebuilds nested items from a flat list whose order and parentIds are final. */
export function buildTree<T extends SortableTreeNode>(flat: readonly FlatTreeNode<T>[]): T[] {
  const children = new Map<SortableId | null, T[]>();
  for (const item of flat) {
    const list = children.get(item.parentId) ?? [];
    list.push(item.node);
    children.set(item.parentId, list);
  }
  const attach = (node: T): T => {
    const kids = children.get(node.id);
    const next = { ...node } as T;
    if (kids?.length) next.children = kids.map(attach);
    else delete next.children;
    return next;
  };
  return (children.get(null) ?? []).map(attach);
}

function withoutDescendantsOf<T extends SortableTreeNode>(flat: FlatTreeNode<T>[], ids: Set<SortableId>) {
  const hidden = new Set<SortableId>();
  return flat.filter((item) => {
    if (item.parentId !== null && (ids.has(item.parentId) || hidden.has(item.parentId))) {
      hidden.add(item.id);
      return false;
    }
    return true;
  });
}

function subtreeHeight(node: SortableTreeNode): number {
  return node.children?.length ? 1 + Math.max(...node.children.map(subtreeHeight)) : 0;
}

/**
 * Where an item would land: depth clamped by its new neighbours, and its new
 * parent. `valid` is false when no depth fits there: the item below forces a
 * level that would push the item's own subtree past maxDepth.
 */
function project<T extends SortableTreeNode>(visible: FlatTreeNode<T>[], activeId: SortableId, overId: SortableId, desired: number, maxDepth: number) {
  const activeIndex = visible.findIndex((i) => i.id === activeId);
  const overIndex = visible.findIndex((i) => i.id === overId);
  const active = visible[activeIndex]!;
  const moved = arrayMove(visible, activeIndex, overIndex);
  const prev = moved[overIndex - 1];
  const next = moved[overIndex + 1];
  const max = Math.max(0, Math.min(prev ? prev.depth + 1 : 0, maxDepth - subtreeHeight(active.node)));
  const min = next ? next.depth : 0;
  const depth = Math.max(min, Math.min(max, desired));
  let parentId: SortableId | null = null;
  if (depth > 0 && prev) {
    if (depth === prev.depth) parentId = prev.parentId;
    else if (depth > prev.depth) parentId = prev.id;
    else parentId = moved.slice(0, overIndex).reverse().find((i) => i.depth === depth)?.parentId ?? null;
  }
  return { depth, parentId, min, max, valid: min <= max };
}

function applyMove<T extends SortableTreeNode>(tree: T[], activeId: SortableId, overId: SortableId, depth: number, parentId: SortableId | null) {
  const flat = flattenTree(tree);
  const activeIndex = flat.findIndex((i) => i.id === activeId);
  const overIndex = flat.findIndex((i) => i.id === overId);
  flat[activeIndex] = { ...flat[activeIndex]!, depth, parentId };
  return buildTree(arrayMove(flat, activeIndex, overIndex));
}

export interface SortableTreeProps<T extends SortableTreeNode> extends Omit<React.ComponentProps<"ul">, "onChange" | "children"> {
  items: T[];
  /** Called once per drop with the new nested items. */
  onChange: (items: T[], detail: TreeMoveDetail) => void;
  /** Row content. Default: the label. */
  renderItem?: (node: T, state: { depth: number; hasChildren: boolean; collapsed: boolean }) => React.ReactNode;
  /** Deepest level allowed, 0-based (0 = flat). Default 4. */
  maxDepth?: number;
  /** Pixels per level, and the horizontal drag distance that changes level. Default 24. */
  indent?: number;
  /** Ids collapsed at first. */
  defaultCollapsed?: SortableId[];
  /** Every spoken string and button name, for translation; numbers arrive formatted in the locale. Defaults in defaultSortableTreeLabels. */
  labels?: Partial<SortableTreeLabels>;
}

/** Words SortableTree speaks. `item` is a node's label; `place` comes from `place()`. */
export interface SortableTreeLabels {
  instructions: string;
  /** Where an item sits: parent label (null at the top level), level and position, numbers formatted. */
  place: (parent: string | null, level: string, index: string, total: string) => string;
  pickedUp: (item: string, place: string) => string;
  alreadyEdge: (item: string, edge: "first" | "last") => string;
  noParent: (item: string) => string;
  tooDeep: (item: string) => string;
  atTop: (item: string) => string;
  moved: (item: string, place: string) => string;
  dropped: (item: string, place: string) => string;
  cancelled: (item: string, place: string) => string;
  /** Pointer drags. */
  dragStart: (item: string) => string;
  wouldLand: (item: string, parent: string | null, level: string) => string;
  dragOver: (item: string, over?: string) => string;
  /** `moved` is false when dropped outside the list. */
  dragEnd: (item: string, moved: boolean) => string;
  dragCancel: (item: string) => string;
  handle: (item: string) => string;
  toggle: (item: string, collapsed: boolean) => string;
  /** After the "+3" badge of a lifted item, for screen readers. */
  nestedMove: string;
}

export const defaultSortableTreeLabels: SortableTreeLabels = {
  instructions:
    "To move this item, press Space or Enter. Up and Down move it, Right nests it under the item above, Left moves it out a level. Press Space or Enter to drop it, or Escape to cancel.",
  place: (parent, level, i, n) => `${parent === null ? "at the top level" : `under ${parent}`}, level ${level}, position ${i} of ${n}`,
  pickedUp: (item, place) =>
    `Picked up ${item}, ${place}. Up and Down move it, Right nests it under the item above, Left moves it out a level. Space drops it, Escape cancels.`,
  alreadyEdge: (item, edge) => `${item} is already ${edge}.`,
  noParent: (item) => `${item} has no item above to nest under.`,
  tooDeep: (item) => `${item} cannot nest deeper.`,
  atTop: (item) => `${item} is already at the top level.`,
  moved: (item, place) => `${item}, ${place}.`,
  dropped: (item, place) => `${item} dropped ${place}.`,
  cancelled: (item, place) => `Move cancelled. ${item} is back ${place}.`,
  dragStart: (item) => `Picked up ${item}.`,
  wouldLand: (item, parent, level) => `${item} would land ${parent === null ? "at the top level" : `under ${parent}`}, level ${level}.`,
  dragOver: (item, over) => (over ? `${item} is over ${over}.` : `${item} is outside the list.`),
  dragEnd: (item, moved) => (moved ? `${item} dropped.` : `${item} dropped outside the list. Nothing moved.`),
  dragCancel: (item) => `Move cancelled. ${item} is back where it was.`,
  handle: (item) => `Move ${item}`,
  toggle: (item, collapsed) => `${collapsed ? "Expand" : "Collapse"} ${item}`,
  nestedMove: " nested items move with it",
};

/**
 * A nested list to reorder, for navigation menus, page trees, outlines.
 * Drag up and down to move, sideways to nest. By keyboard: Space lifts,
 * Up and Down move, Right nests under the item above, Left moves out a
 * level, Space drops, Escape puts it back. Children travel with their
 * parent.
 */
export function SortableTree<T extends SortableTreeNode>({
  items,
  onChange,
  renderItem,
  maxDepth = 4,
  indent = 24,
  defaultCollapsed = [],
  labels: labelsProp,
  className,
  style,
  ...props
}: SortableTreeProps<T>) {
  const { locale } = useLocale();
  const labels = { ...defaultSortableTreeLabels, ...labelsProp };
  const n = (value: number) => formatNumber(value, locale);
  const [collapsed, setCollapsed] = React.useState(() => new Set<SortableId>(defaultCollapsed));
  const [draft, setDraft] = React.useState<T[] | null>(null);
  const [lifted, setLifted] = React.useState<SortableId | null>(null);
  const [drag, setDrag] = React.useState<{ activeId: SortableId; overId: SortableId; offset: number; rtl: boolean } | null>(null);
  const origin = React.useRef<{ id: SortableId; parentId: SortableId | null; index: number } | null>(null);
  const listRef = React.useRef<HTMLUListElement>(null);
  const handles = React.useRef(new Map<SortableId, HTMLElement>());
  const nodes = React.useRef(new Map<SortableId, HTMLElement>());
  const sensors = useDragSensors();
  const tree = draft ?? items;

  const flat = React.useMemo(() => flattenTree(tree), [tree]);
  const hiddenRoots = new Set(collapsed);
  if (drag) hiddenRoots.add(drag.activeId);
  if (lifted !== null) hiddenRoots.add(lifted);
  const visible = withoutDescendantsOf(flat, hiddenRoots);
  const rtl = () => !!listRef.current && getComputedStyle(listRef.current).direction === "rtl";

  const projected = drag
    ? project(visible, drag.activeId, drag.overId, (flat.find((i) => i.id === drag.activeId)?.depth ?? 0) + Math.round(((drag.rtl ? -1 : 1) * drag.offset) / indent), maxDepth)
    : null;
  // A spot where the subtree would end up deeper than maxDepth is not offered: dropping there changes nothing.
  const projection = projected?.valid ? projected : null;

  const labelOf = (id: SortableId, list = flat) => list.find((i) => i.id === id)?.node.label ?? String(id);
  const describe = (id: SortableId, t: T[]) => {
    const f = flattenTree(t);
    const item = f.find((i) => i.id === id);
    if (!item) return "";
    const siblings = f.filter((i) => i.parentId === item.parentId);
    return labels.place(item.parentId === null ? null : labelOf(item.parentId, f), n(item.depth + 1), n(siblings.indexOf(item) + 1), n(siblings.length));
  };
  const detailOf = (id: SortableId, t: T[], source: TreeMoveDetail["source"]): TreeMoveDetail => {
    const f = flattenTree(t);
    const item = f.find((i) => i.id === id)!;
    return { id, parentId: item.parentId, depth: item.depth, index: f.filter((i) => i.parentId === item.parentId).indexOf(item), source };
  };
  const changed = (t: T[], id: SortableId) => {
    const o = origin.current;
    const d = detailOf(id, t, "keyboard");
    return !o || o.parentId !== d.parentId || o.index !== d.index;
  };

  const toggle = (id: SortableId) =>
    setCollapsed((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // ── Keyboard ──
  const keyDown = (id: SortableId, event: React.KeyboardEvent<HTMLElement>) => {
    if (drag) return;
    const key = event.key;
    if (lifted === null) {
      if (key !== " " && key !== "Enter") return;
      event.preventDefault();
      const d = detailOf(id, items, "keyboard");
      origin.current = { id, parentId: d.parentId, index: d.index };
      setDraft(items);
      setLifted(id);
      announce(labels.pickedUp(labelOf(id), describe(id, items)));
      return;
    }
    if (lifted !== id) return;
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
    const index = visible.findIndex((i) => i.id === id);
    const item = visible[index]!;
    const forward = rtl() ? "ArrowLeft" : "ArrowRight";
    const back = rtl() ? "ArrowRight" : "ArrowLeft";
    let next: T[] | null = null;
    if (key === "ArrowUp" || key === "ArrowDown") {
      event.preventDefault();
      const step = key === "ArrowUp" ? -1 : 1;
      // Skip spots where the item and its subtree would go deeper than maxDepth.
      let target = index + step;
      let p: ReturnType<typeof project> | null = null;
      for (; visible[target]; target += step) {
        const q = project(visible, id, visible[target]!.id, item.depth, maxDepth);
        if (q.valid) {
          p = q;
          break;
        }
      }
      const over = visible[target];
      if (!over || !p) {
        announce(visible[index + step] ? labels.tooDeep(labelOf(id)) : labels.alreadyEdge(labelOf(id), key === "ArrowUp" ? "first" : "last"));
        return;
      }
      next = applyMove(tree, id, over.id, p.depth, p.parentId);
    } else if (key === forward) {
      event.preventDefault();
      const p = project(visible, id, id, item.depth + 1, maxDepth);
      if (!p.valid || p.depth === item.depth) {
        announce(index === 0 ? labels.noParent(labelOf(id)) : labels.tooDeep(labelOf(id)));
        return;
      }
      next = applyMove(tree, id, id, p.depth, p.parentId);
    } else if (key === back) {
      event.preventDefault();
      if (item.depth === 0) {
        announce(labels.atTop(labelOf(id)));
        return;
      }
      const p = project(visible, id, id, item.depth - 1, maxDepth);
      if (p.valid && p.depth < item.depth) {
        next = applyMove(tree, id, id, p.depth, p.parentId);
      } else {
        // Items follow it in the same parent: step out after the parent's last descendant, as outliners do.
        const parentIndex = visible.findIndex((i) => i.id === item.parentId);
        let last = parentIndex;
        for (let i = parentIndex + 1; i < visible.length && visible[i]!.depth > visible[parentIndex]!.depth; i++) last = i;
        const over = visible[last]!;
        const q = project(visible, id, over.id, item.depth - 1, maxDepth);
        if (!q.valid) {
          announce(labels.tooDeep(labelOf(id)));
          return;
        }
        next = applyMove(tree, id, over.id, q.depth, q.parentId);
      }
    } else if (key === "Home" || key === "End") {
      event.preventDefault();
      const over = key === "Home" ? visible[0]! : visible[visible.length - 1]!;
      if (over.id === id) return;
      const p = project(visible, id, over.id, 0, maxDepth);
      if (!p.valid) {
        announce(labels.tooDeep(labelOf(id)));
        return;
      }
      next = applyMove(tree, id, over.id, p.depth, p.parentId);
    }
    if (next) {
      setDraft(next);
      announce(labels.moved(labelOf(id), describe(id, next)));
    }
  };

  const drop = () => {
    const o = origin.current;
    if (!o || !draft) return;
    const t = draft;
    origin.current = null;
    setLifted(null);
    setDraft(null);
    if (changed(t, o.id)) onChange(t, detailOf(o.id, t, "keyboard"));
    announce(labels.dropped(labelOf(o.id), describe(o.id, t)));
  };

  const cancel = () => {
    const o = origin.current;
    if (!o) return;
    origin.current = null;
    setLifted(null);
    setDraft(null);
    announce(labels.cancelled(labelOf(o.id), describe(o.id, items)));
  };

  const blur = (id: SortableId) => {
    if (origin.current?.id !== id) return;
    requestAnimationFrame(() => {
      if (origin.current?.id === id && document.activeElement !== handles.current.get(id)) drop();
    });
  };

  React.useLayoutEffect(() => {
    if (lifted === null) return;
    const el = handles.current.get(lifted);
    if (el && document.activeElement !== el) el.focus({ preventScroll: true });
    el?.scrollIntoView?.({ block: "nearest" });
  }, [tree, lifted]);

  useFlip(() => nodes.current.entries(), lifted !== null, [tree]);

  // ── Pointer ──
  const onDragStart = ({ active }: DragStartEvent) => {
    const d = detailOf(active.id, items, "pointer");
    origin.current = { id: active.id, parentId: d.parentId, index: d.index };
    // The direction is read once, when the drag starts.
    setDrag({ activeId: active.id, overId: active.id, offset: 0, rtl: rtl() });
  };
  const onDragMove = ({ delta }: DragMoveEvent) => setDrag((d) => (d ? { ...d, offset: delta.x } : d));
  const onDragOver = ({ over }: DragOverEvent) => setDrag((d) => (d && over ? { ...d, overId: over.id } : d));
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const p = projection;
    setDrag(null);
    origin.current = null;
    if (!p || !over) return;
    const next = applyMove(items, active.id, over.id, p.depth, p.parentId);
    const before = detailOf(active.id, items, "pointer");
    const after = detailOf(active.id, next, "pointer");
    if (before.parentId !== after.parentId || before.index !== after.index) onChange(next, after);
  };

  const announcements: Announcements = {
    onDragStart: ({ active }) => labels.dragStart(labelOf(active.id)),
    onDragMove: ({ active, over }) =>
      over && projection
        ? labels.wouldLand(labelOf(active.id), projection.parentId === null ? null : labelOf(projection.parentId), n(projection.depth + 1))
        : undefined,
    onDragOver: ({ active, over }) => labels.dragOver(labelOf(active.id), over ? labelOf(over.id as SortableId) : undefined),
    onDragEnd: ({ active, over }) => labels.dragEnd(labelOf(active.id), !!over),
    onDragCancel: ({ active }) => labels.dragCancel(labelOf(active.id)),
  };

  const activeNode = drag ? flat.find((i) => i.id === drag.activeId) : undefined;
  const descendantCount = (id: SortableId) => {
    const set = new Set([id]);
    let n = 0;
    for (const i of flat) {
      if (i.parentId !== null && set.has(i.parentId)) {
        set.add(i.id);
        n++;
      }
    }
    return n;
  };

  // A stable id from React keeps dnd-kit's aria-describedby the same on server and client (no hydration mismatch).
  const dndId = React.useId();
  return (
    <DndContext
      id={dndId}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        setDrag(null);
        origin.current = null;
      }}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: labels.instructions,
        },
      }}
    >
      <DndInstructions id={`${dndId}-instructions`} instructions={labels.instructions}>
      <SortableContext items={visible.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <ul
          ref={listRef}
          data-slot="sortable-tree"
          data-state={drag ? "dragging" : lifted !== null ? "lifted" : "idle"}
          className={cn("flex flex-col gap-px", className)}
          style={{ "--kairos-indent": `${indent}px`, ...style } as React.CSSProperties}
          {...props}
        >
          {visible.map((item) => {
            const siblings = visible.filter((i) => i.parentId === item.parentId);
            const hasChildren = flat.some((i) => i.parentId === item.id);
            const depth = drag?.activeId === item.id && projection ? projection.depth : item.depth;
            return (
              <SortableTreeRow
                key={String(item.id)}
                item={item}
                depth={depth}
                posinset={siblings.indexOf(item) + 1}
                setsize={siblings.length}
                hasChildren={hasChildren}
                collapsed={collapsed.has(item.id)}
                lifted={lifted === item.id}
                childCount={lifted === item.id ? descendantCount(item.id) : 0}
                renderItem={renderItem}
                labels={labels}
                onToggle={() => toggle(item.id)}
                onKeyDown={(event) => keyDown(item.id, event)}
                onBlur={() => blur(item.id)}
                registerHandle={(el) => (el ? handles.current.set(item.id, el) : handles.current.delete(item.id))}
                registerNode={(el) => (el ? nodes.current.set(item.id, el) : nodes.current.delete(item.id))}
              />
            );
          })}
        </ul>
      </SortableContext>
      <SortableOverlay activeId={drag?.activeId ?? null} modifiers={[restrictToWindowEdges]}>
        {activeNode ? (
          <div aria-hidden="true" className={cn(rowClasses, overlayClasses, "rounded-lg pe-3")}>
            <DragHandle size="sm" tabIndex={-1} label="" />
            <span className="min-w-0 flex-1 truncate">
              {renderItem
                ? renderItem(activeNode.node, { depth: activeNode.depth, hasChildren: descendantCount(activeNode.id) > 0, collapsed: true })
                : activeNode.node.label}
            </span>
            {descendantCount(activeNode.id) > 0 && (
              <span className="grid h-5 min-w-5 place-content-center rounded-full bg-foreground/10 px-1.5 text-caption font-semibold text-foreground tabular-nums">+{descendantCount(activeNode.id)}</span>
            )}
          </div>
        ) : null}
      </SortableOverlay>
      </DndInstructions>
    </DndContext>
  );
}

const rowClasses =
  "relative flex min-h-10 items-center gap-1 rounded-lg py-1 pe-2 text-body-sm text-foreground [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0";

function SortableTreeRow<T extends SortableTreeNode>({
  item,
  depth,
  posinset,
  setsize,
  hasChildren,
  collapsed,
  lifted,
  childCount,
  renderItem,
  labels,
  onToggle,
  onKeyDown,
  onBlur,
  registerHandle,
  registerNode,
}: {
  item: FlatTreeNode<T>;
  depth: number;
  posinset: number;
  setsize: number;
  hasChildren: boolean;
  collapsed: boolean;
  lifted: boolean;
  childCount: number;
  renderItem?: SortableTreeProps<T>["renderItem"];
  labels: SortableTreeLabels;
  onToggle: () => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => void;
  onBlur: () => void;
  registerHandle: (el: HTMLElement | null) => void;
  registerNode: (el: HTMLElement | null) => void;
}) {
  const sortable = useSortable({ id: item.id });
  const attributes = useDndAttributes(sortable.attributes);
  const label = item.node.label;
  return (
    <li
      ref={(el) => {
        sortable.setNodeRef(el);
        registerNode(el);
      }}
      aria-level={depth + 1}
      aria-posinset={posinset}
      aria-setsize={setsize}
      data-slot="sortable-tree-item"
      data-depth={depth}
      data-state={sortable.isDragging ? "placeholder" : lifted ? "lifted" : "idle"}
      style={{
        marginInlineStart: `calc(${depth} * var(--kairos-indent))`,
        transform: CSS.Translate.toString(sortable.transform),
        transition: [layoutTransition(sortable.transition), "margin-inline-start var(--motion-layout-duration) var(--motion-layout-easing)"].filter(Boolean).join(", "),
      }}
      className={cn(
        "list-none",
        rowClasses,
        "transition-colors motion-hover hover:bg-accent",
        lifted && liftedClasses,
        sortable.isDragging && placeholderClasses("y"),
      )}
    >
      <DragHandle
        ref={(el) => {
          sortable.setActivatorNodeRef(el);
          registerHandle(el);
        }}
        size="sm"
        label={labels.handle(label)}
        {...attributes}
        {...sortable.listeners}
        aria-pressed={lifted}
        data-state={lifted ? "lifted" : "idle"}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
      />
      {hasChildren ? (
        <button
          type="button"
          data-slot="sortable-tree-toggle"
          aria-expanded={!collapsed}
          aria-label={labels.toggle(label, collapsed)}
          onClick={onToggle}
          className="grid size-6 shrink-0 place-content-center rounded-full text-muted-foreground pressable focus-ring hover:bg-accent hover:text-foreground pointer-coarse:size-9"
        >
          <ChevronRightIcon className={cn("size-3.5 transition-[rotate] motion-release rtl:-scale-x-100", !collapsed && "rotate-90")} />
        </button>
      ) : (
        <span aria-hidden="true" className="size-6 shrink-0" />
      )}
      <span className="flex min-w-0 flex-1 items-center gap-2 truncate">{renderItem ? renderItem(item.node, { depth, hasChildren, collapsed }) : label}</span>
      {lifted && childCount > 0 && (
        <span className="grid h-5 min-w-5 place-content-center rounded-full bg-foreground/10 px-1.5 text-caption font-semibold text-foreground tabular-nums">
          +{childCount}
          <span className="sr-only">{labels.nestedMove}</span>
        </span>
      )}
    </li>
  );
}
