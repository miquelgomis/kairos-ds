"use client";

import { cn, toast } from "@kairos-ds/ui";
import { useState } from "react";

/** Copies text, confirms in place and politely announces it. */
export function CopyButton({
  value,
  fetchFrom,
  label = "Copy",
  children,
  className,
}: {
  value?: string;
  /** URL to fetch the text from at click time (e.g. a Markdown route). */
  fetchFrom?: string;
  label?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={children ? undefined : label}
      onClick={async () => {
        try {
          const text: string = value ?? (fetchFrom ? await fetch(fetchFrom).then((r) => r.text()) : "");
          await navigator.clipboard.writeText(text);
          setCopied(true);
          toast("Copied to the clipboard");
          setTimeout(() => setCopied(false), 1600);
        } catch {
          toast("Could not copy", { tone: "danger", description: "Your browser blocked clipboard access." });
        }
      }}
      className={cn(
        "rounded-sm border border-border bg-background px-2 py-1 font-mono text-overline uppercase text-muted-foreground",
        "transition-colors motion-hover hover:border-input hover:text-foreground",
        className,
      )}
    >
      {copied ? "Copied" : children ?? "Copy"}
    </button>
  );
}
