"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { CircleCheckIcon, OctagonAlertIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { Checkbox } from "./checkbox.tsx";
import { Input } from "./input.tsx";

export type NewsletterStatus = "idle" | "submitting" | "success" | "error";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface NewsletterFormProps extends Omit<React.ComponentProps<"form">, "onSubmit" | "children"> {
  /**
   * Subscribe the address. Resolve on success; throw (or reject) with an
   * Error whose message is shown to the person on failure.
   */
  onSubscribe: (email: string) => void | Promise<void>;
  /** Field label. Visually hidden in the inline layout unless showLabel. Default "Email". */
  label?: string;
  showLabel?: boolean;
  placeholder?: string;
  /** Button text. Default "Subscribe". */
  submitLabel?: React.ReactNode;
  /** inline: field and button on one line (stacks below 24rem). stacked: one above the other. */
  layout?: "inline" | "stacked";
  /** Consent text under the field: what they get, how often, how to leave. */
  consent?: React.ReactNode;
  /** Require an explicit checkbox before subscribing (GDPR double opt-in friendly). The consent text becomes its label. */
  requireConsent?: boolean;
  /** Shown instead of the form after success. */
  successMessage?: React.ReactNode;
  /** Controlled status, if the parent owns the request. With "error", `errorMessage` (or labels.error) is shown. */
  status?: NewsletterStatus;
  /** The failure reason shown when the controlled `status` is "error". Default labels.error. */
  errorMessage?: React.ReactNode;
  /** Every built-in message, for translation. Defaults in defaultNewsletterFormLabels. */
  labels?: Partial<NewsletterFormLabels>;
}

export interface NewsletterFormLabels {
  /** Submitted with an empty field. */
  emailRequired: string;
  /** Submitted with something that is not an address. */
  emailInvalid: string;
  /** requireConsent and the box is not ticked. */
  consentRequired: string;
  /** The request failed without a reason (a rejection with no message, or status="error" with no errorMessage). */
  error: string;
}

export const defaultNewsletterFormLabels: NewsletterFormLabels = {
  emailRequired: "Enter your email address.",
  emailInvalid: "Enter a full email address, like name@example.com.",
  consentRequired: "Tick the box to agree before subscribing.",
  error: "That did not go through. Try again in a moment.",
};

/**
 * An email field and a button, with every state a real signup has: invalid
 * address, sending, failed with a reason, and done. Errors are tied to the
 * field; success is announced and replaces the form.
 */
export function NewsletterForm({
  onSubscribe,
  label = "Email",
  showLabel = false,
  placeholder = "you@example.com",
  submitLabel = "Subscribe",
  layout = "inline",
  consent,
  requireConsent = false,
  successMessage = "Check your inbox to confirm your subscription.",
  status: statusProp,
  errorMessage,
  labels: labelsProp,
  className,
  ...props
}: NewsletterFormProps) {
  const l = { ...defaultNewsletterFormLabels, ...labelsProp };
  const id = React.useId();
  const [email, setEmail] = React.useState("");
  const [agreed, setAgreed] = React.useState(false);
  const [internalStatus, setStatus] = React.useState<NewsletterStatus>("idle");
  const [ownError, setError] = React.useState<string | null>(null);
  const status = statusProp ?? internalStatus;
  // A controlled "error" always shows a reason: the parent's, or the default. A reason from a rejected
  // onSubscribe (or a validation message) is kept while it is there.
  const error: React.ReactNode = ownError ?? (statusProp === "error" ? (errorMessage ?? l.error) : null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const successRef = React.useRef<HTMLDivElement>(null);

  const errorId = `${id}-error`;
  const consentId = `${id}-consent`;

  // The button that was pressed disappears with the form: hand focus to the
  // confirmation, which also reads it out.
  React.useEffect(() => {
    if (status === "success" && statusProp === undefined) successRef.current?.focus();
  }, [status, statusProp]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "submitting") return;
    const value = email.trim();
    if (!EMAIL.test(value)) {
      setError(value ? l.emailInvalid : l.emailRequired);
      inputRef.current?.focus();
      return;
    }
    if (requireConsent && !agreed) {
      setError(l.consentRequired);
      return;
    }
    setError(null);
    setStatus("submitting");
    try {
      await onSubscribe(value);
      setStatus("success");
    } catch (reason) {
      setStatus("error");
      setError(reason instanceof Error && reason.message ? reason.message : l.error);
      inputRef.current?.focus();
    }
  };

  if (status === "success") {
    return (
      <div
        ref={successRef}
        data-slot="newsletter-form"
        data-status="success"
        role="status"
        tabIndex={-1}
        className={cn("flex animate-snap-in items-start gap-2.5 rounded-2xl border border-border bg-card p-4 text-body-sm text-foreground outline-none", className)}
      >
        <CircleCheckIcon className="mt-0.5 size-4 shrink-0 text-success" />
        <p>{successMessage}</p>
      </div>
    );
  }

  const invalidEmail = !!ownError && !(requireConsent && !agreed && EMAIL.test(email.trim()));
  return (
    <form
      noValidate
      data-slot="newsletter-form"
      data-status={status}
      data-layout={layout}
      onSubmit={submit}
      className={cn("@container/newsletter grid w-full gap-2", className)}
      {...props}
    >
      <label htmlFor={`${id}-email`} className={cn("text-label text-foreground", !showLabel && "sr-only")}>
        {label}
      </label>
      <div className={cn("grid gap-2", layout === "inline" && "@sm/newsletter:grid-cols-[1fr_auto]")}>
        <Input
          ref={inputRef}
          id={`${id}-email`}
          type="email"
          name="email"
          inputMode="email"
          autoComplete="email"
          spellCheck={false}
          placeholder={placeholder}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (ownError) setError(null);
          }}
          aria-invalid={invalidEmail || undefined}
          aria-describedby={[error ? errorId : "", consent && !requireConsent ? consentId : ""].filter(Boolean).join(" ") || undefined}
          className="h-10"
        />
        <Button type="submit" size="lg" pending={status === "submitting"} className="h-10">
          {submitLabel}
        </Button>
      </div>
      {error ? (
        <p id={errorId} data-slot="newsletter-form-error" role="alert" className="flex items-start gap-1.5 text-body-sm text-destructive">
          <OctagonAlertIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      ) : null}
      {consent ? (
        requireConsent ? (
          <div className="flex items-start gap-2.5 pt-1">
            <Checkbox
              id={consentId}
              checked={agreed}
              onCheckedChange={(checked) => {
                setAgreed(checked === true);
                if (ownError) setError(null);
              }}
              className="mt-0.5"
            />
            <label htmlFor={consentId} className="text-caption text-muted-foreground [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-2">
              {consent}
            </label>
          </div>
        ) : (
          <p id={consentId} data-slot="newsletter-form-consent" className="text-caption text-muted-foreground [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-2">
            {consent}
          </p>
        )
      ) : null}
    </form>
  );
}
