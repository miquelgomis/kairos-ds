"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { SearchIcon } from "../lib/icons.tsx";
import { controlClasses } from "./input.tsx";
import { formatNumber, formatTime as formatClock } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";
import { useHydrationSafeTimeZone } from "./relative-time.tsx";

export type AuditActorType = "human" | "agent" | "system";
export type AuditOutcome = "done" | "allowed" | "denied" | "failed" | "reverted";

export interface AuditEntry {
  id: string;
  at: Date | number;
  actor: { name: string; type: AuditActorType };
  /** Past tense, plain: "Approved purchase", "Edited file". */
  action: string;
  /** What it acted on: a path, an order number, a scope. */
  target?: string;
  outcome?: AuditOutcome;
  /** Short context: an amount, a reason. */
  detail?: string;
}

export interface AuditLogLabels {
  /** The title prop wins. */
  title: string;
  /** Numbers are formatted. */
  entries: (count: string) => string;
  entriesOf: (shown: string, total: string) => string;
  appendOnly: string;
  /** The actor filter group and column. */
  actor: string;
  /** Filter buttons. */
  actors: Record<AuditActorType, string>;
  /** Screen reader text after each actor's name. */
  actorTypes: Record<AuditActorType, string>;
  outcomes: Record<AuditOutcome, string>;
  filterEntries: string;
  filterPlaceholder: string;
  time: string;
  action: string;
  outcome: string;
  noMatch: string;
}

export const defaultAuditLogLabels: AuditLogLabels = {
  title: "Audit log",
  entries: (count) => `${count} entries`,
  entriesOf: (shown, total) => `${shown} of ${total} entries`,
  appendOnly: "append-only",
  actor: "Actor",
  actors: { human: "People", agent: "Agents", system: "System" },
  actorTypes: { human: "human", agent: "agent", system: "system" },
  outcomes: { done: "Done", allowed: "Allowed", denied: "Denied", failed: "Failed", reverted: "Reverted" },
  filterEntries: "Filter entries",
  filterPlaceholder: "Filter",
  time: "Time",
  action: "Action",
  outcome: "Outcome",
  noMatch: "No entries match.",
};
/** Outcome badges: status colour as a fill only where it is a status (failed); the rest stay quiet. */
const outcomeClass: Record<AuditOutcome, string> = {
  done: "bg-foreground/10 text-muted-foreground",
  allowed: "bg-success/15 text-foreground",
  denied: "bg-foreground/10 text-foreground",
  failed: "bg-destructive/15 text-destructive",
  reverted: "border border-dashed border-foreground/30 text-muted-foreground",
};

const toDate = (d: Date | number) => (typeof d === "number" ? new Date(d) : d);

export interface AuditLogProps extends Omit<React.ComponentProps<"section">, "title"> {
  entries: readonly AuditEntry[];
  title?: React.ReactNode;
  /** Show the search and actor filter. Default true. */
  filterable?: boolean;
  /** Time format. Default hour:minute:second in the LocaleProvider locale and time zone (UTC until hydrated when none is set). */
  formatTime?: (date: Date) => string;
  /** Newest first. Default true. */
  newestFirst?: boolean;
  /** Every string, for translation: count, filters, column headers, actor and outcome names. Defaults in defaultAuditLogLabels. */
  labels?: Partial<Omit<AuditLogLabels, "actors" | "actorTypes" | "outcomes">> & {
    actors?: Partial<AuditLogLabels["actors"]>;
    actorTypes?: Partial<AuditLogLabels["actorTypes"]>;
    outcomes?: Partial<AuditLogLabels["outcomes"]>;
  };
}

/**
 * An append-only record of who did what, when. People and agents share one
 * timeline, so a decision and the action it allowed read side by side.
 * There is no edit or delete: corrections are new entries.
 */
export function AuditLog({
  entries,
  title,
  filterable = true,
  formatTime: formatTimeProp,
  newestFirst = true,
  labels,
  className,
  ...props
}: AuditLogProps) {
  const { locale } = useLocale();
  const l: AuditLogLabels = {
    ...defaultAuditLogLabels,
    ...labels,
    actors: { ...defaultAuditLogLabels.actors, ...labels?.actors },
    actorTypes: { ...defaultAuditLogLabels.actorTypes, ...labels?.actorTypes },
    outcomes: { ...defaultAuditLogLabels.outcomes, ...labels?.outcomes },
  };
  const timeZone = useHydrationSafeTimeZone();
  const formatTime = formatTimeProp ?? ((d: Date) => formatClock(d, locale, { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone }));
  const id = React.useId();
  const [query, setQuery] = React.useState("");
  const [actors, setActors] = React.useState<ReadonlySet<AuditActorType>>(() => new Set());

  const present = (["human", "agent", "system"] as const).filter((t) => entries.some((e) => e.actor.type === t));
  const q = query.trim().toLowerCase();
  const rows = entries
    .map((e, i) => ({ e, seq: i + 1 }))
    .filter(({ e }) => actors.size === 0 || actors.has(e.actor.type))
    .filter(({ e }) => !q || [e.actor.name, e.action, e.target, e.detail, e.outcome].some((v) => v?.toLowerCase().includes(q)))
    .sort((a, b) => (toDate(a.e.at).getTime() - toDate(b.e.at).getTime() || a.seq - b.seq) * (newestFirst ? -1 : 1));

  const titleId = `${id}-title`;
  const countId = `${id}-count`;

  return (
    <section data-slot="audit-log" aria-labelledby={titleId} className={cn("grid gap-3", className)} {...props}>
      <header data-slot="audit-log-header" className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h3 id={titleId} className="font-display text-heading-4">{title ?? l.title}</h3>
        <p id={countId} className="text-caption tabular-nums text-muted-foreground" aria-live="polite">
          {rows.length === entries.length ? l.entries(formatNumber(entries.length, locale)) : l.entriesOf(formatNumber(rows.length, locale), formatNumber(entries.length, locale))} · {l.appendOnly}
        </p>
        {filterable ? (
          <div data-slot="audit-log-filter" className="flex w-full flex-wrap items-center gap-2 sm:ms-auto sm:w-auto">
            {present.length > 1 ? (
              <div role="group" aria-label={l.actor} className="flex gap-1.5">
                {present.map((t) => {
                  const on = actors.has(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={on}
                      onClick={() =>
                        setActors((prev) => {
                          const next = new Set(prev);
                          if (next.has(t)) next.delete(t);
                          else next.add(t);
                          return next;
                        })
                      }
                      className={cn(
                        "inline-flex h-8 items-center rounded-full border px-3 text-body-sm pressable focus-ring",
                        // a chosen filter is the person's selection: the highlight pill
                        on
                          ? "border-transparent bg-highlight font-medium text-highlight-foreground"
                          : "border-input text-muted-foreground hover:border-foreground hover:bg-accent hover:text-foreground",
                      )}
                    >
                      {l.actors[t]}
                    </button>
                  );
                })}
              </div>
            ) : null}
            <span className="relative flex w-full min-w-0 items-center sm:w-48 sm:flex-none">
              <SearchIcon aria-hidden="true" className="pointer-events-none absolute start-2.5 size-4 text-muted-foreground" />
              <input
                type="search"
                aria-label={l.filterEntries}
                aria-describedby={countId}
                placeholder={l.filterPlaceholder}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className={cn(controlClasses, "h-8 pe-2.5 ps-8")}
              />
            </span>
          </div>
        ) : null}
      </header>
      {/* Below sm the table becomes a stack of cards: actor and time, then the action, then the outcome. */}
      <div className="sm:overflow-x-auto">
        <table data-slot="audit-log-table" aria-labelledby={titleId} className="w-full border-collapse text-start text-body-sm max-sm:block">
          <thead className="max-sm:sr-only">
            <tr className="border-b border-border text-caption font-semibold text-muted-foreground">
              <th scope="col" className="py-2 pe-3 font-semibold">#</th>
              <th scope="col" className="py-2 pe-3 font-semibold">{l.time}</th>
              <th scope="col" className="py-2 pe-3 font-semibold">{l.actor}</th>
              <th scope="col" className="py-2 pe-3 font-semibold">{l.action}</th>
              <th scope="col" className="py-2 font-semibold">{l.outcome}</th>
            </tr>
          </thead>
          <tbody className="max-sm:grid max-sm:gap-2">
            {rows.length === 0 ? (
              <tr className="max-sm:block">
                <td colSpan={5} className="py-6 text-center text-muted-foreground max-sm:block">{l.noMatch}</td>
              </tr>
            ) : null}
            {rows.map(({ e, seq }) => {
              const date = toDate(e.at);
              return (
                <tr
                  key={e.id}
                  data-slot="audit-log-entry"
                  data-actor={e.actor.type}
                  data-outcome={e.outcome}
                  className={cn(
                    "border-b border-border align-baseline",
                    "max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-x-3 max-sm:gap-y-1.5 max-sm:rounded-xl max-sm:border max-sm:bg-card max-sm:px-3.5 max-sm:py-3",
                  )}
                >
                  <td className="py-2.5 pe-3 font-mono text-caption tabular-nums text-muted-foreground max-sm:hidden">{String(seq).padStart(4, "0")}</td>
                  <td className="py-2.5 pe-3 font-mono text-caption tabular-nums whitespace-nowrap text-muted-foreground max-sm:col-start-2 max-sm:row-start-1 max-sm:p-0 max-sm:text-end">
                    {/* An invalid date shows no time rather than throwing. */}
                    {Number.isFinite(date.getTime()) ? <time dateTime={date.toISOString()} suppressHydrationWarning>{formatTime(date)}</time> : null}
                  </td>
                  <td className="py-2.5 pe-3 whitespace-nowrap max-sm:col-start-1 max-sm:row-start-1 max-sm:min-w-0 max-sm:truncate max-sm:p-0">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 font-medium",
                        e.actor.type === "agent" && "text-ai before:size-2 before:shrink-0 before:rounded-full before:bg-ai before:content-['']",
                        e.actor.type === "system" && "font-mono text-code font-normal text-muted-foreground",
                      )}
                    >
                      {e.actor.name}
                    </span>
                    <span className="sr-only"> ({l.actorTypes[e.actor.type]})</span>
                  </td>
                  <td className="py-2.5 pe-3 max-sm:col-span-2 max-sm:row-start-2 max-sm:p-0">
                    {e.action}
                    {e.target ? <span className="ms-1.5 font-mono text-code break-all text-muted-foreground">{e.target}</span> : null}
                    {e.detail ? <span className="block text-caption text-muted-foreground">{e.detail}</span> : null}
                  </td>
                  <td className="py-2.5 max-sm:col-span-2 max-sm:row-start-3 max-sm:p-0">
                    {e.outcome ? (
                      <span data-slot="audit-log-outcome" className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-caption font-medium whitespace-nowrap", outcomeClass[e.outcome])}>
                        {l.outcomes[e.outcome]}
                      </span>
                    ) : (
                      <span className="text-muted-foreground max-sm:hidden">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
