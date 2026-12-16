"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, TrashIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { iconHost } from "./icon.tsx";
import { SortableHandle, SortableItem, SortableList, useSortableList } from "./sortable.tsx";

/* ------------------------------------------------------------------------------------------------
 * Names and form data
 * ----------------------------------------------------------------------------------------------*/

/** `items[2].email`: the name a field of row 2 posts under. */
export function repeaterFieldName(name: string, index: number, field: string): string {
  return `${name}[${index}].${field}`;
}

const keyPattern = (name: string) => new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\[(\\d+)\\]\\.(.+)$`);

/** True when every value of a row is blank text (or an empty file). The default emptiness test. */
export function isBlankRow(values: Record<string, FormDataEntryValue[]>): boolean {
  return Object.values(values).every((list) =>
    list.every((v) => (typeof v === "string" ? v.trim() === "" : v.size === 0)),
  );
}

/**
 * Read rows back from a FormData (a server action, a route handler, or the
 * client): `items[0].name=Ana&items[0].email=…` → `[{ name: "Ana", email: "…" }]`.
 * Fields that appear several times in a row (checkbox groups) become arrays.
 */
export function readRepeaterRows(formData: FormData, name: string): Record<string, string | string[]>[] {
  const pattern = keyPattern(name);
  const rows = new Map<number, Record<string, string | string[]>>();
  for (const [key, value] of formData.entries()) {
    const match = pattern.exec(key);
    if (!match || typeof value !== "string") continue;
    const index = Number(match[1]);
    const field = match[2]!;
    const row = rows.get(index) ?? {};
    const prev = row[field];
    row[field] = prev === undefined ? value : Array.isArray(prev) ? [...prev, value] : [prev, value];
    rows.set(index, row);
  }
  return [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([, row]) => row);
}

/**
 * Rewrites a FormData in place: drops the rows `isEmpty` calls empty and
 * renumbers the rest from 0, so the server receives `items[0]…items[n]`
 * with no gaps. RepeaterField does this on submit; call it yourself when you
 * build FormData by hand.
 */
export function compactRepeaterFormData(
  formData: FormData,
  name: string,
  isEmpty: (values: Record<string, FormDataEntryValue[]>, index: number) => boolean = isBlankRow,
  /** Full names to leave out of the emptiness test (companions such as a currency code; RepeaterField passes the inputs marked data-kairos-aux). They are still posted. */
  ignore: ReadonlySet<string> = new Set(),
): void {
  const pattern = keyPattern(name);
  const rows = new Map<number, [string, FormDataEntryValue][]>();
  const keys = new Set<string>();
  for (const [key, value] of formData.entries()) {
    const match = pattern.exec(key);
    if (!match) continue;
    keys.add(key);
    const index = Number(match[1]);
    const list = rows.get(index) ?? [];
    list.push([match[2]!, value]);
    rows.set(index, list);
  }
  if (rows.size === 0) return;
  for (const key of keys) formData.delete(key);
  let next = 0;
  for (const [index, entries] of [...rows.entries()].sort((a, b) => a[0] - b[0])) {
    const values: Record<string, FormDataEntryValue[]> = {};
    for (const [field, value] of entries) {
      if (!ignore.has(repeaterFieldName(name, index, field))) (values[field] ??= []).push(value);
    }
    if (isEmpty(values, index)) continue;
    for (const [field, value] of entries) formData.append(repeaterFieldName(name, next, field), value);
    next++;
  }
}

/* ------------------------------------------------------------------------------------------------
 * Component
 * ----------------------------------------------------------------------------------------------*/

export interface RepeaterRowContext<T> {
  row: T;
  index: number;
  /** Stable key of the row. */
  id: string;
  /** `name("email")` → `items[2].email`. Put it on every control in the row. */
  name: (field: string) => string;
  /** A unique id for a control in this row, for label htmlFor. */
  fieldId: (field: string) => string;
  /** Merge a change into the row (controlled inputs). */
  update: (patch: Partial<T>) => void;
  remove: () => void;
  /** Row label, e.g. "Guest 2". */
  label: string;
}

export interface RepeaterFieldProps<T extends object> extends Omit<React.ComponentProps<"fieldset">, "defaultValue" | "onChange" | "children"> {
  /** Base name of the array: rows post as `name[0].field`. */
  name: string;
  /** Rows, controlled. Pair with onValueChange. */
  value?: readonly T[];
  /** Initial rows, uncontrolled. Padded with createRow up to min. */
  defaultValue?: readonly T[];
  onValueChange?: (rows: T[]) => void;
  /** Makes a new, empty row. */
  createRow: () => T;
  /** The fields of one row. */
  renderRow: (row: RepeaterRowContext<T>) => React.ReactNode;
  /** Stable id per row. Default: internal keys that follow adds, removes and moves. */
  getRowId?: (row: T, index: number) => string;
  /** Fewest rows: remove is disabled at this count. Default 0. */
  min?: number;
  /** Most rows: add is disabled at this count. */
  max?: number;
  /** Visible group label (the fieldset legend). */
  legend?: React.ReactNode;
  description?: React.ReactNode;
  /** Names a row in buttons and announcements. Default labels.item: "Item 3". */
  itemLabel?: (row: T, index: number) => string;
  /** Text of the add button. Default labels.add ("Add item"). */
  addLabel?: React.ReactNode;
  /** Icon of the add button, from any source. Default a plus. */
  addIcon?: React.ReactNode;
  /** Drag handles and move buttons. Default true. */
  reorderable?: boolean;
  /** "stacked": each row is a card with a header and its fields below. "inline": one line per row on wide screens. Default "stacked". */
  layout?: "stacked" | "inline";
  /** Drop rows where every value is blank when the form posts, and renumber the rest. Default true. */
  ignoreEmptyRows?: boolean;
  /** Override the emptiness test used on submit. Receives the row's posted values. */
  isRowEmpty?: (values: Record<string, FormDataEntryValue[]>, index: number) => boolean;
  /** Shown when there are no rows. Default labels.empty ("Nothing added yet."). */
  emptyText?: React.ReactNode;
  /** Every string, for translation: row names, buttons, count and announcements. itemLabel, addLabel and emptyText win. Defaults in defaultRepeaterFieldLabels. */
  labels?: Partial<RepeaterFieldLabels>;
}

export interface RepeaterFieldLabels {
  /** Default row name; `n` is 1-based. */
  item: (n: number) => string;
  add: string;
  empty: string;
  /** `count` is the number of rows afterwards. */
  added: (item: string, count: number) => string;
  removed: (item: string, count: number) => string;
  /** Rows used out of max. */
  countOf: (count: number, max: number) => string;
  limit: (max: number) => string;
  remove: (item: string) => string;
  moveUp: (item: string) => string;
  moveDown: (item: string) => string;
}

export const defaultRepeaterFieldLabels: RepeaterFieldLabels = {
  item: (n) => `Item ${n}`,
  add: "Add item",
  empty: "Nothing added yet.",
  added: (item, count) => `${item} added. ${count} ${count === 1 ? "item" : "items"}.`,
  removed: (item, count) => `${item} removed. ${count} ${count === 1 ? "item" : "items"} left.`,
  countOf: (count, max) => `${count} of ${max}`,
  limit: (max) => `You can add up to ${max}.`,
  remove: (item) => `Remove ${item}`,
  moveUp: (item) => `Move ${item} up`,
  moveDown: (item) => `Move ${item} down`,
};

/** Calls renderRow as a component, so the row's remove and update callbacks are handlers, not render-time calls. */
function RenderRepeaterRow<T>({ render, ctx }: { render: (ctx: RepeaterRowContext<T>) => React.ReactNode; ctx: RepeaterRowContext<T> }) {
  return render(ctx);
}

interface RowKeys {
  keys: string[];
  /** The number in the next key made. */
  next: number;
}

/** Drop keys past `length`, or add new ones up to it. */
function resizeKeys(state: RowKeys, length: number): RowKeys {
  const keys = state.keys.slice(0, length);
  let next = state.next;
  while (keys.length < length) keys.push(`k${next++}`);
  return { keys, next };
}

/**
 * Repeating groups of fields: line items, guests, phone numbers, links.
 * Add, remove and reorder rows (drag, keyboard or move buttons) within min
 * and max. Every row is rendered as real inputs named `items[0].field`, so
 * the form posts without JavaScript; with it, blank rows are dropped and the
 * rest renumbered on submit. Focus lands on the new row after Add and on the
 * neighbouring row after Remove.
 */
export function RepeaterField<T extends object>({
  name,
  value,
  defaultValue,
  onValueChange,
  createRow,
  renderRow,
  getRowId,
  min = 0,
  max,
  legend,
  description,
  itemLabel: itemLabelProp,
  addLabel: addLabelProp,
  addIcon,
  reorderable = true,
  layout = "stacked",
  ignoreEmptyRows = true,
  isRowEmpty,
  emptyText: emptyTextProp,
  labels,
  disabled,
  className,
  ...props
}: RepeaterFieldProps<T>) {
  const t: RepeaterFieldLabels = { ...defaultRepeaterFieldLabels, ...labels };
  const itemLabel = itemLabelProp ?? ((_row: T, index: number) => t.item(index + 1));
  const addLabel = addLabelProp ?? t.add;
  const emptyText = emptyTextProp ?? t.empty;
  const baseId = React.useId();
  const controlled = value !== undefined;
  const [internal, setInternal] = React.useState<T[]>(() => {
    const start = [...(defaultValue ?? [])];
    while (start.length < min) start.push(createRow());
    return start;
  });
  const rows = (controlled ? value : internal) as readonly T[];

  // Internal keys follow the rows through our own operations; external changes resync by length.
  // A per-instance counter names them: the same keys on the server and the client.
  const [keyState, setKeyState] = React.useState<RowKeys>(() => resizeKeys({ keys: [], next: 0 }, rows.length));
  const synced = !getRowId && keyState.keys.length !== rows.length ? resizeKeys(keyState, rows.length) : keyState;
  if (synced !== keyState) setKeyState(synced);
  const keys = synced.keys;
  const ids = rows.map((row, i) => (getRowId ? getRowId(row, i) : keys[i]!));

  const rootRef = React.useRef<HTMLFieldSetElement>(null);
  const addRef = React.useRef<HTMLButtonElement>(null);
  const pendingFocus = React.useRef<{ id: string } | "add" | null>(null);

  const commit = (next: T[], nextKeys?: string[], nextKeyNumber = synced.next) => {
    if (nextKeys && !getRowId) setKeyState({ keys: nextKeys, next: nextKeyNumber });
    if (!controlled) setInternal(next);
    onValueChange?.(next);
  };

  const canAdd = !disabled && (max === undefined || rows.length < max);
  const canRemove = !disabled && rows.length > min;

  const add = () => {
    if (!canAdd) return;
    const row = createRow();
    const next = [...rows, row];
    const key = `k${synced.next}`;
    const nextKeys = [...keys, key];
    const id = getRowId ? getRowId(row, next.length - 1) : key;
    pendingFocus.current = { id };
    commit(next, nextKeys, synced.next + 1);
    announce(t.added(itemLabel(row, next.length - 1), next.length));
  };

  const remove = (index: number) => {
    if (!canRemove) return;
    const label = itemLabel(rows[index]!, index);
    const next = rows.filter((_, i) => i !== index);
    const nextKeys = keys.filter((_, i) => i !== index);
    const nextIds = ids.filter((_, i) => i !== index);
    // Focus the row that took its place, else the one before, else Add.
    const neighbour = nextIds[index] ?? nextIds[index - 1];
    pendingFocus.current = neighbour ? { id: neighbour } : "add";
    commit(next, nextKeys);
    announce(t.removed(label, next.length));
  };

  const reorder = (nextIds: (string | number)[]) => {
    const byId = new Map(ids.map((id, i) => [id, i]));
    const order = nextIds.map((id) => byId.get(String(id))!);
    commit(
      order.map((i) => rows[i]!),
      order.map((i) => keys[i]!),
    );
  };

  const update = (index: number, patch: Partial<T>) => {
    const next = rows.map((row, i) => (i === index ? { ...row, ...patch } : row));
    commit(next);
  };

  React.useLayoutEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    if (target === "add") {
      (addRef.current?.disabled ? rootRef.current?.querySelector<HTMLElement>("[data-slot=repeater-field-empty]") : addRef.current)?.focus();
      return;
    }
    const row = [...(rootRef.current?.querySelectorAll<HTMLElement>("[data-slot=repeater-field-row]") ?? [])].find((el) => el.dataset.rowId === target.id);
    const field = row?.querySelector<HTMLElement>(
      "[data-slot=repeater-field-row-body] :is(input:not([type=hidden]),select,textarea,button,[tabindex]:not([tabindex='-1']),[contenteditable=true]):not(:disabled)",
    );
    (field ?? row?.querySelector<HTMLElement>("[data-slot=repeater-field-remove]"))?.focus();
  });

  // Blank rows are dropped and the rest renumbered in the posted data.
  React.useEffect(() => {
    const form = rootRef.current?.form;
    if (!form || !ignoreEmptyRows) return;
    const onFormData = (event: FormDataEvent) => {
      // Hidden inputs (a currency code, an id) do not make a row filled in.
      // Only companions that always carry a value (a currency code, a unit, a slider position) are left
      // out of the emptiness test; the hidden inputs that hold a control's value (dates, numbers, picks) count.
      const hidden = new Set(
        [...(rootRef.current?.querySelectorAll<HTMLInputElement>("input[type=hidden][name][data-kairos-aux]") ?? [])].map((el) => el.name),
      );
      compactRepeaterFormData(event.formData, name, isRowEmpty, hidden);
    };
    form.addEventListener("formdata", onFormData);
    return () => form.removeEventListener("formdata", onFormData);
  }, [name, ignoreEmptyRows, isRowEmpty]);

  const count = rows.length;
  const limitText = max !== undefined ? t.countOf(count, max) : null;

  const body = rows.map((row, index) => {
    const id = ids[index]!;
    const label = itemLabel(row, index);
    const ctx: RepeaterRowContext<T> = {
      row,
      index,
      id,
      label,
      name: (field) => repeaterFieldName(name, index, field),
      fieldId: (field) => `${baseId}-${id}-${field}`,
      update: (patch) => update(index, patch),
      remove: () => remove(index),
    };
    return (
      <RepeaterRow
        t={t}
        key={id}
        id={id}
        index={index}
        label={label}
        layout={layout}
        reorderable={reorderable && !disabled && count > 1}
        canRemove={canRemove}
        onRemove={() => remove(index)}
      >
        <RenderRepeaterRow render={renderRow} ctx={ctx} />
      </RepeaterRow>
    );
  });

  return (
    <fieldset
      ref={rootRef}
      data-slot="repeater-field"
      data-layout={layout}
      data-count={count}
      disabled={disabled}
      aria-describedby={description ? `${baseId}-description` : undefined}
      className={cn("grid min-w-0 gap-3 disabled:opacity-60", className)}
      {...props}
    >
      {legend && (
        <legend data-slot="repeater-field-legend" className="mb-1 flex w-full items-baseline justify-between gap-3 text-label">
          <span>{legend}</span>
          {limitText && (
            <span data-slot="repeater-field-count" className="text-caption font-normal text-muted-foreground tabular-nums">
              {limitText}
            </span>
          )}
        </legend>
      )}
      {description && (
        <p id={`${baseId}-description`} data-slot="repeater-field-description" className="-mt-2 text-body-sm text-pretty text-muted-foreground">
          {description}
        </p>
      )}
      {count === 0 ? (
        <p
          data-slot="repeater-field-empty"
          tabIndex={-1}
          className="rounded-2xl border-2 border-dashed border-border px-4 py-6 text-center text-body-sm text-muted-foreground outline-none"
        >
          {emptyText}
        </p>
      ) : (
        <SortableList
          items={ids}
          onReorder={(next) => reorder(next)}
          disabled={!reorderable || disabled}
          data-slot="repeater-field-rows"
          className={cn("grid", layout === "stacked" ? "gap-3" : "gap-2")}
        >
          {body}
        </SortableList>
      )}
      <div data-slot="repeater-field-footer" className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button
          ref={addRef}
          type="button"
          variant="outline"
          size="sm"
          data-slot="repeater-field-add"
          onClick={add}
          disabled={!canAdd}
          startIcon={addIcon ?? <PlusIcon />}
        >
          {addLabel}
        </Button>
        {max !== undefined && count >= max ? (
          <span data-slot="repeater-field-limit" className="text-caption text-muted-foreground">
            {t.limit(max)}
          </span>
        ) : null}
      </div>
    </fieldset>
  );
}

const moveButton = cn(
  "grid size-8 place-content-center rounded-full text-muted-foreground pressable focus-ring pointer-coarse:size-10",
  "hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-30",
  iconHost,
);

function RepeaterRow({
  t,
  id,
  index,
  label,
  layout,
  reorderable,
  canRemove,
  onRemove,
  children,
}: {
  t: RepeaterFieldLabels;
  id: string;
  index: number;
  label: string;
  layout: "stacked" | "inline";
  reorderable: boolean;
  canRemove: boolean;
  onRemove: () => void;
  children: React.ReactNode;
}) {
  const headingId = `${React.useId()}-label`;
  const actions = (
    <div data-slot="repeater-field-row-actions" className="ms-auto flex shrink-0 items-center gap-0.5">
      {reorderable && <MoveButtons id={id} index={index} label={label} t={t} />}
      <button
        type="button"
        data-slot="repeater-field-remove"
        aria-label={t.remove(label)}
        disabled={!canRemove}
        onClick={onRemove}
        className={cn(moveButton, "hover:bg-destructive/10 hover:text-destructive")}
      >
        <TrashIcon />
      </button>
    </div>
  );
  return (
    <SortableItem
      id={id}
      label={label}
      data-slot="repeater-field-row"
      data-row-id={id}
      className={cn(
        "rounded-2xl border border-border bg-card text-card-foreground",
        layout === "stacked" ? "grid gap-3 p-3 sm:p-4" : "flex flex-wrap items-start gap-2 p-2 sm:flex-nowrap",
        "data-[state=lifted]:shadow-md",
      )}
    >
      {layout === "stacked" ? (
        <>
          <div data-slot="repeater-field-row-header" className="flex min-w-0 items-center gap-1.5">
            {reorderable && <SortableHandle size="sm" />}
            <span id={headingId} className="min-w-0 truncate text-label">
              {label}
            </span>
            {actions}
          </div>
          <div data-slot="repeater-field-row-body" role="group" aria-labelledby={headingId} className="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
            {children}
          </div>
        </>
      ) : (
        <>
          {reorderable && <SortableHandle size="sm" className="mt-1.5" />}
          <span id={headingId} className="sr-only">
            {label}
          </span>
          <div data-slot="repeater-field-row-body" role="group" aria-labelledby={headingId} className="grid min-w-0 flex-1 basis-full gap-2 sm:basis-auto sm:grid-flow-col sm:auto-cols-[minmax(0,1fr)] max-sm:order-last">
            {children}
          </div>
          <div className="contents max-sm:flex max-sm:min-w-0 max-sm:flex-1 max-sm:items-center max-sm:gap-1.5">
            <span aria-hidden="true" className="text-label sm:hidden">
              {label}
            </span>
            {actions}
          </div>
        </>
      )}
    </SortableItem>
  );
}

function MoveButtons({ id, index, label, t }: { id: string; index: number; label: string; t: RepeaterFieldLabels }) {
  const list = useSortableList();
  const last = list.ids.length - 1;
  const up = React.useRef<HTMLButtonElement>(null);
  const down = React.useRef<HTMLButtonElement>(null);
  // At the first or last place the pressed button turns disabled: hand focus to its twin.
  const move = (to: number, other: React.RefObject<HTMLButtonElement | null>) => {
    list.move(id, to);
    if (to === 0 || to === last) requestAnimationFrame(() => other.current?.focus());
  };
  return (
    <>
      <button ref={up} type="button" data-slot="repeater-field-move-up" className={moveButton} aria-label={t.moveUp(label)} disabled={index <= 0} onClick={() => move(index - 1, down)}>
        <ArrowUpIcon />
      </button>
      <button ref={down} type="button" data-slot="repeater-field-move-down" className={moveButton} aria-label={t.moveDown(label)} disabled={index >= last} onClick={() => move(index + 1, up)}>
        <ArrowDownIcon />
      </button>
    </>
  );
}
