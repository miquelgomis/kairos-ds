"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { CircleCheckIcon, ClockIcon } from "../lib/icons.tsx";
import { Alert, AlertDescription } from "./alert.tsx";
import { Button } from "./button.tsx";
import { Field, FieldError, FieldLabel } from "./field.tsx";
import { PasswordInput } from "./password-input.tsx";
import { checkPassword, defaultPasswordRules, PasswordRequirements, type PasswordRule } from "./password-requirements.tsx";
import { useAuthSubmit, type AuthResult } from "./sign-in-form.tsx";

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
}

/** Set a new password from a reset link: new and confirm, live rules, an expired-link state and a clear finish. */
export function ResetPasswordForm({ onSubmit, email, rules = defaultPasswordRules, expired, onRequestNewLink, done, className, ...props }: ResetPasswordFormProps) {
  const { pending, error, run } = useAuthSubmit(onSubmit);
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [touched, setTouched] = React.useState(false);
  const [success, setSuccess] = React.useState(false);

  if (expired) {
    return (
      <div data-slot="reset-password" data-state="expired" className={cn("grid justify-items-center gap-4 text-center", className)}>
        <span aria-hidden="true" className="grid size-14 place-items-center rounded-2xl bg-foreground/10 [&_svg]:size-6"><ClockIcon /></span>
        <div className="grid gap-1.5">
          <h2 className="font-display text-heading-3">This link has expired</h2>
          <p className="text-body text-pretty text-muted-foreground">Reset links work once and for a short time. Ask for a new one and use it within the hour.</p>
        </div>
        {onRequestNewLink ? <Button size="lg" onClick={onRequestNewLink}>Send a new link</Button> : null}
      </div>
    );
  }

  if (success) {
    return (
      <div data-slot="reset-password" data-state="done" role="status" className={cn("grid justify-items-center gap-4 text-center", className)}>
        <span aria-hidden="true" className="grid size-14 animate-snap-in place-items-center rounded-2xl bg-success text-success-foreground [&_svg]:size-6"><CircleCheckIcon /></span>
        <div className="grid gap-1.5">
          <h2 className="font-display text-heading-3">Password changed</h2>
          <p className="text-body text-pretty text-muted-foreground">We signed you out on other devices. Use your new password from now on.</p>
        </div>
        {done}
      </div>
    );
  }

  const passwordProblem = !password ? "Choose a new password." : !checkPassword(password, rules).valid ? "Your password doesn't meet every rule yet." : null;
  const confirmProblem = !confirm ? "Type the password again." : confirm !== password ? "The passwords don't match." : null;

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
          announce("Password changed.");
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
        <FieldLabel>New password</FieldLabel>
        <PasswordInput name="password" autoComplete="new-password" size="lg" value={password} onChange={(e) => setPassword(e.target.value)} />
        <PasswordRequirements password={password} rules={rules} className="mt-1" />
      </Field>
      <Field invalid={touched && !!confirmProblem}>
        <FieldLabel>Confirm new password</FieldLabel>
        <PasswordInput name="confirm" autoComplete="new-password" size="lg" capsLockWarning={false} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <FieldError>{confirmProblem}</FieldError>
      </Field>
      <Button type="submit" size="lg" pending={pending} className="w-full">
        {pending ? "Saving…" : "Set new password"}
      </Button>
    </form>
  );
}
