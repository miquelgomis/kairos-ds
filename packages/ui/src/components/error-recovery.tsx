"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { StatusGlyph, type ActivityStatus } from "../lib/status.tsx";
import { formatNumber } from "../lib/format.ts";
import { formatDuration } from "../lib/time.ts";
import { Button, type ButtonProps } from "./button.tsx";
import { controlClasses } from "./input.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Step, StepDescription, StepList, StepTitle } from "./step-list.tsx";

export type ErrorRecoveryStatus = "failed" | "retrying" | "resolved" | "handed-over";

/** Every string of ErrorRecovery and its parts. Children and part props still win. */
export interface ErrorRecoveryLabels {
  /** Announced when the failure appears; `title` is undefined without an ErrorRecoveryTitle. */
  announce: (title: string | undefined) => string;
  /** The header's overline per status. */
  status: Record<ErrorRecoveryStatus, string>;
  /** "Already tried · 3". `fmt` formats a number in the locale. */
  alreadyTried: (count: number, fmt: (n: number) => string) => string;
  /** Attempt durations. Default formatDuration. */
  duration: (ms: number) => string;
  retry: string;
  retryDifferently: string;
  instructionPlaceholder: string;
  retryWithThis: string;
  cancel: string;
  handover: string;
}

export const defaultErrorRecoveryLabels: ErrorRecoveryLabels = {
  announce: (title) => (title ? `Stopped: ${title}` : "The agent stopped and needs you"),
  status: { failed: "Stopped · needs you", retrying: "Retrying", resolved: "Recovered", "handed-over": "Handed over to you" },
  alreadyTried: (n, f) => `Already tried · ${f(n)}`,
  duration: formatDuration,
  retry: "Try again",
  retryDifferently: "Try differently",
  instructionPlaceholder: "What should the agent do differently?",
  retryWithThis: "Retry with this",
  cancel: "Cancel",
  handover: "I'll take it from here",
};

interface ErrorRecoveryContextValue {
  status: ErrorRecoveryStatus;
  titleId: string;
  causeId: string;
  /** ErrorRecoveryCause registers itself, so aria-describedby never points at a missing node. */
  setHasCause: (has: boolean) => void;
  labels: ErrorRecoveryLabels;
}

/** Labels from the surrounding ErrorRecovery, or the defaults. */
const useRecoveryLabels = () => React.useContext(ErrorRecoveryContext)?.labels ?? defaultErrorRecoveryLabels;

const ErrorRecoveryContext = React.createContext<ErrorRecoveryContextValue | null>(null);

function useErrorRecovery(part: string) {
  const ctx = React.useContext(ErrorRecoveryContext);
  if (!ctx) throw new Error(`<${part}> must be used inside <ErrorRecovery>`);
  return ctx;
}

export interface ErrorRecoveryProps extends React.ComponentProps<"section"> {
  status?: ErrorRecoveryStatus;
  /** Announce the failure when it appears. Default true. */
  announceFailure?: boolean;
  /** Every string of the parts, for translation. Defaults in defaultErrorRecoveryLabels. */
  labels?: Partial<Omit<ErrorRecoveryLabels, "status">> & { status?: Partial<ErrorRecoveryLabels["status"]> };
}

/**
 * The agent could not finish. It says what broke, what it already tried,
 * and offers the ways forward: try again, try differently, or hand over.
 */
export function ErrorRecovery({ status = "failed", announceFailure = true, labels: labelsProp, className, ...props }: ErrorRecoveryProps) {
  const labels = React.useMemo(
    () => ({ ...defaultErrorRecoveryLabels, ...labelsProp, status: { ...defaultErrorRecoveryLabels.status, ...labelsProp?.status } }),
    [labelsProp],
  );
  const wording = React.useRef(labels);
  // Read by effects and callbacks; updated after render, never during it.
  React.useLayoutEffect(() => {
    wording.current = labels;
  });
  const id = React.useId();
  const titleId = `${id}-title`;
  const causeId = `${id}-cause`;
  const ref = React.useRef<HTMLElement>(null);
  const [hasCause, setHasCause] = React.useState(false);
  React.useEffect(() => {
    if (status !== "failed" || !announceFailure) return;
    const title = ref.current?.querySelector(`[id="${titleId}"]`)?.textContent;
    announce(wording.current.announce(title ?? undefined));
  }, [status, announceFailure, titleId]);
  const value = React.useMemo(() => ({ status, titleId, causeId, setHasCause, labels }), [status, titleId, causeId, labels]);
  return (
    <ErrorRecoveryContext value={value}>
      <section
        ref={ref}
        data-slot="error-recovery"
        data-status={status}
        aria-labelledby={titleId}
        // Only while the cause is mounted and shown: it is hidden once resolved.
        aria-describedby={hasCause && status !== "resolved" ? causeId : undefined}
        className={cn(
          "grid gap-3 rounded-2xl border transition-[background-color,border-color,padding] motion-morph",
          // failed: a framed card that snaps in, outlined in the status colour (errors never spend pink)
          status === "failed" ? "border-2 border-destructive/60 bg-card p-5 shadow-sm animate-snap-in" : "border-border px-4 py-3",
          className,
        )}
        {...props}
      />
    </ErrorRecoveryContext>
  );
}

export function ErrorRecoveryHeader({ className, children, ...props }: React.ComponentProps<"div">) {
  const { status, labels } = useErrorRecovery("ErrorRecoveryHeader");
  const glyph: ActivityStatus = status === "failed" ? "error" : status === "retrying" ? "running" : status === "resolved" ? "success" : "waiting";
  return (
    <div data-slot="error-recovery-header" className={cn("flex flex-wrap items-center gap-2 text-overline text-muted-foreground", className)} {...props}>
      <StatusGlyph status={glyph} label="" />
      <span className={cn(status === "failed" && "text-destructive")}>{labels.status[status]}</span>
      {children ? <span className="ml-auto font-normal">{children}</span> : null}
    </div>
  );
}

/** What failed, in the human voice: "The checkout page did not load". */
export function ErrorRecoveryTitle({ className, ...props }: React.ComponentProps<"h3">) {
  const { titleId, status } = useErrorRecovery("ErrorRecoveryTitle");
  return (
    <h3
      data-slot="error-recovery-title"
      id={titleId}
      className={cn(
        "font-display text-heading-3 text-balance transition-[color] motion-morph",
        status !== "failed" && "font-sans text-body font-medium text-muted-foreground animate-morph",
        className,
      )}
      {...props}
    />
  );
}

export interface ErrorRecoveryCauseProps extends React.ComponentProps<"div"> {
  /** Raw error, shown in mono under the explanation. */
  error?: React.ReactNode;
}

/** Why, as far as the agent can tell. Say when the cause is a guess. */
export function ErrorRecoveryCause({ error, className, children, ...props }: ErrorRecoveryCauseProps) {
  const { causeId, status, setHasCause } = useErrorRecovery("ErrorRecoveryCause");
  React.useLayoutEffect(() => {
    setHasCause(true);
    return () => setHasCause(false);
  }, [setHasCause]);
  return (
    <div data-slot="error-recovery-cause" id={causeId} hidden={status === "resolved"} className={cn("grid max-w-prose gap-2 text-body-sm", className)} {...props}>
      {children ? <p className="text-pretty text-muted-foreground">{children}</p> : null}
      {error ? (
        <pre className="overflow-x-auto rounded-lg bg-destructive/10 px-3 py-2.5 font-mono text-code whitespace-pre-wrap text-destructive">{error}</pre>
      ) : null}
    </div>
  );
}

export interface ErrorRecoveryAttempt {
  label: React.ReactNode;
  status?: ActivityStatus;
  /** ms */
  duration?: number;
  detail?: React.ReactNode;
}

export interface ErrorRecoveryAttemptsProps extends React.ComponentProps<"div"> {
  attempts: readonly ErrorRecoveryAttempt[];
}

/** What the agent already tried, so the person does not repeat it. */
export function ErrorRecoveryAttempts({ attempts, className, ...props }: ErrorRecoveryAttemptsProps) {
  const id = React.useId();
  const { status, labels } = useErrorRecovery("ErrorRecoveryAttempts");
  const { locale } = useLocale();
  if (attempts.length === 0 || status === "resolved") return null;
  return (
    <div data-slot="error-recovery-attempts" className={cn("grid gap-2", className)} {...props}>
      <p id={id} className="text-label text-foreground tabular-nums">
        {labels.alreadyTried(attempts.length, (n) => formatNumber(n, locale))}
      </p>
      <StepList aria-labelledby={id}>
        {attempts.map((a, i) => (
          <Step key={i} status={a.status ?? "error"}>
            <StepTitle className="flex items-baseline gap-2">
              <span className="min-w-0">{a.label}</span>
              {a.duration !== undefined ? <span className="ml-auto shrink-0 font-mono text-caption tabular-nums text-muted-foreground">{labels.duration(a.duration)}</span> : null}
            </StepTitle>
            {a.detail ? <StepDescription>{a.detail}</StepDescription> : null}
          </Step>
        ))}
      </StepList>
    </div>
  );
}

export function ErrorRecoveryActions({ className, children, ...props }: React.ComponentProps<"div">) {
  const { status } = useErrorRecovery("ErrorRecoveryActions");
  if (status !== "failed") return null;
  return (
    <div data-slot="error-recovery-actions" className={cn("flex flex-wrap items-start gap-2 pt-1 stagger [&>*]:animate-enter-content", className)} {...props}>
      {children}
    </div>
  );
}

/** Try the same thing again. The primary answer when the cause looks transient. */
export function ErrorRecoveryRetry({ children, ...props }: ButtonProps) {
  const labels = useRecoveryLabels();
  return (
    <Button data-slot="error-recovery-retry" {...props}>
      {children ?? labels.retry}
    </Button>
  );
}

export interface ErrorRecoveryRetryWithChangesProps extends Omit<ButtonProps, "onSubmit"> {
  /** Called with the person's instruction. */
  onSubmit: (instruction: string) => void;
  placeholder?: string;
}

/** Opens an inline field for a new instruction: "Use the staging database instead". */
export function ErrorRecoveryRetryWithChanges({
  onSubmit,
  placeholder: placeholderProp,
  children,
  variant = "outline",
  ...props
}: ErrorRecoveryRetryWithChangesProps) {
  const labels = useRecoveryLabels();
  const placeholder = placeholderProp ?? labels.instructionPlaceholder;
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState("");
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const restore = React.useRef(false);
  const inputId = React.useId();
  React.useEffect(() => {
    if (!open && restore.current) {
      restore.current = false;
      triggerRef.current?.focus();
    }
  }, [open]);
  if (!open) {
    return (
      <Button ref={triggerRef} data-slot="error-recovery-retry-with-changes" variant={variant} aria-expanded={false} {...props} onClick={(event) => {
          props.onClick?.(event);
          if (!event.defaultPrevented) setOpen(true);
        }}>
        {children ?? labels.retryDifferently}
      </Button>
    );
  }
  return (
    <form
      data-slot="error-recovery-instruction"
      className="flex w-full basis-full animate-enter-content flex-wrap items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!text.trim()) return;
        onSubmit(text.trim());
        // The form unmounts with the focused field: hand focus back to the trigger, as Escape and Cancel do.
        restore.current = true;
        setOpen(false);
        setText("");
      }}
    >
      <label htmlFor={inputId} className="sr-only">{placeholder}</label>
      <input
        id={inputId}
        autoFocus
        value={text}
        placeholder={placeholder}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            restore.current = true;
            setOpen(false);
          }
        }}
        className={cn(controlClasses, "h-9 w-auto min-w-48 flex-1 px-3")}
      />
      <Button type="submit" disabled={!text.trim()}>
        {labels.retryWithThis}
      </Button>
      <Button
        type="button"
        variant="ghost"
        onClick={() => {
          restore.current = true;
          setOpen(false);
        }}
      >
        {labels.cancel}
      </Button>
    </form>
  );
}

/** Stop the agent and give the task to the person, with everything done so far. */
export function ErrorRecoveryHandover({ children, variant = "ghost", ...props }: ButtonProps) {
  const labels = useRecoveryLabels();
  return (
    <Button data-slot="error-recovery-handover" variant={variant} {...props}>
      {children ?? labels.handover}
    </Button>
  );
}
