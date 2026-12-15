"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { CheckIcon, CloseIcon } from "../lib/icons.tsx";
import { StatusGlyph } from "../lib/status.tsx";
import { Button } from "./button.tsx";
import { DiffView, parseUnifiedDiff, type DiffLine } from "./diff-view.tsx";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";

export type FileChangeKind = "modified" | "added" | "deleted" | "renamed";
export type HunkDecision = "accepted" | "rejected";

export interface ChangeFile {
  path: string;
  /** Unified diff for this file. Each "@@ … @@" header starts a hunk that can be accepted or rejected. */
  diff: string;
  change?: FileChangeKind;
  /** For renames. */
  previousPath?: string;
}

export interface ChangeHunk {
  /** `${path}#${index}`: the key used in decisions. */
  key: string;
  header: string;
  lines: DiffLine[];
  added: number;
  removed: number;
}

/** Split a file's unified diff into hunks, each parsed with parseUnifiedDiff. */
export function splitHunks(path: string, diff: string): ChangeHunk[] {
  const chunks: string[] = [];
  for (const line of diff.replace(/\n$/, "").split("\n")) {
    if (line.startsWith("@@") || chunks.length === 0) chunks.push(line);
    else chunks[chunks.length - 1] += `\n${line}`;
  }
  return chunks.map((chunk, i) => {
    const lines = parseUnifiedDiff(chunk);
    const header = chunk.startsWith("@@") ? chunk.split("\n")[0]!.replace(/@@ (.*?) @@.*/, "$1") : "";
    return {
      key: `${path}#${i}`,
      header,
      lines,
      added: lines.filter((l) => l.type === "add").length,
      removed: lines.filter((l) => l.type === "remove").length,
    };
  });
}

export type ChangeDecisions = Record<string, HunkDecision>;

type Fmt = (n: number) => string;

/** Every string of ChangeReview. Functions that show numbers take `fmt`, which formats a number in the locale. */
export interface ChangeReviewLabels {
  title: string;
  applied: (accepted: number, total: number, files: number, fmt: Fmt) => string;
  rejectedCount: (rejected: number, fmt: Fmt) => string;
  fileCount: (files: number, fmt: Fmt) => string;
  linesChanged: (added: number, removed: number, fmt: Fmt) => string;
  acceptedCount: (accepted: number, total: number, fmt: Fmt) => string;
  acceptAll: string;
  rejectAll: string;
  changedFiles: string;
  /** Spoken change kind of a file. */
  change: Record<FileChangeKind, string>;
  /** Screen-reader tail of a file button: ", modified, 1 of 3 reviewed". */
  fileState: (change: string, reviewed: number, hunks: number, fmt: Fmt) => string;
  renamedTo: string;
  hunk: (index: number, total: number, header: string, fmt: Fmt) => string;
  /** Visible name of a hunk without an @@ header. */
  hunkShort: (index: number, fmt: Fmt) => string;
  decisionFor: (index: number, fmt: Fmt) => string;
  accept: string;
  reject: string;
  /** Announced after a key press: "{hunk}: accepted". */
  decided: (hunk: string, decision: HunkDecision | "undecided") => string;
  applyAll: (total: number, fmt: Fmt) => string;
  applySome: (accepted: number, total: number, fmt: Fmt) => string;
  undecidedLeftOut: (undecided: number, fmt: Fmt) => string;
  /** "Press A or R inside a change to accept or reject it." with the two keys. */
  keysHint: (acceptKey: React.ReactNode, rejectKey: React.ReactNode) => React.ReactNode;
}

const fileCount = (n: number, f: Fmt) => `${f(n)} ${n === 1 ? "file" : "files"}`;

export const defaultChangeReviewLabels: ChangeReviewLabels = {
  title: "Proposed changes",
  applied: (a, t, n, f) => `Applied ${f(a)} of ${f(t)} changes to ${fileCount(n, f)}`,
  rejectedCount: (n, f) => `· ${f(n)} rejected`,
  fileCount,
  linesChanged: (a, r, f) => ` (${f(a)} lines added, ${f(r)} removed)`,
  acceptedCount: (a, t, f) => `· ${f(a)} of ${f(t)} accepted`,
  acceptAll: "Accept all",
  rejectAll: "Reject all",
  changedFiles: "Changed files",
  change: { modified: "modified", added: "added", deleted: "deleted", renamed: "renamed" },
  fileState: (change, done, total, f) => `, ${change}, ${f(done)} of ${f(total)} reviewed`,
  renamedTo: "renamed to",
  hunk: (i, t, header, f) => `Change ${f(i)} of ${f(t)}${header ? `, ${header}` : ""}`,
  hunkShort: (i, f) => `Change ${f(i)}`,
  decisionFor: (i, f) => `Decision for change ${f(i)}`,
  accept: "Accept",
  reject: "Reject",
  decided: (hunk, d) => `${hunk}: ${d}`,
  applyAll: (t, f) => `Apply all ${f(t)} changes`,
  applySome: (a, t, f) => `Apply ${f(a)} of ${f(t)} changes`,
  undecidedLeftOut: (n, f) => `${f(n)} undecided ${n === 1 ? "change is" : "changes are"} left out. `,
  keysHint: (a, r) => (
    <>
      Press {a} or {r} inside a change to accept or reject it.
    </>
  ),
};

export interface ChangeReviewProps extends Omit<React.ComponentProps<"section">, "onChange" | "title"> {
  files: readonly ChangeFile[];
  decisions?: ChangeDecisions;
  defaultDecisions?: ChangeDecisions;
  onDecisionsChange?: (decisions: ChangeDecisions) => void;
  /** Apply the accepted hunks. Undecided hunks are left out. */
  onApply?: (decisions: ChangeDecisions) => void;
  /** "applied" turns the review into a record. */
  status?: "reviewing" | "applied";
  title?: React.ReactNode;
  /** Every string, for translation. Defaults in defaultChangeReviewLabels. */
  labels?: Partial<ChangeReviewLabels>;
}

const changeMark: Record<FileChangeKind, string> = { modified: "M", added: "A", deleted: "D", renamed: "R" };

/**
 * A multi-file change set the person reviews hunk by hunk. Nothing is
 * applied until they say so, and only what they accepted.
 */
export function ChangeReview({
  files,
  decisions: decisionsProp,
  defaultDecisions = {},
  onDecisionsChange,
  onApply,
  status = "reviewing",
  title: titleProp,
  labels: labelsProp,
  className,
  ...props
}: ChangeReviewProps) {
  const t = { ...defaultChangeReviewLabels, ...labelsProp, change: { ...defaultChangeReviewLabels.change, ...labelsProp?.change } };
  const title = titleProp ?? t.title;
  const { locale } = useLocale();
  const fmt: Fmt = (n) => formatNumber(n, locale);
  const id = React.useId();
  const [uncontrolled, setUncontrolled] = React.useState<ChangeDecisions>(defaultDecisions);
  const decisions = decisionsProp ?? uncontrolled;
  const [selected, setSelected] = React.useState(files[0]?.path ?? "");

  const parsed = React.useMemo(() => files.map((f) => ({ file: f, hunks: splitHunks(f.path, f.diff) })), [files]);
  const allHunks = parsed.flatMap((p) => p.hunks);
  const accepted = allHunks.filter((h) => decisions[h.key] === "accepted");
  const rejected = allHunks.filter((h) => decisions[h.key] === "rejected");
  const undecided = allHunks.length - accepted.length - rejected.length;
  const totalAdded = allHunks.reduce((n, h) => n + h.added, 0);
  const totalRemoved = allHunks.reduce((n, h) => n + h.removed, 0);
  const current = parsed.find((p) => p.file.path === selected) ?? parsed[0];

  const update = (next: ChangeDecisions) => {
    setUncontrolled(next);
    onDecisionsChange?.(next);
  };
  const decide = (keys: string[], decision: HunkDecision | undefined) => {
    const next = { ...decisions };
    for (const k of keys) {
      if (decision) next[k] = decision;
      else delete next[k];
    }
    update(next);
  };

  const titleId = `${id}-title`;

  if (status === "applied") {
    const filesTouched = new Set(accepted.map((h) => h.key.split("#")[0])).size;
    return (
      <section data-slot="change-review" data-status="applied" aria-labelledby={titleId} className={cn("grid gap-2", className)} {...props}>
        <h3 id={titleId} className="font-display text-heading-4">{title}</h3>
        <p data-slot="change-review-record" className="flex flex-wrap items-center gap-2 text-caption text-muted-foreground animate-morph">
          <StatusGlyph status="success" label="" />
          <span className="text-foreground">{t.applied(accepted.length, allHunks.length, filesTouched, fmt)}</span>
          {rejected.length ? <span>{t.rejectedCount(rejected.length, fmt)}</span> : null}
        </p>
      </section>
    );
  }

  return (
    <section data-slot="change-review" data-status="reviewing" aria-labelledby={titleId} className={cn("grid gap-3", className)} {...props}>
      <header data-slot="change-review-header" className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h3 id={titleId} className="font-display text-heading-4">{title}</h3>
        <p data-slot="change-review-summary" className="text-caption tabular-nums text-muted-foreground">
          {t.fileCount(files.length, fmt)} · <span className="font-mono text-success">+{fmt(totalAdded)}</span>{" "}
          <span className="font-mono text-destructive">−{fmt(totalRemoved)}</span>
          <span className="sr-only">{t.linesChanged(totalAdded, totalRemoved, fmt)}</span>{" "}
          {t.acceptedCount(accepted.length, allHunks.length, fmt)}
        </p>
        <div className="flex gap-1 sm:ml-auto">
          <Button size="sm" variant="ghost" onClick={() => decide(allHunks.map((h) => h.key), "accepted")}>{t.acceptAll}</Button>
          <Button size="sm" variant="ghost" onClick={() => decide(allHunks.map((h) => h.key), "rejected")}>{t.rejectAll}</Button>
        </div>
      </header>

      <div className="grid gap-3 md:grid-cols-[minmax(11rem,15rem)_minmax(0,1fr)]">
        <nav aria-label={t.changedFiles} data-slot="change-review-files">
          <ul className="grid gap-1">
            {parsed.map(({ file, hunks }) => {
              const done = hunks.filter((h) => decisions[h.key]).length;
              const added = hunks.reduce((n, h) => n + h.added, 0);
              const removed = hunks.reduce((n, h) => n + h.removed, 0);
              const isCurrent = current?.file.path === file.path;
              const name = file.path.split("/").pop();
              const dir = file.path.slice(0, file.path.length - (name?.length ?? 0));
              return (
                <li key={file.path}>
                  <button
                    type="button"
                    data-slot="change-review-file"
                    data-state={done === hunks.length ? "reviewed" : "open"}
                    aria-current={isCurrent || undefined}
                    onClick={() => setSelected(file.path)}
                    className={cn(
                      "group/file grid w-full grid-cols-[1rem_minmax(0,1fr)_auto] items-center gap-x-2 rounded-lg px-2.5 py-2 text-left",
                      "transition-colors motion-hover focus-ring",
                      // the file in view is the person's selection: the highlight pill
                      isCurrent ? "bg-highlight text-highlight-foreground" : "hover:bg-accent hover:text-accent-foreground",
                    )}
                  >
                    <span aria-hidden="true" className={cn("font-mono text-caption", isCurrent ? "text-highlight-foreground" : "text-muted-foreground")}>
                      {changeMark[file.change ?? "modified"]}
                    </span>
                    <span className="min-w-0 truncate font-mono text-code">
                      <span className={isCurrent ? "text-highlight-foreground" : "text-muted-foreground"}>{dir}</span>
                      {name}
                      <span className="sr-only">{t.fileState(t.change[file.change ?? "modified"], done, hunks.length, fmt)}</span>
                    </span>
                    <span aria-hidden="true" className="font-mono text-caption tabular-nums">
                      {isCurrent ? (
                        <span>
                          +{fmt(added)} −{fmt(removed)}
                        </span>
                      ) : (
                        <>
                          <span className="text-success">+{fmt(added)}</span> <span className="text-destructive">−{fmt(removed)}</span>
                        </>
                      )}
                    </span>
                    <span aria-hidden="true" className="col-start-2 col-end-4 mt-1 flex gap-0.5">
                      {hunks.map((h) => (
                        <span
                          key={h.key}
                          className={cn(
                            "h-1 flex-1 rounded-full",
                            isCurrent
                              ? decisions[h.key]
                                ? "bg-highlight-foreground"
                                : "bg-highlight-foreground/25"
                              : decisions[h.key] === "accepted"
                                ? "bg-success"
                                : decisions[h.key] === "rejected"
                                  ? "bg-foreground/50"
                                  : "bg-foreground/15",
                          )}
                        />
                      ))}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {current ? (
          <div data-slot="change-review-hunks" className="grid min-w-0 gap-3">
            <p className="flex min-w-0 items-center gap-2 font-mono text-code">
              {current.file.previousPath ? (
                <>
                  <span className="text-muted-foreground">{current.file.previousPath}</span>
                  <span aria-label={t.renamedTo}>→</span>
                </>
              ) : null}
              <span className="min-w-0 truncate">{current.file.path}</span>
            </p>
            {current.hunks.map((hunk, i) => {
              const decision = decisions[hunk.key];
              const hunkLabel = t.hunk(i + 1, current.hunks.length, hunk.header, fmt);
              return (
                <div
                  key={hunk.key}
                  role="group"
                  aria-label={hunkLabel}
                  data-slot="change-review-hunk"
                  data-decision={decision ?? "undecided"}
                  onKeyDown={(event) => {
                    if (event.metaKey || event.ctrlKey || event.altKey) return;
                    if (event.key === "a" || event.key === "r") {
                      event.preventDefault();
                      const d: HunkDecision = event.key === "a" ? "accepted" : "rejected";
                      decide([hunk.key], decision === d ? undefined : d);
                      announce(t.decided(hunkLabel, decision === d ? "undecided" : d));
                    }
                  }}
                  className={cn(
                    "grid gap-2 rounded-xl border-2 p-2 transition-[opacity,border-color] motion-layout",
                    decision === "accepted" ? "border-success" : decision === "rejected" ? "border-dashed border-border" : "border-transparent",
                  )}
                >
                  <div className="flex flex-wrap items-center gap-2 pl-1">
                    <span className="min-w-0 truncate font-mono text-caption tabular-nums text-muted-foreground">{hunk.header || t.hunkShort(i + 1, fmt)}</span>
                    <span className="ml-auto flex gap-1" role="group" aria-label={t.decisionFor(i + 1, fmt)}>
                      {(["accepted", "rejected"] as const).map((d) => (
                        <button
                          key={d}
                          type="button"
                          aria-pressed={decision === d}
                          aria-keyshortcuts={d === "accepted" ? "a" : "r"}
                          onClick={() => decide([hunk.key], decision === d ? undefined : d)}
                          className={cn(
                            "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-label pressable focus-ring",
                            "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
                            decision === d
                              ? d === "accepted"
                                ? "border-transparent bg-success text-success-foreground"
                                : "border-transparent bg-foreground text-background"
                              : "border-input text-muted-foreground hover:border-foreground hover:bg-accent hover:text-foreground",
                          )}
                        >
                          {d === "accepted" ? <CheckIcon aria-hidden="true" /> : <CloseIcon aria-hidden="true" />}
                          {d === "accepted" ? t.accept : t.reject}
                        </button>
                      ))}
                    </span>
                  </div>
                  <DiffView lines={hunk.lines} scrollLabel={`${current.file.path}, ${hunkLabel.charAt(0).toLowerCase()}${hunkLabel.slice(1)}`} className={cn(decision === "rejected" && "opacity-50")} />
                </div>
              );
            })}
          </div>
        ) : null}
      </div>

      <footer data-slot="change-review-footer" className="flex flex-wrap items-center gap-3 pt-1">
        <Button data-slot="change-review-apply" disabled={accepted.length === 0} onClick={() => onApply?.(decisions)}>
          {accepted.length === allHunks.length ? t.applyAll(allHunks.length, fmt) : t.applySome(accepted.length, allHunks.length, fmt)}
        </Button>
        <p className="text-caption text-pretty text-muted-foreground">
          {undecided > 0 ? t.undecidedLeftOut(undecided, fmt) : ""}
          {t.keysHint(
            <kbd className="rounded-sm border border-input bg-card px-1 font-mono text-[0.6875rem] text-foreground shadow-xs">A</kbd>,
            <kbd className="rounded-sm border border-input bg-card px-1 font-mono text-[0.6875rem] text-foreground shadow-xs">R</kbd>,
          )}
        </p>
      </footer>
    </section>
  );
}
