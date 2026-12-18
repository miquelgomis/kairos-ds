"use client";

import * as React from "react";
import { ArrowLeft, History, RotateCcw } from "lucide-react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatDate, formatNumber, formatTime } from "../lib/format.ts";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./alert-dialog.tsx";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.tsx";
import { initialsOf } from "../lib/initials.ts";
import { Badge } from "./badge.tsx";
import { Button } from "./button.tsx";
import { useLocale } from "./locale-provider.tsx";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "./segmented-control.tsx";
import { useHydratedNow, useHydrationSafeTimeZone } from "./relative-time.tsx";

export interface Revision {
  id: string;
  createdAt: Date | number | string;
  author?: { name: string; avatar?: string };
  /** autosave: saved while typing; manual: saved on purpose; published: what went live; restored: brought back from an older one. */
  kind: "autosave" | "manual" | "published" | "restored";
  /** A name someone gave the version ("Before legal review"). */
  label?: string;
  /** The text of the version, paragraphs separated by blank lines. */
  content: string;
}

/* -------------------------------------------------------------------------------------------------
 * Diff: paragraphs first, then words inside changed paragraphs
 * -----------------------------------------------------------------------------------------------*/

export type DiffPart = { type: "same" | "add" | "remove"; text: string };

function lcs<T>(
  a: readonly T[],
  b: readonly T[],
  eq: (x: T, y: T) => boolean
): [number, number][] {
  const n = a.length;
  const m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(m + 1).fill(0)
  );
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i]![j] = eq(a[i]!, b[j]!)
        ? dp[i + 1]![j + 1]! + 1
        : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const pairs: [number, number][] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (eq(a[i]!, b[j]!)) {
      pairs.push([i++, j++]);
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) i++;
    else j++;
  }
  return pairs;
}

/** Above this many cells (rows × columns) the LCS table costs too much memory and time to build in render. */
const MAX_LCS_CELLS = 1_000_000;

function diffSeq(a: readonly string[], b: readonly string[], sep = ""): DiffPart[] {
  // The unchanged start and end are matched directly; only the middle needs the LCS table.
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let end = 0;
  while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  const head = a.slice(0, start).map((text): DiffPart => ({ type: "same", text }));
  const tail = a.slice(a.length - end).map((text): DiffPart => ({ type: "same", text }));
  const midA = a.slice(start, a.length - end);
  const midB = b.slice(start, b.length - end);
  // Too big for a word-level table (a rewritten 4,000-word paragraph): show it as removed, then added.
  const middle =
    midA.length * midB.length > MAX_LCS_CELLS
      ? [
          ...(midA.length ? [{ type: "remove", text: midA.join(sep) } as DiffPart] : []),
          ...(midB.length ? [{ type: "add", text: midB.join(sep) } as DiffPart] : []),
        ]
      : lcsDiff(midA, midB);
  return [...head, ...middle, ...tail];
}

function lcsDiff(a: readonly string[], b: readonly string[]): DiffPart[] {
  const out: DiffPart[] = [];
  const pairs = lcs(a, b, (x, y) => x === y);
  let i = 0;
  let j = 0;
  for (const [pi, pj] of [...pairs, [a.length, b.length] as [number, number]]) {
    while (i < pi) out.push({ type: "remove", text: a[i++]! });
    while (j < pj) out.push({ type: "add", text: b[j++]! });
    if (pi < a.length) {
      out.push({ type: "same", text: a[i++]! });
      j++;
    }
  }
  return out;
}

const words = (s: string) => s.match(/\s+|[^\s]+/g) ?? [];

/** Word-level diff of two texts, paragraph by paragraph. Paragraphs are separated by blank lines. */
export function diffText(before: string, after: string): DiffPart[][] {
  const pa = before.split(/\n{2,}/);
  const pb = after.split(/\n{2,}/);
  const blocks = diffSeq(pa, pb, "\n\n");
  const out: DiffPart[][] = [];
  for (let k = 0; k < blocks.length; ) {
    if (blocks[k]!.type === "same") {
      out.push([blocks[k++]!]);
      continue;
    }
    // A run of changed paragraphs: pair removed and added ones by position
    // and diff each pair word by word; the leftovers stay whole.
    const removed: DiffPart[] = [];
    const added: DiffPart[] = [];
    while (k < blocks.length && blocks[k]!.type !== "same") {
      const b = blocks[k++]!;
      (b.type === "remove" ? removed : added).push(b);
    }
    const n = Math.max(removed.length, added.length);
    for (let i = 0; i < n; i++) {
      const r = removed[i];
      const a = added[i];
      if (r && a) out.push(merge(diffSeq(words(r.text), words(a.text))));
      else out.push([(r ?? a)!]);
    }
  }
  return out;
}

function merge(parts: DiffPart[]): DiffPart[] {
  const out: DiffPart[] = [];
  for (const p of parts) {
    const last = out[out.length - 1];
    if (last && last.type === p.type) last.text += p.text;
    else out.push({ ...p });
  }
  return out;
}

function wordCount(parts: DiffPart[][], type: "add" | "remove") {
  return parts
    .flat()
    .filter((p) => p.type === type)
    .reduce((n, p) => n + (p.text.match(/\S+/g)?.length ?? 0), 0);
}

/* -------------------------------------------------------------------------------------------------
 * Component
 * -----------------------------------------------------------------------------------------------*/

export interface RevisionHistoryLabels {
  kinds: Record<Revision["kind"], string>;
  today: string;
  yesterday: string;
  /** The list's name and the back button on phones. */
  versions: string;
  restore: string;
  latest: string;
  show: string;
  compareCurrent: string;
  comparePrevious: string;
  preview: string;
  /** count is formatted in the locale; n is the raw number for plurals. */
  added: (count: string, n: number) => string;
  removed: (count: string, n: number) => string;
  fromCurrent: string;
  fromPrevious: string;
  noDifferences: string;
  /** Screen-reader prefixes of inserted and deleted text. */
  addedPrefix: string;
  removedPrefix: string;
  restoreTitle: string;
  /** label is the version's name if it has one; when is its formatted date and time. */
  restoreDescription: (version: { label?: string; when: string }) => string;
  cancel: string;
  restored: string;
  restoreVersion: string;
  /** Shown in the dialog when onRestore rejects. */
  restoreFailed: string;
  empty: string;
}

export const defaultRevisionHistoryLabels: RevisionHistoryLabels = {
  kinds: {
    autosave: "Autosave",
    manual: "Saved",
    published: "Published",
    restored: "Restored",
  },
  today: "Today",
  yesterday: "Yesterday",
  versions: "Versions",
  restore: "Restore",
  latest: "Latest version",
  show: "Show",
  compareCurrent: "Compare with now",
  comparePrevious: "Changes made",
  preview: "Preview",
  added: (count, n) => `${count} ${n === 1 ? "word" : "words"} added`,
  removed: (count) => `${count} removed`,
  fromCurrent: "From this version to the text now",
  fromPrevious: "From the version before to this one",
  noDifferences: "No differences.",
  addedPrefix: "[added] ",
  removedPrefix: "[removed] ",
  restoreTitle: "Restore this version?",
  restoreDescription: ({ label, when }) =>
    `The post goes back to ${
      label ? `“${label}”` : `the version from ${when}`
    }. The text you have now is kept as a version, so you can undo this.`,
  cancel: "Cancel",
  restored: "Version restored",
  restoreVersion: "Restore version",
  restoreFailed: "Couldn't restore this version. Try again.",
  empty: "No versions yet. They appear as you write.",
};

export interface RevisionHistoryProps
  extends Omit<React.ComponentProps<"div">, "onSelect"> {
  /** Newest first. */
  revisions: readonly Revision[];
  /** The text in the editor now, for "Compare with current". */
  current: string;
  selectedId?: string;
  defaultSelectedId?: string;
  onSelectedIdChange?: (id: string) => void;
  /** Bring a version back. Save the current text as a version first, so nothing is lost. */
  onRestore?: (revision: Revision) => Promise<void> | void;
  /** Render a version for "Preview" (e.g. with Prose or Markdown). Default: paragraphs of text. */
  renderPreview?: (revision: Revision) => React.ReactNode;
  locale?: string;
  /** Every string, for translation. Defaults in defaultRevisionHistoryLabels. */
  labels?: Partial<RevisionHistoryLabels>;
}

/**
 * Saved versions of a post: who and when, autosave or deliberate, a
 * word-level comparison with the current text or the version before, and
 * restore behind a confirmation. On a phone the list and the comparison
 * are two steps.
 */
export function RevisionHistory({
  revisions,
  current,
  selectedId: selectedProp,
  defaultSelectedId,
  onSelectedIdChange,
  onRestore,
  renderPreview,
  locale: localeProp,
  labels: labelsProp,
  className,
  ...props
}: RevisionHistoryProps) {
  const { locale } = useLocale(localeProp);
  const t = { ...defaultRevisionHistoryLabels, ...labelsProp };
  const kindLabel = t.kinds;
  const timeZone = useHydrationSafeTimeZone();
  const [internal, setInternal] = React.useState(
    defaultSelectedId ?? revisions[0]?.id
  );
  const selectedId = selectedProp ?? internal;
  const [mobileDetail, setMobileDetail] = React.useState(false);
  const [compareState, setCompare] = React.useState<
    "current" | "previous" | "preview"
  >("current");
  const [confirming, setConfirming] = React.useState(false);
  const [restoring, setRestoring] = React.useState(false);
  const [restoreError, setRestoreError] = React.useState(false);
  const detailRef = React.useRef<HTMLHeadingElement>(null);
  const titleId = `${React.useId().replace(/[^\w-]/g, "")}-revision`;
  // A selected id that isn't in the list (revisions loaded after mount, a stale id) shows the newest.
  const found = revisions.findIndex((r) => r.id === selectedId);
  const index = found >= 0 ? found : revisions.length ? 0 : -1;
  const selected = revisions[index];
  const previous = index >= 0 ? revisions[index + 1] : undefined;
  // The oldest version has nothing before it: "changes made" compares with the current text instead.
  const compare = compareState === "previous" && !previous ? "current" : compareState;

  const select = (id: string) => {
    if (!selectedProp) setInternal(id);
    onSelectedIdChange?.(id);
    setMobileDetail(true);
    requestAnimationFrame(() =>
      detailRef.current?.focus({ preventScroll: true })
    );
  };

  const parts = React.useMemo(() => {
    if (!selected || compare === "preview") return [];
    return compare === "current"
      ? diffText(selected.content, current)
      : diffText(previous?.content ?? "", selected.content);
  }, [selected, previous, current, compare]);
  const added = wordCount(parts, "add");
  const removed = wordCount(parts, "remove");

  const groups: { day: string; items: Revision[] }[] = [];
  // "Today" and "Yesterday" depend on the clock: only after hydration, so prerendered HTML matches.
  const nowMs = useHydratedNow();
  const today = nowMs === null ? null : new Date(nowMs);
  for (const r of revisions) {
    const d = new Date(r.createdAt);
    const sameDay = today !== null && d.toDateString() === today.toDateString();
    const yesterday =
      today !== null && d.toDateString() === new Date(today.valueOf() - 864e5).toDateString();
    const day = sameDay
      ? t.today
      : yesterday
      ? t.yesterday
      : formatDate(d, locale, { dateStyle: "medium", timeZone });
    const g = groups[groups.length - 1];
    if (g?.day === day) g.items.push(r);
    else groups.push({ day, items: [r] });
  }

  const when = (r: Revision) =>
    `${formatDate(new Date(r.createdAt), locale, {
      dateStyle: "medium",
      timeZone,
    })}, ${formatTime(new Date(r.createdAt), locale, {
      timeStyle: "short",
      timeZone,
    })}`;

  return (
    <div
      data-slot="revision-history"
      data-view={mobileDetail ? "detail" : "list"}
      className={cn(
        "grid min-w-0 gap-4 md:grid-cols-[minmax(13rem,17rem)_minmax(0,1fr)] md:gap-6",
        className
      )}
      {...props}
    >
      <nav
        aria-label={t.versions}
        data-slot="revision-history-list"
        className={cn("min-w-0", mobileDetail && "max-md:hidden")}
      >
        {groups.map((g) => (
          <div key={g.day} className="not-first:mt-3">
            <h3
              className="px-2.5 pb-1 text-caption font-semibold text-muted-foreground"
              suppressHydrationWarning
            >
              {g.day}
            </h3>
            <ul className="grid gap-0.5">
              {g.items.map((r) => {
                const active = r.id === selected?.id;
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      data-slot="revision-history-item"
                      aria-current={active ? "true" : undefined}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start pressable focus-ring",
                        "transition-colors motion-hover hover:bg-accent",
                        active &&
                          "bg-highlight text-highlight-foreground hover:bg-highlight"
                      )}
                      onClick={() => select(r.id)}
                    >
                      <Avatar size="sm" aria-hidden="true">
                        {r.author?.avatar ? (
                          <AvatarImage src={r.author.avatar} alt="" />
                        ) : null}
                        <AvatarFallback>
                          {r.author ? (
                            initialsOf(r.author.name)
                          ) : (
                            <History strokeWidth={1.75} />
                          )}
                        </AvatarFallback>
                      </Avatar>
                      <span className="grid min-w-0 flex-1">
                        <span
                          className="truncate text-label tabular-nums"
                          suppressHydrationWarning
                        >
                          {r.label ??
                            formatTime(new Date(r.createdAt), locale, {
                              timeStyle: "short",
                              timeZone,
                            })}
                        </span>
                        <span
                          className={cn(
                            "truncate text-caption",
                            active ? "opacity-80" : "text-muted-foreground"
                          )}
                        >
                          {[r.author?.name, kindLabel[r.kind]]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>
                      {r.kind === "published" ? (
                        <span
                          aria-hidden="true"
                          className={cn(
                            "size-2 shrink-0 rounded-full",
                            active ? "bg-highlight-foreground" : "bg-success"
                          )}
                        />
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <section
        data-slot="revision-history-detail"
        aria-labelledby={titleId}
        className={cn(
          "grid min-w-0 content-start gap-4",
          !mobileDetail && "max-md:hidden"
        )}
      >
        {selected ? (
          <>
            <div className="flex flex-wrap items-start gap-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="-ms-2 md:hidden"
                onClick={() => setMobileDetail(false)}
              >
                <ArrowLeft aria-hidden strokeWidth={1.75} />
                {t.versions}
              </Button>
              <div className="grid min-w-0 flex-1 basis-full gap-1 sm:basis-auto">
                <h3
                  id={titleId}
                  ref={detailRef}
                  tabIndex={-1}
                  className="font-display text-heading-4 outline-none"
                  suppressHydrationWarning
                >
                  {selected.label ?? when(selected)}
                </h3>
                <p
                  className="flex flex-wrap items-center gap-2 text-caption text-muted-foreground"
                  suppressHydrationWarning
                >
                  {selected.label ? (
                    <span suppressHydrationWarning>{when(selected)}</span>
                  ) : null}
                  {selected.author ? <span>{selected.author.name}</span> : null}
                  <Badge
                    variant={
                      selected.kind === "published" ? "success" : "outline"
                    }
                  >
                    {kindLabel[selected.kind]}
                  </Badge>
                </p>
              </div>
              {onRestore && index > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setRestoreError(false);
                    setConfirming(true);
                  }}
                >
                  <RotateCcw aria-hidden strokeWidth={1.75} />
                  {t.restore}
                </Button>
              ) : index === 0 ? (
                <Badge variant="neutral">{t.latest}</Badge>
              ) : null}
            </div>

            <SegmentedControl
              size="sm"
              value={compare}
              onValueChange={(v) => setCompare(v as typeof compare)}
              aria-label={t.show}
            >
              <SegmentedControlItem value="current">
                {t.compareCurrent}
              </SegmentedControlItem>
              <SegmentedControlItem value="previous" disabled={!previous}>
                {t.comparePrevious}
              </SegmentedControlItem>
              <SegmentedControlItem value="preview">
                {t.preview}
              </SegmentedControlItem>
            </SegmentedControl>

            {compare === "preview" ? (
              <div
                data-slot="revision-history-preview"
                className="min-w-0 rounded-2xl border border-border bg-card p-5"
              >
                {renderPreview ? (
                  renderPreview(selected)
                ) : (
                  <div className="grid max-w-[68ch] gap-3 text-body text-pretty">
                    {selected.content.split(/\n{2,}/).map((p, i) => (
                      <p key={i} className="whitespace-pre-wrap">
                        {p}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <>
                <p
                  className="flex flex-wrap gap-3 text-caption text-muted-foreground tabular-nums"
                  aria-live="polite"
                >
                  <span>
                    <span
                      aria-hidden="true"
                      className="me-1 inline-block size-2 rounded-full bg-success align-middle"
                    />
                    {t.added(formatNumber(added, locale), added)}
                  </span>
                  <span>
                    <span
                      aria-hidden="true"
                      className="me-1 inline-block size-2 rounded-full bg-destructive align-middle"
                    />
                    {t.removed(formatNumber(removed, locale), removed)}
                  </span>
                  <span>
                    {compare === "current" ? t.fromCurrent : t.fromPrevious}
                  </span>
                </p>
                <div
                  data-slot="revision-history-diff"
                  className="grid min-w-0 gap-3 rounded-2xl border border-border bg-card p-5 text-body text-pretty"
                >
                  {added === 0 && removed === 0 ? (
                    <p className="text-muted-foreground">{t.noDifferences}</p>
                  ) : (
                    parts.map((para, i) => {
                      const changed = para.some((p) => p.type !== "same");
                      if (
                        !changed &&
                        para.length === 1 &&
                        compare === "current" &&
                        para[0]!.text.length > 220
                      ) {
                        return (
                          <p
                            key={i}
                            className="whitespace-pre-wrap text-muted-foreground"
                          >
                            {para[0]!.text.slice(0, 200)}…
                          </p>
                        );
                      }
                      return (
                        <p key={i} className="max-w-[68ch] whitespace-pre-wrap">
                          {para.map((p, k) =>
                            p.type === "same" ? (
                              <span key={k}>{p.text}</span>
                            ) : p.type === "add" ? (
                              <ins
                                key={k}
                                className="rounded-xs bg-success/20 underline decoration-success decoration-2 underline-offset-2"
                              >
                                <span className="sr-only">{t.addedPrefix}</span>
                                {p.text}
                              </ins>
                            ) : (
                              <del
                                key={k}
                                className="me-0.5 rounded-xs bg-destructive/15 text-muted-foreground decoration-destructive"
                              >
                                <span className="sr-only">{t.removedPrefix}</span>
                                {p.text}
                              </del>
                            )
                          )}
                        </p>
                      );
                    })
                  )}
                </div>
              </>
            )}

            <AlertDialog open={confirming} onOpenChange={setConfirming}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t.restoreTitle}</AlertDialogTitle>
                  <AlertDialogDescription suppressHydrationWarning>
                    {t.restoreDescription({
                      label: selected.label,
                      when: when(selected),
                    })}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                {restoreError ? (
                  <p role="alert" className="text-body-sm text-destructive">
                    {t.restoreFailed}
                  </p>
                ) : null}
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={restoring}>
                    {t.cancel}
                  </AlertDialogCancel>
                  <AlertDialogAction
                    aria-busy={restoring || undefined}
                    disabled={restoring}
                    onClick={async (event) => {
                      event.preventDefault();
                      setRestoring(true);
                      setRestoreError(false);
                      try {
                        await onRestore?.(selected);
                        announce(t.restored);
                        setConfirming(false);
                      } catch {
                        // A failed restore stays in the dialog and says so, instead of an unhandled rejection.
                        setRestoreError(true);
                        announce(t.restoreFailed);
                      } finally {
                        setRestoring(false);
                      }
                    }}
                  >
                    {t.restoreVersion}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        ) : (
          <p className="text-body-sm text-muted-foreground">
            {t.empty}

          </p>
        )}
      </section>
    </div>
  );
}
