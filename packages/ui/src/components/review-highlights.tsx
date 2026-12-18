"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { toCount } from "../lib/review-figures.ts";
import { MinusIcon, PlusIcon } from "../lib/icons.tsx";
import { useLocale } from "./locale-provider.tsx";
import { reviewChipClass } from "./review-list.tsx";

export interface ReviewTopic {
  label: string;
  /** How many reviews mention it. */
  count: number;
  /** Whether people mostly praise or criticise it. Shown with a + or − mark, never colour alone. */
  sentiment?: "positive" | "negative" | "mixed";
  icon?: React.ReactNode;
}

export interface ReviewHighlightsProps extends Omit<React.ComponentProps<"section">, "onSelect" | "title"> {
  topics: readonly ReviewTopic[];
  /** A short paragraph: "Guests say the flat is spotless and quiet…". */
  summary?: React.ReactNode;
  /** Who wrote the summary. "ai" adds a disclosure in the agent's green. Default "editorial". */
  summaryBy?: "ai" | "editorial";
  /** How many reviews the summary and counts come from. */
  basedOn?: number;
  /** Heading. Default "What people mention". */
  title?: React.ReactNode;
  headingLevel?: 2 | 3 | 4;
  /** Who mentions: "guests", "customers". Default "reviews" (counts read "Mentioned in 42 reviews"). */
  noun?: string;
  /** Turn chips into filter toggles. */
  selected?: readonly string[];
  onSelectedChange?: (selected: string[]) => void;
  /** Chips shown before "Show all". Default 8. */
  max?: number;
  /** Every string, for translation; counts arrive formatted in the locale. Defaults in defaultReviewHighlightsLabels. */
  labels?: Partial<ReviewHighlightsLabels>;
}

export interface ReviewHighlightsLabels {
  title: string;
  aiSummary: string;
  summary: string;
  /** After the summary credit: " from 42 reviews". */
  basedOn: (count: string, n: number) => string;
  aiDisclaimer: string;
  topics: string;
  /** Spoken after a chip: "mentioned in 42 reviews", or with `noun` "mentioned by 42 guests". */
  mentioned: (count: string, n: number, noun?: string) => string;
  /** Spoken after a chip with a sentiment: ", mostly positive". */
  sentiment: (sentiment: "positive" | "negative" | "mixed") => string;
  showFewer: string;
  showAll: (count: string) => string;
}

export const defaultReviewHighlightsLabels: ReviewHighlightsLabels = {
  title: "What people mention",
  aiSummary: "Summarised by AI",
  summary: "Summary",
  basedOn: (count, n) => ` from ${count} ${n === 1 ? "review" : "reviews"}`,
  aiDisclaimer: ". It can miss things; read the reviews for detail.",
  topics: "Topics",
  mentioned: (count, n, noun) => (noun ? `mentioned by ${count} ${noun}` : `mentioned in ${count} ${n === 1 ? "review" : "reviews"}`),
  sentiment: (sentiment) => `, mostly ${sentiment}`,
  showFewer: "Show fewer",
  showAll: (count) => `Show all ${count}`,
};

/**
 * What reviews talk about, at a glance: a short summary and topic chips with
 * how many reviews mention each. Chips can filter the list.
 */
export function ReviewHighlights({
  topics,
  summary,
  summaryBy = "editorial",
  basedOn,
  title: titleProp,
  headingLevel = 3,
  noun,
  selected,
  onSelectedChange,
  max = 8,
  labels: labelsProp,
  className,
  ...props
}: ReviewHighlightsProps) {
  const { locale } = useLocale();
  const l = { ...defaultReviewHighlightsLabels, ...labelsProp };
  const title = titleProp ?? l.title;
  const Heading = `h${headingLevel}` as "h3";
  const [all, setAll] = React.useState(false);
  const shown = all ? topics : topics.slice(0, max);
  const headingId = React.useId();
  const toggle = (label: string) => {
    const list = selected ?? [];
    onSelectedChange?.(list.includes(label) ? list.filter((l) => l !== label) : [...list, label]);
  };
  const mentionText = (n: number) => l.mentioned(formatNumber(n, locale), n, noun);
  // Counts from data that aren't numbers (NaN, Infinity) are left out, negatives count 0: no "Summary from NaN reviews".
  const basedOnCount = toCount(basedOn);

  return (
    <section data-slot="review-highlights" aria-labelledby={headingId} className={cn("grid gap-4", className)} {...props}>
      <Heading id={headingId} className="font-display text-heading-4 text-balance">
        {title}
      </Heading>
      {summary ? (
        <div
          data-slot="review-highlights-summary"
          data-by={summaryBy}
          className={cn("grid gap-2 rounded-xl p-4 text-body-sm text-pretty", summaryBy === "ai" ? "border border-ai-border bg-ai-muted" : "bg-raised")}
        >
          <div className="max-w-prose">{summary}</div>
          {summaryBy === "ai" || basedOnCount !== undefined ? (
            <p className={cn("text-caption", summaryBy === "ai" ? "text-ai" : "text-muted-foreground")}>
              {summaryBy === "ai" ? l.aiSummary : l.summary}
              {basedOnCount !== undefined ? l.basedOn(formatNumber(basedOnCount, locale), basedOnCount) : null}
              {summaryBy === "ai" ? l.aiDisclaimer : null}
            </p>
          ) : null}
        </div>
      ) : null}
      <ul aria-label={l.topics} className="flex flex-wrap gap-2">
        {shown.map((t) => {
          const count = toCount(t.count);
          const mark =
            t.sentiment === "positive" ? (
              <PlusIcon aria-hidden="true" className="size-3.5" />
            ) : t.sentiment === "negative" ? (
              <MinusIcon aria-hidden="true" className="size-3.5" />
            ) : null;
          const inner = (
            <>
              {t.icon ? <span aria-hidden="true" className="inline-flex">{t.icon}</span> : mark}
              <span>{t.label}</span>
              {count !== undefined ? <span aria-hidden="true" className="font-mono text-caption tabular-nums opacity-70">{formatNumber(count, locale)}</span> : null}
              <span className="sr-only">
                {count !== undefined ? `, ${mentionText(count)}` : ""}
                {t.sentiment ? l.sentiment(t.sentiment) : ""}
              </span>
            </>
          );
          return (
            <li key={t.label} data-sentiment={t.sentiment}>
              {onSelectedChange ? (
                <button type="button" aria-pressed={selected?.includes(t.label) ?? false} onClick={() => toggle(t.label)} className={reviewChipClass}>
                  {inner}
                </button>
              ) : (
                <span className={cn(reviewChipClass, "pointer-events-none border-border")}>{inner}</span>
              )}
            </li>
          );
        })}
        {topics.length > max ? (
          <li>
            <button
              type="button"
              aria-expanded={all}
              onClick={() => setAll((v) => !v)}
              className="pressable focus-ring inline-flex h-8 items-center rounded-full px-3 text-label text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:decoration-[3px]"
            >
              {all ? l.showFewer : l.showAll(formatNumber(topics.length, locale))}
            </button>
          </li>
        ) : null}
      </ul>
    </section>
  );
}
