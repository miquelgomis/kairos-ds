"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * A replay of an agent session that ends in a kairos moment: the agent stops
 * and asks the visitor to decide. The entrance sequence is pure CSS (server
 * rendered, works without JS, collapses under reduced or off motion); this
 * component only adds the clock and the decision.
 */

const INSTALL = "npx kairos-ds init";
const MOMENT_AT = 3900;

type Line = { at: number; verb: string; object: ReactNode; meta?: string; thinking?: boolean };

const script: Line[] = [
  { at: 0, verb: "session", object: "claude-code in ~/acme-app", meta: "started" },
  { at: 420, verb: "read", object: "package.json", meta: "next 16.5 · tailwind 4.3" },
  { at: 880, verb: "read", object: "app/globals.css", meta: "38 lines" },
  {
    at: 1400,
    verb: "think",
    object: "The agent's work should stay quiet. The person's decision should be impossible to miss.",
    thinking: true,
  },
  { at: 2750, verb: "search", object: 'registry "approval"', meta: "4 results" },
  { at: 3300, verb: "plan", object: "add tokens · add components · wire theme", meta: "3 steps" },
];

type Decision = "pending" | "approved" | "declined";

const pad = (n: number, w = 2) => String(Math.floor(n)).padStart(w, "0");
const clock = (ms: number) => `${pad(ms / 60000)}:${pad((ms / 1000) % 60)}.${pad((ms % 1000) / 10)}`;
const stamp = (ms: number) => `${pad(ms / 60000)}:${pad((ms / 1000) % 60)}.${pad((ms % 1000) / 10)}`;

export function Session() {
  const [run, setRun] = useState(0);
  return <SessionRun key={run} onReplay={() => setRun((r) => r + 1)} />;
}

function SessionRun({ onReplay }: { onReplay: () => void }) {
  const [now, setNow] = useState(0);
  const [decision, setDecision] = useState<Decision>("pending");
  const [decidedAfter, setDecidedAfter] = useState(0);
  const [showDiff, setShowDiff] = useState(false);
  const [copied, setCopied] = useState(false);
  const start = useRef(0);
  const momentStart = useRef(MOMENT_AT);
  const decidedAt = momentStart.current + decidedAfter;
  const momentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    start.current = performance.now();
    // When motion is off the sequence is already complete: the moment starts now.
    if (momentRef.current && getComputedStyle(momentRef.current).animationName === "none") momentStart.current = 0;
    const id = window.setInterval(() => setNow(performance.now() - start.current), 100);
    return () => window.clearInterval(id);
  }, []);

  const waiting = Math.max(0, now - momentStart.current);
  const pending = decision === "pending";

  async function approve() {
    setDecidedAfter(waiting);
    setDecision("approved");
    try {
      await navigator.clipboard.writeText(INSTALL);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function decline() {
    setDecidedAfter(waiting);
    setDecision("declined");
  }

  return (
    <section aria-labelledby="session-title" className="border-y border-border">
      <header className="flex items-center justify-between gap-4 border-b border-border py-2.5 text-overline uppercase text-muted-foreground">
        <h2 id="session-title" className="font-mono">
          Session <span className="text-foreground">7f3a</span> · replay
        </h2>
        <div className="flex items-center gap-4 font-mono">
          <span aria-hidden className="tabular-nums">T+{clock(now)}</span>
          {!pending && (
            <button
              type="button"
              onClick={onReplay}
              className="rounded-xs px-1.5 py-0.5 uppercase text-foreground underline decoration-border underline-offset-4 transition-colors motion-hover hover:decoration-foreground"
            >
              Replay
            </button>
          )}
        </div>
      </header>

      <ol aria-label="Agent activity" className="py-3 font-mono text-code">
        {script.map((line) => (
          <LogLine key={line.at} {...line} />
        ))}
        {decision === "approved" && (
          <>
            <LogLine key="d1" at={decidedAt} instant verb="you" object="approved" meta={`decided in ${(decidedAfter / 1000).toFixed(1)}s`} human />
            <LogLine
              key="d2"
              at={decidedAt + 40}
              instant
              verb="copy"
              object={copied ? `${INSTALL} → clipboard` : `run: ${INSTALL}`}
              meta="pre-release · publishes with v0.1"
            />
          </>
        )}
        {decision === "declined" && (
          <>
            <LogLine key="d1" at={decidedAt} instant verb="you" object="declined" meta={`decided in ${(decidedAfter / 1000).toFixed(1)}s`} human />
            <LogLine key="d2" at={decidedAt + 40} instant verb="done" object="nothing was changed" meta="0 files" />
          </>
        )}
      </ol>

      {pending && (
        <div
          ref={momentRef}
          role="group"
          aria-labelledby="moment-question"
          aria-describedby="moment-detail"
          className="animate-enter-content mb-4 border-l-2 border-moment-border bg-moment-muted"
          style={{ animationDelay: `${MOMENT_AT}ms` }}
        >
          <div className="flex items-center justify-between gap-4 px-5 pt-4 font-mono text-overline uppercase">
            <span className="text-primary">Kairos · your decision</span>
            <span className="tabular-nums text-muted-foreground" aria-hidden>
              waiting {clock(waiting)}
            </span>
          </div>
          <div className="px-5 pt-3 pb-5">
            <p id="moment-question" className="font-serif text-statement text-balance">
              Install Kairos into <span className="italic">acme-app</span>?
            </p>
            <p id="moment-detail" className="mt-2 max-w-prose text-body-sm text-muted-foreground">
              Adds the token package, imports the theme into your global stylesheet, and writes a config file and the{" "}
              <code className="font-mono text-code text-foreground">cn()</code> helper. Nothing else is touched.
            </p>

            {showDiff && <Diff />}

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={approve}
                className="inline-flex h-9 items-center gap-2.5 rounded-sm bg-primary px-4 text-label text-primary-foreground transition-[filter,scale] motion-press hover:brightness-110 active:scale-[0.98]"
              >
                Approve and copy command
                <kbd aria-hidden className="font-mono text-overline opacity-70">↵</kbd>
              </button>
              <button
                type="button"
                aria-expanded={showDiff}
                onClick={() => setShowDiff((v) => !v)}
                className="inline-flex h-9 items-center rounded-sm border border-input px-4 text-label transition-colors motion-hover hover:bg-accent"
              >
                {showDiff ? "Hide changes" : "Show changes"}
              </button>
              <button
                type="button"
                onClick={decline}
                className="inline-flex h-9 items-center rounded-sm px-3 text-label text-muted-foreground transition-colors motion-hover hover:text-foreground"
              >
                Not now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* One polite announcement when the agent stops, instead of announcing every log line. */}
      <p className="sr-only" aria-live="polite">
        {pending && waiting > 0 ? "The agent is waiting for your decision: install Kairos into acme-app?" : ""}
        {decision === "approved" ? `Approved. ${copied ? "The install command was copied to your clipboard." : ""}` : ""}
        {decision === "declined" ? "Declined. Nothing was changed." : ""}
      </p>
    </section>
  );
}

function LogLine({
  at, verb, object, meta, thinking, human, instant,
}: Line & { human?: boolean; instant?: boolean }) {
  return (
    <li
      className="animate-stream grid grid-cols-[4rem_1fr] gap-x-3 py-1 sm:grid-cols-[5.25rem_4.5rem_1fr_auto]"
      style={instant ? undefined : { animationDelay: `${at}ms` }}
    >
      <span className="hidden tabular-nums text-muted-foreground sm:block">{stamp(at)}</span>
      <span className={human ? "text-primary" : "text-ai"}>{verb}</span>
      <span
        className={thinking ? "text-shimmer animate-shimmer font-sans text-body-sm italic" : "min-w-0 truncate text-muted-foreground"}
        style={thinking ? { animationDelay: `${at}ms`, animationIterationCount: 2 } : undefined}
      >
        {object}
      </span>
      {meta && <span className="hidden text-right text-muted-foreground sm:block">{meta}</span>}
    </li>
  );
}

function Diff() {
  return (
    <div className="mt-4 overflow-x-auto border border-border bg-background font-mono text-code" aria-label="Changes kairos-ds init will make">
      {[
        { file: "package.json", lines: [["+", '"@kairos-ds/tokens": "^0.1.0",'], ["+", '"tailwind-merge": "^3.0.0"']] },
        { file: "app/globals.css", lines: [[" ", '@import "tailwindcss";'], ["+", '@import "@kairos-ds/tokens/theme.css";']] },
        { file: "kairos.json", lines: [["+", '{ "aliases": { "components": "@/components/ui" } }']] },
        { file: "lib/utils.ts", lines: [["+", "export function cn(...inputs: ClassValue[]) { … }"]] },
      ].map(({ file, lines }) => (
        <div key={file} className="border-b border-border last:border-0">
          <div className="px-3 py-1.5 text-overline uppercase text-muted-foreground">{file}</div>
          {lines.map(([sign, text]) => (
            <div key={text} className={`flex gap-3 px-3 py-0.5 ${sign === "+" ? "bg-success/10" : ""}`}>
              <span aria-hidden className={sign === "+" ? "text-success" : "text-muted-foreground"}>{sign}</span>
              <span className="sr-only">{sign === "+" ? "added:" : "unchanged:"}</span>
              <span className="whitespace-pre">{text}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
