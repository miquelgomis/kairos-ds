"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { Alert, AlertDescription } from "./alert.tsx";
import { Button } from "./button.tsx";
import { Checkbox } from "./checkbox.tsx";
import { DividerWithLabel } from "./divider-with-label.tsx";
import { Field, FieldError, FieldLabel, Label } from "./field.tsx";
import { Input } from "./input.tsx";
import { PasswordInput, type PasswordInputLabels } from "./password-input.tsx";

/** What an auth submit handler may return: nothing on success, or an error message to show. */
export type AuthResult = void | undefined | null | string;

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

/**
 * Runs a submit handler with a busy flag and an error message. Errors
 * returned as strings and thrown errors both land in `error` and are spoken.
 */
export function useAuthSubmit<T>(
  handler: ((values: T) => AuthResult | Promise<AuthResult>) | undefined,
  /** Messages that are codes rather than sentences (EMAIL_EXISTS): kept in `error` but not spoken. */
  silent: readonly string[] = [],
  /** Shown when the handler throws without a message. */
  fallbackError = "Something went wrong. Try again.",
) {
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  // A new array with the same codes is the same list: keep run stable.
  const silentKey = JSON.stringify(silent);
  const silentCodes = React.useMemo(() => JSON.parse(silentKey) as string[], [silentKey]);
  // Enter submits the form even while the button is busy: a second run while one is in flight is dropped.
  const busy = React.useRef(false);
  const run = React.useCallback(
    async (values: T): Promise<boolean> => {
      if (!handler) return true;
      if (busy.current) return false;
      busy.current = true;
      setPending(true);
      setError(null);
      try {
        const result = await handler(values);
        if (typeof result === "string" && result) {
          setError(result);
          if (!silentCodes.includes(result)) announce(result, "assertive");
          return false;
        }
        return true;
      } catch (cause) {
        const message = cause instanceof Error && cause.message ? cause.message : fallbackError;
        setError(message);
        announce(message, "assertive");
        return false;
      } finally {
        busy.current = false;
        setPending(false);
      }
    },
    [handler, silentCodes, fallbackError],
  );
  return { pending, error, setError, run };
}

export interface SignInValues {
  email: string;
  password: string;
  remember: boolean;
}

export interface SignInFormLabels {
  email: string;
  username: string;
  password: string;
  emailPlaceholder: string;
  remember: string;
  /** Divider between the social buttons and the form. */
  or: string;
  submit: string;
  pending: string;
  emailRequired: string;
  usernameRequired: string;
  emailInvalid: string;
  passwordRequired: string;
  /** Shown when onSubmit throws without a message. */
  error: string;
  /** Passed to the password field (Show/Hide, Caps Lock). */
  passwordInput: Partial<PasswordInputLabels>;
}

export const defaultSignInFormLabels: SignInFormLabels = {
  email: "Email",
  username: "Username",
  password: "Password",
  emailPlaceholder: "ines@example.com",
  remember: "Keep me signed in",
  or: "or",
  submit: "Sign in",
  pending: "Signing in…",
  emailRequired: "Enter your email address.",
  usernameRequired: "Enter your username.",
  emailInvalid: "Enter an email address like name@example.com.",
  passwordRequired: "Enter your password.",
  error: "Something went wrong. Try again.",
  passwordInput: {},
};

export interface SignInFormProps extends Omit<React.ComponentProps<"form">, "onSubmit" | "children"> {
  /** Return an error message to show it. Keep it vague: never say which field was wrong. */
  onSubmit?: (values: SignInValues) => AuthResult | Promise<AuthResult>;
  /** An error from outside (rate limit, locked account). */
  error?: string | null;
  /** "email" (default) or "username": changes the label, type and keyboard. */
  identifier?: "email" | "username";
  defaultEmail?: string;
  /** Link or button for "Forgot password?", placed next to the password label. */
  forgotPassword?: React.ReactNode;
  /** Show "Keep me signed in". Default true. */
  remember?: boolean;
  /** Social buttons, shown above the form with an "or" divider. */
  social?: React.ReactNode;
  /** Magic link, passkey or SSO options, shown under the submit button. */
  alternatives?: React.ReactNode;
  /** Default labels.submit ("Sign in"). */
  submitLabel?: string;
  /** Every string, for translation. */
  labels?: Partial<SignInFormLabels>;
}

/**
 * Email and password sign-in with the details teams forget: the right
 * autocomplete tokens (username webauthn, current-password), one error that
 * never says which field was wrong, a busy submit, and slots for social and
 * passwordless options.
 */
export function SignInForm({
  onSubmit,
  error: errorProp,
  identifier = "email",
  defaultEmail = "",
  forgotPassword,
  remember = true,
  social,
  alternatives,
  submitLabel,
  labels: labelsProp,
  className,
  ...props
}: SignInFormProps) {
  const labels = { ...defaultSignInFormLabels, ...labelsProp };
  const { pending, error, run } = useAuthSubmit(onSubmit, [], labels.error);
  const [email, setEmail] = React.useState(defaultEmail);
  const [password, setPassword] = React.useState("");
  const [keep, setKeep] = React.useState(true);
  const [touched, setTouched] = React.useState(false);
  const rememberId = React.useId();
  const shownError = errorProp ?? error;

  const emailProblem =
    !email.trim() ? (identifier === "email" ? labels.emailRequired : labels.usernameRequired) : identifier === "email" && !isEmail(email) ? labels.emailInvalid : null;
  const passwordProblem = !password ? labels.passwordRequired : null;

  return (
    <div data-slot="sign-in" className={cn("grid gap-5", className)}>
      {social ? (
        <>
          {social}
          <DividerWithLabel>{labels.or}</DividerWithLabel>
        </>
      ) : null}
      <form
        data-slot="sign-in-form"
        noValidate
        aria-busy={pending || undefined}
        onSubmit={(event) => {
          event.preventDefault();
          setTouched(true);
          if (emailProblem || passwordProblem) {
            announce(emailProblem ?? passwordProblem ?? "", "assertive");
            const form = event.currentTarget;
            form.querySelector<HTMLInputElement>(emailProblem ? "input[name=email]" : "input[name=password]")?.focus();
            return;
          }
          void run({ email: email.trim(), password, remember: keep });
        }}
        className="grid gap-4"
        {...props}
      >
        {shownError ? (
          <Alert variant="danger" data-slot="sign-in-error">
            <AlertDescription>{shownError}</AlertDescription>
          </Alert>
        ) : null}
        <Field invalid={touched && !!emailProblem}>
          <FieldLabel>{identifier === "email" ? labels.email : labels.username}</FieldLabel>
          <Input
            name="email"
            type={identifier === "email" ? "email" : "text"}
            inputMode={identifier === "email" ? "email" : "text"}
            autoComplete="username webauthn"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={identifier === "email" ? labels.emailPlaceholder : undefined}
            className="h-11"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <FieldError>{emailProblem}</FieldError>
        </Field>
        <Field invalid={touched && !!passwordProblem}>
          <div className="flex items-baseline justify-between gap-3">
            <FieldLabel>{labels.password}</FieldLabel>
            {forgotPassword ? (
              <span data-slot="sign-in-forgot" className="text-body-sm [&_a]:rounded-xs [&_a]:underline [&_a]:decoration-primary [&_a]:decoration-2 [&_a]:underline-offset-4 [&_a]:focus-ring">
                {forgotPassword}
              </span>
            ) : null}
          </div>
          <PasswordInput name="password" autoComplete="current-password" size="lg" labels={labels.passwordInput} value={password} onChange={(e) => setPassword(e.target.value)} />
          <FieldError>{passwordProblem}</FieldError>
        </Field>
        {remember ? (
          <div className="flex items-center gap-2.5">
            <Checkbox id={rememberId} name="remember" checked={keep} onCheckedChange={(v) => setKeep(v === true)} />
            <Label htmlFor={rememberId} className="font-normal text-body-sm">{labels.remember}</Label>
          </div>
        ) : null}
        <Button type="submit" size="lg" pending={pending} className="w-full">
          {pending ? labels.pending : (submitLabel ?? labels.submit)}
        </Button>
      </form>
      {alternatives ? <div data-slot="sign-in-alternatives" className="grid gap-2.5">{alternatives}</div> : null}
    </div>
  );
}
