"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { CheckIcon, CopyIcon } from "../lib/icons.tsx";
import { StatusGlyph } from "../lib/status.tsx";
import { formatDuration } from "../lib/time.ts";
import { Elapsed } from "./elapsed.tsx";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";

export type TerminalLevel = "default" | "muted" | "info" | "success" | "warning" | "error";
export type TerminalLine = string | { text: string; level?: TerminalLevel };

interface Segment {
  text: string;
  level: TerminalLevel;
  bold: boolean;
}

const sgrLevel: Record<number, TerminalLevel> = {
  2: "muted", 90: "muted", 30: "muted",
  31: "error", 91: "error", 35: "error", 95: "error",
  32: "success", 92: "success",
  33: "warning", 93: "warning",
  34: "info", 94: "info", 36: "info", 96: "info",
  37: "default", 97: "default", 39: "default",
};

// ESC is built at runtime so the patterns hold no control character: apps whose
// lint enables no-control-regex accept them, and those that don't need no directive.
const ESC = String.fromCharCode(27);
const SGR = new RegExp(`${ESC}\\[([0-9;]*)m`, "g");
const OTHER_ESCAPES = new RegExp(`${ESC}\\[[0-9;?]*[A-Za-ln-z]`, "g");
// Operating system commands (OSC 8 hyperlinks, window titles): ESC ] … ended by BEL or ESC \\.
const OSC = new RegExp(`${ESC}\\][^${String.fromCharCode(7)}${ESC}]*(?:${String.fromCharCode(7)}|${ESC}\\\\)`, "g");

/** Strip every ANSI escape, for copying and for assistive tech. */
export function stripAnsi(text: string): string {
  return text.replace(OSC, "").replace(SGR, "").replace(OTHER_ESCAPES, "");
}

/** What a terminal leaves on a line with carriage returns (progress bars): the text after the last one. */
function resolveCarriageReturns(text: string): string {
  const line = text.replace(/\r+$/, "");
  const at = line.lastIndexOf("\r");
  return at === -1 ? line : line.slice(at + 1);
}

/**
 * Split a line on ANSI SGR codes. Colours are not reproduced: each maps to a
 * severity, which maps to a semantic token, so output reads in every theme.
 */
export function parseAnsi(text: string, base: TerminalLevel = "default"): Segment[] {
  const segments: Segment[] = [];
  let level = base;
  let bold = false;
  let last = 0;
  const clean = text.replace(OSC, "").replace(OTHER_ESCAPES, "");
  for (const match of clean.matchAll(SGR)) {
    if (match.index > last) segments.push({ text: clean.slice(last, match.index), level, bold });
    for (const code of (match[1] || "0").split(";").map(Number)) {
      if (code === 0) {
        level = base;
        bold = false;
      } else if (code === 1) bold = true;
      else if (code === 22) bold = false;
      else if (sgrLevel[code]) level = sgrLevel[code]!;
    }
    last = match.index + match[0].length;
  }
  if (last < clean.length) segments.push({ text: clean.slice(last), level, bold });
  return segments;
}

const levelClass: Record<TerminalLevel, string> = {
  default: "",
  muted: "text-muted-foreground",
  info: "text-info",
  success: "text-success",
  warning: "text-warning",
  error: "text-destructive",
};

function toLines(output: string | readonly TerminalLine[] | undefined): { text: string; level: TerminalLevel }[] {
  if (output === undefined) return [];
  if (typeof output === "string") {
    if (output === "") return [];
    return output.replace(/\r?\n$/, "").split("\n").map((text) => ({ text: resolveCarriageReturns(text), level: "default" }));
  }
  return output.map((line) =>
    typeof line === "string"
      ? { text: resolveCarriageReturns(line), level: "default" }
      : { text: resolveCarriageReturns(line.text), level: line.level ?? "default" },
  );
}

type Fmt = (n: number) => string;

/** Every string of Terminal. Functions that show numbers take `fmt`, which formats a number in the locale. */
export interface TerminalLabels {
  /** Announced when a command ends; `command` is undefined when none was given. */
  stopped: (command: string | undefined) => string;
  finished: (command: string | undefined, exitCode: number, fmt: Fmt) => string;
  copiedOutput: string;
  copyFailed: string;
  /** Header text when there is no command. */
  output: string;
  running: string;
  stoppedStatus: string;
  exit: (exitCode: number, fmt: Fmt) => string;
  /** Run time once finished. Default formatDuration. */
  duration: (ms: number) => string;
  copied: string;
  copy: string;
  showEarlier: (count: number, fmt: Fmt) => string;
  fold: (count: number, fmt: Fmt) => string;
  outputOf: (command: string | undefined) => string;
  waiting: string;
  noOutput: string;
}

export const defaultTerminalLabels: TerminalLabels = {
  stopped: (command) => `${command ?? "Command"} stopped`,
  finished: (command, code, f) => `${command ?? "Command"} finished with exit code ${f(code)}`,
  copiedOutput: "Copied output",
  copyFailed: "Could not copy",
  output: "output",
  running: "Running",
  stoppedStatus: "Stopped",
  exit: (code, f) => `Exit ${f(code)}`,
  duration: formatDuration,
  copied: "Copied",
  copy: "Copy output",
  showEarlier: (n, f) => `Show ${f(n)} earlier ${n === 1 ? "line" : "lines"}`,
  fold: (n, f) => `Fold to the last ${f(n)} lines`,
  outputOf: (command) => (command ? `Output of ${command}` : "Output"),
  waiting: "Waiting for output",
  noOutput: "No output",
};

export interface TerminalProps extends Omit<React.ComponentProps<"figure">, "children"> {
  /** The command as typed. Shown after a prompt sign. */
  command?: string;
  /** Working directory, shown before the prompt. */
  cwd?: string;
  /** Raw output (ANSI SGR colours understood) or lines with an explicit level. */
  output?: string | readonly TerminalLine[];
  /** Undefined while the command runs. */
  exitCode?: number;
  /** Set false to show a stopped command that has no exit code (e.g. cancelled). */
  running?: boolean;
  startedAt?: Date | number;
  /** ms, once finished. */
  duration?: number;
  /** Past this many lines the output collapses to its tail. Default 14. */
  maxLines?: number;
  /** Start with long output expanded. */
  defaultExpanded?: boolean;
  /** Show the copy button. Default true. */
  copyable?: boolean;
  /** Every string, for translation. Defaults in defaultTerminalLabels. */
  labels?: Partial<TerminalLabels>;
}

/**
 * Command output as the agent saw it: the command, streaming lines, the exit
 * code and how long it took. Long output folds to its tail, which is the
 * part that usually matters.
 */
export function Terminal({
  command,
  cwd,
  output,
  exitCode,
  running: runningProp,
  startedAt,
  duration,
  maxLines: maxLinesProp = 14,
  defaultExpanded = false,
  copyable = true,
  labels: labelsProp,
  className,
  ...props
}: TerminalProps) {
  const t = { ...defaultTerminalLabels, ...labelsProp };
  const { locale } = useLocale();
  const fmt: Fmt = (n) => formatNumber(n, locale);
  const wording = React.useRef({ t, fmt });
  // Read by effects and callbacks; updated after render, never during it.
  React.useLayoutEffect(() => {
    wording.current = { t, fmt };
  });
  const lines = React.useMemo(() => toLines(output), [output]);
  // At least one line stays in view: 0 or a negative would fold nothing (slice(-0) is everything); NaN falls back to 14.
  const maxLines = Number.isNaN(maxLinesProp) ? 14 : Math.max(1, Math.floor(maxLinesProp));
  const running = runningProp ?? exitCode === undefined;
  const [expanded, setExpanded] = React.useState(defaultExpanded);
  const [copied, setCopied] = React.useState(false);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const pinned = React.useRef(true);
  const outputId = React.useId();

  const folded = !expanded && lines.length > maxLines;
  const shown = folded ? lines.slice(-maxLines) : lines;
  const hiddenCount = lines.length - shown.length;

  const status = running ? "running" : exitCode === undefined ? "cancelled" : exitCode === 0 ? "success" : "error";

  // Keep the newest line in view while streaming, unless the person scrolled up.
  React.useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el && running && pinned.current) el.scrollTop = el.scrollHeight;
  }, [lines, running]);

  const wasRunning = React.useRef(running);
  React.useEffect(() => {
    if (wasRunning.current && !running) {
      const { t: w, fmt: f } = wording.current;
      announce(exitCode === undefined ? w.stopped(command) : w.finished(command, exitCode, f));
    }
    wasRunning.current = running;
  }, [running, exitCode, command]);

  React.useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    const text = [command ? `$ ${command}` : "", ...lines.map((l) => stripAnsi(l.text))].filter(Boolean).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      announce(t.copiedOutput);
    } catch {
      announce(t.copyFailed);
    }
  };

  return (
    <figure
      data-slot="terminal"
      data-status={status}
      // Terminals live on the ink slab in both themes; pinning the subtree to the
      // dark token set keeps level colours, borders and the focus ring legible on it.
      data-theme="dark"
      className={cn("overflow-hidden rounded-xl border border-border bg-ink font-mono text-code text-ink-foreground", className)}
      {...props}
    >
      <figcaption data-slot="terminal-header" className="flex min-h-10 items-center gap-3 border-b border-border py-1.5 pr-1.5 pl-4">
        <span className="flex min-w-0 items-baseline gap-2">
          {cwd ? <span className="shrink-0 text-muted-foreground">{cwd}</span> : null}
          <span aria-hidden="true" className="shrink-0 text-muted-foreground select-none">$</span>
          <span data-slot="terminal-command" className="min-w-0 truncate text-foreground">{command ?? t.output}</span>
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-2 font-sans text-caption tabular-nums text-muted-foreground">
          <StatusGlyph status={status} label="" />
          <span data-slot="terminal-exit" className={cn(status === "error" && "text-destructive", status === "success" && "text-foreground")}>
            {running ? t.running : exitCode === undefined ? t.stoppedStatus : t.exit(exitCode, fmt)}
          </span>
          {running && startedAt !== undefined ? <Elapsed since={startedAt} className="max-sm:hidden" /> : null}
          {!running && duration !== undefined && Number.isFinite(duration) ? <span className="font-mono max-sm:hidden">{t.duration(duration)}</span> : null}
          {copyable ? (
            <button
              type="button"
              data-slot="terminal-copy"
              aria-label={copied ? t.copied : t.copy}
              onClick={copy}
              className="inline-grid size-8 place-content-center rounded-full text-muted-foreground pressable hover:bg-accent hover:text-foreground focus-ring"
            >
              {copied ? <CheckIcon aria-hidden="true" className="size-3.5" /> : <CopyIcon aria-hidden="true" className="size-3.5" />}
            </button>
          ) : null}
        </span>
      </figcaption>
      {hiddenCount > 0 || (expanded && lines.length > maxLines) ? (
        <button
          type="button"
          data-slot="terminal-toggle"
          aria-expanded={!folded}
          aria-controls={outputId}
          onClick={() => setExpanded((v) => !v)}
          className="mx-3 mt-2 inline-flex h-7 items-center gap-2 rounded-full bg-foreground/10 px-3 text-left font-sans text-caption font-medium text-muted-foreground pressable hover:bg-accent hover:text-foreground focus-ring"
        >
          {folded ? t.showEarlier(hiddenCount, fmt) : t.fold(maxLines, fmt)}
        </button>
      ) : null}
      <div
        ref={scrollRef}
        id={outputId}
        role="log"
        aria-live="off"
        aria-label={t.outputOf(command)}
        aria-busy={running || undefined}
        tabIndex={0}
        data-slot="terminal-output"
        onScroll={(event) => {
          const el = event.currentTarget;
          pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
        }}
        // inset ring: the output fills the clipped frame
        className="max-h-80 overflow-auto py-3 focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        {shown.length === 0 ? (
          <div className="px-4 font-sans text-body-sm text-muted-foreground">{running ? t.waiting : t.noOutput}</div>
        ) : (
          <pre className="whitespace-pre-wrap break-words">
            {shown.map((line, i) => (
              <span key={hiddenCount + i} data-slot="terminal-line" data-level={line.level} className={cn("block px-4 animate-stream", levelClass[line.level])}>
                {parseAnsi(line.text, line.level).map((seg, j) => (
                  <span key={j} className={cn(levelClass[seg.level], seg.bold && "font-semibold")}>{seg.text}</span>
                ))}
                {line.text === "" ? " " : null}
              </span>
            ))}
          </pre>
        )}
      </div>
    </figure>
  );
}
