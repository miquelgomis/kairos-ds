"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { announce } from "../lib/announce.ts";
import { formatNumber, formatNumberInput, parseNumberInput } from "../lib/format.ts";
import { controlClasses } from "./input.tsx";
import { useLocale } from "./locale-provider.tsx";

export type EditableGridValue = string | number | null;
export type EditableGridRow = Record<string, EditableGridValue>;

export interface EditableGridColumn {
  id: string;
  header: string;
  /** Default "text". Number cells parse and align right; select cells offer options. */
  type?: "text" | "number" | "select";
  options?: readonly { value: string; label: string }[];
  /** Width in px. Default 140. */
  width?: number;
  readOnly?: boolean;
  /** Reject a value with a message. */
  validate?: (value: EditableGridValue, row: EditableGridRow) => string | null | undefined;
  /** Display text. Default: locale number formatting for numbers, option labels for selects. */
  format?: (value: EditableGridValue) => string;
}

export interface EditableGridProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  columns: readonly EditableGridColumn[];
  rows: readonly EditableGridRow[];
  /** Every change: edits, paste, fill, clear, undo. */
  onRowsChange: (rows: EditableGridRow[]) => void;
  /** Accessible name. */
  label: string;
  /** Row numbers on the left. Default true. */
  rowNumbers?: boolean;
  /** Max height of the scroll area, e.g. "24rem". */
  maxHeight?: string;
  /** Every string, for translation: errors, announcements, cell names, help. Defaults in defaultEditableGridLabels. */
  labels?: Partial<EditableGridLabels>;
}

export interface EditableGridLabels {
  readOnly: (column: string) => string;
  enterNumber: (column: string) => string;
  /** `options` is the option labels joined by ", ". */
  chooseOneOf: (column: string, options: string) => string;
  cleared: (cells: number) => string;
  pasted: (cells: number, rejected: number) => string;
  filled: (rows: number) => string;
  undone: string;
  copied: (rows: number, columns: number) => string;
  /** Name of the row number column. */
  rowHeader: string;
  /** Screen reader text after a read-only column's header. */
  readOnlySuffix: string;
  /** `row` is 1-based. */
  cell: (column: string, row: number) => string;
  dragToFill: string;
  keyboardHelp: string;
}

export const defaultEditableGridLabels: EditableGridLabels = {
  readOnly: (column) => `${column} is read-only`,
  enterNumber: (column) => `${column}: enter a number`,
  chooseOneOf: (column, options) => `${column}: choose one of ${options}`,
  cleared: (cells) => `Cleared ${cells} ${cells === 1 ? "cell" : "cells"}`,
  pasted: (cells, rejected) => `Pasted ${cells} ${cells === 1 ? "cell" : "cells"}${rejected ? `, ${rejected} rejected` : ""}`,
  filled: (rows) => `Filled ${rows} ${rows === 1 ? "row" : "rows"}`,
  undone: "Undone",
  copied: (rows, columns) => `Copied ${rows} × ${columns} ${rows * columns === 1 ? "cell" : "cells"}`,
  rowHeader: "Row",
  readOnlySuffix: " (read-only)",
  cell: (column, row) => `${column}, row ${row}`,
  dragToFill: "Drag to fill",
  keyboardHelp: "Arrow keys move, Shift extends the selection, Enter edits, Ctrl+C and Ctrl+V copy and paste, Ctrl+D fills down, Delete clears, Ctrl+Z undoes.",
};

interface Pos {
  r: number;
  c: number;
}

const clampPos = (p: Pos, rows: number, cols: number): Pos => ({ r: Math.max(0, Math.min(rows - 1, p.r)), c: Math.max(0, Math.min(cols - 1, p.c)) });

/** Parse tab-separated text (spreadsheet clipboard) into rows of cells. */
export function parseTsv(text: string): string[][] {
  const lines = text.replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n");
  return lines.map((line) => line.split("\t"));
}

/** Rows of cells as tab-separated text. */
export function toTsv(cells: readonly (readonly EditableGridValue[])[]): string {
  return cells.map((row) => row.map((v) => (v == null ? "" : String(v).replace(/[\t\n]/g, " "))).join("\t")).join("\n");
}

/**
 * A spreadsheet-like grid for small datasets people type into: select a range
 * with the mouse or Shift+arrows, copy and paste to and from spreadsheets (TSV),
 * fill down (Ctrl+D) or drag the fill handle, Delete to clear, Ctrl+Z to undo.
 */
export function EditableGrid({ columns, rows, onRowsChange, label, rowNumbers = true, maxHeight, labels, className, ...props }: EditableGridProps) {
  const { locale } = useLocale();
  const w: EditableGridLabels = { ...defaultEditableGridLabels, ...labels };
  const [active, setActive] = React.useState<Pos>({ r: 0, c: 0 });
  const [anchor, setAnchor] = React.useState<Pos>({ r: 0, c: 0 });
  const [editing, setEditing] = React.useState<{ draft: string; error?: string } | null>(null);
  const [fillTo, setFillTo] = React.useState<number | null>(null);
  const history = React.useRef<EditableGridRow[][]>([]);
  const gridRef = React.useRef<HTMLDivElement>(null);
  const dragging = React.useRef<"select" | "fill" | null>(null);
  const errorId = React.useId();
  const nRows = rows.length;
  const nCols = columns.length;

  const range = {
    r0: Math.min(active.r, anchor.r),
    r1: Math.max(active.r, anchor.r),
    c0: Math.min(active.c, anchor.c),
    c1: Math.max(active.c, anchor.c),
  };
  const inRange = (r: number, c: number) => r >= range.r0 && r <= range.r1 && c >= range.c0 && c <= range.c1;

  const display = (col: EditableGridColumn, v: EditableGridValue) => {
    if (col.format) return col.format(v);
    if (v == null || v === "") return "";
    if (col.type === "number" && typeof v === "number") return formatNumber(v, locale);
    if (col.type === "select") return col.options?.find((o) => o.value === v)?.label ?? String(v);
    return String(v);
  };

  // Numbers as the locale writes them ("1,5" in de-DE), so the draft and copied text parse back the same.
  const asText = (v: EditableGridValue | undefined): string => (v == null ? "" : typeof v === "number" ? formatNumberInput(v, locale) : String(v));

  const coerce = (col: EditableGridColumn, text: string): { value: EditableGridValue; error?: string } => {
    const t = text.trim();
    if (col.type === "number") {
      if (t === "") return { value: null };
      const n = parseNumberInput(t, locale);
      return n === null ? { value: null, error: w.enterNumber(col.header) } : { value: n };
    }
    if (col.type === "select" && col.options && t !== "") {
      const match = col.options.find((o) => o.value === t || o.label.toLowerCase() === t.toLowerCase());
      return match ? { value: match.value } : { value: null, error: w.chooseOneOf(col.header, col.options.map((o) => o.label).join(", ")) };
    }
    return { value: text };
  };

  const commitRows = (next: EditableGridRow[]) => {
    history.current = [...history.current.slice(-49), rows.map((r) => ({ ...r }))];
    onRowsChange(next);
  };

  const focusGrid = () => requestAnimationFrame(() => gridRef.current?.focus());

  const move = (to: Pos, extend = false) => {
    const p = clampPos(to, nRows, nCols);
    setActive(p);
    if (!extend) setAnchor(p);
    requestAnimationFrame(() => gridRef.current?.querySelector<HTMLElement>(`[data-pos="${p.r}:${p.c}"]`)?.scrollIntoView?.({ block: "nearest", inline: "nearest" }));
  };

  const startEdit = (initial?: string) => {
    const col = columns[active.c]!;
    if (col.readOnly) {
      announce(w.readOnly(col.header));
      return;
    }
    const v = rows[active.r]?.[col.id];
    setEditing({ draft: initial ?? asText(v) });
  };

  const commitEdit = (then?: Pos) => {
    if (!editing) return true;
    const col = columns[active.c]!;
    const row = rows[active.r]!;
    const { value, error } = coerce(col, editing.draft);
    const message = error ?? col.validate?.(value, row) ?? undefined;
    if (message) {
      setEditing({ ...editing, error: message });
      announce(message, "assertive");
      return false;
    }
    if (value !== row[col.id]) commitRows(rows.map((r, i) => (i === active.r ? { ...r, [col.id]: value } : r)));
    setEditing(null);
    if (then) move(then);
    focusGrid();
    return true;
  };

  const rangeCells = () => {
    const out: EditableGridValue[][] = [];
    for (let r = range.r0; r <= range.r1; r++) {
      const line: EditableGridValue[] = [];
      for (let c = range.c0; c <= range.c1; c++) line.push(rows[r]?.[columns[c]!.id] ?? null);
      out.push(line);
    }
    return out;
  };

  const clearRange = () => {
    let changed = 0;
    const next = rows.map((row, r) => {
      if (r < range.r0 || r > range.r1) return row;
      const copy = { ...row };
      for (let c = range.c0; c <= range.c1; c++) {
        const col = columns[c]!;
        if (col.readOnly) continue;
        copy[col.id] = col.type === "number" || col.type === "select" ? null : "";
        changed++;
      }
      return copy;
    });
    if (changed) {
      commitRows(next);
      announce(w.cleared(changed));
    }
  };

  const paste = (text: string) => {
    const data = parseTsv(text);
    // A single value pasted over a range fills the whole range.
    const single = data.length === 1 && data[0]!.length === 1;
    const r1 = single ? range.r1 : Math.min(nRows - 1, range.r0 + data.length - 1);
    const c1 = single ? range.c1 : Math.min(nCols - 1, range.c0 + Math.max(...data.map((d) => d.length)) - 1);
    let written = 0;
    let rejected = 0;
    const next = rows.map((row, r) => {
      if (r < range.r0 || r > r1) return row;
      const copy = { ...row };
      for (let c = range.c0; c <= c1; c++) {
        const col = columns[c]!;
        const text = single ? data[0]![0]! : data[r - range.r0]?.[c - range.c0];
        if (text === undefined || col.readOnly) continue;
        const { value, error } = coerce(col, text);
        if (error || col.validate?.(value, copy)) {
          rejected++;
          continue;
        }
        copy[col.id] = value;
        written++;
      }
      return copy;
    });
    if (written) commitRows(next);
    setActive({ r: r1, c: c1 });
    setAnchor({ r: range.r0, c: range.c0 });
    announce(w.pasted(written, rejected));
  };

  /** Repeat the selected rows' values down to `toRow` (fill handle, Ctrl+D). */
  const fillDown = (fromRows: [number, number], toRow: number) => {
    const [a, b] = fromRows;
    const height = b - a + 1;
    if (toRow <= b) return;
    const next = rows.map((row, r) => {
      if (r <= b || r > toRow) return row;
      const source = rows[a + ((r - a) % height)]!;
      const copy = { ...row };
      for (let c = range.c0; c <= range.c1; c++) {
        const col = columns[c]!;
        if (!col.readOnly) copy[col.id] = source[col.id] ?? null;
      }
      return copy;
    });
    commitRows(next);
    setActive({ r: toRow, c: range.c1 });
    setAnchor({ r: a, c: range.c0 });
    announce(w.filled(toRow - b));
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (editing) return;
    const mod = e.metaKey || e.ctrlKey;
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const extend = e.shiftKey;
    const from = active;
    const step = (dr: number, dc: number) => {
      e.preventDefault();
      if (mod) {
        // Jump to the edge, like a spreadsheet.
        move({ r: dr ? (dr > 0 ? nRows - 1 : 0) : from.r, c: dc ? (dc > 0 ? nCols - 1 : 0) : from.c }, extend);
      } else move({ r: from.r + dr, c: from.c + dc }, extend);
    };
    switch (e.key) {
      case "ArrowDown": return step(1, 0);
      case "ArrowUp": return step(-1, 0);
      case "ArrowRight": return step(0, rtl ? -1 : 1);
      case "ArrowLeft": return step(0, rtl ? 1 : -1);
      case "Home": e.preventDefault(); return move({ r: mod ? 0 : from.r, c: 0 }, extend);
      case "End": e.preventDefault(); return move({ r: mod ? nRows - 1 : from.r, c: nCols - 1 }, extend);
      case "PageDown": return step(10, 0);
      case "PageUp": return step(-10, 0);
      case "Enter":
      case "F2":
        e.preventDefault();
        return startEdit();
      case "Delete":
      case "Backspace":
        e.preventDefault();
        return clearRange();
      case "Escape":
        setAnchor(active);
        return;
    }
    if (mod && e.key.toLowerCase() === "d") {
      e.preventDefault();
      if (range.r1 > range.r0) fillDown([range.r0, range.r0], range.r1);
      return;
    }
    if (mod && e.key.toLowerCase() === "a") {
      e.preventDefault();
      setAnchor({ r: 0, c: 0 });
      setActive({ r: nRows - 1, c: nCols - 1 });
      return;
    }
    if (mod && e.key.toLowerCase() === "z") {
      e.preventDefault();
      const prev = history.current.pop();
      if (prev) {
        onRowsChange(prev);
        announce(w.undone);
      }
      return;
    }
    if (!mod && !e.altKey && e.key.length === 1) {
      e.preventDefault();
      startEdit(e.key);
    }
  };

  const cellFromPoint = (x: number, y: number): Pos | null => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-pos]");
    if (!el || !gridRef.current?.contains(el)) return null;
    const [r, c] = el.dataset.pos!.split(":").map(Number);
    return { r: r!, c: c! };
  };

  return (
    <div
      data-slot="editable-grid"
      className={cn("relative min-w-0 overflow-auto overscroll-x-contain rounded-2xl border border-border bg-card text-card-foreground", className)}
      style={maxHeight ? { maxHeight } : undefined}
      onPointerMove={(e) => {
        if (!dragging.current || e.buttons !== 1) return;
        const p = cellFromPoint(e.clientX, e.clientY);
        if (!p) return;
        if (dragging.current === "select") setActive(p);
        else setFillTo(Math.max(range.r1, p.r));
      }}
      onPointerUp={() => {
        if (dragging.current === "fill" && fillTo !== null) fillDown([range.r0, range.r1], fillTo);
        dragging.current = null;
        setFillTo(null);
      }}
      {...props}
    >
      <div
        ref={gridRef}
        role="grid"
        aria-label={label}
        aria-multiselectable="true"
        aria-rowcount={nRows + 1}
        aria-colcount={nCols}
        aria-activedescendant={editing ? undefined : `${errorId}-cell-${active.r}-${active.c}`}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onCopy={(e) => {
          if (editing) return;
          e.preventDefault();
          e.clipboardData.setData("text/plain", toTsv(rangeCells().map((line) => line.map(asText))));
          const h = range.r1 - range.r0 + 1;
          announce(w.copied(h, range.c1 - range.c0 + 1));
        }}
        onCut={(e) => {
          if (editing) return;
          e.preventDefault();
          e.clipboardData.setData("text/plain", toTsv(rangeCells().map((line) => line.map(asText))));
          clearRange();
        }}
        onPaste={(e) => {
          if (editing) return;
          e.preventDefault();
          paste(e.clipboardData.getData("text/plain"));
        }}
        className="grid w-max min-w-full outline-none focus-visible:[&_[data-active]]:outline-2 focus-visible:[&_[data-active]]:outline-ring"
        style={{ gridTemplateColumns: `${rowNumbers ? "3rem " : ""}${columns.map((c) => `${c.width ?? 140}px`).join(" ")}` }}
      >
        <div role="row" aria-rowindex={1} className="contents">
          {rowNumbers ? (
            <div role="columnheader" className="sticky top-0 start-0 z-[3] border-e border-b border-border bg-raised">
              <span className="sr-only">{w.rowHeader}</span>
            </div>
          ) : null}
          {columns.map((col, c) => (
            <div
              key={col.id}
              role="columnheader"
              aria-colindex={c + 1}
              className={cn(
                "sticky top-0 z-[2] flex h-10 items-center border-e border-b border-border bg-raised px-2.5 text-caption font-semibold text-muted-foreground last:border-e-0",
                col.type === "number" && "justify-end",
                c >= range.c0 && c <= range.c1 && "text-foreground",
              )}
            >
              <span className="truncate">{col.header}</span>
              {col.readOnly ? <span className="sr-only">{w.readOnlySuffix}</span> : null}
            </div>
          ))}
        </div>
        {rows.map((row, r) => (
          <div key={r} role="row" aria-rowindex={r + 2} className="contents">
            {rowNumbers ? (
              <div
                role="rowheader"
                className={cn(
                  "sticky start-0 z-[1] flex items-center justify-end border-e border-b border-border bg-raised px-2 text-caption font-medium tabular-nums text-muted-foreground",
                  r >= range.r0 && r <= range.r1 && "text-foreground",
                )}
              >
                {r + 1}
              </div>
            ) : null}
            {columns.map((col, c) => {
              const isActive = active.r === r && active.c === c;
              const selected = inRange(r, c);
              const isEditing = isActive && editing;
              const v = row[col.id] ?? null;
              const inFill = fillTo !== null && r > range.r1 && r <= fillTo && c >= range.c0 && c <= range.c1;
              const corner = !editing && r === range.r1 && c === range.c1;
              return (
                <div
                  key={col.id}
                  id={`${errorId}-cell-${r}-${c}`}
                  role="gridcell"
                  aria-colindex={c + 1}
                  aria-selected={selected}
                  aria-readonly={col.readOnly || undefined}
                  data-pos={`${r}:${c}`}
                  data-active={isActive || undefined}
                  data-selected={selected || undefined}
                  onPointerDown={(e) => {
                    if (isEditing || e.button !== 0) return;
                    if ((e.target as HTMLElement).dataset.fillHandle !== undefined) return;
                    e.preventDefault();
                    gridRef.current?.focus();
                    if (editing) commitEdit();
                    if (e.shiftKey) setActive({ r, c });
                    else {
                      setActive({ r, c });
                      setAnchor({ r, c });
                    }
                    dragging.current = "select";
                  }}
                  onDoubleClick={() => startEdit()}
                  className={cn(
                    "relative flex h-10 min-w-0 items-center border-e border-b border-border px-2.5 text-body-sm last:border-e-0 select-none",
                    col.type === "number" && "justify-end tabular-nums",
                    col.readOnly && "text-muted-foreground",
                    selected && "bg-primary/10",
                    inFill && "bg-primary/5 outline-1 -outline-offset-1 outline-dashed outline-ring",
                    isActive && "z-[1] outline-2 -outline-offset-2 outline-ring",
                  )}
                >
                  {isEditing ? (
                    <>
                      {col.type === "select" ? (
                        <select
                          autoFocus
                          aria-label={w.cell(col.header, r + 1)}
                          aria-invalid={editing.error ? true : undefined}
                          aria-describedby={editing.error ? errorId : undefined}
                          value={editing.draft}
                          onChange={(e) => setEditing({ draft: e.target.value })}
                          onKeyDown={(e) => {
                            e.stopPropagation();
                            if (e.key === "Enter") commitEdit({ r: r + 1, c });
                            if (e.key === "Escape") {
                              setEditing(null);
                              focusGrid();
                            }
                          }}
                          onBlur={() => commitEdit()}
                          className={cn(controlClasses, "absolute inset-0 h-full rounded-none px-1.5")}
                        >
                          <option value="">—</option>
                          {col.options?.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          autoFocus
                          aria-label={w.cell(col.header, r + 1)}
                          aria-invalid={editing.error ? true : undefined}
                          aria-describedby={editing.error ? errorId : undefined}
                          inputMode={col.type === "number" ? "decimal" : undefined}
                          value={editing.draft}
                          onChange={(e) => setEditing({ draft: e.target.value })}
                          onKeyDown={(e) => {
                            e.stopPropagation();
                            if (e.key === "Enter") {
                              e.preventDefault();
                              commitEdit({ r: e.shiftKey ? r - 1 : r + 1, c });
                            } else if (e.key === "Tab") {
                              e.preventDefault();
                              commitEdit({ r, c: c + (e.shiftKey ? -1 : 1) });
                            } else if (e.key === "Escape") {
                              e.preventDefault();
                              setEditing(null);
                              focusGrid();
                            }
                          }}
                          onBlur={() => {
                            if (!commitEdit()) {
                              setEditing(null);
                            }
                          }}
                          className={cn(controlClasses, "absolute inset-0 h-full rounded-none px-1.5", col.type === "number" && "text-right")}
                        />
                      )}
                      {editing.error ? (
                        <p id={errorId} role="alert" className="absolute top-full start-0 z-20 mt-1 w-max max-w-64 rounded-md border border-destructive/40 bg-popover px-2.5 py-1.5 text-caption text-destructive shadow-md animate-snap-in">
                          {editing.error}
                        </p>
                      ) : null}
                    </>
                  ) : (
                    <span className="truncate">{display(col, v)}</span>
                  )}
                  {corner ? (
                    <span
                      data-fill-handle=""
                      aria-hidden="true"
                      title={w.dragToFill}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        dragging.current = "fill";
                        setFillTo(range.r1);
                      }}
                      className="absolute -right-1 -bottom-1 z-[2] size-2.5 cursor-crosshair rounded-full border-2 border-card bg-ring pointer-coarse:size-4"
                    />
                  ) : null}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <p className="sr-only">{w.keyboardHelp}</p>
    </div>
  );
}
