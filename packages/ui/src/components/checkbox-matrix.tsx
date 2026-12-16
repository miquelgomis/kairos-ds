"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { LockIcon } from "../lib/icons.tsx";
import { Checkbox } from "./checkbox.tsx";
import { useFormReset } from "../lib/form-reset.ts";

export interface MatrixColumn {
  id: string;
  label: string;
  icon?: React.ReactNode;
  description?: string;
}

export interface MatrixRow {
  id: string;
  label: string;
  description?: React.ReactNode;
  icon?: React.ReactNode;
}

export interface MatrixGroup {
  id: string;
  /** Leave empty for an ungrouped list. */
  label?: string;
  description?: React.ReactNode;
  rows: readonly MatrixRow[];
}

export interface MatrixCellState {
  /** Can't be changed. Its checked state still comes from the value. */
  locked?: boolean;
  /** Granted by something else: true, or the source ("Member"). Shown checked and quiet. */
  inherited?: boolean | string;
  /** Why it is locked or inherited, read with the checkbox. */
  reason?: string;
  /** No checkbox in this cell (the option doesn't apply). */
  hidden?: boolean;
}

/** Checked columns per row id: { "new-message": ["email", "push"] }. */
export type CheckboxMatrixValue = Readonly<Record<string, readonly string[]>>;

export interface CheckboxMatrixLabels {
  /** Hidden name of the corner header cell when there is no cornerLabel. */
  item: string;
  /** Column select-all: "All email". */
  allColumn: (column: string) => string;
  /** Group select-all: "Bookings: all email". */
  groupColumn: (group: string, column: string) => string;
  /** Announced after a select-all: "All email: all on." */
  toggled: (label: string, on: boolean) => string;
  /** Note on an inherited cell; source is set when inherited is a string. */
  inherited: (source?: string) => string;
  locked: string;
}

/** Sentence case after "All": "Read" becomes "read", acronyms like "SMS" stay. */
function lowerLabel(label: string) {
  return /^\p{Lu}\p{Ll}/u.test(label) ? label.charAt(0).toLocaleLowerCase() + label.slice(1) : label;
}

export const defaultCheckboxMatrixLabels: CheckboxMatrixLabels = {
  item: "Item",
  allColumn: (column) => `All ${lowerLabel(column)}`,
  groupColumn: (group, column) => `${group}: all ${lowerLabel(column)}`,
  toggled: (label, on) => `${label}: ${on ? "all on" : "all off"}.`,
  inherited: (source) => `inherited${source ? ` from ${source}` : ""}`,
  locked: "locked",
};

export interface CheckboxMatrixProps extends Omit<React.ComponentProps<"table">, "defaultValue"> {
  columns: readonly MatrixColumn[];
  groups: readonly MatrixGroup[];
  value?: CheckboxMatrixValue;
  defaultValue?: CheckboxMatrixValue;
  onValueChange?: (value: CheckboxMatrixValue) => void;
  /** Lock, inherit or hide single cells. */
  getCell?: (rowId: string, columnId: string) => MatrixCellState | undefined;
  /** A select-all box under each column header. Default false. */
  columnToggles?: boolean;
  /** A select-all box per column on each labelled group row. Default true. */
  groupToggles?: boolean;
  /** Text in the top-left header cell, e.g. "Permission". */
  cornerLabel?: string;
  /** The table's name. Required for screen readers when there's no visible heading. */
  caption?: string;
  /** Show the caption visibly. Default false (screen readers only). */
  showCaption?: boolean;
  /** Every built-in string, for translation. */
  labels?: Partial<CheckboxMatrixLabels>;
}

const has = (value: CheckboxMatrixValue, row: string, col: string) => value[row]?.includes(col) ?? false;

function setCell(value: CheckboxMatrixValue, row: string, col: string, on: boolean): CheckboxMatrixValue {
  const current = value[row] ?? [];
  const next = on ? (current.includes(col) ? current : [...current, col]) : current.filter((c) => c !== col);
  return { ...value, [row]: next };
}

/**
 * Rows × columns of checkboxes with group headers, select-all boxes that go
 * indeterminate, locked and inherited cells, and arrow-key navigation
 * between cells. The primitive behind notification preferences and
 * permission matrices; on phones each row stacks with its column names.
 */

/** A cell hidden by the layout (the column toggles on phones) is not a place for focus. */
function shown(el: HTMLElement): boolean {
  // checkVisibility is false under display:none; without it (no layout engine) every cell counts.
  return typeof el.checkVisibility === "function" ? el.checkVisibility() : true;
}

export function CheckboxMatrix({
  columns,
  groups,
  value: valueProp,
  defaultValue = {},
  onValueChange,
  getCell,
  columnToggles = false,
  groupToggles = true,
  cornerLabel,
  caption,
  showCaption = false,
  labels: labelsProp,
  className,
  ...props
}: CheckboxMatrixProps) {
  const labels = { ...defaultCheckboxMatrixLabels, ...labelsProp };
  const [internal, setInternal] = React.useState<CheckboxMatrixValue>(defaultValue);
  const value = valueProp ?? internal;
  const [active, setActive] = React.useState<{ r: number; c: number } | null>(null);
  const tableRef = React.useRef<HTMLTableElement | null>(null);
  // A change not rendered yet: several changes in one tick build on each other instead of on the render's copy.
  const pending = React.useRef<CheckboxMatrixValue | null>(null);
  const current = () => pending.current ?? value;

  const commit = (next: CheckboxMatrixValue) => {
    pending.current = next;
    queueMicrotask(() => {
      pending.current = null;
    });
    if (valueProp === undefined) setInternal(next);
    onValueChange?.(next);
  };

  // Each box also reports a change when its form is reset (back to how it was when it mounted, one box
  // at a time): only clicks count, and the matrix resets as a whole below.
  const clicked = React.useRef(false);
  const markClicked = () => {
    clicked.current = true;
  };
  const userChange = (v: boolean | "indeterminate", apply: (on: boolean) => void) => {
    if (!clicked.current) return;
    clicked.current = false;
    apply(v === true);
  };
  // A form reset brings an uncontrolled matrix back to defaultValue, as native checkboxes do.
  const resetRef = useFormReset(() => {
    if (valueProp === undefined) setInternal(defaultValue);
  });
  const setTable = React.useCallback(
    (el: HTMLTableElement | null) => {
      tableRef.current = el;
      resetRef(el);
    },
    [resetRef],
  );

  const cell = (row: string, col: string): MatrixCellState => getCell?.(row, col) ?? {};
  const editable = (row: string, col: string) => {
    const s = cell(row, col);
    return !s.locked && !s.inherited && !s.hidden;
  };

  /** Checked state for a set of rows in one column, over editable cells only. */
  const aggregate = (rows: readonly MatrixRow[], col: string): boolean | "indeterminate" | null => {
    const cells = rows.filter((r) => editable(r.id, col));
    if (!cells.length) return null;
    const on = cells.filter((r) => has(value, r.id, col)).length;
    return on === 0 ? false : on === cells.length ? true : "indeterminate";
  };

  const setMany = (rows: readonly MatrixRow[], col: string, on: boolean, label: string) => {
    let next = current();
    for (const r of rows) if (editable(r.id, col)) next = setCell(next, r.id, col, on);
    commit(next);
    announce(labels.toggled(label, on));
  };

  // Row indices for keyboard navigation, counted as rendered.
  let r = 0;
  const nav = (rowIndex: number, colIndex: number) => ({
    "data-matrix-cell": "",
    "data-r": rowIndex,
    "data-c": colIndex,
    tabIndex: active && active.r === rowIndex && active.c === colIndex ? 0 : -1,
    onFocus: () => setActive({ r: rowIndex, c: colIndex }),
  });

  // One tab stop for the whole grid: the last focused cell, or the first enabled one. Checked
  // again whenever something that decides which cells render, or which are disabled, changes.
  React.useEffect(() => {
    const table = tableRef.current;
    if (!table) return;
    const current = active && table.querySelector<HTMLElement>(`[data-matrix-cell][data-r="${active.r}"][data-c="${active.c}"]:not(:disabled)`);
    if (current && shown(current)) return;
    const first = [...table.querySelectorAll<HTMLElement>("[data-matrix-cell]:not(:disabled)")].find(shown);
    if (first) setActive({ r: Number(first.dataset.r), c: Number(first.dataset.c) });
  }, [active, columns, groups, value, getCell, columnToggles, groupToggles]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLTableElement>) => {
    const target = event.target as HTMLElement;
    if (!target.hasAttribute("data-matrix-cell")) return;
    const cr = Number(target.dataset.r);
    const cc = Number(target.dataset.c);
    const moves: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const table = tableRef.current;
    if (!table) return;
    const find = (rr: number, ccc: number) => {
      const cell = table.querySelector<HTMLElement>(`[data-matrix-cell][data-r="${rr}"][data-c="${ccc}"]:not(:disabled)`);
      return cell && shown(cell) ? cell : null;
    };
    let next: HTMLElement | null = null;
    if (event.key in moves) {
      const [dr, dc] = moves[event.key]!;
      const rtl = getComputedStyle(table).direction === "rtl";
      const dcc = rtl ? -dc : dc;
      for (let step = 1; step < 200 && !next; step++) {
        const nr = cr + dr * step;
        const nc = cc + dcc * step;
        if (nr < 0 || nc < 0 || nc >= columns.length || nr > r) break;
        next = find(nr, nc);
      }
    } else if (event.key === "Home" || event.key === "End") {
      const order = Array.from({ length: columns.length }, (_, i) => i);
      for (const c of event.key === "Home" ? order : order.reverse()) {
        next = find(cr, c);
        if (next) break;
      }
    } else return;
    event.preventDefault();
    next?.focus();
  };

  return (
    <table
      ref={setTable}
      data-slot="checkbox-matrix"
      onKeyDown={onKeyDown}
      className={cn(
        "w-full border-separate border-spacing-0 text-body-sm",
        // phones: each row stacks, and every box shows its column name
        "max-sm:block max-sm:[&_tbody]:block max-sm:[&_tr]:flex max-sm:[&_tr]:flex-wrap max-sm:[&_tr]:gap-x-5 max-sm:[&_tr]:gap-y-2",
        className,
      )}
      {...props}
    >
      {caption ? <caption className={cn("pb-3 text-left font-display text-heading-4 max-sm:block", !showCaption && "sr-only")}>{caption}</caption> : null}
      <thead className="max-sm:sr-only">
        <tr>
          <th scope="col" className="pb-3 text-left align-bottom text-caption font-semibold text-muted-foreground">{cornerLabel ?? <span className="sr-only">{labels.item}</span>}</th>
          {columns.map((col, ci) => {
            const all = columnToggles ? aggregate(groups.flatMap((g) => g.rows), col.id) : null;
            return (
              <th key={col.id} scope="col" data-slot="checkbox-matrix-column" className="w-20 px-2 pb-3 align-bottom text-caption font-semibold text-muted-foreground sm:w-24">
                <span className="grid justify-items-center gap-1.5 text-center [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0">
                  {col.icon ? <span aria-hidden="true">{col.icon}</span> : null}
                  <span title={col.description}>{col.label}</span>
                  {all !== null ? (
                    // Phones hide the header (each row names its columns), so the column toggles go with it:
                    // left focusable inside an invisible header, keyboard users would land on nothing.
                    <span className="contents max-sm:hidden">
                    <Checkbox
                      {...nav(0, ci)}
                      checked={all}
                      aria-label={labels.allColumn(col.label)}
                      onClick={markClicked}
                      onCheckedChange={(v) => userChange(v, (on) => setMany(groups.flatMap((g) => g.rows), col.id, on, labels.allColumn(col.label)))}
                    />
                    </span>
                  ) : null}
                </span>
              </th>
            );
          })}
        </tr>
      </thead>
      {groups.map((group) => {
        const groupRow = group.label && groupToggles ? ++r : null;
        return (
          <tbody key={group.id} data-slot="checkbox-matrix-group">
            {group.label ? (
              <tr data-slot="checkbox-matrix-group-row" className="max-sm:mt-5 max-sm:border-b max-sm:border-border max-sm:pb-2">
                <th scope="rowgroup" className="border-b border-border pt-5 pb-2 pe-3 text-left align-bottom max-sm:w-full max-sm:border-0 max-sm:pt-0 max-sm:pb-0">
                  <span className="block font-display text-heading-4">{group.label}</span>
                  {group.description ? <span className="block text-body-sm font-normal text-muted-foreground">{group.description}</span> : null}
                </th>
                {columns.map((col, ci) => {
                  const all = groupToggles ? aggregate(group.rows, col.id) : null;
                  return (
                    <td key={col.id} className="border-b border-border px-2 pt-5 pb-2 text-center align-bottom max-sm:border-0 max-sm:p-0 max-sm:empty:hidden">
                      {all !== null && groupRow !== null ? (
                        <label className="inline-flex items-center gap-2">
                          <Checkbox
                            {...nav(groupRow, ci)}
                            checked={all}
                            aria-label={labels.groupColumn(group.label!, col.label)}
                            onClick={markClicked}
                            onCheckedChange={(v) => userChange(v, (on) => setMany(group.rows, col.id, on, `${group.label}, ${col.label}`))}
                          />
                          <span aria-hidden="true" className="text-caption text-muted-foreground sm:hidden">{labels.allColumn(col.label)}</span>
                        </label>
                      ) : null}
                    </td>
                  );
                })}
              </tr>
            ) : null}
            {group.rows.map((row) => {
              const ri = ++r;
              return (
                <tr key={row.id} data-slot="checkbox-matrix-row" className="group/row max-sm:border-b max-sm:border-border max-sm:py-3 max-sm:last:border-0">
                  <th scope="row" className="border-b border-border py-3 pe-3 text-left align-middle font-normal group-last/row:border-0 max-sm:w-full max-sm:border-0 max-sm:py-0">
                    <span className="flex items-start gap-2.5 [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0">
                      {row.icon ? <span aria-hidden="true" className="mt-0.5 text-muted-foreground">{row.icon}</span> : null}
                      <span className="grid gap-0.5">
                        <span className="text-label">{row.label}</span>
                        {row.description ? <span className="text-body-sm text-pretty text-muted-foreground">{row.description}</span> : null}
                      </span>
                    </span>
                  </th>
                  {columns.map((col, ci) => {
                    const s = cell(row.id, col.id);
                    const checked = has(value, row.id, col.id) || !!s.inherited;
                    const note = s.inherited
                      ? labels.inherited(typeof s.inherited === "string" ? s.inherited : undefined)
                      : s.locked
                        ? labels.locked
                        : null;
                    return (
                      <td
                        key={col.id}
                        data-slot="checkbox-matrix-cell"
                        data-locked={s.locked || undefined}
                        data-inherited={s.inherited ? "" : undefined}
                        className={cn("border-b border-border px-2 py-3 text-center align-middle group-last/row:border-0 max-sm:border-0 max-sm:p-0", s.hidden && "max-sm:hidden")}
                      >
                        {s.hidden ? (
                          <span aria-hidden="true" className="text-muted-foreground max-sm:hidden">–</span>
                        ) : (
                          <label className="relative inline-flex items-center gap-2" title={s.reason}>
                            <Checkbox
                              {...nav(ri, ci)}
                              checked={checked}
                              disabled={!!s.locked || !!s.inherited}
                              aria-label={`${row.label}, ${col.label}${note ? ` (${note}${s.reason ? `: ${s.reason}` : ""})` : ""}`}
                              onClick={markClicked}
                              onCheckedChange={(v) => userChange(v, (on) => commit(setCell(current(), row.id, col.id, on)))}
                              className={cn(
                                (s.locked || s.inherited) && "disabled:opacity-100",
                                s.inherited && "data-[state=checked]:border-foreground/30 data-[state=checked]:bg-foreground/30 data-[state=checked]:text-background",
                                s.locked && "data-[state=checked]:border-foreground/60 data-[state=checked]:bg-foreground/60 data-[state=checked]:text-background",
                              )}
                            />
                            {s.locked ? <LockIcon aria-hidden="true" className="absolute -end-3.5 -top-1.5 size-3 text-muted-foreground max-sm:static" /> : null}
                            <span aria-hidden="true" className="text-caption text-muted-foreground sm:hidden">{col.label}</span>
                          </label>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        );
      })}
    </table>
  );
}

export { has as matrixHas, setCell as matrixSet };
