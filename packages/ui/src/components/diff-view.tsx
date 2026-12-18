"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { scrollRegionFocus, useScrollRegion } from "./scroll-area.tsx";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";
import type { DiffLine } from "../lib/diff.ts";

/* Pure helpers live in lib/diff.ts (server-safe). */
export { parseUnifiedDiff, type DiffLine } from "../lib/diff.ts";

export interface DiffViewLabels {
  /** Default name of the scrolling code region; `file` is undefined without one. */
  scrollLabel: (file: string | undefined) => string;
  /** Spoken summary in the caption. `fmt` formats a number in the locale. */
  summary: (added: number, removed: number, fmt: (n: number) => string) => string;
  added: string;
  removed: string;
}

export const defaultDiffViewLabels: DiffViewLabels = {
  scrollLabel: (file) => (file ? `Diff of ${file}` : "Diff"),
  summary: (a, r, f) => `${f(a)} ${a === 1 ? "line" : "lines"} added, ${f(r)} removed`,
  added: "Added: ",
  removed: "Removed: ",
};

export interface DiffViewProps extends Omit<React.ComponentProps<"figure">, "children"> {
  /** File path shown in the caption. */
  file?: string;
  lines: DiffLine[];
  /** Name of the code region while long lines make it scroll. Default "Diff of <file>", or "Diff". Make it unique when a page shows several diffs. */
  scrollLabel?: string;
  /** Every string, for translation. Defaults in defaultDiffViewLabels. */
  labels?: Partial<DiffViewLabels>;
}

/**
 * A unified diff. Additions and removals are marked by <ins>/<del>, a sign
 * column and colour, so the change survives without colour.
 */
export function DiffView({ file, lines, scrollLabel, labels: labelsProp, className, ...props }: DiffViewProps) {
  const t = { ...defaultDiffViewLabels, ...labelsProp };
  const { locale } = useLocale();
  const fmt = (n: number) => formatNumber(n, locale);
  const added = lines.filter((l) => l.type === "add").length;
  const removed = lines.filter((l) => l.type === "remove").length;
  const scroller = React.useRef<HTMLPreElement>(null);
  // Long lines scroll sideways: while they do, the <pre> is a focusable, named region.
  const region = useScrollRegion(scroller, { axis: "x", label: scrollLabel ?? t.scrollLabel(file) });
  return (
    <figure data-slot="diff-view" className={cn("overflow-hidden rounded-xl border border-border bg-card", className)} {...props}>
      {file ? (
        <figcaption className="flex items-center gap-3 border-b border-border px-4 py-2.5 text-caption text-muted-foreground">
          <span className="min-w-0 truncate font-mono text-foreground">{file}</span>
          <span className="ms-auto shrink-0 font-mono tabular-nums">
            <span className="text-success">+{fmt(added)}</span> <span className="text-destructive">−{fmt(removed)}</span>
            {/* a five-cell change bar, like a ledger: how the edit splits between additions and removals */}
            <span aria-hidden="true" className="ms-2 inline-flex gap-px align-[-1px]">
              {Array.from({ length: 5 }, (_, i) => {
                const total = added + removed;
                const plus = total ? Math.round((added / total) * 5) : 0;
                return <span key={i} className={cn("inline-block size-2 rounded-full", !total ? "bg-muted" : i < plus ? "bg-success" : "bg-destructive")} />;
              })}
            </span>
            <span className="sr-only">{t.summary(added, removed, fmt)}</span>
          </span>
        </figcaption>
      ) : null}
      <pre ref={scroller} data-slot="diff-view-code" {...region} className={cn("overflow-x-auto py-1 font-mono text-code", scrollRegionFocus)}>
        {lines.map((line, i) => {
          const Tag = line.type === "add" ? "ins" : line.type === "remove" ? "del" : "span";
          return (
            <Tag
              key={i}
              data-type={line.type}
              style={{ animationDelay: `calc(var(--kairos-stagger) * ${Math.min(i, 24)} / 2)` }}
              className={cn(
                "grid grid-cols-[2.5rem_2.5rem_1.25rem_1fr] no-underline animate-stream shadow-[inset_2px_0_0_transparent]",
                // the accent bar sits on the start edge: the left in LTR, the right in RTL
                line.type === "add" && "shadow-[inset_2px_0_0_var(--success)] rtl:shadow-[inset_-2px_0_0_var(--success)]",
                line.type === "remove" && "shadow-[inset_2px_0_0_var(--destructive)] rtl:shadow-[inset_-2px_0_0_var(--destructive)]",
                line.type === "add" && "bg-success/10",
                line.type === "remove" && "bg-destructive/10",
              )}
            >
              <span aria-hidden="true" className="pe-2 text-end text-muted-foreground select-none tabular-nums">{line.oldNumber ?? ""}</span>
              <span aria-hidden="true" className="pe-2 text-end text-muted-foreground select-none tabular-nums">{line.newNumber ?? ""}</span>
              <span
                aria-hidden="true"
                className={cn(
                  "select-none text-center",
                  line.type === "add" && "text-success",
                  line.type === "remove" && "text-destructive",
                )}
              >
                {line.type === "add" ? "+" : line.type === "remove" ? "−" : " "}
              </span>
              <span className="pe-4 whitespace-pre">
                {line.type !== "context" ? <span className="sr-only">{line.type === "add" ? t.added : t.removed}</span> : null}
                {line.content || " "}
              </span>
            </Tag>
          );
        })}
      </pre>
    </figure>
  );
}
