"use client";

import * as React from "react";
import { Collapsible as CollapsiblePrimitive } from "radix-ui";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { ChevronDownIcon, EyeOffIcon, PhoneIcon, PhoneOffIcon, VolumeIcon } from "../lib/icons.tsx";
import { StatusGlyph, type ActivityStatus } from "../lib/status.tsx";
import {
  describeHumanCall,
  maskPhone,
  phoneCountry,
  splitConfidential,
  type HumanCallData,
  type HumanCallOption,
  type HumanCallStatus as CallStatus,
} from "../lib/callhuman.ts";
import { describeDuration, isoDuration } from "../lib/time.ts";
import { Button, type ButtonProps } from "./button.tsx";
import { Elapsed } from "./elapsed.tsx";
import { Kbd } from "./kbd.tsx";

/* ------------------------------------------------------------------ */
/* Types and pure helpers live in lib/callhuman.ts (server-safe).        */
/* ------------------------------------------------------------------ */

export {
  describeHumanCall,
  fromCallHuman,
  maskPhone,
  phoneCountry,
  redactConfidential,
  splitConfidential,
} from "../lib/callhuman.ts";
export type {
  CallHumanCall,
  CallHumanCallRequest,
  CallHumanOption,
  CallHumanStatus,
  ConfidentialSegment,
  HumanCallAnswerMethod,
  HumanCallData,
  HumanCallOption,
} from "../lib/callhuman.ts";
/** Where a phone call stands. Declared here as well so the type and the <HumanCallStatus> part share one name. */
export type HumanCallStatus = CallStatus;

const toMs = (d?: Date | number) => (d === undefined ? undefined : typeof d === "number" ? d : d.getTime());

/** "0:24", "12:05". */
function formatClock(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** "in 4 min", "in 40 s", "now". */
function formatCountdown(ms: number) {
  if (ms <= 1000) return "now";
  const seconds = Math.ceil(ms / 1000);
  return seconds < 60 ? `in ${seconds} s` : `in ${Math.ceil(seconds / 60)} min`;
}

const noopSubscribe = () => () => {};

/**
 * The clock, re-read every second while `active`. Null on the server and in the hydrating
 * render: Next.js (cacheComponents) cannot prerender a Client Component that reads the clock
 * while it renders, and the server's instant would not match the browser's anyway.
 */
function useNow(active: boolean): number | null {
  const captured = React.useRef<number | null>(null);
  const hydratedNow = React.useSyncExternalStore(noopSubscribe, () => (captured.current ??= Date.now()), () => null);
  const [tickNow, setNow] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    // Catch up straight away when it starts ticking again.
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [active]);
  return tickNow ?? hydratedNow;
}

/* ------------------------------------------------------------------ */
/* Context                                                              */
/* ------------------------------------------------------------------ */

interface HumanCallContextValue extends HumanCallData {
  variant: "question" | "notification";
  headingId: string;
  setHasHeading: (value: boolean) => void;
  onCancel?: () => void;
  onRetry?: () => void;
}

const HumanCallContext = React.createContext<HumanCallContextValue | null>(null);

function useHumanCall(part: string) {
  const ctx = React.useContext(HumanCallContext);
  if (!ctx) throw new Error(`<${part}> must be used inside <HumanCall>`);
  return ctx;
}

const live = (status: HumanCallStatus) => status === "queued" || status === "in_progress";

/* ------------------------------------------------------------------ */
/* HumanCall                                                            */
/* ------------------------------------------------------------------ */

export interface HumanCallProps extends HumanCallData, Omit<React.ComponentProps<"section">, "onCancel"> {
  /** Called by HumanCallActions while the call is queued or in progress. */
  onCancel?: () => void;
  /** Called by HumanCallActions after no answer or a failure. */
  onRetry?: () => void;
  /** Announce status changes politely. Default true. Focus never moves. */
  announceChanges?: boolean;
}

/**
 * A phone call placed to get a person's decision: who is called, what they
 * hear, the menu they answer from, and where the call stands. Without
 * children it renders the full card from its props.
 */
export function HumanCall({
  status,
  variant = "question",
  callId,
  to,
  recipientName,
  country,
  message,
  options,
  optionId,
  optionLabel,
  answerMethod,
  transcript,
  attempt,
  maxAttempts,
  nextRetryAt,
  phase,
  startedAt,
  connectedAt,
  error,
  onCancel,
  onRetry,
  announceChanges = true,
  className,
  children,
  ...props
}: HumanCallProps) {
  const id = React.useId();
  const headingId = `${id}-heading`;
  const [hasHeading, setHasHeading] = React.useState(false);

  const data: HumanCallData = {
    status, variant, callId, to, recipientName, country, message, options, optionId, optionLabel, answerMethod,
    transcript, attempt, maxAttempts, nextRetryAt, phase, startedAt, connectedAt, error,
  };
  const sentence = describeHumanCall(data);

  // Speak each change once; the first render is what the person already sees.
  const spoken = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (spoken.current !== null && spoken.current !== sentence && announceChanges) {
      announce(`${recipientName ? `Call to ${recipientName}: ` : "Phone call: "}${sentence}`);
    }
    spoken.current = sentence;
  }, [sentence, announceChanges, recipientName]);

  const value: HumanCallContextValue = { ...data, variant, headingId, setHasHeading, onCancel, onRetry };

  return (
    <HumanCallContext value={value}>
      <section
        data-slot="human-call"
        data-status={status}
        data-variant={variant}
        data-phase={status === "in_progress" ? (phase ?? (connectedAt !== undefined ? "connected" : "ringing")) : undefined}
        aria-labelledby={hasHeading ? headingId : undefined}
        aria-label={hasHeading ? undefined : (props["aria-label"] ?? (recipientName ? `Phone call to ${recipientName}` : "Phone call"))}
        aria-busy={live(status) || undefined}
        className={cn(
          "grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 rounded-2xl border bg-card p-5 text-card-foreground",
          "transition-[border-color,background-color] motion-morph",
          status === "in_progress" ? "border-ai-border" : "border-border",
          className,
        )}
        {...props}
      >
        {children ?? (
          <>
            <HumanCallRecipient />
            <HumanCallStatus />
            <HumanCallMessage />
            {variant === "question" ? <HumanCallOptions /> : null}
            <HumanCallTranscript />
            <HumanCallActions />
          </>
        )}
      </section>
    </HumanCallContext>
  );
}

/* ------------------------------------------------------------------ */
/* Parts                                                                */
/* ------------------------------------------------------------------ */

export interface HumanCallRecipientProps extends React.ComponentProps<"div"> {
  /** Defaults to the HumanCall's recipientName. */
  name?: string;
  /** E.164 number. Defaults to the HumanCall's `to`. Always shown masked. */
  phone?: string;
  /** Defaults to the HumanCall's country, else inferred from the calling code. */
  country?: string;
  /** The small line above the name. Default "Asking by phone" or "Message by phone". */
  label?: React.ReactNode;
  /** Replaces the phone glyph: an avatar `<img>`, an SVG or an icon font span with `data-icon`. Decorative. */
  icon?: React.ReactNode;
}

/** Who is being called: name, masked number, country. Titles the card. */
export function HumanCallRecipient({ name, phone, country, label, icon, className, children, ...props }: HumanCallRecipientProps) {
  const ctx = useHumanCall("HumanCallRecipient");
  const number = phone ?? ctx.to;
  const masked = number ? maskPhone(number) : undefined;
  const place = country ?? ctx.country ?? (number ? phoneCountry(number) : undefined);
  const who = name ?? ctx.recipientName;
  const { setHasHeading } = ctx;
  React.useLayoutEffect(() => {
    setHasHeading(true);
    return () => setHasHeading(false);
  }, [setHasHeading]);
  const ended = ctx.status === "not_answered" || ctx.status === "failed" || ctx.status === "canceled";
  const Glyph = ended ? PhoneOffIcon : PhoneIcon;
  const tail = number ? number.replace(/[^\d]/g, "").slice(-3).split("").join(" ") : "";
  return (
    <div data-slot="human-call-recipient" className={cn("flex items-center gap-3", className)} {...props}>
      <span
        aria-hidden="true"
        className={cn(
          "grid size-10 shrink-0 place-content-center overflow-hidden rounded-full transition-colors motion-morph",
          "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-5 [&_img]:size-full [&_img]:object-cover",
          ctx.status === "in_progress" ? "bg-ai-muted text-ai" : "bg-raised text-foreground",
        )}
      >
        {icon ?? <Glyph />}
      </span>
      <div className="grid min-w-0 flex-1">
        <p className="text-overline text-muted-foreground">{label ?? (ctx.variant === "notification" ? "Message by phone" : "Asking by phone")}</p>
        <h3 id={ctx.headingId} className="truncate font-display text-heading-4 text-foreground">
          {who ?? masked ?? "Phone call"}
          {who && masked ? <span className="sr-only">, phone number ending in {tail}</span> : null}
        </h3>
        {masked || place ? (
          <p className="flex flex-wrap gap-x-2 text-caption text-muted-foreground">
            {masked && who ? <span aria-hidden="true" className="font-mono tabular-nums">{masked}</span> : null}
            {place ? <span className={cn(masked && who && "before:me-2 before:content-['·']")}>{place}</span> : null}
          </p>
        ) : null}
      </div>
      {children}
      {ctx.callId ? <span className="hidden shrink-0 self-start font-mono text-caption text-muted-foreground sm:inline">{ctx.callId}</span> : null}
    </div>
  );
}

/** Text with [[…]] values shown as a "hidden value" chip. The raw value never reaches the DOM. */
export function ConfidentialText({ text }: { text: string }) {
  return (
    <>
      {splitConfidential(text).map((segment, i) =>
        segment.type === "text" ? (
          <React.Fragment key={i}>{segment.value}</React.Fragment>
        ) : (
          <span
            key={i}
            data-slot="human-call-secret"
            className="mx-0.5 inline-flex items-center gap-1 rounded-full border border-dashed border-input bg-card px-2 align-[0.05em] text-caption leading-5 text-muted-foreground"
          >
            <EyeOffIcon aria-hidden="true" className="size-3" />
            <span aria-hidden="true">hidden value</span>
            <span className="sr-only">confidential value, spoken but not stored</span>
          </span>
        ),
      )}
    </>
  );
}

export interface HumanCallMessageProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The message as sent. Defaults to the HumanCall's `message`. */
  children?: string;
  /** Default "What they hear". */
  label?: React.ReactNode;
}

/** What is read aloud, with confidential values hidden. */
export function HumanCallMessage({ children, label = "What they hear", className, ...props }: HumanCallMessageProps) {
  const ctx = useHumanCall("HumanCallMessage");
  const text = children ?? ctx.message;
  if (!text) return null;
  return (
    <div data-slot="human-call-message" className={cn("grid gap-1.5", className)} {...props}>
      <p className="text-caption text-muted-foreground">{label}</p>
      <blockquote className="rounded-xl bg-raised px-4 py-3 text-body text-pretty text-foreground">
        <ConfidentialText text={text} />
      </blockquote>
    </div>
  );
}

function containsOption(option: HumanCallOption, id: string | null | undefined): boolean {
  if (!id) return false;
  return option.id === id || (option.options?.some((o) => containsOption(o, id)) ?? false);
}

export interface HumanCallOptionsProps extends React.ComponentProps<"div"> {
  /** Defaults to the HumanCall's `options`. */
  options?: readonly HumanCallOption[];
  /** Show each option's reply. Default true. */
  showReplies?: boolean;
  /** Default "Their options". */
  label?: React.ReactNode;
}

/** The phone menu as keys 1–9. After an answer the chosen option is marked. */
export function HumanCallOptions({ options: optionsProp, showReplies = true, label = "Their options", className, ...props }: HumanCallOptionsProps) {
  const ctx = useHumanCall("HumanCallOptions");
  const options = optionsProp ?? ctx.options;
  if (!options || options.length === 0) return null;
  const answered = ctx.status === "answered";
  const chosenId = answered ? ctx.optionId : null;

  const renderMenu = (menu: readonly HumanCallOption[], depth: number) => (
    <ol
      data-slot={depth === 0 ? "human-call-menu" : "human-call-submenu"}
      className={cn("grid gap-1", depth > 0 && "ms-4 mt-1 border-s-2 border-foreground/15 ps-3")}
    >
      {menu.slice(0, 9).map((option, index) => {
        const chosen = !!chosenId && option.id === chosenId;
        const onPath = !chosen && !!option.options && containsOption(option, chosenId);
        return (
          <li
            key={option.id ?? `${depth}-${index}`}
            data-slot="human-call-option"
            data-chosen={chosen || undefined}
            data-on-path={onPath || undefined}
            className={cn(
              "grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 rounded-lg px-2 py-1.5 transition-colors motion-morph",
              chosen && "bg-highlight text-highlight-foreground animate-snap-in",
              answered && chosenId && !chosen && !onPath && "text-muted-foreground",
            )}
          >
            <Kbd aria-hidden="true" className={cn("mt-px", chosen && "border-highlight-foreground/40")}>
              {index + 1}
            </Kbd>
            <div className="grid min-w-0 gap-0.5">
              <span className="text-label">
                <span className="sr-only">Key {index + 1}: </span>
                {option.label}
                {option.options ? <span className="ms-2 text-caption font-normal text-muted-foreground">opens a menu</span> : null}
                {chosen ? <span className="ms-2 text-caption font-semibold">Chosen</span> : null}
              </span>
              {showReplies && option.reply ? (
                <span
                  data-slot="human-call-option-reply"
                  className={cn("flex items-start gap-1.5 text-body-sm", chosen ? "text-highlight-foreground" : "text-muted-foreground")}
                >
                  <VolumeIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                  <span>
                    <span className="sr-only">{chosen ? "Read back: " : "Then says: "}</span>
                    <ConfidentialText text={option.reply} />
                  </span>
                </span>
              ) : null}
              {option.options ? (
                <>
                  {renderMenu(option.options, depth + 1)}
                  <span className="ms-4 flex items-center gap-3 ps-5 pt-0.5 text-caption text-muted-foreground">
                    <Kbd aria-hidden="true">0</Kbd>
                    <span>
                      <span className="sr-only">Key 0: </span>Back to the first menu
                    </span>
                  </span>
                </>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );

  return (
    <div data-slot="human-call-options" className={cn("grid gap-1.5", className)} {...props}>
      <p className="text-caption text-muted-foreground">{label}</p>
      {renderMenu(options, 0)}
    </div>
  );
}

const glyphFor = (ctx: HumanCallData): ActivityStatus => {
  switch (ctx.status) {
    case "queued":
      return "pending";
    case "in_progress":
      return "running";
    case "answered":
      return "success";
    case "not_answered":
      return ctx.nextRetryAt !== undefined ? "pending" : "cancelled";
    case "failed":
      return "error";
    case "canceled":
      return "cancelled";
  }
};

/** A clock that reads "0:24" and speaks "24 seconds". */
function Clock({ since, now }: { since: number; now: number | null }) {
  // 0:00 until the clock is known after hydration.
  const ms = now === null ? 0 : now - since;
  return (
    <time dateTime={isoDuration(ms)} aria-label={describeDuration(ms)} suppressHydrationWarning className="font-mono tabular-nums">
      {formatClock(ms)}
    </time>
  );
}

/** A countdown that reads "in 4 min". */
function Countdown({ at, now }: { at: number; now: number | null }) {
  // Empty until the clock is known after hydration.
  return (
    <time dateTime={new Date(at).toISOString()} suppressHydrationWarning>
      {now === null ? null : formatCountdown(at - now)}
    </time>
  );
}

/**
 * One calm line for where the call stands: "Ringing… 12 s", "On the call · 0:24",
 * "Answered by keypad: Confirm", "No answer after 3 attempts".
 */
export function HumanCallStatus({ className, children, ...props }: React.ComponentProps<"p">) {
  const ctx = useHumanCall("HumanCallStatus");
  const startedAt = toMs(ctx.startedAt);
  const connectedAt = toMs(ctx.connectedAt);
  const nextRetryAt = toMs(ctx.nextRetryAt);
  const ticking = live(ctx.status) || nextRetryAt !== undefined;
  const now = useNow(ticking);
  const phase = ctx.phase ?? (connectedAt !== undefined ? "connected" : startedAt !== undefined ? "ringing" : undefined);

  let main: React.ReactNode = describeHumanCall(ctx);
  const extra: React.ReactNode[] = [];
  const attempts = ctx.attempt && ctx.maxAttempts && ctx.maxAttempts > 1 ? `Attempt ${ctx.attempt} of ${ctx.maxAttempts}` : null;

  switch (ctx.status) {
    case "queued":
      if (nextRetryAt !== undefined) {
        main = "No answer yet";
        extra.push(<span key="next">next try <Countdown at={nextRetryAt} now={now} /></span>);
      }
      if (attempts) extra.push(<span key="attempt">{attempts}</span>);
      break;
    case "in_progress":
      if (phase === "connected") {
        main = "On the call";
        if (connectedAt !== undefined) extra.push(<Clock key="clock" since={connectedAt} now={now} />);
      } else {
        main = phase === "ringing" ? "Ringing…" : "Calling…";
        if (startedAt !== undefined) main = <>{main} <Elapsed since={startedAt} className="text-inherit" /></>;
      }
      if (attempts) extra.push(<span key="attempt">{attempts}</span>);
      break;
    case "answered":
      if (ctx.variant === "question" && ctx.optionLabel) {
        main = (
          <>
            Answered{ctx.answerMethod ? ` by ${ctx.answerMethod}` : ""}: <strong className="font-semibold">{ctx.optionLabel}</strong>
          </>
        );
      }
      break;
    case "not_answered":
      if (nextRetryAt !== undefined) extra.push(<span key="next">next try <Countdown at={nextRetryAt} now={now} /></span>);
      break;
  }

  return (
    <p
      data-slot="human-call-status"
      data-status={ctx.status}
      className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-body-sm text-muted-foreground", className)}
      {...props}
    >
      <StatusGlyph status={glyphFor(ctx)} label="" />
      <span className={cn("text-foreground", ctx.status === "failed" && "text-destructive")}>{main}</span>
      {extra.map((node, i) => (
        <React.Fragment key={i}>
          <span aria-hidden="true">·</span>
          {node}
        </React.Fragment>
      ))}
      {children}
    </p>
  );
}

export interface HumanCallTranscriptProps extends React.ComponentProps<typeof CollapsiblePrimitive.Root> {
  /** Defaults to the HumanCall's transcript. */
  transcript?: string | null;
  label?: string;
  openLabel?: string;
}

/** What the person said, when they answered by voice. Collapsed by default. */
export function HumanCallTranscript({
  transcript: transcriptProp,
  label = "Show what they said",
  openLabel = "Hide what they said",
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  className,
  ...props
}: HumanCallTranscriptProps) {
  const ctx = useHumanCall("HumanCallTranscript");
  const transcript = transcriptProp ?? ctx.transcript;
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  if (!transcript) return null;
  return (
    <CollapsiblePrimitive.Root
      data-slot="human-call-transcript"
      data-state={open ? "open" : "closed"}
      open={open}
      onOpenChange={(next) => {
        setUncontrolled(next);
        onOpenChange?.(next);
      }}
      className={cn("grid gap-2", className)}
      {...props}
    >
      <CollapsiblePrimitive.Trigger className="inline-flex w-fit items-center gap-1 rounded-full text-label text-muted-foreground pressable hover:text-foreground focus-ring">
        {open ? openLabel : label}
        <ChevronDownIcon aria-hidden="true" className={cn("size-3.5 transition-[rotate] motion-release", open && "rotate-180")} />
      </CollapsiblePrimitive.Trigger>
      <CollapsiblePrimitive.Content className="data-[state=open]:animate-enter-content">
        <blockquote className="border-s-4 border-foreground/15 ps-3 text-body text-pretty text-foreground">“{transcript}”</blockquote>
        <p className="mt-1 ps-3.5 text-caption text-muted-foreground">Speech-to-text, as heard</p>
      </CollapsiblePrimitive.Content>
    </CollapsiblePrimitive.Root>
  );
}

export interface HumanCallActionsProps extends React.ComponentProps<"div"> {
  cancelLabel?: string;
  /** Default "Call again" after no answer, "Try again" after a failure. */
  retryLabel?: string;
  cancelProps?: ButtonProps;
  retryProps?: ButtonProps;
}

/**
 * "Cancel call" while queued or in progress; "Call again" or "Try again" once
 * the call ended without an answer. Renders nothing when there is nothing to do.
 */
export function HumanCallActions({ cancelLabel = "Cancel call", retryLabel, cancelProps, retryProps, className, children, ...props }: HumanCallActionsProps) {
  const ctx = useHumanCall("HumanCallActions");
  const canCancel = live(ctx.status) && !!ctx.onCancel;
  const canRetry = (ctx.status === "not_answered" || ctx.status === "failed") && !!ctx.onRetry;
  if (!canCancel && !canRetry && !children) return null;
  return (
    <div data-slot="human-call-actions" className={cn("flex flex-wrap items-center gap-2", className)} {...props}>
      {canCancel ? (
        <Button data-slot="human-call-cancel" size="sm" variant="outline" onClick={ctx.onCancel} {...cancelProps}>
          {cancelLabel}
        </Button>
      ) : null}
      {canRetry ? (
        <Button data-slot="human-call-retry" size="sm" onClick={ctx.onRetry} {...retryProps}>
          <PhoneIcon aria-hidden="true" />
          {retryLabel ?? (ctx.status === "failed" ? "Try again" : "Call again")}
        </Button>
      ) : null}
      {children}
    </div>
  );
}
