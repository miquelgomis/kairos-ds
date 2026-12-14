"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { CloseIcon, FilterIcon, PlusIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { Input, controlClasses } from "./input.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";
import {
  countActiveFilters,
  isConditionActive,
  newFilterId,
  operatorLabel,
  operatorsByType,
  useDataTable,
  type DataTableFilterCondition,
  type DataTableFilterGroup,
  type DataTableFilterOperator,
  type DataTableInstance,
  type DataTableResolvedColumn,
} from "./data-table-core.tsx";
import { describeCondition } from "./data-table-faceted-filter.tsx";

const select = cn(controlClasses, "h-8 min-w-0 px-2 pointer-coarse:h-11");
const noValue = new Set<DataTableFilterOperator>(["isEmpty", "isNotEmpty", "isTrue", "isFalse"]);

function defaultOperator(type: DataTableResolvedColumn<unknown>["type"]): DataTableFilterOperator {
  return operatorsByType[type][0]!;
}

function ValueEditor({ column, condition, onChange }: { column: DataTableResolvedColumn<unknown>; condition: DataTableFilterCondition; onChange: (value: unknown) => void }) {
  const op = condition.operator;
  if (noValue.has(op)) return <span className="hidden @lg/fb:block" />;
  const label = `${column.label} value`;
  if (op === "in" || op === "notIn") {
    const selected = new Set((condition.value as string[] | undefined) ?? []);
    return (
      <div role="group" aria-label={label} className="flex flex-wrap gap-1">
        {column.resolvedOptions.map((o) => {
          const on = selected.has(o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() => {
                const next = new Set(selected);
                if (on) next.delete(o.value);
                else next.add(o.value);
                onChange([...next]);
              }}
              className={cn(
                "h-8 rounded-full border border-input px-3 text-label text-muted-foreground transition-colors motion-hover hover:border-foreground hover:text-foreground pointer-coarse:h-10",
                // a selected chip is the pink highlight fill
                "aria-pressed:border-transparent aria-pressed:bg-highlight aria-pressed:text-highlight-foreground",
                "pressable focus-ring",
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    );
  }
  const type = column.type === "number" ? "number" : column.type === "date" ? "date" : "text";
  const parse = (s: string) => (type === "number" ? (s === "" ? null : Number(s)) : s);
  if (op === "between") {
    const [a, b] = (condition.value as unknown[] | undefined) ?? [];
    return (
      <div className="grid grid-cols-2 gap-1">
        <Input aria-label={`${column.label} from`} type={type} value={a == null ? "" : String(a)} onChange={(e) => onChange([parse(e.target.value), b ?? null])} className="h-8 pointer-coarse:h-11" />
        <Input aria-label={`${column.label} to`} type={type} value={b == null ? "" : String(b)} onChange={(e) => onChange([a ?? null, parse(e.target.value)])} className="h-8 pointer-coarse:h-11" />
      </div>
    );
  }
  return (
    <Input
      aria-label={label}
      type={type}
      inputMode={type === "number" ? "decimal" : undefined}
      value={condition.value == null ? "" : String(condition.value)}
      onChange={(e) => onChange(parse(e.target.value))}
      className="h-8 pointer-coarse:h-11"
    />
  );
}

function ConditionRow({
  table,
  condition,
  lead,
  onChange,
  onRemove,
}: {
  table: DataTableInstance<unknown>;
  condition: DataTableFilterCondition;
  lead: React.ReactNode;
  onChange: (c: DataTableFilterCondition) => void;
  onRemove: () => void;
}) {
  const filterable = table.columns.filter((c) => c.canFilter);
  const column = table.getColumn(condition.column) ?? filterable[0];
  if (!column) return null;
  return (
    <div
      data-slot="data-table-filter-condition"
      className="grid grid-cols-[1fr_auto] items-start gap-1.5 @lg/fb:grid-cols-[3.5rem_9rem_8rem_1fr_auto] @lg/fb:items-center"
    >
      <span className="col-span-2 text-caption font-medium text-muted-foreground @lg/fb:col-span-1">{lead}</span>
      <div className="col-span-2 grid grid-cols-2 gap-1.5 @lg/fb:contents">
        <select
          aria-label="Column"
          value={column.id}
          onChange={(e) => {
            const next = table.getColumn(e.target.value)!;
            onChange({ ...condition, column: next.id, operator: defaultOperator(next.type), value: undefined });
          }}
          className={select}
        >
          {filterable.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Condition"
          value={condition.operator}
          onChange={(e) => {
            const op = e.target.value as DataTableFilterOperator;
            const keep = (op === "between") === (condition.operator === "between") && (op === "in" || op === "notIn") === (condition.operator === "in" || condition.operator === "notIn");
            onChange({ ...condition, operator: op, value: keep ? condition.value : undefined });
          }}
          className={select}
        >
          {operatorsByType[column.type].map((op) => (
            <option key={op} value={op}>
              {operatorLabel[op]}
            </option>
          ))}
        </select>
      </div>
      <div className="min-w-0">
        <ValueEditor column={column} condition={condition} onChange={(value) => onChange({ ...condition, value })} />
      </div>
      <Button variant="ghost" size="icon" aria-label={`Remove condition on ${column.label}`} onClick={onRemove} className="size-8 pointer-coarse:size-11">
        <CloseIcon />
      </Button>
    </div>
  );
}

const newCondition = (table: DataTableInstance<unknown>): DataTableFilterCondition => {
  const column = table.columns.find((c) => c.canFilter);
  return { kind: "condition", id: newFilterId("c"), column: column?.id ?? "", operator: column ? defaultOperator(column.type) : "contains" };
};

function JoinSelect({ value, onChange, label }: { value: "and" | "or"; onChange: (v: "and" | "or") => void; label: string }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as "and" | "or")} className={cn(select, "w-auto")}>
      <option value="and">all</option>
      <option value="or">any</option>
    </select>
  );
}

export type DataTableFilterBuilderPanelProps = React.ComponentProps<"div">;

/**
 * Conditions joined by AND or OR, with one level of nested groups: "status is
 * Failed AND (tokens > 50k OR duration > 5 min)". Column filters from the
 * toolbar always apply on top (AND) and are not repeated here.
 */
export function DataTableFilterBuilderPanel({ className, ...props }: DataTableFilterBuilderPanelProps) {
  const table = useDataTable();
  const root = table.state.filters;
  const facets = root.children.filter((c) => c.id.startsWith("facet:"));
  const items = root.children.filter((c) => !c.id.startsWith("facet:"));
  const commit = (nextItems: (DataTableFilterCondition | DataTableFilterGroup)[], join = root.join) =>
    table.setFilters({ ...root, join, children: [...facets, ...nextItems] });
  const replace = (id: string, next: DataTableFilterCondition | DataTableFilterGroup) => commit(items.map((c) => (c.id === id ? next : c)));
  const remove = (id: string) => commit(items.filter((c) => c.id !== id));
  const joinWord = (j: "and" | "or") => (j === "and" ? "and" : "or");

  return (
    <div data-slot="data-table-filter-builder" className={cn("@container/fb grid gap-3", className)} {...props}>
      <div className="flex items-center gap-2 text-body-sm">
        Match
        <JoinSelect label="Match all or any conditions" value={root.join} onChange={(j) => commit(items, j)} />
        of these conditions
      </div>
      {items.length === 0 ? <p className="text-body-sm text-muted-foreground">No conditions yet.</p> : null}
      <div className="grid gap-2">
        {items.map((item, i) =>
          item.kind === "condition" ? (
            <ConditionRow
              key={item.id}
              table={table as DataTableInstance<unknown>}
              condition={item}
              lead={i === 0 ? "Where" : joinWord(root.join)}
              onChange={(c) => replace(item.id, c)}
              onRemove={() => remove(item.id)}
            />
          ) : (
            <div key={item.id} data-slot="data-table-filter-group" className="grid gap-2 rounded-lg border border-border bg-raised/60 p-2.5">
              <div className="flex items-center gap-2 text-body-sm">
                <span className="text-caption font-medium text-muted-foreground">{i === 0 ? "Where" : joinWord(root.join)}</span>
                <JoinSelect label="Match all or any in this group" value={item.join} onChange={(j) => replace(item.id, { ...item, join: j })} />
                of
                <Button variant="ghost" size="sm" className="ml-auto" onClick={() => remove(item.id)}>
                  Remove group
                </Button>
              </div>
              {item.children.map((child, j) =>
                child.kind === "condition" ? (
                  <ConditionRow
                    key={child.id}
                    table={table as DataTableInstance<unknown>}
                    condition={child}
                    lead={j === 0 ? "" : joinWord(item.join)}
                    onChange={(c) => replace(item.id, { ...item, children: item.children.map((x) => (x.id === child.id ? c : x)) })}
                    onRemove={() => {
                      const children = item.children.filter((x) => x.id !== child.id);
                      if (children.length) replace(item.id, { ...item, children });
                      else remove(item.id);
                    }}
                  />
                ) : null,
              )}
              <Button
                variant="ghost"
                size="sm"
                className="justify-self-start"
                onClick={() => replace(item.id, { ...item, children: [...item.children, newCondition(table as DataTableInstance<unknown>)] })}
              >
                <PlusIcon /> Add to group
              </Button>
            </div>
          ),
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => commit([...items, newCondition(table as DataTableInstance<unknown>)])}>
          <PlusIcon /> Add condition
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => commit([...items, { kind: "group", id: newFilterId("g"), join: "or", children: [newCondition(table as DataTableInstance<unknown>)] }])}
        >
          <PlusIcon /> Add group
        </Button>
        {items.length ? (
          <Button variant="ghost" size="sm" className="ml-auto" onClick={() => commit([])}>
            Clear conditions
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export type DataTableFilterBuilderProps = Omit<React.ComponentProps<typeof Button>, "children">;

/** "Filter" button that opens the condition builder; shows how many conditions apply. */
export function DataTableFilterBuilder({ className, ...props }: DataTableFilterBuilderProps) {
  const table = useDataTable();
  const count = countActiveFilters({ ...table.state.filters, children: table.state.filters.children.filter((c) => !c.id.startsWith("facet:")) });
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button data-slot="data-table-filter-builder-trigger" variant="outline" size="sm" className={cn("pointer-coarse:h-11", className)} {...props}>
          <FilterIcon />
          Filter
          {count ? <span className="grid h-5 min-w-5 place-content-center rounded-full bg-foreground px-1.5 text-caption font-semibold tabular-nums text-background animate-snap-in">{count}</span> : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(40rem,calc(100vw-2rem))] p-3">
        <DataTableFilterBuilderPanel />
      </PopoverContent>
    </Popover>
  );
}

export type DataTableFilterChipsProps = React.ComponentProps<"div">;

/** Every active filter as a removable chip, plus the search. Renders nothing when there are none. */
export function DataTableFilterChips({ className, ...props }: DataTableFilterChipsProps) {
  const table = useDataTable();
  const root = table.state.filters;
  const fmt = (columnId: string) => (v: unknown) => {
    const c = table.getColumn(columnId);
    if (!c || v == null || v === "") return "";
    return c.type === "date" ? String(v) : table.formatValue(c, v as number);
  };
  const chips: { id: string; text: string; remove: () => void }[] = [];
  if (table.state.search.trim()) chips.push({ id: "search", text: `Search “${table.state.search.trim()}”`, remove: () => table.setSearch("") });
  for (const child of root.children) {
    if (child.kind === "group") {
      const n = countActiveFilters(child);
      if (n) chips.push({ id: child.id, text: `${child.join === "and" ? "All" : "Any"} of ${n} conditions`, remove: () => table.removeFilter(child.id) });
      continue;
    }
    if (!isConditionActive(child)) continue;
    const column = table.getColumn(child.column);
    if (!column) continue;
    const facet = child.id.startsWith("facet:");
    const text = facet
      ? `${column.label}: ${describeCondition(column, child, fmt(column.id))}`
      : `${column.label} ${operatorLabel[child.operator]}${noValue.has(child.operator) ? "" : ` ${describeCondition(column, child, fmt(column.id)).replace(/^(= |≠ |> |≥ |< |≤ |before |after |not )/, "")}`}`;
    chips.push({ id: child.id, text, remove: () => table.removeFilter(child.id) });
  }
  if (chips.length === 0) return null;
  return (
    <div data-slot="data-table-filter-chips" role="group" aria-label="Active filters" className={cn("flex flex-wrap items-center gap-1.5", className)} {...props}>
      {chips.map((chip) => (
        <span key={chip.id} data-slot="data-table-filter-chip" className="inline-flex h-8 max-w-full animate-snap-in items-center gap-1 rounded-full bg-highlight ps-3 pe-1 text-label text-highlight-foreground pointer-coarse:h-9">
          {chip.text}
          <button
            type="button"
            aria-label={`Remove filter ${chip.text}`}
            onClick={chip.remove}
            className="grid size-6 shrink-0 place-content-center rounded-full text-highlight-foreground/75 transition-colors motion-hover hover:bg-highlight-foreground/10 hover:text-highlight-foreground pressable focus-ring pointer-coarse:size-8"
          >
            <CloseIcon className="size-3.5" />
          </button>
        </span>
      ))}
      <Button variant="link" size="sm" onClick={table.clearFilters} className="text-caption">
        Clear all
      </Button>
    </div>
  );
}
