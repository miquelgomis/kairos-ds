import * as React from "react";
import { cn } from "../lib/cn.ts";

const toneClass = {
  /** The human's mark: pink as a fill, the same in both themes. */
  default: "bg-highlight text-highlight-foreground",
  /** Something the agent pointed at: a cited passage, a changed value. Quiet green, never pink. */
  ai: "border-b border-ai-border bg-ai-muted text-foreground",
  /** Neutral emphasis, e.g. search matches in a dense list. */
  muted: "bg-foreground/15 text-foreground",
} as const;

export interface HighlightProps extends React.ComponentProps<"mark"> {
  tone?: keyof typeof toneClass;
}

/** Marked text (<mark>): a search match, a passage someone pointed at. */
export function Highlight({ tone = "default", className, ...props }: HighlightProps) {
  return (
    <mark
      data-slot="highlight"
      data-tone={tone}
      className={cn("rounded-xs px-[0.1em] [box-decoration-break:clone]", toneClass[tone], className)}
      {...props}
    />
  );
}

export interface HighlightTextProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** The full text. */
  text: string;
  /** What to mark: one query or several terms. Empty strings are ignored. */
  query: string | readonly string[];
  caseSensitive?: boolean;
  tone?: HighlightProps["tone"];
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Marks every occurrence of the query in a string: search results, filtered lists, command palettes. */
export function HighlightText({ text, query, caseSensitive = false, tone = "default", className, ...props }: HighlightTextProps) {
  const terms = (Array.isArray(query) ? query : [query]).map((q) => q.trim()).filter(Boolean);
  if (terms.length === 0) return <span data-slot="highlight-text" className={className} {...props}>{text}</span>;
  const pattern = new RegExp(`(${terms.sort((a, b) => b.length - a.length).map(escape).join("|")})`, caseSensitive ? "g" : "gi");
  const parts = text.split(pattern);
  return (
    <span data-slot="highlight-text" className={className} {...props}>
      {parts.map((part, i) => (i % 2 === 1 ? <Highlight key={i} tone={tone}>{part}</Highlight> : part))}
    </span>
  );
}
