"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { StatusGlyph, type ActivityStatus } from "../lib/status.tsx";
import { formatDuration } from "../lib/time.ts";
import { Button, type ButtonProps } from "./button.tsx";
import { controlClasses } from "./input.tsx";
import { Step, StepDescription, StepList, StepTitle } from "./step-list.tsx";

export type ErrorRecoveryStatus = "failed" | "retrying" | "resolved" | "handed-over";

interface ErrorRecoveryContextValue {
  status: ErrorRecoveryStatus;
  titleId: string;
  causeId: string;
}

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
}

/**
 * The agent could not finish. It says what broke, what it already tried,
 * and offers the ways forward: try again, try differently, or hand over.
 */
export function ErrorRecovery({ status = "failed", announceFailure = true, className, ...props }: ErrorRecoveryProps) {
  const id = React.useId();
  const titleId = `${id}-title`;
  const causeId = `${id}-cause`;
  const ref = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    if (status !== "failed" || !announceFailure) return;
    const title = ref.current?.querySelector(`[id="${titleId}"]`)?.textContent;
    announce(title ? `Stopped: ${title}` : "The agent stopped and needs you");
  }, [status, announceFailure, titleId]);
  const value = React.useMemo(() => ({ status, titleId, causeId }), [status, titleId, causeId]);
  return (
    <ErrorRecoveryContext value={value}>
      <section
        ref={ref}
        data-slot="error-recovery"
        data-status={status}
        aria-labelledby={titleId}
        aria-describedby={causeId}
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

const overline: Record<ErrorRecoveryStatus, string> = {
  failed: "Stopped · needs you",
  retrying: "Retrying",
  resolved: "Recovered",
  "handed-over": "Handed over to you",
};

export function ErrorRecoveryHeader({ className, children, ...props }: React.ComponentProps<"div">) {
  const { status } = useErrorRecovery("ErrorRecoveryHeader");
  const glyph: ActivityStatus = status === "failed" ? "error" : status === "retrying" ? "running" : status === "resolved" ? "success" : "waiting";
  return (
    <div data-slot="error-recovery-header" className={cn("flex flex-wrap items-center gap-2 text-overline text-muted-foreground", className)} {...props}>
      <StatusGlyph status={glyph} label="" />
      <span className={cn(status === "failed" && "text-destructive")}>{overline[status]}</span>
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
  const { causeId, status } = useErrorRecovery("ErrorRecoveryCause");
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
  const { status } = useErrorRecovery("ErrorRecoveryAttempts");
  if (attempts.length === 0 || status === "resolved") return null;
  return (
    <div data-slot="error-recovery-attempts" className={cn("grid gap-2", className)} {...props}>
      <p id={id} className="text-label text-foreground tabular-nums">
        Already tried · {attempts.length}
      </p>
      <StepList aria-labelledby={id}>
        {attempts.map((a, i) => (
          <Step key={i} status={a.status ?? "error"}>
            <StepTitle className="flex items-baseline gap-2">
              <span className="min-w-0">{a.label}</span>
              {a.duration !== undefined ? <span className="ml-auto shrink-0 font-mono text-caption tabular-nums text-muted-foreground">{formatDuration(a.duration)}</span> : null}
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
export function ErrorRecoveryRetry({ children = "Try again", ...props }: ButtonProps) {
  return <Button data-slot="error-recovery-retry" {...props}>{children}</Button>;
}

export interface ErrorRecoveryRetryWithChangesProps extends Omit<ButtonProps, "onSubmit"> {
  /** Called with the person's instruction. */
  onSubmit: (instruction: string) => void;
  placeholder?: string;
}

/** Opens an inline field for a new instruction: "Use the staging database instead". */
export function ErrorRecoveryRetryWithChanges({
  onSubmit,
  placeholder = "What should the agent do differently?",
  children = "Try differently",
  variant = "outline",
  ...props
}: ErrorRecoveryRetryWithChangesProps) {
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
      <Button ref={triggerRef} data-slot="error-recovery-retry-with-changes" variant={variant} aria-expanded={false} onClick={() => setOpen(true)} {...props}>
        {children}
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
      <Button type="submit" disabled={!text.trim()}>Retry with this</Button>
      <Button
        type="button"
        variant="ghost"
        onClick={() => {
          restore.current = true;
          setOpen(false);
        }}
      >
        Cancel
      </Button>
    </form>
  );
}

/** Stop the agent and give the task to the person, with everything done so far. */
export function ErrorRecoveryHandover({ children = "I'll take it from here", variant = "ghost", ...props }: ButtonProps) {
  return <Button data-slot="error-recovery-handover" variant={variant} {...props}>{children}</Button>;
}
