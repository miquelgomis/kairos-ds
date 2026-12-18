"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatDate, formatNumber, formatUnit, toIsoDate } from "../lib/format.ts";
import { daysBetween } from "../lib/review-figures.ts";
import { InfoIcon, ReplyIcon } from "../lib/icons.tsx";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.tsx";
import { initialsOf } from "../lib/initials.ts";
import { Button } from "./button.tsx";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydrationSafeTimeZone } from "./relative-time.tsx";
import { ReviewBody, reviewChipClass, type ReviewListLabelsInput } from "./review-list.tsx";
import { Textarea } from "./textarea.tsx";

export interface ReviewReplyLabels {
  /** Heading of a reply, when `title` is not given. */
  responseFrom: (author: string) => string;
  sameDay: string;
  /** After the date: "3 days later" (duration already worded in the locale). */
  later: (duration: string) => string;
  /** Read more / Show less of the reply text. */
  body?: ReviewListLabelsInput;
  label: string;
  guidance: string;
  templates: string;
  replyingAs: (name: string) => string;
  /** After the counter, for screen readers. */
  characters: string;
  tooMany: (count: string) => string;
  tooLong: (max: string) => string;
  empty: string;
  cancel: string;
  publish: string;
  save: string;
  published: string;
  updated: string;
  failed: string;
}

export const defaultReviewReplyLabels: ReviewReplyLabels = {
  responseFrom: (author) => `Response from ${author}`,
  sameDay: "Same day",
  later: (duration) => `${duration} later`,
  label: "Your public reply",
  guidance: "Everyone can read this. Thank them, answer the point they raised, and keep booking details and names out.",
  templates: "Start from a saved reply",
  replyingAs: (name) => `Replying as ${name}`,
  characters: " characters",
  tooMany: (count) => `, ${count} characters too many`,
  tooLong: (max) => `Keep it under ${max} characters.`,
  empty: "Write a reply before publishing.",
  cancel: "Cancel",
  publish: "Publish reply",
  save: "Save reply",
  published: "Reply published.",
  updated: "Reply updated.",
  failed: "The reply was not published. Try again.",
};

export interface ReviewReplyProps extends Omit<React.ComponentProps<"div">, "children" | "title"> {
  /** Who replied: the business, the host, the author. */
  author: string;
  /** "Host", "Owner", "Seller", "Author". Shown as a tag so readers know it is the other side. */
  role?: string;
  /** Picture URL, or your own node (a logo). */
  avatar?: string | React.ReactNode;
  date: Date;
  /** The review's date; adds "3 days later". */
  reviewDate?: Date;
  /** The reply text. */
  children: React.ReactNode;
  /** Clamp the reply to this many lines with "Read more". Default 4. 0 shows it all. */
  clamp?: number;
  /** Edit / delete controls for the person who wrote it. */
  actions?: React.ReactNode;
  /** Heading text. Default "Response from {author}". */
  title?: React.ReactNode;
  locale?: string;
  /** Every string, for translation. Defaults in defaultReviewReplyLabels. */
  labels?: Partial<ReviewReplyLabels>;
}

/** The owner's or host's public reply under a review: who, their role, when, and what they said. */
export function ReviewReply({
  author,
  role,
  avatar,
  date,
  reviewDate,
  children,
  clamp = 4,
  actions,
  title,
  locale: localeProp,
  labels: labelsProp,
  className,
  ...props
}: ReviewReplyProps) {
  const { locale } = useLocale(localeProp);
  // An instant: the provider's zone, or UTC until hydration, so server and client agree.
  const timeZone = useHydrationSafeTimeZone();
  const l = { ...defaultReviewReplyLabels, ...labelsProp };
  // Either date invalid: no "NaN days later", just the date (or nothing).
  const days = daysBetween(reviewDate, date);
  const later = days === undefined ? null : days === 0 ? l.sameDay : l.later(formatUnit(days, "day", locale, { display: "long" }));
  return (
    <div data-slot="review-reply" className={cn("grid gap-2.5 rounded-xl bg-raised p-4", className)} {...props}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {typeof avatar === "string" || avatar === undefined ? (
          <Avatar size="md">
            {typeof avatar === "string" ? <AvatarImage src={avatar} alt="" /> : null}
            <AvatarFallback>{initialsOf(author)}</AvatarFallback>
          </Avatar>
        ) : (
          avatar
        )}
        <div className="grid min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-label text-foreground">
            <span className="min-w-0">{title ?? l.responseFrom(author)}</span>
            {role ? (
              <span data-slot="review-reply-role" className="inline-flex h-5 items-center rounded-full border border-border px-2 text-caption font-semibold text-muted-foreground">
                {role}
              </span>
            ) : null}
          </p>
          <p className="text-caption text-muted-foreground">
            <time dateTime={toIsoDate(date, timeZone)}>{formatDate(date, locale, { day: "numeric", month: "short", year: "numeric", timeZone })}</time>
            {later ? ` · ${later}` : null}
          </p>
        </div>
        {actions ? <div className="flex items-center gap-1">{actions}</div> : null}
      </div>
      <ReviewBody clamp={clamp || undefined} labels={l.body}>
        {children}
      </ReviewBody>
    </div>
  );
}

export interface ReviewReplyTemplate {
  label: string;
  text: string;
}

export interface ReviewReplyComposerProps extends Omit<React.ComponentProps<"form">, "onSubmit" | "defaultValue"> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Publish. Return a promise to show the busy state; a rejected promise shows its message. */
  onSubmit: (text: string) => void | Promise<void>;
  onCancel?: () => void;
  /** Most characters. Default 1000 (Google allows 4096, Airbnb about 1000). */
  maxLength?: number;
  /** Fewest characters. Default 1. */
  minLength?: number;
  /** Saved replies that fill the box; the person edits before publishing. */
  templates?: readonly ReviewReplyTemplate[];
  /** "Replying as Casa Lumen". */
  replyingAs?: string;
  /** What to write and what to keep out. Default: a short public-reply guide. */
  guidance?: React.ReactNode;
  /** Field label. Default "Your public reply". */
  label?: string;
  submitLabel?: string;
  /** Busy state from outside (when onSubmit does not return a promise). */
  pending?: boolean;
  /** "new" (default) or "edit": changes the button copy. */
  mode?: "new" | "edit";
  /** Every string, for translation. Defaults in defaultReviewReplyLabels. */
  labels?: Partial<ReviewReplyLabels>;
}

/**
 * Where the owner writes the public reply: a counted text box, saved replies,
 * a reminder that everyone can read it, and publish / cancel.
 */
export function ReviewReplyComposer({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onSubmit,
  onCancel,
  maxLength = 1000,
  minLength = 1,
  templates,
  replyingAs,
  guidance: guidanceProp,
  label: labelProp,
  submitLabel,
  pending: pendingProp = false,
  mode = "new",
  autoFocus,
  labels: labelsProp,
  className,
  ...props
}: ReviewReplyComposerProps) {
  const { locale } = useLocale();
  const l = { ...defaultReviewReplyLabels, ...labelsProp };
  const guidance = guidanceProp ?? l.guidance;
  const label = labelProp ?? l.label;
  const [internal, setInternal] = React.useState(defaultValue);
  const value = valueProp ?? internal;
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [touched, setTouched] = React.useState(false);
  const textRef = React.useRef<HTMLTextAreaElement>(null);
  const pending = pendingProp || busy;
  const length = value.trim().length;
  const over = value.length > maxLength;
  const tooShort = length < minLength;
  const counterId = React.useId();

  const set = (next: string) => {
    if (valueProp === undefined) setInternal(next);
    onValueChange?.(next);
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched(true);
    if (tooShort || over || pending) {
      textRef.current?.focus();
      return;
    }
    setError(null);
    const result = onSubmit(value.trim());
    if (result && typeof (result as Promise<void>).then === "function") {
      setBusy(true);
      try {
        await result;
        announce(mode === "edit" ? l.updated : l.published);
      } catch (err) {
        setError(err instanceof Error ? err.message : l.failed);
      } finally {
        setBusy(false);
      }
    }
  };

  const remaining = maxLength - value.length;
  return (
    <form
      data-slot="review-reply-composer"
      data-state={pending ? "submitting" : error ? "error" : "idle"}
      noValidate
      onSubmit={submit}
      className={cn("grid gap-3", className)}
      {...props}
    >
      {templates?.length ? (
        <div className="grid gap-1.5">
          <p className="text-caption text-muted-foreground">{l.templates}</p>
          <div className="flex flex-wrap gap-2">
            {templates.map((t) => (
              <button
                key={t.label}
                type="button"
                className={cn(reviewChipClass, "h-7 px-2.5 text-caption")}
                onClick={() => {
                  set(t.text);
                  textRef.current?.focus();
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <Field invalid={touched && (tooShort || over)}>
        <FieldLabel>{label}</FieldLabel>
        {replyingAs ? <p className="-mt-1 text-caption text-muted-foreground">{l.replyingAs(replyingAs)}</p> : null}
        <Textarea
          ref={textRef}
          autoFocus={autoFocus}
          value={value}
          onChange={(e) => set(e.target.value)}
          onBlur={() => setTouched(true)}
          rows={4}
          aria-describedby={counterId}
          disabled={pending}
          className="min-h-28"
        />
        <div className="flex items-start justify-between gap-3">
          <FieldDescription className={cn("flex gap-1.5 text-caption")}>
            <InfoIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            <span>{guidance}</span>
          </FieldDescription>
          <span id={counterId} className={cn("shrink-0 font-mono text-caption tabular-nums", over ? "font-semibold text-destructive" : "text-muted-foreground")}>
            {formatNumber(value.length, locale)}/{formatNumber(maxLength, locale)}
            <span className="sr-only">{over ? l.tooMany(formatNumber(-remaining, locale)) : l.characters}</span>
          </span>
        </div>
        <FieldError>{over ? l.tooLong(formatNumber(maxLength, locale)) : tooShort ? l.empty : null}</FieldError>
      </Field>
      {error ? (
        <p role="alert" className="text-body-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel} disabled={pending}>
            {l.cancel}
          </Button>
        ) : null}
        <Button type="submit" pending={pending}>
          <ReplyIcon aria-hidden="true" className="rtl:-scale-x-100" />
          {submitLabel ?? (mode === "edit" ? l.save : l.publish)}
        </Button>
      </div>
    </form>
  );
}
