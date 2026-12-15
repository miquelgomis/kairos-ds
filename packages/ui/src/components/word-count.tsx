"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";
import { useEditorFromContext, useEditorSelector, type EditorEventSource } from "../lib/editor-context.ts";

/** Words in any script: Intl.Segmenter where available (Chinese, Japanese, Thai), whitespace otherwise. */
export function countWords(
  text: string,
  locale = "en",
  { segmenter = true }: { segmenter?: boolean } = {}
): number {
  if (!text.trim()) return 0;
  if (segmenter && typeof Intl !== "undefined" && "Segmenter" in Intl) {
    let n = 0;
    for (const s of new Intl.Segmenter(locale, { granularity: "word" }).segment(
      text
    ))
      if (s.isWordLike) n++;
    return n;
  }
  return text
    .trim()
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

const noopSubscribe = () => () => {};

/** Characters as people count them (emoji and accents are one each). */
export function countCharacters(text: string): number {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    let n = 0;
    for (const _ of new Intl.Segmenter(undefined, {
      granularity: "grapheme",
    }).segment(text))
      n++;
    return n;
  }
  return Array.from(text).length;
}

/** Minutes to read `words` at `wordsPerMinute`, at least 1 for any text. */
export function readingMinutes(words: number, wordsPerMinute = 238): number {
  return words === 0 ? 0 : Math.max(1, Math.round(words / wordsPerMinute));
}

/** What WordCount reads from an editor. A Tiptap `Editor` (RichTextEditor's) fits. */
export interface WordCountEditor extends EditorEventSource {
  getText(options?: { blockSeparator?: string }): string;
  readonly storage: unknown;
}

export interface WordCountProps
  extends Omit<React.ComponentProps<"div">, "children"> {
  /** Count an editor's text (live). */
  editor?: WordCountEditor | null;
  /** Or count this text. */
  text?: string;
  /** Character limit: a meter appears and turns to warning near it. */
  limit?: number;
  /** Fraction of the limit where the warning starts. Default 0.9. */
  warnAt?: number;
  /** Default 238 (adult silent reading of non-fiction). */
  wordsPerMinute?: number;
  /** "inline" is one quiet line for a footer; "detailed" is a small stats grid. */
  variant?: "inline" | "detailed";
  /** What to show. Default all three. */
  show?: readonly ("words" | "characters" | "readingTime")[];
  locale?: string;
}

/**
 * Words, characters and reading time for a draft, with an optional
 * character limit that warns before it is reached. Counts in the reader's
 * script (CJK, Thai) through Intl.Segmenter.
 */
export function WordCount({
  editor: editorProp,
  text,
  limit,
  warnAt = 0.9,
  wordsPerMinute = 238,
  variant = "inline",
  show = ["words", "characters", "readingTime"],
  locale: localeProp,
  className,
  ...props
}: WordCountProps) {
  const { locale } = useLocale(localeProp);
  const editor = useEditorFromContext<WordCountEditor>(editorProp);
  const fromEditor = useEditorSelector(
    editor,
    (e) => {
      const t = e.getText({ blockSeparator: "\n" });
      const storage = (
        e.storage as unknown as Record<
          string,
          { characters?: () => number } | undefined
        >
      ).characterCount;
      return {
        text: t,
        characters: storage?.characters
          ? storage.characters()
          : countCharacters(t),
      };
    },
    { text: "", characters: 0 }
  );
  const source = text ?? fromEditor.text;
  // Server and browser ICU versions segment words differently, so the first
  // (hydrating) render uses the engine-independent count.
  const hydrated = React.useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
  const words = React.useMemo(
    () => countWords(source, locale, { segmenter: hydrated }),
    [source, locale, hydrated]
  );
  const characters =
    text !== undefined ? countCharacters(text) : fromEditor.characters;
  const minutes = readingMinutes(words, wordsPerMinute);
  const ratio = limit ? characters / limit : 0;
  const status = !limit
    ? "none"
    : ratio >= 1
    ? "over"
    : ratio >= warnAt
    ? "near"
    : "ok";

  const lastStatus = React.useRef(status);
  React.useEffect(() => {
    if (status === lastStatus.current) return;
    lastStatus.current = status;
    if (!limit) return;
    if (status === "near")
      announce(`${formatNumber(limit - characters, locale)} characters left`);
    if (status === "over")
      announce(
        characters > limit
          ? `${formatNumber(
              characters - limit,
              locale
            )} characters over the limit`
          : "Character limit reached",
        "assertive"
      );
  }, [status, limit, characters, locale]);

  const wordsText = `${formatNumber(words, locale)} ${
    words === 1 ? "word" : "words"
  }`;
  const charsText = limit
    ? `${formatNumber(characters, locale)} / ${formatNumber(limit, locale)}`
    : `${formatNumber(characters, locale)} ${
        characters === 1 ? "character" : "characters"
      }`;
  const readText = minutes
    ? `${formatNumber(minutes, locale)} min read`
    : "Under a minute";

  const meter = limit ? (
    <span
      data-slot="word-count-meter"
      role="meter"
      aria-label="Characters used"
      aria-valuemin={0}
      aria-valuemax={limit}
      aria-valuenow={Math.min(characters, limit)}
      aria-valuetext={`${formatNumber(characters, locale)} of ${formatNumber(
        limit,
        locale
      )} characters`}
      className="relative inline-block h-1.5 w-12 shrink-0 overflow-hidden rounded-full bg-foreground/15"
    >
      <span
        className={cn(
          "absolute inset-y-0 left-0 rounded-full transition-[width,background-color] motion-layout",
          status === "over"
            ? "bg-destructive"
            : status === "near"
            ? "bg-warning"
            : "bg-foreground/60"
        )}
        style={{ width: `${Math.min(100, ratio * 100)}%` }}
      />
    </span>
  ) : null;

  if (variant === "detailed") {
    const rows = [
      show.includes("words") && { k: "Words", v: formatNumber(words, locale) },
      show.includes("characters") && {
        k: "Characters",
        v: limit ? charsText : formatNumber(characters, locale),
      },
      show.includes("readingTime") && {
        k: "Reading time",
        v: minutes ? `${formatNumber(minutes, locale)} min` : "Under 1 min",
      },
    ].filter(Boolean) as { k: string; v: string }[];
    return (
      <div
        data-slot="word-count"
        data-variant="detailed"
        data-status={status}
        className={cn("grid gap-3", className)}
        {...props}
      >
        <dl className="grid grid-cols-[repeat(auto-fit,minmax(6rem,1fr))] gap-3">
          {rows.map((r) => (
            <div key={r.k} className="grid gap-0.5">
              <dt className="text-caption text-muted-foreground">{r.k}</dt>
              <dd className="font-display text-heading-4 tabular-nums">
                {r.v}
              </dd>
            </div>
          ))}
        </dl>
        {meter ? (
          <div className="[&_[data-slot=word-count-meter]]:h-2 [&_[data-slot=word-count-meter]]:w-full">
            {meter}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div
      data-slot="word-count"
      data-variant="inline"
      data-status={status}
      className={cn(
        "flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-caption text-muted-foreground tabular-nums",
        className
      )}
      {...props}
    >
      {show.includes("words") ? <span>{wordsText}</span> : null}
      {show.includes("readingTime") ? (
        <>
          {show.includes("words") ? <span aria-hidden="true">·</span> : null}
          <span>{readText}</span>
        </>
      ) : null}
      {show.includes("characters") ? (
        <>
          {!limit &&
          (show.includes("words") || show.includes("readingTime")) ? (
            <span aria-hidden="true">·</span>
          ) : null}
          <span
            className={cn(
              "flex items-center gap-2",
              limit && "ms-auto",
              status === "over" && "font-semibold text-destructive",
              status === "near" && "font-semibold text-foreground"
            )}
          >
            {meter}
            {charsText}
          </span>
        </>
      ) : null}
    </div>
  );
}
