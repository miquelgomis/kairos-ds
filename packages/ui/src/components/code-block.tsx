"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { CheckIcon, CopyIcon, WrapTextIcon } from "../lib/icons.tsx";
import { useLocale } from "./locale-provider.tsx";

/* -------------------------------------------------------------------------- */
/* Highlighting: shiki is loaded on first use, never in the initial bundle.   */
/* -------------------------------------------------------------------------- */

type Shiki = typeof import("shiki");
type Highlighter = Awaited<ReturnType<Shiki["createHighlighter"]>>;
type Token = { content: string; color?: string; fontStyle?: number };

/**
 * The Kairos syntax theme. Every colour is a semantic token, so it follows
 * custom seeds without a second theme. Code always sits on the ink slab,
 * which the block pins to the dark token set, so one theme reads in both
 * site themes. Calm by design: the agent green marks keywords, two quiet
 * hues mark literals, and pink is never spent on code. Override any role
 * with the matching `--kairos-syntax-*` custom property.
 */
export const kairosSyntaxColors: Record<string, string> = {
  foreground: "var(--foreground)",
  background: "transparent",
  "token-keyword": "var(--ai)",
  "token-comment": "var(--muted-foreground)",
  "token-punctuation": "var(--muted-foreground)",
  "token-string": "var(--success)",
  "token-string-expression": "var(--success)",
  "token-constant": "var(--info)",
  "token-link": "var(--info)",
  "token-function": "var(--foreground)",
  "token-parameter": "var(--foreground)",
  "token-inserted": "var(--success)",
  "token-deleted": "var(--destructive)",
  "token-changed": "var(--warning)",
  "ansi-black": "var(--foreground)",
  "ansi-red": "var(--destructive)",
  "ansi-green": "var(--success)",
  "ansi-yellow": "var(--warning)",
  "ansi-blue": "var(--info)",
  "ansi-magenta": "var(--ai)",
  "ansi-cyan": "var(--info)",
  "ansi-white": "var(--foreground)",
  "ansi-bright-black": "var(--muted-foreground)",
  "ansi-bright-red": "var(--destructive)",
  "ansi-bright-green": "var(--success)",
  "ansi-bright-yellow": "var(--warning)",
  "ansi-bright-blue": "var(--info)",
  "ansi-bright-magenta": "var(--ai)",
  "ansi-bright-cyan": "var(--info)",
  "ansi-bright-white": "var(--foreground)",
};

const PLAIN = new Set(["", "text", "txt", "plain", "plaintext"]);
let highlighterPromise: Promise<{ highlighter: Highlighter; shiki: Shiki }> | null = null;
let readyHighlighter: Highlighter | null = null;
const languagePromises = new Map<string, Promise<boolean>>();
const readyLanguages = new Set<string>();
const unsupported = new Set<string>();

function loadHighlighter() {
  highlighterPromise ??= import("shiki").then(async (shiki) => {
    const theme = shiki.createCssVariablesTheme({
      name: "kairos",
      variablePrefix: "--kairos-syntax-",
      variableDefaults: kairosSyntaxColors,
      fontStyle: true,
    });
    // The JavaScript regex engine avoids shipping a WebAssembly file.
    const highlighter = await shiki.createHighlighter({
      themes: [theme],
      langs: [],
      engine: shiki.createJavaScriptRegexEngine({ forgiving: true }),
    });
    readyHighlighter = highlighter;
    return { highlighter, shiki };
  });
  return highlighterPromise;
}

/** Load shiki and a grammar ahead of time, e.g. on hover of a "show code" control. */
export function preloadLanguage(language: string): Promise<boolean> {
  const lang = language.toLowerCase();
  if (PLAIN.has(lang)) return Promise.resolve(false);
  let promise = languagePromises.get(lang);
  if (!promise) {
    promise = loadHighlighter()
      .then(async ({ highlighter, shiki }) => {
        if (!(lang in shiki.bundledLanguages)) return false;
        await highlighter.loadLanguage(lang as keyof typeof shiki.bundledLanguages);
        readyLanguages.add(lang);
        return true;
      })
      .catch(() => false)
      .then((ok) => {
        if (!ok) unsupported.add(lang);
        return ok;
      });
    languagePromises.set(lang, promise);
  }
  return promise;
}

type HighlightState = "loading" | "highlighted" | "plain";

function useTokens(code: string, language: string): { tokens: Token[][] | null; state: HighlightState } {
  const lang = language.toLowerCase();
  const [, rerender] = React.useReducer((n: number) => n + 1, 0);
  const ready = readyHighlighter !== null && readyLanguages.has(lang);
  const plain = PLAIN.has(lang) || unsupported.has(lang);

  React.useEffect(() => {
    if (ready || plain) return;
    let live = true;
    void preloadLanguage(lang).then(() => {
      if (live) rerender();
    });
    return () => {
      live = false;
    };
  }, [lang, ready, plain]);

  // Once the grammar is loaded, tokenising is synchronous: streamed code
  // re-highlights on every render with no fallback flash in between.
  const tokens = React.useMemo(() => {
    if (!ready || !readyHighlighter) return null;
    try {
      return readyHighlighter.codeToTokens(code, { lang: lang as "text", theme: "kairos" }).tokens as Token[][];
    } catch {
      return null;
    }
  }, [code, lang, ready]);

  return { tokens, state: plain ? "plain" : tokens ? "highlighted" : "loading" };
}

/* -------------------------------------------------------------------------- */

/** The highest line number a range can reach: ranges come from untrusted Markdown fence meta. */
const MAX_LINE_NUMBER = 10000;

/**
 * Parse "3-5, 8" or [3, 4, 5, 8] into a set of line numbers. Ranges stop at
 * `maxLine` (and never pass 10000), so "{1-20000000}" can't freeze the page.
 */
export function parseLineRanges(input: string | readonly number[] | undefined, maxLine = MAX_LINE_NUMBER): Set<number> {
  const lines = new Set<number>();
  if (!input) return lines;
  const max = Math.min(maxLine, MAX_LINE_NUMBER);
  if (typeof input !== "string") {
    for (const n of input) if (Number.isInteger(n) && n >= 1 && n <= max) lines.add(n);
    return lines;
  }
  for (const part of input.split(",")) {
    const [a, b] = part.trim().split("-").map((s) => Number.parseInt(s, 10));
    if (a === undefined || Number.isNaN(a)) continue;
    const end = b === undefined || Number.isNaN(b) ? a : b;
    for (let n = Math.max(1, Math.min(a, end)), last = Math.min(Math.max(a, end), max); n <= last; n++) lines.add(n);
  }
  return lines;
}

/** "lines 3 to 5 and 8" for assistive tech. */
type Fmt = (n: number) => string;

/** Every string of CodeBlock and CodeBlockCopy. */
export interface CodeBlockLabels {
  /** Spoken note on the marked lines, sorted ascending. `fmt` formats a number in the locale. */
  highlighted: (lines: readonly number[], fmt: Fmt) => string;
  wrapLines: string;
  copy: string;
  copied: string;
  copyFailed: string;
  /** The short word shown next to the icon after a failed copy. */
  failed: string;
  announceCopied: string;
  announceFailed: string;
}

export const defaultCodeBlockLabels: CodeBlockLabels = {
  highlighted: (sorted, f) => {
    const runs: string[] = [];
    for (let i = 0; i < sorted.length; i++) {
      const start = sorted[i]!;
      let end = start;
      while (sorted[i + 1] === end + 1) end = sorted[++i]!;
      runs.push(start === end ? f(start) : `${f(start)} to ${f(end)}`);
    }
    const list = runs.length > 1 ? `${runs.slice(0, -1).join(", ")} and ${runs.at(-1)}` : runs[0];
    return `${sorted.length === 1 ? "Line" : "Lines"} ${list} highlighted`;
  },
  wrapLines: "Wrap lines",
  copy: "Copy code",
  copied: "Copied",
  copyFailed: "Copy failed",
  failed: "Failed",
  announceCopied: "Code copied to clipboard",
  announceFailed: "Could not copy. Select the code and copy it manually.",
};

const CodeBlockLabelsContext = React.createContext<CodeBlockLabels>(defaultCodeBlockLabels);

export interface CodeBlockProps extends Omit<React.ComponentProps<"figure">, "children"> {
  code: string;
  /** Shiki language id or alias: "ts", "tsx", "bash", "python"… Unknown ids render as plain text. */
  language?: string;
  /** File path shown in the header. */
  filename?: string;
  showLineNumbers?: boolean;
  /** First line number. Default 1. */
  startingLineNumber?: number;
  /** Lines to mark, as numbers or a range string like "3-5, 8". */
  highlightLines?: string | readonly number[];
  /** Soft-wrap long lines (controlled). */
  wrap?: boolean;
  defaultWrap?: boolean;
  onWrapChange?: (wrap: boolean) => void;
  /** Show the copy button. Default true. */
  copyable?: boolean;
  /** Extra header actions, e.g. "Open in editor". */
  actions?: React.ReactNode;
  /** Every string, for translation. Defaults in defaultCodeBlockLabels. */
  labels?: Partial<CodeBlockLabels>;
}

/**
 * Source code as the machine wrote it: highlighted with a theme built from
 * Kairos tokens, numbered, markable, copyable and wrappable. Shiki and each
 * grammar load lazily; until then the code shows as plain text in the same
 * layout, so nothing shifts when colour arrives.
 */
export function CodeBlock({
  code,
  language = "text",
  filename,
  showLineNumbers = false,
  startingLineNumber: startProp = 1,
  highlightLines,
  wrap: wrapProp,
  defaultWrap = false,
  onWrapChange,
  copyable = true,
  actions,
  labels: labelsProp,
  className,
  ...props
}: CodeBlockProps) {
  const labels = React.useMemo(() => ({ ...defaultCodeBlockLabels, ...labelsProp }), [labelsProp]);
  const { locale } = useLocale();
  const [wrapState, setWrapState] = React.useState(defaultWrap);
  const wrap = wrapProp ?? wrapState;
  const setWrap = (next: boolean) => {
    setWrapState(next);
    onWrapChange?.(next);
  };
  const source = code.endsWith("\n") ? code.slice(0, -1) : code;
  const { tokens, state } = useTokens(source, language);
  const lines = source.split("\n");
  // NaN, Infinity, negatives and fractions would print as line numbers: start at a whole line number ≥ 1.
  const startingLineNumber = Number.isFinite(startProp) && startProp >= 1 ? Math.floor(startProp) : 1;
  const lastNumber = startingLineNumber + lines.length - 1;
  // Only lines that are shown are announced as highlighted.
  const marked = React.useMemo(() => {
    const set = parseLineRanges(highlightLines, lastNumber);
    for (const n of set) if (n < startingLineNumber) set.delete(n);
    return set;
  }, [highlightLines, lastNumber, startingLineNumber]);
  const captionId = React.useId();
  const markedId = React.useId();

  return (
    <CodeBlockLabelsContext value={labels}>
    <figure
      data-slot="code-block"
      data-language={language}
      data-state={state}
      data-wrap={wrap || undefined}
      aria-labelledby={captionId}
      // Code lives on the ink slab in both themes; pinning the subtree to the dark
      // token set keeps syntax colours, borders and the focus ring legible on it.
      data-theme="dark"
      className={cn("group/code grid overflow-hidden rounded-xl border border-border bg-ink text-ink-foreground", className)}
      {...props}
    >
      <figcaption
        data-slot="code-block-header"
        className="flex h-10 min-w-0 items-center gap-2 border-b border-border pr-1.5 pl-4"
      >
        <span id={captionId} className="min-w-0 truncate text-caption">
          {filename ? <span className="font-mono text-ink-foreground">{filename}</span> : <span className="text-muted-foreground">{language}</span>}
          {filename ? <span className="sr-only">, {language}</span> : null}
        </span>
        {marked.size ? <span id={markedId} className="sr-only">{labels.highlighted([...marked].sort((a, b) => a - b), (n) => formatNumber(n, locale))}</span> : null}
        <span className="ml-auto flex shrink-0 items-center gap-0.5">
          {filename ? (
            <span aria-hidden="true" className="mr-1.5 text-caption text-muted-foreground">
              {language}
            </span>
          ) : null}
          {actions}
          <CodeBlockAction label={labels.wrapLines} aria-pressed={wrap} onClick={() => setWrap(!wrap)}>
            <WrapTextIcon />
          </CodeBlockAction>
          {copyable ? <CodeBlockCopy code={source} /> : null}
        </span>
      </figcaption>
      <pre
        data-slot="code-block-pre"
        tabIndex={0}
        aria-describedby={marked.size ? markedId : undefined}
        className={cn(
          "overflow-x-auto py-3.5 font-mono text-code",
          "focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring",
        )}
      >
        <code
          data-slot="code-block-code"
          className={cn("grid", wrap ? "w-full whitespace-pre-wrap break-words" : "w-max min-w-full whitespace-pre")}
          style={{ color: "var(--kairos-syntax-foreground, var(--foreground))" }}
        >
          {lines.map((line, i) => {
            const number = startingLineNumber + i;
            const lineTokens = tokens?.[i];
            const matches = lineTokens && lineTokens.map((t) => t.content).join("") === line;
            const highlighted = marked.has(number);
            return (
              <span
                key={i}
                data-slot="code-block-line"
                data-line={number}
                data-highlighted={highlighted || undefined}
                className={cn(
                  "relative flex min-h-[1lh] px-4",
                  highlighted && "bg-ai-muted before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-ai",
                )}
              >
                {showLineNumbers ? (
                  <span
                    aria-hidden="true"
                    data-slot="code-block-line-number"
                    className={cn("mr-4 shrink-0 text-right text-muted-foreground tabular-nums select-none", highlighted && "text-foreground")}
                    style={{ minWidth: `${String(lastNumber).length}ch` }}
                  >
                    {number}
                  </span>
                ) : null}
                <span className="min-w-0">
                  {matches
                    ? lineTokens.map((token, j) => (
                        <span
                          key={j}
                          style={{
                            color: token.color,
                            fontStyle: token.fontStyle && token.fontStyle & 1 ? "italic" : undefined,
                            fontWeight: token.fontStyle && token.fontStyle & 2 ? 600 : undefined,
                            textDecoration: token.fontStyle && token.fontStyle & 4 ? "underline" : undefined,
                          }}
                        >
                          {token.content}
                        </span>
                      ))
                    : line}
                </span>
              </span>
            );
          })}
        </code>
      </pre>
    </figure>
    </CodeBlockLabelsContext>
  );
}

interface CodeBlockActionProps extends React.ComponentProps<"button"> {
  label: string;
}

/** A quiet icon button for the code block header. */
export function CodeBlockAction({ label, className, children, ...props }: CodeBlockActionProps) {
  return (
    <button
      type="button"
      data-slot="code-block-action"
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex h-7 min-w-7 items-center justify-center gap-1.5 rounded-full px-1.5 text-caption text-muted-foreground",
        "pressable hover:bg-accent hover:text-foreground aria-pressed:bg-accent aria-pressed:text-foreground focus-ring",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-3.5",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export interface CodeBlockCopyProps extends Omit<React.ComponentProps<"button">, "children"> {
  code: string;
  /** How long the confirmation stays, in ms. Default 2000. */
  timeout?: number;
  /** Defaults to the CodeBlock's labels. */
  labels?: Partial<CodeBlockLabels>;
}

/** Copies the code; confirms in place and through the shared live region. */
export function CodeBlockCopy({ code, timeout = 2000, labels, onClick, ...props }: CodeBlockCopyProps) {
  const inherited = React.useContext(CodeBlockLabelsContext);
  const t = labels ? { ...inherited, ...labels } : inherited;
  const [state, setState] = React.useState<"idle" | "copied" | "failed">("idle");
  React.useEffect(() => {
    if (state === "idle") return;
    const id = window.setTimeout(() => setState("idle"), timeout);
    return () => window.clearTimeout(id);
  }, [state, timeout]);
  return (
    <CodeBlockAction
      data-state={state}
      label={state === "copied" ? t.copied : state === "failed" ? t.copyFailed : t.copy}
      onClick={async (event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        try {
          await navigator.clipboard.writeText(code);
          setState("copied");
          announce(t.announceCopied);
        } catch {
          setState("failed");
          announce(t.announceFailed);
        }
      }}
      {...props}
    >
      {state === "copied" ? <CheckIcon /> : <CopyIcon />}
      {state !== "idle" ? (
        <span aria-hidden="true" className="pr-1 font-semibold animate-fade-in">
          {state === "copied" ? t.copied : t.failed}
        </span>
      ) : null}
    </CodeBlockAction>
  );
}
