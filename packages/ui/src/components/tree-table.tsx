"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { ChevronRightIcon } from "../lib/icons.tsx";

export interface TreeTableColumn<TNode> {
  id: string;
  header: React.ReactNode;
  cell: (node: TNode, depth: number) => React.ReactNode;
  align?: "start" | "end" | "center";
  /** CSS width, e.g. "8rem". */
  width?: string;
  /** Hide below the given container width (px) to keep the tree readable on phones. */
  hideBelow?: number;
}

export interface TreeTableProps<TNode> extends Omit<React.ComponentProps<"div">, "children"> {
  data: readonly TNode[];
  getId: (node: TNode) => string;
  getChildren: (node: TNode) => readonly TNode[] | undefined;
  /** The first column: the tree column with indentation and the toggle. */
  treeColumn: { header: React.ReactNode; cell: (node: TNode, depth: number) => React.ReactNode; width?: string };
  columns?: readonly TreeTableColumn<TNode>[];
  /** Accessible name. */
  label: string;
  expanded?: readonly string[];
  defaultExpanded?: readonly string[] | "all";
  onExpandedChange?: (ids: string[]) => void;
  /** Activate a row (Enter or click). */
  onRowActivate?: (node: TNode) => void;
  selectedId?: string;
  /** Indent per level in rem. Default 1.25. */
  indent?: number;
}

interface FlatNode<TNode> {
  node: TNode;
  id: string;
  depth: number;
  parentId: string | null;
  hasChildren: boolean;
  setSize: number;
  posInSet: number;
}

function collectAll<TNode>(data: readonly TNode[], getId: (n: TNode) => string, getChildren: (n: TNode) => readonly TNode[] | undefined, out: string[] = []) {
  for (const n of data) {
    const kids = getChildren(n);
    if (kids?.length) {
      out.push(getId(n));
      collectAll(kids, getId, getChildren, out);
    }
  }
  return out;
}

/**
 * Hierarchical rows with columns: traces and spans, file trees with sizes,
 * account hierarchies. WAI-ARIA treegrid: Up/Down move, Right expands or goes
 * to the first child, Left collapses or goes to the parent, Home/End jump.
 */
export function TreeTable<TNode>({
  data,
  getId,
  getChildren,
  treeColumn,
  columns = [],
  label,
  expanded: expandedProp,
  defaultExpanded,
  onExpandedChange,
  onRowActivate,
  selectedId,
  indent = 1.25,
  className,
  ...props
}: TreeTableProps<TNode>) {
  const [inner, setInner] = React.useState<string[]>(() =>
    defaultExpanded === "all" ? collectAll(data, getId, getChildren) : [...(defaultExpanded ?? [])],
  );
  const expanded = expandedProp ?? inner;
  const expandedSet = React.useMemo(() => new Set(expanded), [expanded]);
  const setExpanded = (next: string[]) => {
    if (expandedProp === undefined) setInner(next);
    onExpandedChange?.(next);
  };
  const toggle = (id: string, open?: boolean) => {
    const isOpen = expandedSet.has(id);
    const want = open ?? !isOpen;
    if (want === isOpen) return;
    setExpanded(want ? [...expanded, id] : expanded.filter((x) => x !== id));
  };

  const rows = React.useMemo(() => {
    const out: FlatNode<TNode>[] = [];
    const walk = (nodes: readonly TNode[], depth: number, parentId: string | null) => {
      nodes.forEach((node, i) => {
        const id = getId(node);
        const kids = getChildren(node);
        const hasChildren = !!kids?.length;
        out.push({ node, id, depth, parentId, hasChildren, setSize: nodes.length, posInSet: i + 1 });
        if (hasChildren && expandedSet.has(id)) walk(kids!, depth + 1, id);
      });
    };
    walk(data, 1, null);
    return out;
  }, [data, getId, getChildren, expandedSet]);

  const [focusId, setFocusId] = React.useState<string | null>(null);
  const activeId = rows.some((r) => r.id === focusId) ? focusId : (rows[0]?.id ?? null);
  const bodyRef = React.useRef<HTMLTableSectionElement>(null);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [width, setWidth] = React.useState(0);
  React.useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const read = () => setWidth(el.getBoundingClientRect().width);
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const visibleColumns = columns.filter((c) => !c.hideBelow || width === 0 || width >= c.hideBelow);

  const focusRow = (id: string) => {
    setFocusId(id);
    requestAnimationFrame(() => bodyRef.current?.querySelector<HTMLElement>(`tr[data-id="${CSS.escape(id)}"]`)?.focus());
  };

  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    const row = rows[index]!;
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const key = rtl ? ({ ArrowLeft: "ArrowRight", ArrowRight: "ArrowLeft" } as Record<string, string>)[e.key] ?? e.key : e.key;
    switch (key) {
      case "ArrowDown":
        e.preventDefault();
        if (rows[index + 1]) focusRow(rows[index + 1]!.id);
        break;
      case "ArrowUp":
        e.preventDefault();
        if (rows[index - 1]) focusRow(rows[index - 1]!.id);
        break;
      case "Home":
        e.preventDefault();
        if (rows[0]) focusRow(rows[0].id);
        break;
      case "End":
        e.preventDefault();
        if (rows.length) focusRow(rows[rows.length - 1]!.id);
        break;
      case "ArrowRight":
        e.preventDefault();
        if (!row.hasChildren) break;
        if (!expandedSet.has(row.id)) toggle(row.id, true);
        else if (rows[index + 1]) focusRow(rows[index + 1]!.id);
        break;
      case "ArrowLeft":
        e.preventDefault();
        if (row.hasChildren && expandedSet.has(row.id)) toggle(row.id, false);
        else if (row.parentId) focusRow(row.parentId);
        break;
      case "*": {
        e.preventDefault();
        // Expand all siblings, per the treegrid pattern.
        const siblings = rows.filter((r) => r.parentId === row.parentId && r.hasChildren).map((r) => r.id);
        setExpanded([...new Set([...expanded, ...siblings])]);
        break;
      }
      case "Enter":
      case " ":
        e.preventDefault();
        if (onRowActivate) onRowActivate(row.node);
        else if (row.hasChildren) toggle(row.id);
        break;
    }
  };

  const alignClass = (align?: "start" | "end" | "center") => (align === "end" ? "text-end" : align === "center" ? "text-center" : "text-start");

  return (
    <div ref={rootRef} data-slot="tree-table" className={cn("relative min-w-0 overflow-auto overscroll-x-contain rounded-2xl border border-border bg-card text-card-foreground", className)} {...props}>
      <table role="treegrid" aria-label={label} className="w-full border-separate border-spacing-0 text-body-sm">
        <thead>
          <tr>
            <th scope="col" style={{ width: treeColumn.width }} className="sticky top-0 z-[1] h-10 border-b border-border bg-card px-3 text-start text-caption font-semibold text-muted-foreground">
              {treeColumn.header}
            </th>
            {visibleColumns.map((col) => (
              <th
                key={col.id}
                scope="col"
                style={{ width: col.width }}
                className={cn("sticky top-0 z-[1] h-10 border-b border-border bg-card px-3 text-caption font-semibold text-muted-foreground", alignClass(col.align))}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody ref={bodyRef} className="[&>tr:last-child>td]:border-b-0">
          {rows.map((row, index) => {
            const open = row.hasChildren ? expandedSet.has(row.id) : undefined;
            return (
              <tr
                key={row.id}
                data-id={row.id}
                data-slot="tree-table-row"
                data-state={open === undefined ? undefined : open ? "open" : "closed"}
                aria-level={row.depth}
                aria-setsize={row.setSize}
                aria-posinset={row.posInSet}
                aria-expanded={open}
                aria-selected={selectedId !== undefined ? row.id === selectedId : undefined}
                tabIndex={row.id === activeId ? 0 : -1}
                onFocus={() => setFocusId(row.id)}
                onKeyDown={(e) => onKeyDown(e, index)}
                onClick={() => {
                  setFocusId(row.id);
                  onRowActivate?.(row.node);
                }}
                className={cn(
                  "transition-colors motion-hover hover:bg-raised aria-selected:bg-highlight/15",
                  "outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  onRowActivate && "cursor-pointer",
                )}
              >
                <td role="gridcell" className="border-b border-border py-2 pe-3 align-middle [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0" style={{ paddingInlineStart: `${0.5 + (row.depth - 1) * indent}rem` }}>
                  <span className="flex min-w-0 items-center gap-1">
                    {row.hasChildren ? (
                      <button
                        type="button"
                        tabIndex={-1}
                        aria-hidden="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggle(row.id);
                        }}
                        className="inline-flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors motion-hover hover:bg-accent hover:text-foreground pressable pointer-coarse:size-10"
                      >
                        <ChevronRightIcon className={cn("size-4 motion-layout rtl:-scale-x-100", open && "rotate-90 rtl:rotate-90")} />
                      </button>
                    ) : (
                      <span aria-hidden="true" className="size-6 shrink-0 pointer-coarse:size-10" />
                    )}
                    <span className="flex min-w-0 items-center gap-2 truncate">{treeColumn.cell(row.node, row.depth)}</span>
                  </span>
                </td>
                {visibleColumns.map((col) => (
                  <td key={col.id} role="gridcell" className={cn("border-b border-border px-3 py-2 align-middle tabular-nums", alignClass(col.align))}>
                    {col.cell(row.node, row.depth)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
