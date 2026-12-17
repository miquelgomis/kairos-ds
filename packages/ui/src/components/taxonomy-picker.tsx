"use client";

import * as React from "react";
import { Plus, Star } from "lucide-react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { useFormReset } from "../lib/form-reset.ts";
import { CheckIcon, CloseIcon } from "../lib/icons.tsx";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "./command.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";

export interface TaxonomyPickerLabels {
  /** Name of the group and the list. */
  list: string;
  removed: (label: string) => string;
  added: (label: string, asPrimary: boolean) => string;
  madePrimary: (label: string) => string;
  created: (label: string) => string;
  /** Announced when onCreate rejects. */
  createFailed: (label: string) => string;
  primary: string;
  makePrimary: (label: string) => string;
  makePrimaryTitle: string;
  remove: (label: string) => string;
  /** Trigger when there are picks already. */
  addOne: string;
  /** Trigger when nothing is picked. */
  addMany: string;
  search: string;
  searchOrCreate: string;
  empty: string;
  /** The create option; the typed text comes styled. */
  create: (text: React.ReactNode) => React.ReactNode;
  /** Shown when max is reached; max comes formatted in the locale. */
  limit: (max: string) => string;
}

/** English labels built from a kind ("tag") and its plural ("tags"). */
export function taxonomyPickerLabels(
  kind: string,
  plural = `${kind}s`
): TaxonomyPickerLabels {
  return {
    list: plural,
    removed: (label) => `${label} removed`,
    added: (label, asPrimary) =>
      `${label} added${asPrimary ? ` as primary ${kind}` : ""}`,
    madePrimary: (label) => `${label} is now the primary ${kind}`,
    created: (label) => `${label} created and added`,
    createFailed: (label) => `Couldn't create ${label}. Try again.`,
    primary: "Primary",
    makePrimary: (label) => `Make ${label} the primary ${kind}`,
    makePrimaryTitle: "Make primary",
    remove: (label) => `Remove ${label}`,
    addOne: `Add ${kind}`,
    addMany: `Add ${plural}`,
    search: `Search ${plural}`,
    searchOrCreate: `Search or create a ${kind}`,
    empty: `No ${plural} match.`,
    create: (text) => (
      <>
        Create {kind} “<span className="font-semibold">{text}</span>”
      </>
    ),
    limit: (max) => `Up to ${max} ${plural}.`,
  };
}

export const defaultTaxonomyPickerLabels: TaxonomyPickerLabels =
  taxonomyPickerLabels("tag");

export interface TaxonomyTerm {
  id: string;
  label: string;
  /** Parent category id, for hierarchies ("Guides › Billing"). */
  parentId?: string | null;
  /** Posts using it, shown in the list. */
  count?: number;
  /** Any icon before the label. */
  icon?: React.ReactNode;
}

export interface TaxonomyPickerProps
  extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  /** Every term that exists. */
  terms: readonly TaxonomyTerm[];
  /** Picked term ids, in order. The first is the primary term when `primary` is on. */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (ids: string[]) => void;
  /** Create a term from typed text. Return the new term (it is picked at once). Without it, nothing can be created. */
  onCreate?: (label: string) => TaxonomyTerm | Promise<TaxonomyTerm>;
  /** "tag" or "category": used in copy ("Add tag", "Create category"). */
  kind?: string;
  /** Plural for headings and the list name. Default kind + "s". */
  kindPlural?: string;
  /** The first term is primary (Ghost's primary tag, WordPress's main category): marked, and others can be made primary. Default false. */
  primary?: boolean;
  /** Most terms that can be picked. */
  max?: number;
  disabled?: boolean;
  /** Hidden inputs with this name, one per id, for native forms. */
  name?: string;
  /** Every string, for translation. Defaults come from taxonomyPickerLabels(kind, kindPlural). */
  labels?: Partial<TaxonomyPickerLabels>;
}

function pathOf(term: TaxonomyTerm, byId: Map<string, TaxonomyTerm>): string[] {
  const out = [term.label];
  let parent = term.parentId ? byId.get(term.parentId) : undefined;
  let guard = 0;
  while (parent && guard++ < 10) {
    out.unshift(parent.label);
    parent = parent.parentId ? byId.get(parent.parentId) : undefined;
  }
  return out;
}

/** Depth-first order so children sit under their parent. */
function ordered(
  terms: readonly TaxonomyTerm[]
): { term: TaxonomyTerm; depth: number }[] {
  const ids = new Set(terms.map((t) => t.id));
  const kids = new Map<string | null, TaxonomyTerm[]>();
  for (const t of terms) {
    const key = t.parentId && ids.has(t.parentId) ? t.parentId : null;
    kids.set(key, [...(kids.get(key) ?? []), t]);
  }
  const out: { term: TaxonomyTerm; depth: number }[] = [];
  const seen = new Set<string>();
  // Every level is listed (indentation stops growing at 8); a parent cycle can't loop forever.
  const walk = (parent: string | null, depth: number) => {
    for (const t of kids.get(parent) ?? []) {
      if (seen.has(t.id)) continue;
      seen.add(t.id);
      out.push({ term: t, depth: Math.min(depth, 8) });
      walk(t.id, depth + 1);
    }
  };
  walk(null, 0);
  // Terms only reachable through a cycle of parents still show, at the top level.
  for (const t of terms) {
    if (seen.has(t.id)) continue;
    seen.add(t.id);
    out.push({ term: t, depth: 0 });
    walk(t.id, 1);
  }
  return out;
}

/**
 * Tags and categories for a post: pick from a searchable list, create one by
 * typing, nest categories, and mark the primary term. Picks show as chips
 * that Backspace and the × remove.
 */
export function TaxonomyPicker({
  terms: termsProp,
  value: valueProp,
  defaultValue = [],
  onValueChange,
  onCreate,
  kind = "tag",
  kindPlural,
  primary = false,
  max,
  disabled = false,
  name,
  labels: labelsProp,
  className,
  "aria-label": ariaLabel,
  ...props
}: TaxonomyPickerProps) {
  const t = { ...taxonomyPickerLabels(kind, kindPlural), ...labelsProp };
  const { locale } = useLocale();
  const [internal, setInternal] = React.useState<string[]>([...defaultValue]);
  const rawValue = valueProp ? [...valueProp] : internal;
  const [created, setCreated] = React.useState<TaxonomyTerm[]>([]);
  const terms = React.useMemo(
    () => [
      ...termsProp,
      ...created.filter((c) => !termsProp.some((t) => t.id === c.id)),
    ],
    [termsProp, created]
  );
  const byId = React.useMemo(
    () => new Map(terms.map((t) => [t.id, t])),
    [terms]
  );
  // Ids with no term (deleted, mistyped) aren't picks: no chip, not counted against max, not submitted.
  const value = rawValue.filter((id) => byId.has(id));
  const [openState, setOpen] = React.useState(false);
  // Disabled while open closes it: nothing can be picked or created any more.
  if (disabled && openState) setOpen(false);
  const open = openState && !disabled;
  const [search, setSearch] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const full = max !== undefined && value.length >= max;
  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  // A form reset brings uncontrolled terms back to defaultValue, as native inputs do.
  const resetRef = useFormReset(() => {
    if (!valueProp) setInternal([...defaultValue]);
  });
  const setTrigger = React.useCallback(
    (el: HTMLButtonElement | null) => {
      triggerRef.current = el;
      resetRef(el);
    },
    [resetRef],
  );

  // The value as of now, for work that ends later (a slow onCreate must not undo picks made meanwhile).
  const valueRef = React.useRef(value);
  valueRef.current = value;
  const set = (next: string[]) => {
    valueRef.current = next;
    if (!valueProp) setInternal(next);
    onValueChange?.(next);
  };
  const toggle = (id: string) => {
    if (disabled) return;
    const term = byId.get(id);
    if (value.includes(id)) {
      set(value.filter((v) => v !== id));
      announce(t.removed(term?.label ?? id));
    } else if (!full) {
      set([...value, id]);
      announce(t.added(term?.label ?? id, primary && value.length === 0));
    }
  };
  const makePrimary = (id: string) => {
    set([id, ...value.filter((v) => v !== id)]);
    announce(t.madePrimary(byId.get(id)?.label ?? id));
  };

  const q = search.trim();
  const exact = terms.some((t) => t.label.toLowerCase() === q.toLowerCase());
  const tree = ordered(terms);
  const matches = q
    ? tree
        .filter(({ term }) =>
          pathOf(term, byId).join(" ").toLowerCase().includes(q.toLowerCase())
        )
        .map(({ term }) => ({ term, depth: 0 }))
    : tree;

  const create = async () => {
    if (!onCreate || !q || exact || full || disabled) return;
    setBusy(true);
    try {
      const term = await onCreate(q);
      setCreated((c) => [...c, term]);
      const current = valueRef.current;
      if (!current.includes(term.id)) set([...current, term.id]);
      setSearch("");
      announce(t.created(term.label));
    } catch {
      announce(t.createFailed(q));
    } finally {
      setBusy(false);
    }
  };

  const picked = value
    .map((id) => byId.get(id))
    .filter((t): t is TaxonomyTerm => !!t);

  return (
    <div
      data-slot="taxonomy-picker"
      data-disabled={disabled || undefined}
      className={cn("flex min-w-0 flex-wrap items-center gap-1.5", className)}
      role="group"
      aria-label={ariaLabel ?? t.list}
      {...props}
    >
      {picked.map((term, i) => {
        const isPrimary = primary && i === 0;
        const path = pathOf(term, byId);
        return (
          <span
            key={term.id}
            data-slot="taxonomy-picker-chip"
            data-primary={isPrimary || undefined}
            className={cn(
              "group/chip inline-flex h-8 max-w-full min-w-0 items-center gap-1 rounded-full border border-border bg-card ps-3 pe-1 text-body-sm",
              "[&_[data-icon]]:size-4 [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0",
              isPrimary && "border-foreground"
            )}
          >
            {term.icon}
            <span className="truncate" title={path.join(" › ")}>
              {path.length > 1 ? (
                <span className="text-muted-foreground">
                  {path.slice(0, -1).join(" › ")} ›{" "}
                </span>
              ) : null}
              {term.label}
            </span>
            {isPrimary ? (
              <span className="ms-0.5 rounded-full bg-foreground/10 px-1.5 text-caption font-semibold">
                {t.primary}
              </span>
            ) : null}
            {primary && !isPrimary && !disabled ? (
              <button
                type="button"
                aria-label={t.makePrimary(term.label)}
                title={t.makePrimaryTitle}
                className="grid size-6 place-items-center rounded-full text-muted-foreground opacity-60 pressable focus-ring hover:bg-accent hover:text-foreground hover:opacity-100 focus-visible:opacity-100 [&_svg]:size-3.5"
                onClick={() => makePrimary(term.id)}
              >
                <Star aria-hidden strokeWidth={1.75} />
              </button>
            ) : null}
            {!disabled ? (
              <button
                type="button"
                aria-label={t.remove(term.label)}
                className="grid size-6 place-items-center rounded-full text-muted-foreground pressable focus-ring hover:bg-accent hover:text-foreground [&_svg]:size-3.5"
                onClick={() => {
                  toggle(term.id);
                  triggerRef.current?.focus();
                }}
              >
                <CloseIcon />
              </button>
            ) : null}
          </span>
        );
      })}
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setSearch("");
        }}
      >
        <PopoverTrigger asChild>
          <button
            ref={setTrigger}
            type="button"
            data-slot="taxonomy-picker-trigger"
            aria-haspopup="dialog"
            disabled={disabled}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-dashed border-input px-3 text-body-sm text-muted-foreground pressable focus-ring hover:border-foreground hover:text-foreground disabled:opacity-50 [&_svg]:size-4"
            onKeyDown={(event) => {
              if (event.key === "Backspace" && picked.length && !open) {
                event.preventDefault();
                toggle(picked[picked.length - 1]!.id);
              }
            }}
          >
            <Plus aria-hidden strokeWidth={1.75} />
            {picked.length ? t.addOne : t.addMany}
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[min(20rem,calc(100vw-1rem))] p-0"
        >
          <Command shouldFilter={false} loop label={t.search}>
            <CommandInput
              placeholder={onCreate ? t.searchOrCreate : t.search}
              value={search}
              onValueChange={setSearch}
              aria-label={t.search}
            />
            <CommandList aria-label={t.list}>
              {!matches.length && !(onCreate && q) ? (
                <CommandEmpty>{t.empty}</CommandEmpty>
              ) : null}
              {onCreate && q && !exact ? (
                <CommandGroup>
                  <CommandItem
                    value={`__create__${q}`}
                    disabled={busy || full}
                    onSelect={() => void create()}
                  >
                    <Plus aria-hidden strokeWidth={1.75} />
                    <span className="min-w-0 truncate">
                      {t.create(q)}
                    </span>
                  </CommandItem>
                </CommandGroup>
              ) : null}
              {matches.length ? (
                <CommandGroup>
                  {matches.map(({ term, depth }) => {
                    const checked = value.includes(term.id);
                    const path = pathOf(term, byId);
                    return (
                      <CommandItem
                        key={term.id}
                        value={term.id}
                        disabled={!checked && full}
                        aria-checked={checked}
                        onSelect={() => toggle(term.id)}
                        style={
                          depth
                            ? { paddingInlineStart: `${0.625 + depth * 1}rem` }
                            : undefined
                        }
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "grid size-4 shrink-0 place-items-center rounded-sm border-[1.5px] border-input",
                            checked &&
                              "border-primary bg-primary text-primary-foreground [&_svg]:!text-primary-foreground"
                          )}
                        >
                          {checked ? <CheckIcon className="size-3" /> : null}
                        </span>
                        {term.icon}
                        <span className="min-w-0 flex-1 truncate">
                          {q && path.length > 1 ? path.join(" › ") : term.label}
                        </span>
                        {term.count !== undefined ? (
                          <span className="text-caption text-muted-foreground tabular-nums">
                            {formatNumber(term.count, locale)}
                          </span>
                        ) : null}
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              ) : null}
            </CommandList>
            {full ? (
              <p className="border-t border-border px-3 py-2 text-caption text-muted-foreground">
                {t.limit(formatNumber(max ?? 0, locale))}

              </p>
            ) : null}
          </Command>
        </PopoverContent>
      </Popover>
      {name
        ? value.map((id) => (
            <input key={id} type="hidden" name={name} value={id} disabled={disabled} />
          ))
        : null}
    </div>
  );
}
