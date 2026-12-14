"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatDate, formatNumber, formatUnit } from "../lib/format.ts";
import { InfoIcon, ReplyIcon } from "../lib/icons.tsx";
import { Avatar, AvatarFallback, AvatarImage, initialsOf } from "./avatar.tsx";
import { Button } from "./button.tsx";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.tsx";
import { useLocale } from "./locale-provider.tsx";
import { ReviewBody, reviewChipClass } from "./review-list.tsx";
import { Textarea } from "./textarea.tsx";

const DAY = 86_400_000;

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
  className,
  ...props
}: ReviewReplyProps) {
  const { locale } = useLocale(localeProp);
  const days = reviewDate ? Math.max(0, Math.round((date.valueOf() - reviewDate.valueOf()) / DAY)) : undefined;
  const later = days === undefined ? null : days === 0 ? "Same day" : `${formatUnit(days, "day", locale, { display: "long" })} later`;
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
            <span className="min-w-0">{title ?? `Response from ${author}`}</span>
            {role ? (
              <span data-slot="review-reply-role" className="inline-flex h-5 items-center rounded-full border border-border px-2 text-caption font-semibold text-muted-foreground">
                {role}
              </span>
            ) : null}
          </p>
          <p className="text-caption text-muted-foreground">
            <time dateTime={date.toISOString().slice(0, 10)}>{formatDate(date, locale, { day: "numeric", month: "short", year: "numeric" })}</time>
            {later ? ` · ${later}` : null}
          </p>
        </div>
        {actions ? <div className="flex items-center gap-1">{actions}</div> : null}
      </div>
      <ReviewBody clamp={clamp || undefined}>{children}</ReviewBody>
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
  guidance = "Everyone can read this. Thank them, answer the point they raised, and keep booking details and names out.",
  label = "Your public reply",
  submitLabel,
  pending: pendingProp = false,
  mode = "new",
  autoFocus,
  className,
  ...props
}: ReviewReplyComposerProps) {
  const { locale } = useLocale();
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
        announce(mode === "edit" ? "Reply updated." : "Reply published.");
      } catch (err) {
        setError(err instanceof Error ? err.message : "The reply was not published. Try again.");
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
          <p className="text-caption text-muted-foreground">Start from a saved reply</p>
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
        {replyingAs ? <p className="-mt-1 text-caption text-muted-foreground">Replying as {replyingAs}</p> : null}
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
            <span className="sr-only">{over ? `, ${formatNumber(-remaining, locale)} characters too many` : " characters"}</span>
          </span>
        </div>
        <FieldError>{over ? `Keep it under ${formatNumber(maxLength, locale)} characters.` : tooShort ? "Write a reply before publishing." : null}</FieldError>
      </Field>
      {error ? (
        <p role="alert" className="text-body-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel} disabled={pending}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" pending={pending}>
          <ReplyIcon aria-hidden="true" />
          {submitLabel ?? (mode === "edit" ? "Save reply" : "Publish reply")}
        </Button>
      </div>
    </form>
  );
}
