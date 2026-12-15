"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { announce } from "../lib/announce.ts";
import { CheckIcon, CopyIcon } from "../lib/icons.tsx";

export interface KeyValueEntry {
  /** Stable id; defaults to the key when it is a string. */
  id?: string;
  key: React.ReactNode;
  value: React.ReactNode;
  /** Text copied by the copy button. Setting it shows the button. */
  copyValue?: string;
  /** Monospace value (ids, hashes, paths). */
  mono?: boolean;
  /** Small hint under the key. */
  hint?: React.ReactNode;
}

export interface KeyValueTableProps extends React.ComponentProps<"div"> {
  entries: readonly KeyValueEntry[];
  /** Accessible name. */
  caption: React.ReactNode;
  showCaption?: boolean;
  /** Width of the key column when side by side. Default "12rem". */
  keyWidth?: string;
  /** Stack key above value below this container width. Default 28rem via container query. */
  stack?: "auto" | "always" | "never";
  density?: "compact" | "default";
  striped?: boolean;
  /** Every string, for translation: copy buttons and their announcements. Defaults in defaultKeyValueTableLabels. */
  labels?: Partial<KeyValueTableLabels>;
}

export interface KeyValueTableLabels {
  /** `key` is the entry's key when it is text, else labels.value. */
  copy: (key: string) => string;
  value: string;
  copied: string;
  copyFailed: string;
}

export const defaultKeyValueTableLabels: KeyValueTableLabels = {
  copy: (key) => `Copy ${key}`,
  value: "value",
  copied: "Copied",
  copyFailed: "Could not copy",
};

function CopyButton({ text, label, labels }: { text: string; label: string; labels: KeyValueTableLabels }) {
  const [copied, setCopied] = React.useState(false);
  React.useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <button
      type="button"
      data-slot="key-value-table-copy"
      data-state={copied ? "copied" : "idle"}
      aria-label={labels.copy(label)}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          announce(labels.copied);
        } catch {
          announce(labels.copyFailed, "assertive");
        }
      }}
      className="-my-1 inline-flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground opacity-0 transition-[opacity,background-color,color] motion-hover group-hover/kv:opacity-100 hover:bg-highlight hover:text-highlight-foreground pressable focus-ring focus-visible:opacity-100 data-[state=copied]:bg-highlight data-[state=copied]:text-highlight-foreground data-[state=copied]:opacity-100 pointer-coarse:size-11 pointer-coarse:opacity-100"
    >
      {copied ? <CheckIcon aria-hidden="true" className="size-3.5 animate-snap-in" /> : <CopyIcon aria-hidden="true" className="size-3.5" />}
    </button>
  );
}

/**
 * Two-column facts table: run metadata, order details, environment variables.
 * Keys are row headers; values can be copied; on narrow containers each pair
 * stacks key over value.
 */
export function KeyValueTable({
  entries,
  caption,
  showCaption = false,
  keyWidth = "12rem",
  stack = "auto",
  density = "default",
  striped = false,
  labels,
  className,
  ...props
}: KeyValueTableProps) {
  const l: KeyValueTableLabels = { ...defaultKeyValueTableLabels, ...labels };
  return (
    <div data-slot="key-value-table" data-stack={stack} className={cn("@container/kv min-w-0", className)} {...props}>
      <table
        data-density={density}
        className={cn(
          "group/kvt w-full border-collapse text-body-sm",
          stack === "always" && "[&_tr]:flex [&_tr]:flex-col",
          stack === "auto" && "@max-[28rem]/kv:[&_tr]:flex @max-[28rem]/kv:[&_tr]:flex-col",
        )}
      >
        <caption className={cn(showCaption ? "caption-top pb-2 text-left font-display text-heading-4 text-balance" : "sr-only")}>{caption}</caption>
        <tbody>
          {entries.map((entry, i) => {
            const id = entry.id ?? (typeof entry.key === "string" ? entry.key : String(i));
            const label = typeof entry.key === "string" ? entry.key : l.value;
            return (
              <tr
                key={id}
                data-slot="key-value-table-row"
                className={cn("group/kv border-b border-border last:border-b-0", striped && "even:bg-foreground/[0.04]")}
              >
                <th
                  scope="row"
                  style={stack === "always" ? undefined : { width: keyWidth }}
                  className={cn(
                    "py-2.5 pe-4 text-start align-top font-normal text-muted-foreground group-data-[density=compact]/kvt:py-1.5 [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
                    stack !== "never" && "@max-[28rem]/kv:w-auto! @max-[28rem]/kv:pb-0",
                    stack === "always" && "pb-0",
                  )}
                >
                  <span className="flex items-center gap-1.5">{entry.key}</span>
                  {entry.hint ? <span className="block text-caption text-muted-foreground">{entry.hint}</span> : null}
                </th>
                <td
                  className={cn(
                    "min-w-0 py-2.5 align-top text-foreground group-data-[density=compact]/kvt:py-1.5",
                    stack !== "never" && "@max-[28rem]/kv:pt-1",
                    stack === "always" && "pt-1",
                  )}
                >
                  <div className="flex min-w-0 items-start gap-2">
                    <div className={cn("min-w-0 flex-1 [overflow-wrap:anywhere]", entry.mono && "font-mono text-code")}>{entry.value}</div>
                    {entry.copyValue !== undefined ? <CopyButton text={entry.copyValue} label={label} labels={l} /> : null}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
