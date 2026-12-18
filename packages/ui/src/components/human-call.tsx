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
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";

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

// An invalid date (NaN, new Date("x")) counts as no date: it never reaches toISOString() or a timer.
const toMs = (d?: Date | number) => {
  const ms = d === undefined ? undefined : typeof d === "number" ? d : d.getTime();
  return ms !== undefined && Number.isFinite(ms) ? ms : undefined;
};

/** "0:24", "12:05". */
function formatClock(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

type Fmt = (n: number) => string;

/** Every string of HumanCall and its parts. Functions that show numbers take `fmt`, which formats a number in the locale. */
export interface HumanCallLabels {
  /** The one-line description of the call, also announced on change. Default describeHumanCall (English). */
  describe: (call: HumanCallData) => string;
  /** Spoken length of the call clock. Default describeDuration (English). */
  duration: (ms: number) => string;
  /** Prefix of announcements. */
  announcement: (recipientName: string | undefined, sentence: string) => string;
  /** Name of the card when no HumanCallRecipient titles it. */
  cardName: (recipientName: string | undefined) => string;
  phoneCall: string;
  messageByPhone: string;
  askingByPhone: string;
  /** Screen-reader tail after the name: ", phone number ending in 2 2 2". */
  phoneEnding: (digits: string) => string;
  hiddenValue: string;
  hiddenValueSpoken: string;
  whatTheyHear: string;
  theirOptions: string;
  key: (key: number, fmt: Fmt) => string;
  opensMenu: string;
  chosen: string;
  readBack: string;
  thenSays: string;
  backToFirstMenu: string;
  attempt: (attempt: number, max: number, fmt: Fmt) => string;
  noAnswerYet: string;
  nextTry: string;
  /** "in 4 min", "in 40 s", "now". */
  countdown: (ms: number, fmt: Fmt) => string;
  onTheCall: string;
  ringing: string;
  calling: string;
  /** "Answered by keypad: {option}". */
  answered: (method: string | null | undefined, option: React.ReactNode) => React.ReactNode;
  showTranscript: string;
  hideTranscript: string;
  transcriptNote: string;
  cancel: string;
  tryAgain: string;
  callAgain: string;
}

export const defaultHumanCallLabels: HumanCallLabels = {
  describe: describeHumanCall,
  duration: describeDuration,
  announcement: (name, sentence) => `${name ? `Call to ${name}: ` : "Phone call: "}${sentence}`,
  cardName: (name) => (name ? `Phone call to ${name}` : "Phone call"),
  phoneCall: "Phone call",
  messageByPhone: "Message by phone",
  askingByPhone: "Asking by phone",
  phoneEnding: (digits) => `, phone number ending in ${digits}`,
  hiddenValue: "hidden value",
  hiddenValueSpoken: "confidential value, spoken but not stored",
  whatTheyHear: "What they hear",
  theirOptions: "Their options",
  key: (key, f) => `Key ${f(key)}: `,
  opensMenu: "opens a menu",
  chosen: "Chosen",
  readBack: "Read back: ",
  thenSays: "Then says: ",
  backToFirstMenu: "Back to the first menu",
  attempt: (attempt, max, f) => `Attempt ${f(attempt)} of ${f(max)}`,
  noAnswerYet: "No answer yet",
  nextTry: "next try",
  countdown: (ms, f) => {
    if (ms <= 1000) return "now";
    const seconds = Math.ceil(ms / 1000);
    return seconds < 60 ? `in ${f(seconds)} s` : `in ${f(Math.ceil(seconds / 60))} min`;
  },
  onTheCall: "On the call",
  ringing: "Ringing…",
  calling: "Calling…",
  answered: (method, option) => (
    <>
      Answered{method ? ` by ${method}` : ""}: {option}
    </>
  ),
  showTranscript: "Show what they said",
  hideTranscript: "Hide what they said",
  transcriptNote: "Speech-to-text, as heard",
  cancel: "Cancel call",
  tryAgain: "Try again",
  callAgain: "Call again",
};

const HumanCallLabelsContext = React.createContext<HumanCallLabels>(defaultHumanCallLabels);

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
  /** Every string of the card and its parts, for translation. Defaults in defaultHumanCallLabels. */
  labels?: Partial<HumanCallLabels>;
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
  labels: labelsProp,
  className,
  children,
  ...props
}: HumanCallProps) {
  const labels = React.useMemo(() => ({ ...defaultHumanCallLabels, ...labelsProp }), [labelsProp]);
  const id = React.useId();
  const headingId = `${id}-heading`;
  const [hasHeading, setHasHeading] = React.useState(false);

  const data: HumanCallData = {
    status, variant, callId, to, recipientName, country, message, options, optionId, optionLabel, answerMethod,
    transcript, attempt, maxAttempts, nextRetryAt, phase, startedAt, connectedAt, error,
  };
  const sentence = labels.describe(data);
  const announcement = React.useRef(labels.announcement);
  // Read by effects and callbacks; updated after render, never during it.
  React.useLayoutEffect(() => {
    announcement.current = labels.announcement;
  });

  // Speak each change once; the first render is what the person already sees.
  const spoken = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (spoken.current !== null && spoken.current !== sentence && announceChanges) {
      announce(announcement.current(recipientName, sentence));
    }
    spoken.current = sentence;
  }, [sentence, announceChanges, recipientName]);

  const value: HumanCallContextValue = { ...data, variant, headingId, setHasHeading, onCancel, onRetry };

  return (
    <HumanCallContext value={value}>
      <HumanCallLabelsContext value={labels}>
      <section
        data-slot="human-call"
        data-status={status}
        data-variant={variant}
        data-phase={status === "in_progress" ? (phase ?? (connectedAt !== undefined ? "connected" : "ringing")) : undefined}
        aria-labelledby={hasHeading ? headingId : undefined}
        aria-label={hasHeading ? undefined : (props["aria-label"] ?? labels.cardName(recipientName))}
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
      </HumanCallLabelsContext>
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
  const t = React.useContext(HumanCallLabelsContext);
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
        <p className="text-overline text-muted-foreground">{label ?? (ctx.variant === "notification" ? t.messageByPhone : t.askingByPhone)}</p>
        <h3 id={ctx.headingId} className="truncate font-display text-heading-4 text-foreground">
          {who ?? masked ?? t.phoneCall}
          {who && masked ? <span className="sr-only">{t.phoneEnding(tail)}</span> : null}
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
  const t = React.useContext(HumanCallLabelsContext);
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
            <span aria-hidden="true">{t.hiddenValue}</span>
            <span className="sr-only">{t.hiddenValueSpoken}</span>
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
export function HumanCallMessage({ children, label: labelProp, className, ...props }: HumanCallMessageProps) {
  const ctx = useHumanCall("HumanCallMessage");
  const t = React.useContext(HumanCallLabelsContext);
  const label = labelProp ?? t.whatTheyHear;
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
export function HumanCallOptions({ options: optionsProp, showReplies = true, label: labelProp, className, ...props }: HumanCallOptionsProps) {
  const ctx = useHumanCall("HumanCallOptions");
  const t = React.useContext(HumanCallLabelsContext);
  const { locale } = useLocale();
  const fmt: Fmt = (n) => formatNumber(n, locale);
  const label = labelProp ?? t.theirOptions;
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
              {fmt(index + 1)}
            </Kbd>
            <div className="grid min-w-0 gap-0.5">
              <span className="text-label">
                <span className="sr-only">{t.key(index + 1, fmt)}</span>
                {option.label}
                {option.options ? <span className="ms-2 text-caption font-normal text-muted-foreground">{t.opensMenu}</span> : null}
                {chosen ? <span className="ms-2 text-caption font-semibold">{t.chosen}</span> : null}
              </span>
              {showReplies && option.reply ? (
                <span
                  data-slot="human-call-option-reply"
                  className={cn("flex items-start gap-1.5 text-body-sm", chosen ? "text-highlight-foreground" : "text-muted-foreground")}
                >
                  <VolumeIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                  <span>
                    <span className="sr-only">{chosen ? t.readBack : t.thenSays}</span>
                    <ConfidentialText text={option.reply} />
                  </span>
                </span>
              ) : null}
              {option.options ? (
                <>
                  {renderMenu(option.options, depth + 1)}
                  <span className="ms-4 flex items-center gap-3 ps-5 pt-0.5 text-caption text-muted-foreground">
                    <Kbd aria-hidden="true">{fmt(0)}</Kbd>
                    <span>
                      <span className="sr-only">{t.key(0, fmt)}</span>
                      {t.backToFirstMenu}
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
  const t = React.useContext(HumanCallLabelsContext);
  // 0:00 until the clock is known after hydration.
  const ms = now === null ? 0 : now - since;
  return (
    <time dateTime={isoDuration(ms)} aria-label={t.duration(ms)} suppressHydrationWarning className="font-mono tabular-nums">
      {formatClock(ms)}
    </time>
  );
}

/** A countdown that reads "in 4 min". */
function Countdown({ at, now }: { at: number; now: number | null }) {
  const t = React.useContext(HumanCallLabelsContext);
  const { locale } = useLocale();
  // Empty until the clock is known after hydration.
  return (
    <time dateTime={new Date(at).toISOString()} suppressHydrationWarning>
      {now === null ? null : t.countdown(at - now, (n) => formatNumber(n, locale))}
    </time>
  );
}

/**
 * One calm line for where the call stands: "Ringing… 12 s", "On the call · 0:24",
 * "Answered by keypad: Confirm", "No answer after 3 attempts".
 */
export function HumanCallStatus({ className, children, ...props }: React.ComponentProps<"p">) {
  const ctx = useHumanCall("HumanCallStatus");
  const t = React.useContext(HumanCallLabelsContext);
  const { locale } = useLocale();
  const fmt: Fmt = (n) => formatNumber(n, locale);
  const startedAt = toMs(ctx.startedAt);
  const connectedAt = toMs(ctx.connectedAt);
  const nextRetryAt = toMs(ctx.nextRetryAt);
  const ticking = live(ctx.status) || nextRetryAt !== undefined;
  const now = useNow(ticking);
  const phase = ctx.phase ?? (connectedAt !== undefined ? "connected" : startedAt !== undefined ? "ringing" : undefined);

  let main: React.ReactNode = t.describe(ctx);
  const extra: React.ReactNode[] = [];
  const attempts = ctx.attempt && ctx.maxAttempts && ctx.maxAttempts > 1 ? t.attempt(ctx.attempt, ctx.maxAttempts, fmt) : null;

  switch (ctx.status) {
    case "queued":
      if (nextRetryAt !== undefined) {
        main = t.noAnswerYet;
        extra.push(
          <span key="next">
            {t.nextTry} <Countdown at={nextRetryAt} now={now} />
          </span>,
        );
      }
      if (attempts) extra.push(<span key="attempt">{attempts}</span>);
      break;
    case "in_progress":
      if (phase === "connected") {
        main = t.onTheCall;
        if (connectedAt !== undefined) extra.push(<Clock key="clock" since={connectedAt} now={now} />);
      } else {
        main = phase === "ringing" ? t.ringing : t.calling;
        if (startedAt !== undefined) main = <>{main} <Elapsed since={startedAt} className="text-inherit" /></>;
      }
      if (attempts) extra.push(<span key="attempt">{attempts}</span>);
      break;
    case "answered":
      if (ctx.variant === "question" && ctx.optionLabel) {
        main = t.answered(ctx.answerMethod, <strong className="font-semibold">{ctx.optionLabel}</strong>);
      }
      break;
    case "not_answered":
      if (nextRetryAt !== undefined)
        extra.push(
          <span key="next">
            {t.nextTry} <Countdown at={nextRetryAt} now={now} />
          </span>,
        );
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
  label: labelProp,
  openLabel: openLabelProp,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  className,
  ...props
}: HumanCallTranscriptProps) {
  const ctx = useHumanCall("HumanCallTranscript");
  const t = React.useContext(HumanCallLabelsContext);
  const label = labelProp ?? t.showTranscript;
  const openLabel = openLabelProp ?? t.hideTranscript;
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
        <p className="mt-1 ps-3.5 text-caption text-muted-foreground">{t.transcriptNote}</p>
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
export function HumanCallActions({ cancelLabel: cancelLabelProp, retryLabel, cancelProps, retryProps, className, children, ...props }: HumanCallActionsProps) {
  const ctx = useHumanCall("HumanCallActions");
  const t = React.useContext(HumanCallLabelsContext);
  const cancelLabel = cancelLabelProp ?? t.cancel;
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
          {retryLabel ?? (ctx.status === "failed" ? t.tryAgain : t.callAgain)}
        </Button>
      ) : null}
      {children}
    </div>
  );
}
