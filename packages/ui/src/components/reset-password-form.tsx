"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { CircleCheckIcon, ClockIcon } from "../lib/icons.tsx";
import { Alert, AlertDescription } from "./alert.tsx";
import { Button } from "./button.tsx";
import { Field, FieldError, FieldLabel } from "./field.tsx";
import { PasswordInput, type PasswordInputLabels } from "./password-input.tsx";
import { checkPassword, defaultPasswordRules, PasswordRequirements, type PasswordRequirementsLabels, type PasswordRule } from "./password-requirements.tsx";
import { useAuthSubmit, type AuthResult } from "./sign-in-form.tsx";

export interface ResetPasswordFormLabels {
  password: string;
  confirm: string;
  submit: string;
  pending: string;
  passwordRequired: string;
  passwordWeak: string;
  confirmRequired: string;
  mismatch: string;
  expiredTitle: string;
  expiredBody: string;
  requestNewLink: string;
  doneTitle: string;
  doneBody: string;
  /** Announced on success. */
  changed: string;
  /** Shown when onSubmit throws without a message. */
  error: string;
  passwordInput: Partial<PasswordInputLabels>;
  requirements: Partial<PasswordRequirementsLabels>;
}

export const defaultResetPasswordFormLabels: ResetPasswordFormLabels = {
  password: "New password",
  confirm: "Confirm new password",
  submit: "Set new password",
  pending: "Saving…",
  passwordRequired: "Choose a new password.",
  passwordWeak: "Your password doesn't meet every rule yet.",
  confirmRequired: "Type the password again.",
  mismatch: "The passwords don't match.",
  expiredTitle: "This link has expired",
  expiredBody: "Reset links work once and for a short time. Ask for a new one and use it within the hour.",
  requestNewLink: "Send a new link",
  doneTitle: "Password changed",
  doneBody: "We signed you out on other devices. Use your new password from now on.",
  changed: "Password changed.",
  error: "Something went wrong. Try again.",
  passwordInput: {},
  requirements: {},
};

export interface ResetPasswordFormProps extends Omit<React.ComponentProps<"form">, "onSubmit" | "children"> {
  onSubmit?: (password: string) => AuthResult | Promise<AuthResult>;
  /** The account's email, filled into a hidden username field so password managers save the right entry. */
  email?: string;
  rules?: readonly PasswordRule[];
  /** The link has expired or was already used. */
  expired?: boolean;
  /** Ask for a fresh link from the expired state. */
  onRequestNewLink?: () => void;
  /** Shown after success, e.g. a "Sign in" button. */
  done?: React.ReactNode;
  /** Every string, for translation. */
  labels?: Partial<ResetPasswordFormLabels>;
}

/** Set a new password from a reset link: new and confirm, live rules, an expired-link state and a clear finish. */
export function ResetPasswordForm({ onSubmit, email, rules = defaultPasswordRules, expired, onRequestNewLink, done, labels: labelsProp, className, ...props }: ResetPasswordFormProps) {
  const labels = { ...defaultResetPasswordFormLabels, ...labelsProp };
  const { pending, error, run } = useAuthSubmit(onSubmit, [], labels.error);
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [touched, setTouched] = React.useState(false);
  const [success, setSuccess] = React.useState(false);

  if (expired) {
    return (
      <div data-slot="reset-password" data-state="expired" className={cn("grid justify-items-center gap-4 text-center", className)}>
        <span aria-hidden="true" className="grid size-14 place-items-center rounded-2xl bg-foreground/10 [&_svg]:size-6"><ClockIcon /></span>
        <div className="grid gap-1.5">
          <h2 className="font-display text-heading-3">{labels.expiredTitle}</h2>
          <p className="text-body text-pretty text-muted-foreground">{labels.expiredBody}</p>
        </div>
        {onRequestNewLink ? <Button size="lg" onClick={onRequestNewLink}>{labels.requestNewLink}</Button> : null}
      </div>
    );
  }

  if (success) {
    return (
      <div data-slot="reset-password" data-state="done" role="status" className={cn("grid justify-items-center gap-4 text-center", className)}>
        <span aria-hidden="true" className="grid size-14 animate-snap-in place-items-center rounded-2xl bg-success text-success-foreground [&_svg]:size-6"><CircleCheckIcon /></span>
        <div className="grid gap-1.5">
          <h2 className="font-display text-heading-3">{labels.doneTitle}</h2>
          <p className="text-body text-pretty text-muted-foreground">{labels.doneBody}</p>
        </div>
        {done}
      </div>
    );
  }

  const passwordProblem = !password ? labels.passwordRequired : !checkPassword(password, rules).valid ? labels.passwordWeak : null;
  const confirmProblem = !confirm ? labels.confirmRequired : confirm !== password ? labels.mismatch : null;

  return (
    <form
      data-slot="reset-password"
      data-state="form"
      noValidate
      aria-busy={pending || undefined}
      onSubmit={async (event) => {
        event.preventDefault();
        setTouched(true);
        const problem = passwordProblem ?? confirmProblem;
        if (problem) {
          announce(problem, "assertive");
          event.currentTarget.querySelector<HTMLInputElement>(passwordProblem ? "input[name=password]" : "input[name=confirm]")?.focus();
          return;
        }
        if (await run(password)) {
          setSuccess(true);
          announce(labels.changed);
        }
      }}
      className={cn("grid gap-4", className)}
      {...props}
    >
      {email ? <input type="text" name="username" autoComplete="username" value={email} readOnly hidden /> : null}
      {error ? (
        <Alert variant="danger">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <Field invalid={touched && !!passwordProblem}>
        <FieldLabel>{labels.password}</FieldLabel>
        <PasswordInput name="password" autoComplete="new-password" size="lg" labels={labels.passwordInput} value={password} onChange={(e) => setPassword(e.target.value)} />
        <PasswordRequirements password={password} rules={rules} labels={labels.requirements} className="mt-1" />
      </Field>
      <Field invalid={touched && !!confirmProblem}>
        <FieldLabel>{labels.confirm}</FieldLabel>
        <PasswordInput name="confirm" autoComplete="new-password" size="lg" capsLockWarning={false} labels={labels.passwordInput} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <FieldError>{confirmProblem}</FieldError>
      </Field>
      <Button type="submit" size="lg" pending={pending} className="w-full">
        {pending ? labels.pending : labels.submit}
      </Button>
    </form>
  );
}
