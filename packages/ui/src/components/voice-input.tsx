"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { CloseIcon, MicIcon, StopIcon } from "../lib/icons.tsx";
import { Elapsed } from "./elapsed.tsx";

export type VoiceInputStatus = "idle" | "recording" | "transcribing";

export interface VoiceInputLabels {
  dictate: string;
  stopAndTranscribe: string;
  transcribing: string;
  discard: string;
  announceRecording: string;
  announceTranscribing: string;
  announceReady: string;
  announceDiscarded: string;
}

export const defaultVoiceInputLabels: VoiceInputLabels = {
  dictate: "Dictate",
  stopAndTranscribe: "Stop and transcribe",
  transcribing: "Transcribing",
  discard: "Discard recording",
  announceRecording: "Recording. Press Escape to discard.",
  announceTranscribing: "Recording stopped. Transcribing.",
  announceReady: "Transcription ready",
  announceDiscarded: "Recording discarded",
};

export interface VoiceInputProps extends Omit<React.ComponentProps<"div">, "children"> {
  status: VoiceInputStatus;
  /** Input level, 0–1, from your audio analyser. Drawn as a short history, newest on the right. */
  level?: number;
  /** When recording (or transcribing) began. Defaults to the moment the status changed. */
  startedAt?: Date | number;
  onStart?: () => void;
  /** Stop and keep the recording: the app transcribes it. */
  onStop?: () => void;
  /** Stop and throw the recording away. Escape does the same while recording. */
  onCancel?: () => void;
  /** Number of level bars. Default 16. */
  bars?: number;
  disabled?: boolean;
  /** Replaces the microphone glyph. Any icon source (SVG, `data-icon` span, `<img>`). */
  micIcon?: React.ReactNode;
  /** Replaces the stop glyph shown while recording. */
  stopIcon?: React.ReactNode;
  /** Every string, for translation. Defaults in defaultVoiceInputLabels. */
  labels?: Partial<VoiceInputLabels>;
}

const noopSubscribe = () => () => {};

/**
 * The time `key` last changed (first read: now). The clock is read in getSnapshot, not in render,
 * and never on the server: null there and in the hydrating render, since Next.js (cacheComponents)
 * cannot prerender a Client Component that reads the clock while it renders.
 */
function useChangedAt(key: unknown): number | null {
  const last = React.useRef<{ key: unknown; at: number } | null>(null);
  const read = () => {
    if (!last.current || !Object.is(last.current.key, key)) last.current = { key, at: Date.now() };
    return last.current.at;
  };
  return React.useSyncExternalStore(noopSubscribe, read, () => null);
}

/**
 * Dictation for a prompt. It never touches the microphone itself: you
 * pass the status and the live level, it draws a record control, the
 * elapsed time and a short level history, so the person can see they are
 * being heard. While recording, the dot is the one pink mark: a person is
 * speaking.
 */
export function VoiceInput({
  status,
  level = 0,
  startedAt,
  onStart,
  onStop,
  onCancel,
  bars: barsProp = 16,
  disabled,
  micIcon,
  stopIcon,
  labels: labelsProp,
  className,
  onKeyDown,
  ...props
}: VoiceInputProps) {
  const t = { ...defaultVoiceInputLabels, ...labelsProp };
  // A negative, fractional or non-finite count would throw a RangeError in Array(); keep 1–256 bars.
  const bars = Number.isFinite(barsProp) ? Math.min(256, Math.max(1, Math.floor(barsProp))) : 16;
  const wording = React.useRef(t);
  // Read by effects and callbacks; updated after render, never during it.
  React.useLayoutEffect(() => {
    wording.current = t;
  });
  const [history, setHistory] = React.useState<number[]>(() => Array(bars).fill(0));
  // When the status last changed: the timer counts from there.
  const since = useChangedAt(status);
  const [prevStatus, setPrevStatus] = React.useState(status);
  if (status !== prevStatus) {
    setPrevStatus(status);
    if (status === "recording") setHistory(Array(bars).fill(0));
  }

  const previous = React.useRef(status);
  React.useEffect(() => {
    if (previous.current === status) return;
    const w = wording.current;
    if (status === "recording") announce(w.announceRecording);
    else if (status === "transcribing") announce(w.announceTranscribing);
    else if (previous.current === "transcribing") announce(w.announceReady);
    else if (previous.current === "recording") announce(w.announceDiscarded);
    previous.current = status;
  }, [status, bars]);

  // Sample the level at most ~12 times a second, so the history reads as time.
  const lastSample = React.useRef(0);
  React.useEffect(() => {
    if (status !== "recording") return;
    const now = performance.now();
    if (now - lastSample.current < 80) return;
    lastSample.current = now;
    setHistory((h) => [...h.slice(-(bars - 1)), Math.min(1, Math.max(0, Number.isFinite(level) ? level : 0))]);
  }, [level, status, bars]);

  // Before hydration the start is unknown, and Elapsed reads 0 until then whatever it is given.
  const begin = startedAt ?? since ?? 0;
  const recording = status === "recording";
  const transcribing = status === "transcribing";
  const mainRef = React.useRef<HTMLButtonElement>(null);

  return (
    <div
      data-slot="voice-input"
      data-status={status}
      className={cn("inline-flex h-9 items-center gap-1 rounded-full", recording && "border border-border bg-card pr-0.5 pl-3 animate-snap-in", className)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!event.defaultPrevented && recording && event.key === "Escape" && onCancel) {
          event.preventDefault();
          onCancel();
        }
      }}
      {...props}
    >
      {recording ? (
        <>
          <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-primary" />
          <Elapsed since={begin} format="duration" className="min-w-10 font-mono text-caption text-foreground tabular-nums" />
          <span data-slot="voice-input-level" aria-hidden="true" className="mx-1 flex h-5 items-center gap-px">
            {history.map((v, i) => (
              <span
                key={i}
                className="h-full w-0.5 rounded-full bg-ai transition-[scale] motion-press"
                style={{ scale: `1 ${Math.max(0.1, v)}` }}
              />
            ))}
          </span>
          {onCancel ? (
            <VoiceButton
              label={t.discard}
              onClick={() => {
                onCancel();
                // The discard button leaves with the recording; keep focus on the record control.
                mainRef.current?.focus();
              }}
            >
              <CloseIcon />
            </VoiceButton>
          ) : null}
        </>
      ) : null}
      {transcribing ? (
        <span data-slot="voice-input-transcribing" className="inline-flex items-center gap-2 pl-2 text-body-sm text-muted-foreground">
          {t.transcribing}
          <Elapsed since={begin} className="text-inherit" />
        </span>
      ) : null}
      {/* One control throughout, so focus stays put as the state changes. */}
      <VoiceButton
        ref={mainRef}
        label={t.dictate}
        aria-pressed={recording}
        aria-disabled={transcribing || undefined}
        // disabled only stops a new recording from starting: one in progress can always be stopped.
        disabled={disabled && !recording}
        variant={recording ? "solid" : "ghost"}
        onClick={() => {
          if (transcribing) return;
          if (recording) onStop?.();
          else onStart?.();
        }}
        title={recording ? t.stopAndTranscribe : transcribing ? t.transcribing : t.dictate}
      >
        {recording ? (stopIcon ?? <StopIcon />) : (micIcon ?? <MicIcon />)}
      </VoiceButton>
    </div>
  );
}

interface VoiceButtonProps extends React.ComponentProps<"button"> {
  label: string;
  variant?: "ghost" | "solid";
}

function VoiceButton({ label, variant = "ghost", className, title, ...props }: VoiceButtonProps) {
  return (
    <button
      type="button"
      data-slot="voice-input-button"
      aria-label={label}
      title={title ?? label}
      className={cn(
        "aria-disabled:cursor-progress aria-disabled:opacity-50",
        "grid size-8 shrink-0 place-content-center rounded-full pressable focus-ring disabled:pointer-events-none disabled:opacity-50",
        variant === "ghost" ? "text-muted-foreground hover:bg-accent hover:text-foreground" : "bg-foreground text-background hover:bg-foreground/85",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_img]:size-4",
        className,
      )}
      {...props}
    />
  );
}
