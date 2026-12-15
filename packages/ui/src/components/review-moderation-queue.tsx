"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { ChevronDownIcon, CloseIcon, FlagIcon, InboxIcon, RestoreIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { Checkbox } from "./checkbox.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "./dropdown-menu.tsx";
import { Kbd } from "./kbd.tsx";
import { useLocale } from "./locale-provider.tsx";
import { ReviewCard, type ReviewData } from "./review-card.tsx";
import { ReviewStatus, reviewChipClass } from "./review-list.tsx";

export type ModerationDecision = "approve" | "reject" | "escalate";

export interface ModerationItem {
  review: ReviewData;
  /** What the review is about: "Casa Lumen · Listing #4417", "Tidewater 40". */
  target?: React.ReactNode;
  /** Reports from people, by reason. */
  reports?: readonly { reason: string; count: number }[];
  /** Automatic flags: "Profanity", "Possible fake", "Contains a phone number". */
  flags?: readonly string[];
  /** About the author: "12 reviews · 1 removed". */
  authorHistory?: React.ReactNode;
}

export const defaultRejectReasons: readonly string[] = [
  "Spam or advertising",
  "Offensive or hateful",
  "Fake or paid",
  "Conflict of interest",
  "Private information",
  "Not about this",
];

export type ModerationFilter = "pending" | "flagged" | "all";

export interface ReviewModerationQueueProps extends Omit<React.ComponentProps<"section">, "title"> {
  items: readonly ModerationItem[];
  /** Apply a decision. Return a promise for the busy state. */
  onDecision: (ids: string[], decision: ModerationDecision, reason?: string) => void | Promise<void>;
  /** Take a decision back. Shows "Undo" on decided items when given. */
  onUndo?: (id: string) => void;
  rejectReasons?: readonly string[];
  filter?: ModerationFilter;
  defaultFilter?: ModerationFilter;
  onFilterChange?: (filter: ModerationFilter) => void;
  title?: React.ReactNode;
  headingLevel?: 2 | 3;
  /** Keyboard shortcuts on the focused item (A, R, E, X, J/K). Default true. */
  shortcuts?: boolean;
}

const decisionCopy: Record<ModerationDecision, string> = { approve: "Approved", reject: "Rejected", escalate: "Escalated" };

/**
 * The back-office queue for held and reported reviews: why each one is here,
 * the review itself, and approve / reject with a reason / escalate, one at a
 * time or in bulk. Keyboard first: J and K move, A, R and E decide, X selects.
 */
export function ReviewModerationQueue({
  items,
  onDecision,
  onUndo,
  rejectReasons = defaultRejectReasons,
  filter: filterProp,
  defaultFilter = "pending",
  onFilterChange,
  title = "Moderation queue",
  headingLevel = 2,
  shortcuts = true,
  className,
  ...props
}: ReviewModerationQueueProps) {
  const { locale } = useLocale();
  const Heading = `h${headingLevel}` as "h2";
  const headingId = React.useId();
  const [internalFilter, setInternalFilter] = React.useState(defaultFilter);
  const filter = filterProp ?? internalFilter;
  const [selected, setSelected] = React.useState<string[]>([]);
  const [decided, setDecided] = React.useState<Record<string, { decision: ModerationDecision; reason?: string }>>({});
  const [busy, setBusy] = React.useState<string[]>([]);
  const [rejectFor, setRejectFor] = React.useState<string | null>(null);
  const listRef = React.useRef<HTMLUListElement>(null);

  const counts = {
    pending: items.filter((i) => i.review.status === "pending").length,
    flagged: items.filter((i) => i.review.status === "flagged" || (i.reports?.length ?? 0) > 0).length,
    all: items.length,
  };
  const visible = items.filter((i) =>
    filter === "all" ? true : filter === "pending" ? i.review.status === "pending" : i.review.status === "flagged" || (i.reports?.length ?? 0) > 0,
  );
  const open = visible.filter((i) => !decided[i.review.id]);
  const selectedOpen = selected.filter((id) => open.some((i) => i.review.id === id));

  const setFilter = (f: ModerationFilter) => {
    if (filterProp === undefined) setInternalFilter(f);
    onFilterChange?.(f);
    setSelected([]);
  };

  const decide = async (ids: string[], decision: ModerationDecision, reason?: string) => {
    if (ids.length === 0) return;
    setBusy((b) => [...b, ...ids]);
    try {
      await onDecision(ids, decision, reason);
      setDecided((d) => ({ ...d, ...Object.fromEntries(ids.map((id) => [id, { decision, reason }])) }));
      setSelected((s) => s.filter((id) => !ids.includes(id)));
      announce(`${formatNumber(ids.length, locale)} ${ids.length === 1 ? "review" : "reviews"} ${decisionCopy[decision].toLowerCase()}${reason ? `: ${reason}` : ""}.`);
    } finally {
      setBusy((b) => b.filter((id) => !ids.includes(id)));
    }
  };

  const undo = (id: string) => {
    setDecided((d) => {
      const next = { ...d };
      delete next[id];
      return next;
    });
    onUndo?.(id);
    announce("Decision undone.");
  };

  const focusItem = (index: number) => {
    const nodes = listRef.current?.querySelectorAll<HTMLElement>("[data-slot=moderation-item]");
    if (!nodes?.length) return;
    nodes[Math.max(0, Math.min(nodes.length - 1, index))]?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>, id: string, index: number) => {
    if (!shortcuts || event.target !== event.currentTarget || event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();
    const isOpen = !decided[id];
    if (key === "j") focusItem(index + 1);
    else if (key === "k") focusItem(index - 1);
    else if (key === "x" && isOpen) setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
    else if (key === "a" && isOpen) void decide([id], "approve");
    else if (key === "e" && isOpen) void decide([id], "escalate");
    else if (key === "r" && isOpen) setRejectFor(id);
    else return;
    event.preventDefault();
  };

  const rejectMenu = (ids: string[], trigger: React.ReactElement, openId?: string) => (
    <DropdownMenu
      open={openId ? rejectFor === openId : undefined}
      onOpenChange={openId ? (o) => setRejectFor(o ? openId : null) : undefined}
    >
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>Reject because</DropdownMenuLabel>
        {rejectReasons.map((r) => (
          <DropdownMenuItem key={r} onSelect={() => void decide(ids, "reject", r)}>
            {r}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const allChecked = open.length > 0 && selectedOpen.length === open.length ? true : selectedOpen.length > 0 ? "indeterminate" : false;

  return (
    <section data-slot="review-moderation-queue" aria-labelledby={headingId} className={cn("grid min-w-0 gap-4", className)} {...props}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <Heading id={headingId} className="font-display text-heading-3">
            {title}
          </Heading>
          {shortcuts ? (
            <p className="hidden flex-wrap items-center gap-x-3 gap-y-1 text-caption text-muted-foreground sm:flex">
              <span><Kbd>J</Kbd> <Kbd>K</Kbd> move</span>
              <span><Kbd>A</Kbd> approve</span>
              <span><Kbd>R</Kbd> reject</span>
              <span><Kbd>E</Kbd> escalate</span>
              <span><Kbd>X</Kbd> select</span>
            </p>
          ) : null}
        </div>
        <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
          {(["pending", "flagged", "all"] as const).map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={reviewChipClass}>
              {f === "pending" ? "Pending" : f === "flagged" ? "Reported" : "All"}
              <span className="font-mono text-caption tabular-nums opacity-70"><span className="sr-only">, </span>{formatNumber(counts[f], locale)}</span>
            </button>
          ))}
        </div>
      </div>

      {open.length > 0 ? (
        <div
          data-slot="moderation-bulk-bar"
          role="toolbar"
          aria-label="Bulk actions"
          className={cn(
            "flex flex-wrap items-center gap-2 rounded-full border border-border bg-card py-1.5 ps-3 pe-1.5",
            selectedOpen.length > 0 && "sticky top-2 z-10 animate-snap-in shadow-md",
          )}
        >
          <label className="flex items-center gap-2 text-label">
            <Checkbox
              checked={allChecked}
              onCheckedChange={(v) => setSelected(v === true ? open.map((i) => i.review.id) : [])}
              aria-label={`Select all ${formatNumber(open.length, locale)}`}
            />
            <span className="tabular-nums">
              {selectedOpen.length > 0 ? `${formatNumber(selectedOpen.length, locale)} selected` : "Select all"}
            </span>
          </label>
          {selectedOpen.length > 0 ? (
            <div className="ms-auto flex flex-wrap items-center gap-1.5">
              <Button size="sm" variant="secondary" onClick={() => void decide(selectedOpen, "approve")}>
                Approve
              </Button>
              {rejectMenu(
                selectedOpen,
                <Button size="sm" variant="outline">
                  Reject
                  <ChevronDownIcon aria-hidden="true" />
                </Button>,
              )}
              <Button size="icon" variant="ghost" onClick={() => setSelected([])} aria-label="Clear selection" className="size-8">
                <CloseIcon aria-hidden="true" />
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      {visible.length === 0 ? (
        <div className="grid justify-items-center gap-2 rounded-2xl border-2 border-dashed border-border p-10 text-center">
          <InboxIcon aria-hidden="true" className="size-6 text-muted-foreground" />
          <p className="font-display text-heading-4">Nothing to check</p>
          <p className="text-body-sm text-muted-foreground">New and reported reviews will appear here.</p>
        </div>
      ) : (
        <ul ref={listRef} role="list" className="grid gap-3">
          {visible.map((item, index) => {
            const id = item.review.id;
            const done = decided[id];
            const isBusy = busy.includes(id);
            const totalReports = item.reports?.reduce((s, r) => s + r.count, 0) ?? 0;
            return (
              <li key={id}>
                <article
                  data-slot="moderation-item"
                  data-state={done ? done.decision : selected.includes(id) ? "selected" : "open"}
                  tabIndex={0}
                  aria-label={`Review by ${item.review.author.name}`}
                  aria-keyshortcuts={shortcuts && !done ? "A R E X J K" : undefined}
                  aria-busy={isBusy || undefined}
                  onKeyDown={(e) => onKeyDown(e, id, index)}
                  className={cn(
                    "grid gap-4 rounded-2xl border border-border bg-card p-4 text-card-foreground outline-none sm:p-5",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    selected.includes(id) && !done && "border-foreground",
                    done && "bg-transparent",
                  )}
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    {!done ? (
                      <Checkbox
                        checked={selected.includes(id)}
                        onCheckedChange={(v) => setSelected((s) => (v === true ? [...s, id] : s.filter((x) => x !== id)))}
                        aria-label={`Select review by ${item.review.author.name}`}
                      />
                    ) : null}
                    {item.target ? <span className="min-w-0 truncate text-label">{item.target}</span> : null}
                    {item.review.status ? <ReviewStatus status={item.review.status} /> : null}
                    {totalReports > 0 ? (
                      <span className="inline-flex h-6 items-center gap-1 rounded-full bg-warning px-2.5 text-caption font-semibold text-warning-foreground [&_svg]:size-3">
                        <FlagIcon aria-hidden="true" />
                        {`Reported ${formatNumber(totalReports, locale)} ${totalReports === 1 ? "time" : "times"}`}
                      </span>
                    ) : null}
                    {item.flags?.map((f) => (
                      <span key={f} className="inline-flex h-6 items-center rounded-full border border-border px-2.5 text-caption font-semibold">
                        {f}
                      </span>
                    ))}
                  </div>

                  {done ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-body-sm">
                        <span className="font-semibold">{decisionCopy[done.decision]}</span>
                        {done.reason ? <span className="text-muted-foreground">{` · ${done.reason}`}</span> : null}
                        <span className="text-muted-foreground">{` · review by ${item.review.author.name}`}</span>
                      </p>
                      {onUndo ? (
                        <Button size="sm" variant="ghost" onClick={() => undo(id)}>
                          <RestoreIcon aria-hidden="true" />
                          Undo
                        </Button>
                      ) : null}
                    </div>
                  ) : (
                    <>
                      <ReviewCard review={item.review} variant="plain" clamp={4} showReply={false} headingLevel={headingLevel === 2 ? 3 : 4} />
                      {item.reports?.length || item.authorHistory ? (
                        <dl className="grid gap-1 rounded-xl bg-raised p-3 text-caption sm:grid-cols-[auto_1fr] sm:gap-x-4">
                          {item.reports?.length ? (
                            <>
                              <dt className="text-muted-foreground">Reports</dt>
                              <dd>{item.reports.map((r) => `${r.reason} (${formatNumber(r.count, locale)})`).join(" · ")}</dd>
                            </>
                          ) : null}
                          {item.authorHistory ? (
                            <>
                              <dt className="text-muted-foreground">Author</dt>
                              <dd>{item.authorHistory}</dd>
                            </>
                          ) : null}
                        </dl>
                      ) : null}
                      <div className="flex flex-wrap items-center gap-2">
                        <Button size="sm" variant="secondary" pending={isBusy} onClick={() => void decide([id], "approve")}>
                          Approve
                        </Button>
                        {rejectMenu(
                          [id],
                          <Button size="sm" variant="outline" disabled={isBusy}>
                            Reject
                            <ChevronDownIcon aria-hidden="true" />
                          </Button>,
                          id,
                        )}
                        <Button size="sm" variant="ghost" disabled={isBusy} onClick={() => void decide([id], "escalate")}>
                          Escalate
                        </Button>
                      </div>
                    </>
                  )}
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
