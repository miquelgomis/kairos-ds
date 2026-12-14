"use client";

import * as React from "react";
import { Plus, Star } from "lucide-react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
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
  const walk = (parent: string | null, depth: number) => {
    for (const t of kids.get(parent) ?? []) {
      out.push({ term: t, depth });
      if (depth < 8) walk(t.id, depth + 1);
    }
  };
  walk(null, 0);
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
  className,
  "aria-label": ariaLabel,
  ...props
}: TaxonomyPickerProps) {
  const [internal, setInternal] = React.useState<string[]>([...defaultValue]);
  const value = valueProp ? [...valueProp] : internal;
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
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const plural = kindPlural ?? `${kind}s`;
  const full = max !== undefined && value.length >= max;
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  const set = (next: string[]) => {
    if (!valueProp) setInternal(next);
    onValueChange?.(next);
  };
  const toggle = (id: string) => {
    const term = byId.get(id);
    if (value.includes(id)) {
      set(value.filter((v) => v !== id));
      announce(`${term?.label ?? id} removed`);
    } else if (!full) {
      set([...value, id]);
      announce(
        `${term?.label ?? id} added${
          primary && value.length === 0 ? ` as primary ${kind}` : ""
        }`
      );
    }
  };
  const makePrimary = (id: string) => {
    set([id, ...value.filter((v) => v !== id)]);
    announce(`${byId.get(id)?.label ?? id} is now the primary ${kind}`);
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
    if (!onCreate || !q || exact || full) return;
    setBusy(true);
    try {
      const term = await onCreate(q);
      setCreated((c) => [...c, term]);
      set([...value, term.id]);
      setSearch("");
      announce(`${term.label} created and added`);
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
      aria-label={ariaLabel ?? plural}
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
                Primary
              </span>
            ) : null}
            {primary && !isPrimary && !disabled ? (
              <button
                type="button"
                aria-label={`Make ${term.label} the primary ${kind}`}
                title="Make primary"
                className="grid size-6 place-items-center rounded-full text-muted-foreground opacity-60 pressable focus-ring hover:bg-accent hover:text-foreground hover:opacity-100 focus-visible:opacity-100 [&_svg]:size-3.5"
                onClick={() => makePrimary(term.id)}
              >
                <Star aria-hidden strokeWidth={1.75} />
              </button>
            ) : null}
            {!disabled ? (
              <button
                type="button"
                aria-label={`Remove ${term.label}`}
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
            ref={triggerRef}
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
            {picked.length ? `Add ${kind}` : `Add ${plural}`}
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[min(20rem,calc(100vw-1rem))] p-0"
        >
          <Command shouldFilter={false} loop label={`Search ${plural}`}>
            <CommandInput
              placeholder={
                onCreate ? `Search or create a ${kind}` : `Search ${plural}`
              }
              value={search}
              onValueChange={setSearch}
              aria-label={`Search ${plural}`}
            />
            <CommandList aria-label={plural}>
              {!matches.length && !(onCreate && q) ? (
                <CommandEmpty>No {plural} match.</CommandEmpty>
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
                      Create {kind} “<span className="font-semibold">{q}</span>”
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
                            {term.count}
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
                Up to {max} {plural}.
              </p>
            ) : null}
          </Command>
        </PopoverContent>
      </Popover>
      {name
        ? value.map((id) => (
            <input key={id} type="hidden" name={name} value={id} />
          ))
        : null}
    </div>
  );
}
