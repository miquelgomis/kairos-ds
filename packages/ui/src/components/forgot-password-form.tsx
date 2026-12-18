"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { Alert, AlertDescription } from "./alert.tsx";
import { Button } from "./button.tsx";
import { Field, FieldError, FieldLabel } from "./field.tsx";
import { Input } from "./input.tsx";
import { MagicLinkSent, type MagicLinkSentProps } from "./magic-link-sent.tsx";
import { isEmail, useAuthSubmit, type AuthResult } from "./sign-in-form.tsx";

export interface ForgotPasswordFormLabels {
  email: string;
  emailPlaceholder: string;
  submit: string;
  pending: string;
  emailRequired: string;
  emailInvalid: string;
  /** Shown when onSubmit throws without a message. */
  error: string;
}

export const defaultForgotPasswordFormLabels: ForgotPasswordFormLabels = {
  email: "Email",
  emailPlaceholder: "ines@example.com",
  submit: "Send reset link",
  pending: "Sending…",
  emailRequired: "Enter your email address.",
  emailInvalid: "Enter an email address like name@example.com.",
  error: "Something went wrong. Try again.",
};

export interface ForgotPasswordFormProps extends Omit<React.ComponentProps<"form">, "onSubmit" | "children"> {
  /**
   * Send the reset email. Answer the same way whether or not the account
   * exists, so the form can't be used to find out who has one. Return a
   * string only for real failures (rate limit, network).
   */
  onSubmit?: (email: string) => AuthResult | Promise<AuthResult>;
  defaultEmail?: string;
  /** Show the sent state yourself. Then "Use a different email" shows only with sentProps.onChangeEmail, where you clear `sent`. */
  sent?: boolean;
  /** "Back to sign in" link. */
  back?: React.ReactNode;
  /** Passed to the sent state: mail apps, cooldown, expiresIn. */
  sentProps?: Partial<Omit<MagicLinkSentProps, "email" | "purpose">>;
  /** Every string of the form, for translation; the sent state takes sentProps. */
  labels?: Partial<ForgotPasswordFormLabels>;
}

/** Request a password reset, then show the same "check your inbox" answer for any address. */
export function ForgotPasswordForm({ onSubmit, defaultEmail = "", sent: sentProp, back, sentProps, labels: labelsProp, className, ...props }: ForgotPasswordFormProps) {
  const labels = { ...defaultForgotPasswordFormLabels, ...labelsProp };
  const { pending, error, run } = useAuthSubmit(onSubmit, [], labels.error);
  const [email, setEmail] = React.useState(defaultEmail);
  const [touched, setTouched] = React.useState(false);
  const [sentState, setSent] = React.useState(false);
  const sent = sentProp ?? sentState;
  const problem = !email.trim() ? labels.emailRequired : !isEmail(email) ? labels.emailInvalid : null;

  if (sent) {
    return (
      <div data-slot="forgot-password" data-state="sent" className={cn("grid gap-5", className)}>
        <MagicLinkSent
          email={email.trim()}
          purpose="reset"
          onResend={onSubmit ? async () => (await onSubmit(email.trim())) ?? undefined : undefined}
          {...sentProps}
          // With `sent` controlled only the app can leave the sent state: offer the action only when it listens (sentProps.onChangeEmail).
          onChangeEmail={
            sentProp === undefined
              ? () => {
                  setSent(false);
                  sentProps?.onChangeEmail?.();
                }
              : sentProps?.onChangeEmail
          }
        />
        {back ? <div className="text-center text-body-sm">{back}</div> : null}
      </div>
    );
  }

  return (
    <div data-slot="forgot-password" data-state="form" className={cn("grid gap-5", className)}>
      <form
        data-slot="forgot-password-form"
        noValidate
        aria-busy={pending || undefined}
        onSubmit={async (event) => {
          event.preventDefault();
          setTouched(true);
          if (problem) {
            announce(problem, "assertive");
            event.currentTarget.querySelector<HTMLInputElement>("input[name=email]")?.focus();
            return;
          }
          if (await run(email.trim())) setSent(true);
        }}
        className="grid gap-4"
        {...props}
      >
        {error ? (
          <Alert variant="danger">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        <Field invalid={touched && !!problem}>
          <FieldLabel>{labels.email}</FieldLabel>
          <Input
            name="email"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={labels.emailPlaceholder}
            className="h-11"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <FieldError>{problem}</FieldError>
        </Field>
        <Button type="submit" size="lg" pending={pending} className="w-full">
          {pending ? labels.pending : labels.submit}
        </Button>
      </form>
      {back ? <div className="text-center text-body-sm">{back}</div> : null}
    </div>
  );
}
