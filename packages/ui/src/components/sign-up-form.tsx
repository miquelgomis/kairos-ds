"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { Alert, AlertDescription, AlertTitle } from "./alert.tsx";
import { Button } from "./button.tsx";
import { Checkbox } from "./checkbox.tsx";
import { DividerWithLabel } from "./divider-with-label.tsx";
import { Field, FieldError, FieldLabel, Label } from "./field.tsx";
import { Input } from "./input.tsx";
import { PasswordInput, type PasswordInputLabels } from "./password-input.tsx";
import { checkPassword, defaultPasswordRules, PasswordRequirements, type PasswordRequirementsLabels, type PasswordRule } from "./password-requirements.tsx";
import { isEmail, useAuthSubmit, type AuthResult } from "./sign-in-form.tsx";

export interface SignUpValues {
  name: string;
  email: string;
  password: string;
  /** True when the optional marketing box was ticked. */
  marketing: boolean;
}

/** Return this from onSubmit when the email already has an account. */
export const EMAIL_EXISTS = "email-exists";

export interface SignUpFormLabels {
  name: string;
  email: string;
  password: string;
  emailPlaceholder: string;
  or: string;
  submit: string;
  pending: string;
  nameRequired: string;
  emailRequired: string;
  emailInvalid: string;
  passwordRequired: string;
  passwordWeak: string;
  termsRequired: string;
  existsTitle: string;
  /** Body of the "already registered" notice. */
  existsBody: (email: string) => string;
  /** Shown when onSubmit throws without a message. */
  error: string;
  passwordInput: Partial<PasswordInputLabels>;
  /** Passed to the live rules list. */
  requirements: Partial<PasswordRequirementsLabels>;
}

export const defaultSignUpFormLabels: SignUpFormLabels = {
  name: "Full name",
  email: "Email",
  password: "Password",
  emailPlaceholder: "ines@example.com",
  or: "or",
  submit: "Create account",
  pending: "Creating account…",
  nameRequired: "Enter your name.",
  emailRequired: "Enter your email address.",
  emailInvalid: "Enter an email address like name@example.com.",
  passwordRequired: "Choose a password.",
  passwordWeak: "Your password doesn't meet every rule yet.",
  termsRequired: "Accept the terms to continue.",
  existsTitle: "You already have an account",
  existsBody: (email) => `${email} is registered. Sign in instead, or reset the password if you don't remember it.`,
  error: "Something went wrong. Try again.",
  passwordInput: {},
  requirements: {},
};

export interface SignUpFormProps extends Omit<React.ComponentProps<"form">, "onSubmit" | "children"> {
  /** Return an error message, or EMAIL_EXISTS to offer sign-in instead. */
  onSubmit?: (values: SignUpValues) => AuthResult | Promise<AuthResult>;
  /** Ask for a name. Default true. */
  withName?: boolean;
  nameLabel?: string;
  rules?: readonly PasswordRule[];
  /** Consent text with links. When set, the box must be ticked; it is never pre-ticked. */
  terms?: React.ReactNode;
  /** Optional marketing consent, separate from the terms. */
  marketing?: React.ReactNode;
  /** Links shown when the email already has an account. */
  signIn?: React.ReactNode;
  forgotPassword?: React.ReactNode;
  social?: React.ReactNode;
  /** Default labels.submit ("Create account"). */
  submitLabel?: string;
  /** Every string, for translation. */
  labels?: Partial<SignUpFormLabels>;
}

/**
 * Create an account: name, email, a new password with live rules, terms
 * consent that is never pre-ticked, and a kind way back when the email is
 * already registered.
 */
export function SignUpForm({
  onSubmit,
  withName: askName = true,
  nameLabel,
  rules = defaultPasswordRules,
  terms,
  marketing,
  signIn,
  forgotPassword,
  social,
  submitLabel,
  labels: labelsProp,
  className,
  ...props
}: SignUpFormProps) {
  const labels = { ...defaultSignUpFormLabels, ...labelsProp };
  const { pending, error, setError, run } = useAuthSubmit(onSubmit, [EMAIL_EXISTS], labels.error);
  const [values, setValues] = React.useState({ name: "", email: "", password: "" });
  const [agreed, setAgreed] = React.useState(false);
  const [optIn, setOptIn] = React.useState(false);
  const [touched, setTouched] = React.useState(false);
  const termsId = React.useId();
  const marketingId = React.useId();
  const exists = error === EMAIL_EXISTS;

  const problems = {
    name: askName && !values.name.trim() ? labels.nameRequired : null,
    email: !values.email.trim() ? labels.emailRequired : !isEmail(values.email) ? labels.emailInvalid : null,
    password: !values.password ? labels.passwordRequired : !checkPassword(values.password, rules).valid ? labels.passwordWeak : null,
    terms: terms && !agreed ? labels.termsRequired : null,
  };
  const first = (Object.keys(problems) as (keyof typeof problems)[]).find((k) => problems[k]);
  const set = (key: keyof typeof values) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [key]: event.target.value }));
    if (key === "email" && exists) setError(null);
  };

  return (
    <div data-slot="sign-up" className={cn("grid gap-5", className)}>
      {social ? (
        <>
          {social}
          <DividerWithLabel>{labels.or}</DividerWithLabel>
        </>
      ) : null}
      <form
        data-slot="sign-up-form"
        noValidate
        aria-busy={pending || undefined}
        onSubmit={(event) => {
          event.preventDefault();
          setTouched(true);
          if (first) {
            announce(problems[first] ?? "", "assertive");
            event.currentTarget.querySelector<HTMLElement>(`[name=${first}]`)?.focus();
            return;
          }
          void run({ name: values.name.trim(), email: values.email.trim(), password: values.password, marketing: optIn });
        }}
        className="grid gap-4"
        {...props}
      >
        {exists ? (
          <Alert variant="info" data-slot="sign-up-exists">
            <AlertTitle>{labels.existsTitle}</AlertTitle>
            <AlertDescription className="grid gap-2">
              <span>{labels.existsBody(values.email.trim())}</span>
              {signIn || forgotPassword ? (
                <span className="flex flex-wrap gap-x-4 gap-y-1 font-semibold [&_a]:rounded-xs [&_a]:underline [&_a]:decoration-primary [&_a]:decoration-2 [&_a]:underline-offset-4 [&_a]:focus-ring">
                  {signIn}
                  {forgotPassword}
                </span>
              ) : null}
            </AlertDescription>
          </Alert>
        ) : error ? (
          <Alert variant="danger" data-slot="sign-up-error">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        {askName ? (
          <Field invalid={touched && !!problems.name}>
            <FieldLabel>{nameLabel ?? labels.name}</FieldLabel>
            <Input name="name" autoComplete="name" className="h-11" value={values.name} onChange={set("name")} />
            <FieldError>{problems.name}</FieldError>
          </Field>
        ) : null}
        <Field invalid={(touched && !!problems.email) || exists}>
          <FieldLabel>{labels.email}</FieldLabel>
          <Input
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={labels.emailPlaceholder}
            className="h-11"
            value={values.email}
            onChange={set("email")}
          />
          <FieldError>{touched ? problems.email : null}</FieldError>
        </Field>
        <Field invalid={touched && !!problems.password}>
          <FieldLabel>{labels.password}</FieldLabel>
          <PasswordInput name="password" autoComplete="new-password" size="lg" labels={labels.passwordInput} value={values.password} onChange={set("password")} />
          <PasswordRequirements password={values.password} rules={rules} labels={labels.requirements} className="mt-1" />
          <FieldError>{touched && values.password ? null : problems.password}</FieldError>
        </Field>
        {terms ? (
          <Field invalid={touched && !!problems.terms} className="gap-1">
            <div className="flex items-start gap-2.5">
              <Checkbox id={termsId} name="terms" checked={agreed} onCheckedChange={(v) => setAgreed(v === true)} className="mt-0.5" aria-invalid={(touched && !!problems.terms) || undefined} />
              <Label htmlFor={termsId} className="block font-normal text-body-sm text-pretty [&_a]:rounded-xs [&_a]:underline [&_a]:underline-offset-2 [&_a]:focus-ring">
                {terms}
              </Label>
            </div>
            <FieldError>{problems.terms}</FieldError>
          </Field>
        ) : null}
        {marketing ? (
          <div className="flex items-start gap-2.5">
            <Checkbox id={marketingId} name="marketing" checked={optIn} onCheckedChange={(v) => setOptIn(v === true)} className="mt-0.5" />
            <Label htmlFor={marketingId} className="block font-normal text-body-sm text-muted-foreground">
              {marketing}
            </Label>
          </div>
        ) : null}
        <Button type="submit" size="lg" pending={pending} className="w-full">
          {pending ? labels.pending : (submitLabel ?? labels.submit)}
        </Button>
      </form>
    </div>
  );
}
