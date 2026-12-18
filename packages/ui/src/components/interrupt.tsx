"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { PauseIcon, PlayIcon, StopIcon } from "../lib/icons.tsx";
import { StatusGlyph } from "../lib/status.tsx";
import { formatDuration } from "../lib/time.ts";
import { Button } from "./button.tsx";
import { controlClasses } from "./input.tsx";
import { Elapsed } from "./elapsed.tsx";
import { Kbd } from "./kbd.tsx";

export type InterruptStatus = "running" | "paused" | "stopping" | "stopped";

export interface InterruptLabels {
  controls: string;
  stopped: string;
  /** "after 2m 14s". Default formats with formatDuration. */
  after: (ms: number) => string;
  pausedWaiting: string;
  stopping: string;
  /** Shown when no activity is given. */
  working: string;
  steer: string;
  resume: string;
  pause: string;
  stop: string;
  /** Escape's key cap. */
  escKey: string;
  steerLabel: string;
  steerPlaceholder: string;
  send: string;
  announcePaused: string;
  announceStopped: string;
  announceResumed: string;
  announceSent: string;
}

export const defaultInterruptLabels: InterruptLabels = {
  controls: "Agent controls",
  stopped: "Stopped",
  after: (ms) => `after ${formatDuration(ms)}`,
  pausedWaiting: "Paused, waiting for you",
  stopping: "Stopping",
  working: "Working",
  steer: "Steer",
  resume: "Resume",
  pause: "Pause",
  stop: "Stop",
  escKey: "Esc",
  steerLabel: "Tell the agent what to change",
  steerPlaceholder: "Tell the agent what to change, it keeps going",
  send: "Send",
  announcePaused: "Agent paused. It is waiting for you.",
  announceStopped: "Agent stopped",
  announceResumed: "Agent resumed",
  announceSent: "Instruction sent",
};

export interface InterruptProps extends Omit<React.ComponentProps<"section">, "onPause"> {
  status: InterruptStatus;
  /** What the agent is doing now, in a few words. */
  activity?: React.ReactNode;
  /** When the run started: drives the elapsed time. */
  startedAt?: Date | number;
  /** When it was paused: drives "paused for". */
  pausedAt?: Date | number;
  /** Total run time once stopped, in ms. */
  duration?: number;
  onStop?: () => void;
  onPause?: () => void;
  onResume?: () => void;
  /** Send a correction without stopping. Shows the Steer control when set. */
  onSteer?: (instruction: string) => void;
  /** What Escape does anywhere on the page while the agent runs. Default "stop". */
  escapeAction?: "stop" | "pause" | "none";
  /** Every string, for translation. Defaults in defaultInterruptLabels. */
  labels?: Partial<InterruptLabels>;
}

function isEditable(el: EventTarget | null) {
  if (!(el instanceof HTMLElement)) return false;
  return el.isContentEditable || el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT";
}

/**
 * The person's hand on the brake. Stop, pause or steer a running agent at
 * any time; Escape stops it from anywhere on the page. Paused is a human
 * moment: the agent is waiting on the person.
 */
export function Interrupt({
  status,
  activity,
  startedAt,
  pausedAt,
  duration,
  onStop,
  onPause,
  onResume,
  onSteer,
  escapeAction = "stop",
  labels: labelsProp,
  className,
  ...props
}: InterruptProps) {
  const t = { ...defaultInterruptLabels, ...labelsProp };
  const wording = React.useRef(t);
  // Read by effects and callbacks; updated after render, never during it.
  React.useLayoutEffect(() => {
    wording.current = t;
  });
  const [steering, setSteering] = React.useState(false);
  const [instruction, setInstruction] = React.useState("");
  const steerRef = React.useRef<HTMLButtonElement>(null);
  const restoreSteer = React.useRef(false);
  const inputId = React.useId();
  const ref = React.useRef<HTMLElement>(null);

  const handlers = React.useRef({ onStop, onPause });
  React.useLayoutEffect(() => {
    handlers.current = { onStop, onPause };
  });

  React.useEffect(() => {
    if (escapeAction === "none" || (status !== "running" && status !== "paused")) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || event.repeat) return;
      if (isEditable(event.target) && !ref.current?.contains(event.target as Node)) return;
      // Escape belongs to whatever is open first: a dialog, a menu, a listbox or combobox popup, any popover.
      if (
        document.querySelector(
          "[role=dialog][data-state=open], [role=alertdialog][data-state=open], [role=menu][data-state=open], [role=listbox][data-state=open], [role=combobox][aria-expanded=true], [data-radix-popper-content-wrapper]",
        )
      )
        return;
      if (escapeAction === "pause" && status === "running") handlers.current.onPause?.();
      else handlers.current.onStop?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [escapeAction, status]);

  const previous = React.useRef(status);
  React.useEffect(() => {
    if (previous.current !== status) {
      if (status === "paused") announce(wording.current.announcePaused);
      else if (status === "stopped") announce(wording.current.announceStopped);
      else if (status === "running" && previous.current === "paused") announce(wording.current.announceResumed);
    }
    previous.current = status;
  }, [status]);

  React.useEffect(() => {
    if (!steering && restoreSteer.current) {
      restoreSteer.current = false;
      steerRef.current?.focus();
    }
  }, [steering]);

  const escHint = escapeAction === "stop" ? "stop" : escapeAction === "pause" && status === "running" ? "pause" : escapeAction === "pause" ? "stop" : undefined;

  if (status === "stopped") {
    return (
      <section ref={ref} data-slot="interrupt" data-status={status} aria-label={t.controls} className={cn("flex items-center gap-2 py-2 text-caption text-muted-foreground animate-morph", className)} {...props}>
        <StatusGlyph status="cancelled" label="" />
        <span className="font-medium text-foreground">{t.stopped}</span>
        {duration !== undefined ? <span className="before:mr-2 before:content-['·']">{t.after(duration)}</span> : null}
      </section>
    );
  }

  const paused = status === "paused";

  return (
    <section
      ref={ref}
      data-slot="interrupt"
      data-status={status}
      aria-label={t.controls}
      className={cn(
        "grid gap-2 rounded-2xl border py-2 pr-2 pl-4 transition-[background-color,border-color] motion-morph",
        // running is the agent's own work (green frame); paused is a person's moment
        paused ? "border-2 border-moment-border bg-moment-muted animate-snap-in" : "border-ai-border bg-card",
        className,
      )}
      {...props}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="flex min-w-0 flex-1 items-center gap-2">
          <StatusGlyph status={paused ? "waiting" : status === "stopping" ? "cancelled" : "running"} label="" />
          <span data-slot="interrupt-activity" className="min-w-0 truncate text-body-sm">
            {paused ? <span className="font-medium">{t.pausedWaiting}</span> : status === "stopping" ? t.stopping : (activity ?? t.working)}
          </span>
          {paused && pausedAt !== undefined ? <Elapsed since={pausedAt} className="shrink-0" /> : null}
          {!paused && startedAt !== undefined ? <Elapsed since={startedAt} className="shrink-0" /> : null}
        </span>
        <span className="flex flex-wrap items-center gap-1.5">
          {onSteer && !steering ? (
            <Button ref={steerRef} data-slot="interrupt-steer" size="sm" variant="ghost" aria-expanded={false} disabled={status === "stopping"} onClick={() => setSteering(true)}>
              {t.steer}
            </Button>
          ) : null}
          {paused ? (
            <Button data-slot="interrupt-resume" size="sm" onClick={onResume}>
              <PlayIcon aria-hidden="true" />
              {t.resume}
            </Button>
          ) : onPause ? (
            <Button data-slot="interrupt-pause" size="sm" variant="outline" disabled={status === "stopping"} onClick={onPause} aria-keyshortcuts={escHint === "pause" ? "Escape" : undefined}>
              <PauseIcon aria-hidden="true" />
              {t.pause}
              {escHint === "pause" ? <Kbd aria-hidden="true">{t.escKey}</Kbd> : null}
            </Button>
          ) : null}
          <Button
            data-slot="interrupt-stop"
            size="sm"
            variant="outline"
            pending={status === "stopping"}
            onClick={onStop}
            aria-keyshortcuts={escHint === "stop" ? "Escape" : undefined}
          >
            <StopIcon aria-hidden="true" />
            {t.stop}
            {escHint === "stop" ? <Kbd aria-hidden="true">{t.escKey}</Kbd> : null}
          </Button>
        </span>
      </div>
      {steering && onSteer ? (
        <form
          data-slot="interrupt-steer-form"
          className="flex animate-enter-content flex-wrap items-center gap-2 pb-1"
          onSubmit={(event) => {
            event.preventDefault();
            const text = instruction.trim();
            if (!text) return;
            onSteer(text);
            announce(t.announceSent);
            setInstruction("");
            restoreSteer.current = true;
            setSteering(false);
          }}
        >
          <label htmlFor={inputId} className="sr-only">
            {t.steerLabel}
          </label>
          <input
            id={inputId}
            autoFocus
            value={instruction}
            placeholder={t.steerPlaceholder}
            onChange={(event) => setInstruction(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                // Escape here closes the field; it does not stop the agent.
                event.preventDefault();
                event.nativeEvent.stopImmediatePropagation();
                restoreSteer.current = true;
                setSteering(false);
              }
            }}
            className={cn(controlClasses, "h-9 w-auto min-w-48 flex-1 px-3")}
          />
          <Button type="submit" size="sm" variant="secondary" disabled={!instruction.trim()}>
            {t.send}
          </Button>
        </form>
      ) : null}
    </section>
  );
}
