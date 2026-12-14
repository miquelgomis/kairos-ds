"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { PlusIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { Checkbox } from "./checkbox.tsx";
import { Input, controlClasses } from "./input.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";
import {
  isConditionActive,
  useDataTable,
  type DataTableFilterCondition,
  type DataTableFilterOperator,
  type DataTableResolvedColumn,
} from "./data-table-core.tsx";

const pill = "rounded-full bg-highlight px-2 py-0.5 text-caption font-semibold text-highlight-foreground";

/** Short text for an active column filter: "Running, Failed", "1k–5k", "after Dec 3". */
export function describeCondition<T>(column: DataTableResolvedColumn<T>, c: DataTableFilterCondition, format: (v: unknown) => string): string {
  const v = c.value;
  switch (c.operator) {
    case "in":
    case "notIn": {
      const labels = (v as string[]).map((x) => column.resolvedOptions.find((o) => o.value === x)?.label ?? x);
      const text = labels.length > 2 ? `${labels.length} selected` : labels.join(", ");
      return c.operator === "notIn" ? `not ${text}` : text;
    }
    case "between": {
      const [a, b] = (v as unknown[]) ?? [];
      if (a != null && a !== "" && b != null && b !== "") return `${format(a)}–${format(b)}`;
      return a != null && a !== "" ? `≥ ${format(a)}` : `≤ ${format(b)}`;
    }
    case "isTrue": return "Yes";
    case "isFalse": return "No";
    case "isEmpty": return "empty";
    case "isNotEmpty": return "not empty";
    case "contains": return `“${String(v)}”`;
    case "notContains": return `not “${String(v)}”`;
    case "startsWith": return `starts “${String(v)}”`;
    case "equals": return `= ${format(v)}`;
    case "notEquals": return `≠ ${format(v)}`;
    case "gt": return `> ${format(v)}`;
    case "gte": return `≥ ${format(v)}`;
    case "lt": return `< ${format(v)}`;
    case "lte": return `≤ ${format(v)}`;
    case "before": return `before ${format(v)}`;
    case "after": return `after ${format(v)}`;
  }
}

export interface DataTableFilterEditorProps extends React.ComponentProps<"div"> {
  /** The column id. */
  column: string;
}

/**
 * The editor for one column's filter, by type: checkboxes with counts for
 * select columns, a range for numbers and dates, Any/Yes/No for booleans,
 * text matching for the rest. Used inside the faceted filter, the header
 * menu and the mobile filter sheet.
 */
export function DataTableFilterEditor({ column: columnId, className, ...props }: DataTableFilterEditorProps) {
  const table = useDataTable();
  const column = table.getColumn(columnId);
  const condition = table.getColumnFilter(columnId);
  const [query, setQuery] = React.useState("");
  const [textOp, setTextOp] = React.useState<DataTableFilterOperator>(condition?.operator ?? "contains");
  if (!column) return null;
  const set = (operator: DataTableFilterOperator, value?: unknown) => table.setColumnFilter(columnId, { operator, value });
  const clear = () => table.setColumnFilter(columnId, null);
  const name = column.label;

  let body: React.ReactNode;
  if (column.type === "select") {
    const facets = table.getFacets(columnId);
    const selected = new Set(condition?.operator === "in" ? (condition.value as string[]) : []);
    const multiple = column.filterMultiple !== false;
    const options = column.resolvedOptions.filter((o) => !query || o.label.toLowerCase().includes(query.toLowerCase()));
    const toggle = (value: string, on: boolean) => {
      const next = multiple ? new Set(selected) : new Set<string>();
      if (on) next.add(value);
      else next.delete(value);
      if (next.size === 0) clear();
      else set("in", [...next]);
    };
    body = (
      <>
        {column.resolvedOptions.length > 7 ? (
          <Input
            type="search"
            aria-label={`Search ${name} options`}
            placeholder={`Search ${name.toLowerCase()}…`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-8"
          />
        ) : null}
        <div role="group" aria-label={name} className="grid max-h-64 overflow-y-auto">
          {options.map((o) => {
            const id = `${columnId}-${o.value}`;
            const on = selected.has(o.value);
            return (
              <label
                key={o.value}
                htmlFor={id}
                data-slot="data-table-facet-option"
                data-state={on ? "checked" : "unchecked"}
                className="flex min-h-8 cursor-pointer items-center gap-2 rounded-md px-2 text-body-sm transition-colors motion-hover hover:bg-accent hover:text-accent-foreground pointer-coarse:min-h-11"
              >
                <Checkbox id={id} checked={on} onCheckedChange={(c) => toggle(o.value, c === true)} />
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                <span className="text-caption font-medium tabular-nums text-muted-foreground">{formatNumber(facets.get(o.value) ?? 0, table.locale)}</span>
              </label>
            );
          })}
          {options.length === 0 ? <p className="px-1.5 py-2 text-body-sm text-muted-foreground">No options.</p> : null}
        </div>
      </>
    );
  } else if (column.type === "boolean") {
    const current = condition?.operator === "isTrue" ? "yes" : condition?.operator === "isFalse" ? "no" : "any";
    const facets = table.getFacets(columnId);
    body = (
      <div role="radiogroup" aria-label={name} className="grid grid-cols-3 gap-1 rounded-full bg-foreground/10 p-1">
        {(["any", "yes", "no"] as const).map((v) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={current === v}
            onClick={() => (v === "any" ? clear() : set(v === "yes" ? "isTrue" : "isFalse"))}
            className={cn(
              "h-7 rounded-full text-label tabular-nums text-muted-foreground transition-colors motion-hover hover:text-foreground pointer-coarse:h-10",
              "aria-checked:bg-background aria-checked:text-foreground aria-checked:shadow-sm",
              "pressable focus-ring",
            )}
          >
            {v === "any" ? "Any" : v === "yes" ? `Yes ${facets.get("true") ?? 0}` : `No ${facets.get("false") ?? 0}`}
          </button>
        ))}
      </div>
    );
  } else if (column.type === "number" || column.type === "date") {
    const [lo, hi] = condition?.operator === "between" ? ((condition.value as unknown[]) ?? []) : [];
    const update = (a: unknown, b: unknown) => {
      const empty = (x: unknown) => x == null || x === "";
      if (empty(a) && empty(b)) clear();
      else set("between", [empty(a) ? null : a, empty(b) ? null : b]);
    };
    const parse = (s: string) => (column.type === "number" ? (s === "" ? null : Number(s)) : s);
    const type = column.type === "number" ? "number" : "date";
    body = (
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="sr-only">{name} range</legend>
        <label className="grid gap-1 text-caption text-muted-foreground">
          {column.type === "number" ? "Min" : "From"}
          <Input type={type} inputMode={type === "number" ? "decimal" : undefined} value={lo == null ? "" : String(lo)} onChange={(e) => update(parse(e.target.value), hi)} className="h-8 pointer-coarse:h-11" />
        </label>
        <label className="grid gap-1 text-caption text-muted-foreground">
          {column.type === "number" ? "Max" : "To"}
          <Input type={type} inputMode={type === "number" ? "decimal" : undefined} value={hi == null ? "" : String(hi)} onChange={(e) => update(lo, parse(e.target.value))} className="h-8 pointer-coarse:h-11" />
        </label>
      </fieldset>
    );
  } else {
    const op = condition?.operator ?? textOp;
    const value = condition && isConditionActive(condition) ? String(condition.value ?? "") : "";
    body = (
      <div className="grid gap-2">
        <select
          aria-label={`${name} match`}
          value={op}
          onChange={(e) => {
            const next = e.target.value as DataTableFilterOperator;
            setTextOp(next);
            if (value) set(next, value);
          }}
          className={cn(controlClasses, "h-8 px-2 pointer-coarse:h-11")}
        >
          <option value="contains">contains</option>
          <option value="notContains">does not contain</option>
          <option value="equals">is exactly</option>
          <option value="startsWith">starts with</option>
        </select>
        <Input
          aria-label={`${name} text`}
          placeholder="Text…"
          value={value}
          onChange={(e) => (e.target.value ? set(op, e.target.value) : clear())}
          className="h-8 pointer-coarse:h-11"
        />
      </div>
    );
  }

  return (
    <div data-slot="data-table-filter-editor" data-column={columnId} className={cn("grid gap-2", className)} {...props}>
      {body}
      {condition ? (
        <Button variant="ghost" size="sm" onClick={clear} className="justify-self-start">
          Clear {name.toLowerCase()} filter
        </Button>
      ) : null}
    </div>
  );
}

export interface DataTableFacetedFilterProps extends Omit<React.ComponentProps<typeof Button>, "children"> {
  /** The column id. */
  column: string;
  /** Button text. Default: the column label. */
  title?: string;
}

/** A dashed button that opens one column's filter and shows what it is set to. */
export function DataTableFacetedFilter({ column: columnId, title, className, ...props }: DataTableFacetedFilterProps) {
  const table = useDataTable();
  const column = table.getColumn(columnId);
  const condition = table.getColumnFilter(columnId);
  if (!column) return null;
  const active = condition && isConditionActive(condition);
  const summary = active ? describeCondition(column, condition, (v) => (v == null ? "" : column.type === "date" ? String(v) : table.formatValue(column, v as number))) : null;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          data-slot="data-table-faceted-filter"
          data-state={active ? "active" : "inactive"}
          variant="outline"
          size="sm"
          className={cn("border-dashed pointer-coarse:h-11 data-[state=active]:border-solid", className)}
          {...props}
        >
          <PlusIcon className="size-3.5" />
          {title ?? column.label}
          {summary ? (
            <>
              <span aria-hidden="true" className="h-4 w-px bg-border" />
              <span className={pill}>{summary}</span>
            </>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-2">
        <DataTableFilterEditor column={columnId} />
      </PopoverContent>
    </Popover>
  );
}
