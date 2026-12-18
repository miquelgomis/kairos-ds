"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { sanitizeUrl } from "../lib/url.ts";
import { ArrowDownIcon, ArrowUpIcon } from "../lib/icons.tsx";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.tsx";
import { initialsOf } from "../lib/initials.ts";
import { useLocale } from "./locale-provider.tsx";

export interface LeaderboardEntry {
  /** Stable id; also how currentId finds the person viewing. */
  id: string;
  name: string;
  /** Second line: a team, a city, a store, "12 orders". */
  subtitle?: React.ReactNode;
  /** An image URL, or any node (an icon, a logo). Falls back to initials. */
  avatar?: string | React.ReactNode;
  score: number;
  /** Rank in the previous period: the change arrow. null means new this period; undefined shows nothing. */
  previousRank?: number | null;
  /** Makes the name a link. */
  href?: string;
}

export interface RankedEntry extends LeaderboardEntry {
  rank: number;
  /** Shares its rank with another entry. */
  tied: boolean;
}

/**
 * Sort by score (highest first) and number the places. "standard" ranking
 * leaves gaps after ties (1, 2, 2, 4), as sports tables do; "dense" does
 * not (1, 2, 2, 3). Equal scores keep their input order. An entry whose
 * score isn't a finite number (NaN, Infinity, missing) has no place and is
 * left out; Leaderboard lists it after the ranked rows, without a rank.
 */
export function rankEntries(entries: readonly LeaderboardEntry[], ranking: "standard" | "dense" = "standard", order: "descending" | "ascending" = "descending"): RankedEntry[] {
  const sorted = entries
    .filter((entry) => hasScore(entry))
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => (order === "descending" ? b.entry.score - a.entry.score : a.entry.score - b.entry.score) || a.index - b.index)
    .map((x) => x.entry);
  const out: RankedEntry[] = [];
  let dense = 0;
  sorted.forEach((entry, i) => {
    const prev = out[i - 1];
    const same = prev !== undefined && prev.score === entry.score;
    if (!same) dense++;
    const rank = same ? prev.rank : ranking === "dense" ? dense : i + 1;
    if (same) prev.tied = true;
    out.push({ ...entry, rank, tied: same });
  });
  return out;
}

function hasScore(entry: LeaderboardEntry): boolean {
  return typeof entry.score === "number" && Number.isFinite(entry.score);
}

/** A row as Leaderboard draws it: ranked, or (score not a finite number) listed last without a rank. */
type LeaderboardRowEntry = RankedEntry | (LeaderboardEntry & { rank: null; tied: false });

export interface LeaderboardProps extends Omit<React.ComponentProps<"section">, "title"> {
  entries: readonly LeaderboardEntry[];
  /** The person viewing: their row is marked, and pinned under the list when outside the top. */
  currentId?: string;
  /** Rows shown before the pinned row. Default 10. */
  limit?: number;
  title?: React.ReactNode;
  /** Period switcher (a SegmentedControl or Tabs): This week, This month, All time. */
  period?: React.ReactNode;
  /** Time left in the period, e.g. <Countdown variant="inline" to={…} />. */
  countdown?: React.ReactNode;
  /** Unit of the score, for the column caption and screen readers. Default "points". */
  scoreLabel?: string;
  /** Print the score yourself (currency, time). Default: the locale's number format. */
  formatScore?: (score: number, locale: string) => string;
  /** "standard" (1, 2, 2, 4) or "dense" (1, 2, 2, 3). Default "standard". */
  ranking?: "standard" | "dense";
  /** "ascending" when lower is better (a race time). Default "descending". */
  order?: "descending" | "ascending";
  /** Mark the top three places with the sun disc. Default true. */
  medals?: boolean;
  /** Show the move since the previous period. Default true. */
  showChange?: boolean;
  /** Label of the person viewing. Default "You". */
  youLabel?: string;
  /** Rows are loading: skeleton rows hold the layout. */
  loading?: boolean;
  /** Shown when there are no entries. Default "No scores yet for this period." */
  empty?: React.ReactNode;
  /** Render a name link with your router's component. */
  renderLink?: (entry: LeaderboardEntry, children: React.ReactNode) => React.ReactNode;
  locale?: string;
  /** Every string, for translation; numbers arrive formatted in the locale. Defaults in defaultLeaderboardLabels. */
  labels?: Partial<LeaderboardLabels>;
}

export interface LeaderboardLabels {
  title: string;
  /** Unit of the score, when `scoreLabel` is not given. */
  score: string;
  you: string;
  empty: string;
  /** Caption over the ranks. */
  rank: string;
  /** Spoken rank of a row. */
  rankOf: (rank: string, tied: boolean) => string;
  new: string;
  up: (n: string) => string;
  down: (n: string) => string;
  noChange: string;
  /** Spoken in place of a rank when the score isn't a number. */
  unranked: string;
  /** Spoken in place of a score that isn't a number (NaN, Infinity, missing); "—" is shown. */
  noScore: string;
}

export const defaultLeaderboardLabels: LeaderboardLabels = {
  title: "Leaderboard",
  score: "points",
  you: "You",
  empty: "No scores yet for this period.",
  rank: "Rank",
  rankOf: (rank, tied) => (tied ? `Rank ${rank}, tied` : `Rank ${rank}`),
  new: "New",
  up: (n) => `Up ${n}`,
  down: (n) => `Down ${n}`,
  noChange: "No change",
  unranked: "Not ranked",
  noScore: "No data",
};

/**
 * A ranked table for a period: top sellers, most active members, best
 * stores. Ties share a place, the top three get the sun disc, each row shows
 * its move since last period, and the person viewing sees their own row,
 * pinned under the list when they are outside the top ("You · 48").
 */
export function Leaderboard({
  entries,
  currentId,
  limit = 10,
  title: titleProp,
  period,
  countdown,
  scoreLabel: scoreLabelProp,
  formatScore,
  ranking = "standard",
  order = "descending",
  medals = true,
  showChange = true,
  youLabel: youLabelProp,
  loading = false,
  empty: emptyProp,
  renderLink,
  locale: localeProp,
  labels: labelsProp,
  className,
  ...props
}: LeaderboardProps) {
  const { locale } = useLocale(localeProp);
  const labels = { ...defaultLeaderboardLabels, ...labelsProp };
  const title = titleProp ?? labels.title;
  const scoreLabel = scoreLabelProp ?? labels.score;
  const youLabel = youLabelProp ?? labels.you;
  const empty = emptyProp ?? labels.empty;
  const titleId = `${React.useId()}-title`;
  const ranked = React.useMemo<LeaderboardRowEntry[]>(
    () => [...rankEntries(entries, ranking, order), ...entries.filter((e) => !hasScore(e)).map((e) => ({ ...e, rank: null, tied: false as const }))],
    [entries, ranking, order],
  );
  const top = ranked.slice(0, limit);
  const me = currentId !== undefined ? ranked.find((e) => e.id === currentId) : undefined;
  const pinned = me && !top.some((e) => e.id === me.id) ? me : undefined;
  const format = (score: number) => (formatScore ? formatScore(score, locale) : formatNumber(score, locale));

  const row = (entry: LeaderboardRowEntry, isPinned = false) => (
    <LeaderboardRow
      key={entry.id}
      entry={entry}
      isMe={entry.id === currentId}
      pinned={isPinned}
      medal={medals && entry.rank !== null && entry.rank <= 3}
      showChange={showChange}
      score={entry.rank === null ? null : format(entry.score)}
      scoreLabel={scoreLabel}
      youLabel={youLabel}
      labels={labels}
      locale={locale}
      renderLink={renderLink}
    />
  );

  return (
    <section
      data-slot="leaderboard"
      data-state={loading ? "loading" : ranked.length === 0 ? "empty" : "ready"}
      aria-labelledby={titleId}
      aria-busy={loading || undefined}
      className={cn("grid min-w-0 gap-4 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5", className)}
      {...props}
    >
      <header data-slot="leaderboard-header" className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <h2 id={titleId} data-slot="leaderboard-title" className="font-display text-heading-4 text-balance">
            {title}
          </h2>
          {countdown != null && (
            <div data-slot="leaderboard-countdown" className="text-body-sm text-muted-foreground">
              {countdown}
            </div>
          )}
        </div>
        {period != null && <div data-slot="leaderboard-period" className="min-w-0 overflow-x-auto">{period}</div>}
      </header>

      {loading && ranked.length === 0 ? (
        <ol data-slot="leaderboard-list" aria-hidden="true" className="grid gap-1">
          {Array.from({ length: Math.min(limit, 5) }, (_, i) => (
            <li key={i} className="flex items-center gap-3 px-2 py-2">
              <span className="size-7 shrink-0 rounded-full bg-foreground/15" />
              <span className="size-8 shrink-0 rounded-full bg-foreground/15" />
              <span className="grid flex-1 gap-1.5">
                <span className="h-3 w-2/5 rounded-full bg-foreground/15" />
                <span className="h-2.5 w-1/4 rounded-full bg-foreground/15" />
              </span>
              <span className="h-3 w-12 rounded-full bg-foreground/15" />
            </li>
          ))}
        </ol>
      ) : ranked.length === 0 ? (
        <p data-slot="leaderboard-empty" className="rounded-xl border-2 border-dashed border-border px-4 py-8 text-center text-body-sm text-muted-foreground">
          {empty}
        </p>
      ) : (
        <div className="grid gap-1">
          <div aria-hidden="true" className="flex justify-between px-2 text-caption text-muted-foreground">
            <span>{labels.rank}</span>
            <span>{scoreLabel.charAt(0).toLocaleUpperCase(locale) + scoreLabel.slice(1)}</span>
          </div>
          <ol data-slot="leaderboard-list" className={cn("grid gap-1", loading && "opacity-60 motion-hover")}>
            {top.map((entry) => row(entry))}
            {pinned && (
              <>
                <li aria-hidden="true" data-slot="leaderboard-gap" className="grid h-5 place-content-center text-muted-foreground">
                  <span className="flex gap-1">
                    <span className="size-1 rounded-full bg-foreground/25" />
                    <span className="size-1 rounded-full bg-foreground/25" />
                    <span className="size-1 rounded-full bg-foreground/25" />
                  </span>
                </li>
                {row(pinned, true)}
              </>
            )}
          </ol>
        </div>
      )}
    </section>
  );
}

function LeaderboardRow({
  entry,
  isMe,
  pinned,
  medal,
  showChange,
  score,
  scoreLabel,
  youLabel,
  labels,
  locale,
  renderLink,
}: {
  entry: LeaderboardRowEntry;
  isMe: boolean;
  pinned: boolean;
  medal: boolean;
  showChange: boolean;
  /** null: the score isn't a number, shown as "—". */
  score: string | null;
  scoreLabel: string;
  youLabel: string;
  labels: LeaderboardLabels;
  locale: string;
  renderLink?: (entry: LeaderboardEntry, children: React.ReactNode) => React.ReactNode;
}) {
  const rankText = entry.rank === null ? null : formatNumber(entry.rank, locale);
  const name = <span className="truncate">{entry.name}</span>;
  // An href from data that isn't a safe link (data:, vbscript:…) leaves the name unlinked.
  const href = sanitizeUrl(entry.href);
  const linked = href
    ? renderLink
      ? renderLink({ ...entry, href }, name)
      : (
          <a href={href} className="flex min-w-0 rounded-xs underline-offset-4 hover:underline focus-ring">
            {name}
          </a>
        )
    : name;
  const movement =
    entry.previousRank === undefined || entry.rank === null ? undefined : entry.previousRank === null ? "new" : entry.previousRank - entry.rank;

  return (
    <li
      value={entry.rank ?? undefined}
      data-slot="leaderboard-row"
      data-rank={entry.rank ?? undefined}
      data-unranked={entry.rank === null || undefined}
      data-current={isMe || undefined}
      data-pinned={pinned || undefined}
      aria-current={isMe ? "true" : undefined}
      className={cn(
        "flex min-h-13 items-center gap-3 rounded-xl border-2 border-transparent px-2 py-1.5",
        isMe && "border-foreground bg-accent",
        pinned && "sticky bottom-0 z-10 bg-card shadow-sm animate-snap-in",
        pinned && isMe && "bg-accent",
      )}
    >
      <span
        data-slot="leaderboard-rank"
        data-medal={medal || undefined}
        className={cn(
          "grid h-7 min-w-7 shrink-0 place-content-center rounded-full px-1 text-body-sm font-semibold tabular-nums",
          medal ? "bg-sun font-display text-sun-foreground" : "text-muted-foreground",
        )}
      >
        <span className="sr-only">{rankText === null ? labels.unranked : labels.rankOf(rankText, !!entry.tied)}</span>
        <span aria-hidden="true">{rankText ?? "—"}</span>
      </span>
      <Avatar size="md" className="shrink-0">
        {typeof entry.avatar === "string" ? (
          <>
            <AvatarImage src={entry.avatar} alt="" />
            <AvatarFallback>{initialsOf(entry.name)}</AvatarFallback>
          </>
        ) : entry.avatar != null ? (
          <span data-icon aria-hidden="true" className="grid size-full place-content-center">{entry.avatar}</span>
        ) : (
          <AvatarFallback>{initialsOf(entry.name)}</AvatarFallback>
        )}
      </Avatar>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span data-slot="leaderboard-name" className={cn("flex min-w-0 items-center gap-1.5 text-body-sm", medal || isMe ? "font-semibold" : "font-medium")}>
          {linked}
          {isMe && (
            <span data-slot="leaderboard-you" className="inline-flex h-5 shrink-0 items-center rounded-full bg-foreground px-2 text-caption font-semibold text-background">
              {youLabel}
            </span>
          )}
        </span>
        {entry.subtitle != null && <span className="truncate text-caption text-muted-foreground">{entry.subtitle}</span>}
      </span>
      <span className="flex shrink-0 flex-col items-end gap-0.5 sm:flex-row-reverse sm:items-center sm:gap-4">
        <span data-slot="leaderboard-score" className={cn("text-body-sm font-semibold tabular-nums", medal && "font-display text-body")}>
          {score === null ? (
            <>
              <span aria-hidden="true">—</span>
              <span className="sr-only">{labels.noScore}</span>
            </>
          ) : (
            <>
              {score}
              <span className="sr-only"> {scoreLabel}</span>
            </>
          )}
        </span>
        {showChange && movement !== undefined && <Movement value={movement} locale={locale} labels={labels} />}
      </span>
    </li>
  );
}

function Movement({ value, locale, labels }: { value: number | "new"; locale: string; labels: LeaderboardLabels }) {
  if (value === "new") {
    return (
      <span data-slot="leaderboard-change" data-direction="new" className="inline-flex h-5 items-center rounded-full border border-border px-1.5 text-caption font-medium text-foreground sm:min-w-12 sm:justify-center">
        {labels.new}
      </span>
    );
  }
  const direction = value > 0 ? "up" : value < 0 ? "down" : "same";
  const n = formatNumber(Math.abs(value), locale);
  return (
    <span
      data-slot="leaderboard-change"
      data-direction={direction}
      className={cn(
        "inline-flex items-center gap-0.5 text-caption font-medium tabular-nums sm:min-w-12 sm:justify-end [&_svg]:size-3",
        direction === "up" && "text-success",
        direction === "down" && "text-destructive",
        direction === "same" && "text-muted-foreground",
      )}
    >
      {direction === "up" ? <ArrowUpIcon aria-hidden /> : direction === "down" ? <ArrowDownIcon aria-hidden /> : null}
      <span aria-hidden="true">{direction === "same" ? "–" : n}</span>
      <span className="sr-only">{direction === "up" ? labels.up(n) : direction === "down" ? labels.down(n) : labels.noChange}</span>
    </span>
  );
}
