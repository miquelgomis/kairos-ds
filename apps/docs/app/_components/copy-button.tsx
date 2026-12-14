"use client";

import { cn, toast } from "@kairos-ds/ui";
import { useState, type ReactNode } from "react";

/**
 * Copies text, confirms in place and politely announces it. A pink pill: taking
 * something is a human action. `tone="ink"` for use on a pink surface.
 */
export function CopyButton({
  value,
  fetchFrom,
  label,
  children = "Copy",
  tone = "highlight",
  className,
}: {
  value?: string;
  /** URL to fetch the text from at click time (e.g. a Markdown route). */
  fetchFrom?: string;
  /** Accessible name, when the visible text is not enough on its own. Start it with the visible text. */
  label?: string;
  children?: ReactNode;
  tone?: "highlight" | "ink" | "outline";
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      onClick={async () => {
        try {
          const text: string = value ?? (fetchFrom ? await fetch(fetchFrom).then((r) => r.text()) : "");
          await navigator.clipboard.writeText(text);
          setCopied(true);
          toast("Copied to the clipboard", { tone: "success" });
          setTimeout(() => setCopied(false), 1600);
        } catch {
          toast("Could not copy", { tone: "danger", description: "Your browser blocked clipboard access." });
        }
      }}
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-body-sm font-semibold pressable focus-ring",
        tone === "highlight" && "bg-highlight text-highlight-foreground hover:bg-highlight/85",
        tone === "ink" && "bg-ink text-ink-foreground hover:bg-ink/85",
        tone === "outline" && "border border-input text-foreground hover:border-foreground",
        className,
      )}
    >
      <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
        {copied ? (
          <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <>
            <rect x="5" y="5" width="8.5" height="8.5" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="M3 10.5V3.5A1 1 0 0 1 4 2.5h6.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </>
        )}
      </svg>
      <span aria-live="polite">{copied ? "Copied" : children}</span>
    </button>
  );
}
