"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";
import { ProsCons } from "./pros-cons.tsx";
import { Rating } from "./rating.tsx";
import { ReviewCategoryBreakdown, type ReviewCategory } from "./review-category-breakdown.tsx";

export interface VerdictBoxLabels {
  title: string;
  /** Under the figure: "out of 10". `scale` comes formatted in the locale. */
  outOf: (scale: string) => string;
  /** Spoken score; `figure` and `scale` come formatted, `scoreLabel` may be undefined. */
  score: (figure: string, scale: string, scoreLabel: string | undefined) => string;
  bestFor: string;
  scoresByCriterion: string;
  pros: string;
  cons: string;
  /** Read aloud when the score is not a number (NaN, missing): "No score yet." */
  noScore: string;
}

export const defaultVerdictBoxLabels: VerdictBoxLabels = {
  title: "Our verdict",
  outOf: (scale) => `out of ${scale}`,
  score: (figure, scale, word) => `Score: ${figure} out of ${scale}${word ? `, ${word}` : ""}.`,
  bestFor: "Best for",
  scoresByCriterion: "Scores by criterion",
  pros: "What we like",
  cons: "What we don't",
  noScore: "No score yet.",
};

export interface VerdictBoxProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** The overall score. */
  score: number;
  /** 10 (default), 5 (stars) or 100. */
  scale?: 5 | 10 | 100;
  /** What was reviewed: "Tidewater 40 dive watch". */
  product?: React.ReactNode;
  /** The one-sentence verdict. */
  verdict: React.ReactNode;
  /** Heading. Default "Our verdict". */
  title?: React.ReactNode;
  headingLevel?: 2 | 3 | 4;
  /** An award: "Editor's choice", "Best value". Drawn as a sticker. */
  award?: string;
  /** "Best for" list: "Divers on a budget", "Small wrists". */
  bestFor?: readonly string[];
  /** Price line, e.g. <Price />. */
  price?: React.ReactNode;
  /** Buy buttons or merchant links. One primary at most. */
  actions?: React.ReactNode;
  /** Sub-scores per criterion. */
  scores?: readonly ReviewCategory[];
  pros?: readonly React.ReactNode[];
  cons?: readonly React.ReactNode[];
  /** Affiliate or testing disclosure. */
  disclosure?: React.ReactNode;
  /** A word for the score: "Excellent". */
  scoreLabel?: string;
  /** Every string, for translation. Defaults in defaultVerdictBoxLabels. */
  labels?: Partial<VerdictBoxLabels>;
}

/**
 * The verdict at the top of an editorial review: score, one sentence, an
 * award, who it is best for, sub-scores, pros and cons, price and where to buy.
 */
export function VerdictBox({
  score: scoreProp,
  scale = 10,
  product,
  verdict,
  title: titleProp,
  headingLevel = 2,
  award,
  bestFor,
  price,
  actions,
  scores,
  pros,
  cons,
  disclosure,
  scoreLabel,
  labels: labelsProp,
  className,
  children,
  ...props
}: VerdictBoxProps) {
  const t = { ...defaultVerdictBoxLabels, ...labelsProp };
  const title = titleProp ?? t.title;
  const { locale } = useLocale();
  const scaleText = formatNumber(scale, locale);
  const Heading = `h${headingLevel}` as "h2";
  const headingId = React.useId();
  // A score outside the scale is capped to it; one that is not a number shows "—" and is never stated.
  const scored = Number.isFinite(scoreProp);
  const score = scored ? Math.min(scale, Math.max(0, scoreProp)) : 0;
  const figure = !scored ? "—" : formatNumber(score, locale, { minimumFractionDigits: scale === 100 ? 0 : 1, maximumFractionDigits: 1 });
  const sub = headingLevel === 4 ? 4 : ((headingLevel + 1) as 3 | 4);

  return (
    <section
      data-slot="verdict-box"
      aria-labelledby={headingId}
      className={cn("grid gap-6 rounded-2xl border-2 border-foreground bg-card p-5 text-card-foreground sm:p-6", className)}
      {...props}
    >
      <div className="grid gap-5 sm:grid-cols-[auto_1fr] sm:items-start sm:gap-6">
        <div data-slot="verdict-box-score" className="flex items-center gap-4 sm:grid sm:justify-items-center sm:gap-2">
          {scale === 5 ? (
            <div className="grid gap-1">
              <span className="font-display text-figure tabular-nums">{figure}</span>
              {scored ? <Rating readOnly value={score} step={0.5} size="md" /> : null}
            </div>
          ) : (
            <div className="grid size-24 shrink-0 place-content-center rounded-2xl bg-foreground text-center text-background">
              <span className="font-display text-figure tabular-nums">{figure}</span>
              <span className="text-caption opacity-80">{t.outOf(scaleText)}</span>
            </div>
          )}
          <span className="sr-only">{scored ? t.score(figure, scaleText, scoreLabel) : t.noScore}</span>
          {scoreLabel ? <span aria-hidden="true" className="text-label text-foreground">{scoreLabel}</span> : null}
        </div>
        <div className="grid min-w-0 gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Heading id={headingId} className="text-label text-muted-foreground">
              {title}
              {product ? <span className="sr-only">: </span> : null}
            </Heading>
            {award ? (
              <span data-slot="verdict-box-award" className="inline-flex h-7 items-center gap-1.5 rounded-full bg-foreground ps-1.5 pe-3 text-caption font-semibold text-background">
                {/* the kits family half circle, as a sticker */}
                <span aria-hidden="true" className="h-2.5 w-5 rounded-t-full bg-sun" />
                {award}
              </span>
            ) : null}
          </div>
          {product ? <p className="font-display text-heading-3 text-balance">{product}</p> : null}
          <div className="max-w-prose text-body-lg text-pretty">{verdict}</div>
          {bestFor?.length ? (
            <div className="flex flex-wrap items-center gap-2 text-body-sm">
              <span className="text-muted-foreground">{t.bestFor}</span>
              <ul className="flex flex-wrap gap-1.5">
                {bestFor.map((b) => (
                  <li key={b} className="inline-flex h-7 items-center rounded-full border border-border px-2.5 text-caption font-semibold">
                    {b}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
      {scores?.length ? <ReviewCategoryBreakdown categories={scores} scale={scale} label={t.scoresByCriterion} /> : null}
      {pros?.length || cons?.length ? <ProsCons pros={pros ?? []} cons={cons ?? []} headingLevel={sub} prosTitle={t.pros} consTitle={t.cons} /> : null}
      {children}
      {price || actions ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          {price ? <div className="font-display text-heading-3 tabular-nums">{price}</div> : <span />}
          {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
        </div>
      ) : null}
      {disclosure ? <p className="text-caption text-muted-foreground text-pretty">{disclosure}</p> : null}
    </section>
  );
}
