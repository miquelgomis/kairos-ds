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
  useDataTableLabels,
  type DataTableFilterCondition,
  type DataTableFilterGroup,
  type DataTableFilterOperator,
  type DataTableInstance,
  type DataTableResolvedColumn,
  type DataTableLabelsInput,
} from "./data-table-core.tsx";
import { defaultDataTableFacetedFilterLabels, describeCondition, type DataTableDescribeLabels } from "./data-table-faceted-filter.tsx";

/** Strings of the condition builder, its button and the filter chips. */
export interface DataTableFilterBuilderLabels extends DataTableDescribeLabels {
  /** Operator names, in the condition picker and the chips. */
  operators: Record<DataTableFilterOperator, string>;
  valueLabel: (column: string) => string;
  betweenFrom: (column: string) => string;
  betweenTo: (column: string) => string;
  columnSelect: string;
  operatorSelect: string;
  removeCondition: (column: string) => string;
  joinAll: string;
  joinAny: string;
  /** Leads each condition after the first. */
  and: string;
  or: string;
  where: string;
  /** `join` is the all/any picker. */
  matchConditions: (join: React.ReactNode) => React.ReactNode;
  matchAllOrAny: string;
  matchInGroup: string;
  /** `join` is the group's all/any picker. */
  groupJoin: (join: React.ReactNode) => React.ReactNode;
  noConditions: string;
  removeGroup: string;
  addToGroup: string;
  addCondition: string;
  addGroup: string;
  clearConditions: string;
  filter: string;
  activeFilters: string;
  searchChip: (query: string) => string;
  groupChip: (join: "and" | "or", n: number) => string;
  removeFilter: (filter: string) => string;
  clearAll: string;
}

export const defaultDataTableFilterBuilderLabels: DataTableFilterBuilderLabels = {
  ...defaultDataTableFacetedFilterLabels,
  operators: operatorLabel,
  valueLabel: (column) => `${column} value`,
  betweenFrom: (column) => `${column} from`,
  betweenTo: (column) => `${column} to`,
  columnSelect: "Column",
  operatorSelect: "Condition",
  removeCondition: (column) => `Remove condition on ${column}`,
  joinAll: "all",
  joinAny: "any",
  and: "and",
  or: "or",
  where: "Where",
  matchConditions: (join) => <>Match {join} of these conditions</>,
  matchAllOrAny: "Match all or any conditions",
  matchInGroup: "Match all or any in this group",
  groupJoin: (join) => <>{join} of</>,
  noConditions: "No conditions yet.",
  removeGroup: "Remove group",
  addToGroup: "Add to group",
  addCondition: "Add condition",
  addGroup: "Add group",
  clearConditions: "Clear conditions",
  filter: "Filter",
  activeFilters: "Active filters",
  searchChip: (query) => `Search “${query}”`,
  groupChip: (join, n) => `${join === "and" ? "All" : "Any"} of ${n} conditions`,
  removeFilter: (filter) => `Remove filter ${filter}`,
  clearAll: "Clear all",
};

const select = cn(controlClasses, "h-8 min-w-0 px-2 pointer-coarse:h-11");
const noValue = new Set<DataTableFilterOperator>(["isEmpty", "isNotEmpty", "isTrue", "isFalse"]);

function defaultOperator(type: DataTableResolvedColumn<unknown>["type"]): DataTableFilterOperator {
  return operatorsByType[type][0]!;
}

function ValueEditor({
  column,
  condition,
  onChange,
  t,
}: {
  column: DataTableResolvedColumn<unknown>;
  condition: DataTableFilterCondition;
  onChange: (value: unknown) => void;
  t: DataTableFilterBuilderLabels;
}) {
  const op = condition.operator;
  if (noValue.has(op)) return <span className="hidden @lg/fb:block" />;
  const label = t.valueLabel(column.label);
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
        <Input aria-label={t.betweenFrom(column.label)} type={type} value={a == null ? "" : String(a)} onChange={(e) => onChange([parse(e.target.value), b ?? null])} className="h-8 pointer-coarse:h-11" />
        <Input aria-label={t.betweenTo(column.label)} type={type} value={b == null ? "" : String(b)} onChange={(e) => onChange([a ?? null, parse(e.target.value)])} className="h-8 pointer-coarse:h-11" />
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
  t,
}: {
  table: DataTableInstance<unknown>;
  condition: DataTableFilterCondition;
  lead: React.ReactNode;
  onChange: (c: DataTableFilterCondition) => void;
  onRemove: () => void;
  t: DataTableFilterBuilderLabels;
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
          aria-label={t.columnSelect}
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
          aria-label={t.operatorSelect}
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
              {t.operators[op]}
            </option>
          ))}
        </select>
      </div>
      <div className="min-w-0">
        <ValueEditor column={column} condition={condition} onChange={(value) => onChange({ ...condition, value })} t={t} />
      </div>
      <Button variant="ghost" size="icon" aria-label={t.removeCondition(column.label)} onClick={onRemove} className="size-8 pointer-coarse:size-11">
        <CloseIcon />
      </Button>
    </div>
  );
}

const newCondition = (table: DataTableInstance<unknown>): DataTableFilterCondition => {
  const column = table.columns.find((c) => c.canFilter);
  return { kind: "condition", id: newFilterId("c"), column: column?.id ?? "", operator: column ? defaultOperator(column.type) : "contains" };
};

function JoinSelect({ value, onChange, label, t }: { value: "and" | "or"; onChange: (v: "and" | "or") => void; label: string; t: DataTableFilterBuilderLabels }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as "and" | "or")} className={cn(select, "w-auto")}>
      <option value="and">{t.joinAll}</option>
      <option value="or">{t.joinAny}</option>
    </select>
  );
}

export interface DataTableFilterBuilderPanelProps extends React.ComponentProps<"div"> {
  /** Strings, for translation; the table's `labels` apply too. */
  labels?: DataTableLabelsInput<DataTableFilterBuilderLabels>;
}

/**
 * Conditions joined by AND or OR, with one level of nested groups: "status is
 * Failed AND (tokens > 50k OR duration > 5 min)". Column filters from the
 * toolbar always apply on top (AND) and are not repeated here.
 */
export function DataTableFilterBuilderPanel({ labels, className, ...props }: DataTableFilterBuilderPanelProps) {
  const table = useDataTable();
  const t = useDataTableLabels(defaultDataTableFilterBuilderLabels, labels);
  const root = table.state.filters;
  const facets = root.children.filter((c) => c.id.startsWith("facet:"));
  const items = root.children.filter((c) => !c.id.startsWith("facet:"));
  const commit = (nextItems: (DataTableFilterCondition | DataTableFilterGroup)[], join = root.join) =>
    table.setFilters({ ...root, join, children: [...facets, ...nextItems] });
  const replace = (id: string, next: DataTableFilterCondition | DataTableFilterGroup) => commit(items.map((c) => (c.id === id ? next : c)));
  const remove = (id: string) => commit(items.filter((c) => c.id !== id));
  const joinWord = (j: "and" | "or") => (j === "and" ? t.and : t.or);

  return (
    <div data-slot="data-table-filter-builder" className={cn("@container/fb grid gap-3", className)} {...props}>
      <div className="flex items-center gap-2 text-body-sm">
        {t.matchConditions(<JoinSelect label={t.matchAllOrAny} value={root.join} onChange={(j) => commit(items, j)} t={t} />)}
      </div>
      {items.length === 0 ? <p className="text-body-sm text-muted-foreground">{t.noConditions}</p> : null}
      <div className="grid gap-2">
        {items.map((item, i) =>
          item.kind === "condition" ? (
            <ConditionRow
              key={item.id}
              table={table as DataTableInstance<unknown>}
              condition={item}
              lead={i === 0 ? t.where : joinWord(root.join)}
              onChange={(c) => replace(item.id, c)}
              onRemove={() => remove(item.id)}
              t={t}
            />
          ) : (
            <div key={item.id} data-slot="data-table-filter-group" className="grid gap-2 rounded-lg border border-border bg-raised/60 p-2.5">
              <div className="flex items-center gap-2 text-body-sm">
                <span className="text-caption font-medium text-muted-foreground">{i === 0 ? t.where : joinWord(root.join)}</span>
                {t.groupJoin(<JoinSelect label={t.matchInGroup} value={item.join} onChange={(j) => replace(item.id, { ...item, join: j })} t={t} />)}
                <Button variant="ghost" size="sm" className="ml-auto" onClick={() => remove(item.id)}>
                  {t.removeGroup}
                </Button>
              </div>
              {item.children.map((child, j) =>
                child.kind === "condition" ? (
                  <ConditionRow
                    key={child.id}
                    table={table as DataTableInstance<unknown>}
                    condition={child}
                    lead={j === 0 ? "" : joinWord(item.join)}
                    t={t}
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
                <PlusIcon /> {t.addToGroup}
              </Button>
            </div>
          ),
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => commit([...items, newCondition(table as DataTableInstance<unknown>)])}>
          <PlusIcon /> {t.addCondition}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => commit([...items, { kind: "group", id: newFilterId("g"), join: "or", children: [newCondition(table as DataTableInstance<unknown>)] }])}
        >
          <PlusIcon /> {t.addGroup}
        </Button>
        {items.length ? (
          <Button variant="ghost" size="sm" className="ml-auto" onClick={() => commit([])}>
            {t.clearConditions}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export interface DataTableFilterBuilderProps extends Omit<React.ComponentProps<typeof Button>, "children"> {
  /** Strings, for translation; the table's `labels` apply too. */
  labels?: DataTableLabelsInput<DataTableFilterBuilderLabels>;
}

/** "Filter" button that opens the condition builder; shows how many conditions apply. */
export function DataTableFilterBuilder({ labels, className, ...props }: DataTableFilterBuilderProps) {
  const table = useDataTable();
  const t = useDataTableLabels(defaultDataTableFilterBuilderLabels, labels);
  const count = countActiveFilters({ ...table.state.filters, children: table.state.filters.children.filter((c) => !c.id.startsWith("facet:")) });
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button data-slot="data-table-filter-builder-trigger" variant="outline" size="sm" className={cn("pointer-coarse:h-11", className)} {...props}>
          <FilterIcon />
          {t.filter}
          {count ? <span className="grid h-5 min-w-5 place-content-center rounded-full bg-foreground px-1.5 text-caption font-semibold tabular-nums text-background animate-snap-in">{count}</span> : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(40rem,calc(100vw-2rem))] p-3">
        <DataTableFilterBuilderPanel labels={labels} />
      </PopoverContent>
    </Popover>
  );
}

export interface DataTableFilterChipsProps extends React.ComponentProps<"div"> {
  /** Strings, for translation; the table's `labels` apply too. */
  labels?: DataTableLabelsInput<DataTableFilterBuilderLabels>;
}

/** Every active filter as a removable chip, plus the search. Renders nothing when there are none. */
export function DataTableFilterChips({ labels, className, ...props }: DataTableFilterChipsProps) {
  const table = useDataTable();
  const t = useDataTableLabels(defaultDataTableFilterBuilderLabels, labels);
  const root = table.state.filters;
  const fmt = (columnId: string) => (v: unknown) => {
    const c = table.getColumn(columnId);
    if (!c || v == null || v === "") return "";
    return c.type === "date" ? String(v) : table.formatValue(c, v as number);
  };
  const chips: { id: string; text: string; remove: () => void }[] = [];
  if (table.state.search.trim()) chips.push({ id: "search", text: t.searchChip(table.state.search.trim()), remove: () => table.setSearch("") });
  for (const child of root.children) {
    if (child.kind === "group") {
      const n = countActiveFilters(child);
      if (n) chips.push({ id: child.id, text: t.groupChip(child.join, n), remove: () => table.removeFilter(child.id) });
      continue;
    }
    if (!isConditionActive(child)) continue;
    const column = table.getColumn(child.column);
    if (!column) continue;
    const facet = child.id.startsWith("facet:");
    const text = facet
      ? `${column.label}: ${describeCondition(column, child, fmt(column.id), t)}`
      : `${column.label} ${t.operators[child.operator]}${noValue.has(child.operator) ? "" : ` ${describeCondition(column, child, fmt(column.id), t, true)}`}`;
    chips.push({ id: child.id, text, remove: () => table.removeFilter(child.id) });
  }
  if (chips.length === 0) return null;
  return (
    <div data-slot="data-table-filter-chips" role="group" aria-label={t.activeFilters} className={cn("flex flex-wrap items-center gap-1.5", className)} {...props}>
      {chips.map((chip) => (
        <span key={chip.id} data-slot="data-table-filter-chip" className="inline-flex h-8 max-w-full animate-snap-in items-center gap-1 rounded-full bg-highlight ps-3 pe-1 text-label text-highlight-foreground pointer-coarse:h-9">
          {chip.text}
          <button
            type="button"
            aria-label={t.removeFilter(chip.text)}
            onClick={chip.remove}
            className="grid size-6 shrink-0 place-content-center rounded-full text-highlight-foreground/75 transition-colors motion-hover hover:bg-highlight-foreground/10 hover:text-highlight-foreground pressable focus-ring pointer-coarse:size-8"
          >
            <CloseIcon className="size-3.5" />
          </button>
        </span>
      ))}
      <Button variant="link" size="sm" onClick={table.clearFilters} className="text-caption">
        {t.clearAll}
      </Button>
    </div>
  );
}
