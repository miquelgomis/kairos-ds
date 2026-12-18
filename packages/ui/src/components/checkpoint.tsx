"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { RestoreIcon } from "../lib/icons.tsx";
import { StatusGlyph } from "../lib/status.tsx";
import { formatTimecode } from "../lib/time.ts";
import { Button } from "./button.tsx";

export type CheckpointState = "idle" | "confirming" | "restoring" | "restored";

export interface CheckpointLabels {
  checkpoint: string;
  /** Default of restoreLabel. */
  restoreToHere: string;
  restoring: string;
  restored: string;
  confirmTitle: string;
  restore: string;
  keep: string;
  announceRestored: string;
  announceFailed: string;
}

export const defaultCheckpointLabels: CheckpointLabels = {
  checkpoint: "Checkpoint",
  restoreToHere: "Restore to here",
  restoring: "Restoring",
  restored: "Restored",
  confirmTitle: "Restore to this point?",
  restore: "Restore",
  keep: "Keep current state",
  announceRestored: "Restored to checkpoint",
  announceFailed: "Could not restore the checkpoint",
};

export interface CheckpointProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** What the state was at this point: "Before editing session.ts". */
  label: React.ReactNode;
  /** Position in the run, in ms from its start. Shown as a timecode. */
  at?: number;
  /** What restoring throws away: "3 files changed and 2 commands run after this point". */
  consequence?: React.ReactNode;
  /** Restore. Return a promise to show the restoring state until it settles. */
  onRestore?: () => void | Promise<void>;
  /** Controlled state. Leave unset to let the checkpoint manage its own confirm step. */
  state?: CheckpointState;
  onStateChange?: (state: CheckpointState) => void;
  /** Label of the restore button. Default "Restore to here". */
  restoreLabel?: string;
  /** Replaces the restore glyph on the button. Any icon source (SVG, `data-icon` span, `<img>`). */
  restoreIcon?: React.ReactNode;
  /** Every string, for translation. Defaults in defaultCheckpointLabels. */
  labels?: Partial<CheckpointLabels>;
}

/**
 * A marker in a run that can be returned to. Restoring discards later work,
 * so it asks once, inline, with the consequence in view.
 */
export function Checkpoint({
  label,
  at,
  consequence,
  onRestore,
  state: stateProp,
  onStateChange,
  restoreLabel: restoreLabelProp,
  restoreIcon,
  labels: labelsProp,
  className,
  ...props
}: CheckpointProps) {
  const t = { ...defaultCheckpointLabels, ...labelsProp };
  const restoreLabel = restoreLabelProp ?? t.restoreToHere;
  const [uncontrolled, setUncontrolled] = React.useState<CheckpointState>("idle");
  const state = stateProp ?? uncontrolled;
  const confirmRef = React.useRef<HTMLButtonElement>(null);
  const restoreRef = React.useRef<HTMLButtonElement>(null);
  const returnFocus = React.useRef(false);
  const labelId = React.useId();

  const set = (next: CheckpointState) => {
    setUncontrolled(next);
    onStateChange?.(next);
  };

  // Focus follows the person's own action: into the confirm step and back.
  React.useEffect(() => {
    if (state === "confirming") confirmRef.current?.focus();
    else if (state === "idle" && returnFocus.current) {
      returnFocus.current = false;
      restoreRef.current?.focus();
    }
  }, [state]);

  const confirm = async () => {
    set("restoring");
    try {
      await onRestore?.();
      set("restored");
      announce(t.announceRestored);
    } catch {
      // The confirm panel unmounts: focus goes back to "Restore to here", as on cancel.
      returnFocus.current = true;
      set("idle");
      announce(t.announceFailed);
    }
  };

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      data-slot="checkpoint"
      data-state={state}
      className={cn("grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 py-2", className)}
      onKeyDown={(event) => {
        if (event.key === "Escape" && state === "confirming") {
          event.preventDefault();
          event.stopPropagation();
          returnFocus.current = true;
          set("idle");
        }
      }}
      {...props}
    >
      <div className="flex min-h-9 items-center gap-3">
        <span
          aria-hidden="true"
          className={cn("size-3 shrink-0 rounded-full border-2 border-foreground/60", state === "restored" && "border-foreground bg-foreground animate-snap-in")}
        />
        <span id={labelId} className="flex min-w-0 shrink items-baseline gap-2 text-body-sm">
          <span className="shrink-0 text-caption font-semibold text-muted-foreground">{t.checkpoint}</span>
          <span className="min-w-0 truncate font-medium">{label}</span>
          {at !== undefined ? <span className="shrink-0 font-mono text-caption tabular-nums text-muted-foreground max-sm:hidden">{formatTimecode(at)}</span> : null}
        </span>
        {/* a visible track runs to the action, marking the point in the transcript */}
        <span aria-hidden="true" className="h-0.5 min-w-4 flex-1 rounded-full bg-foreground/15" />
        {state === "idle" ? (
          <Button
            ref={restoreRef}
            data-slot="checkpoint-restore"
            variant="ghost"
            size="sm"
            onClick={() => set("confirming")}
          >
            {restoreIcon ?? <RestoreIcon aria-hidden="true" />}
            <span className="max-sm:sr-only">{restoreLabel}</span>
          </Button>
        ) : null}
        {state === "restoring" ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 text-caption font-medium text-ai">
            <StatusGlyph status="running" label="" />
            {t.restoring}
          </span>
        ) : null}
        {state === "restored" ? (
          <span data-slot="checkpoint-record" className="inline-flex shrink-0 items-center gap-1.5 text-caption font-medium text-foreground">
            <StatusGlyph status="success" label="" />
            {t.restored}
          </span>
        ) : null}
      </div>
      {state === "confirming" || state === "restoring" ? (
        <div
          data-slot="checkpoint-confirm"
          className="grid gap-3 rounded-2xl border-2 border-moment-border bg-moment-muted p-4 shadow-sm animate-snap-in sm:ml-6"
        >
          <p className="font-display text-heading-4 text-balance">{t.confirmTitle}</p>
          {consequence ? <p className="max-w-prose text-body-sm text-pretty text-muted-foreground">{consequence}</p> : null}
          <div className="flex flex-wrap gap-2">
            <Button ref={confirmRef} data-slot="checkpoint-confirm-restore" size="sm" pending={state === "restoring"} onClick={confirm}>
              {t.restore}
            </Button>
            <Button
              data-slot="checkpoint-cancel"
              size="sm"
              variant="ghost"
              disabled={state === "restoring"}
              onClick={() => {
                returnFocus.current = true;
                set("idle");
              }}
            >
              {t.keep}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
