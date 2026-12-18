"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { LockIcon, PasskeyIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "./dialog.tsx";
import { Field, FieldError, FieldLabel } from "./field.tsx";
import { InputOTP, InputOTPGroup, InputOTPSlot, REGEXP_ONLY_DIGITS } from "./input-otp.tsx";
import { PasswordInput } from "./password-input.tsx";
import type { AuthResult } from "./sign-in-form.tsx";

export type ReauthMethod = "password" | "otp" | "passkey";

export interface ReauthValue {
  method: ReauthMethod;
  /** The password or the code; empty for passkey. */
  value: string;
}

export interface ReauthDialogProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Optional trigger element (asChild). */
  trigger?: React.ReactNode;
  /** What the person is about to do, lower-case: "change your payout account". */
  action: string;
  /** Methods this account can use, in order of preference. Default ["password"]. */
  methods?: readonly ReauthMethod[];
  /** Check the credential. Return an error message to show it. On success the dialog closes. */
  onConfirm?: (value: ReauthValue) => AuthResult | Promise<AuthResult>;
  /** Fills a hidden username field so password managers offer the right entry. */
  email?: string;
  /** Where the code went, for the otp method: "your authenticator app", "•• 812". Wins over labels.otpDestination. */
  otpDestination?: string;
  className?: string;
  /** Every string, for translation. Defaults in defaultReauthDialogLabels. */
  labels?: Partial<Omit<ReauthDialogLabels, "switchTo">> & { switchTo?: Partial<ReauthDialogLabels["switchTo"]> };
}

export interface ReauthDialogLabels {
  /** Links that switch method. */
  switchTo: Record<ReauthMethod, string>;
  title: string;
  /** The ask per method; `action` is the prop ("change your payout account"), `destination` where the code went. */
  password: (action: string) => React.ReactNode;
  otp: (action: string, destination: string) => React.ReactNode;
  passkey: (action: string) => React.ReactNode;
  otpDestination: string;
  passwordField: string;
  codeField: string;
  enterPassword: string;
  enterCode: string;
  confirmed: string;
  usePasskey: string;
  confirm: string;
  /** Shown when onConfirm throws without a message. */
  error: string;
}

export const defaultReauthDialogLabels: ReauthDialogLabels = {
  switchTo: { password: "Use your password", otp: "Use a code instead", passkey: "Use a passkey" },
  title: "Confirm it's you",
  password: (action) => `To ${action}, enter your password.`,
  otp: (action, destination) => `To ${action}, enter the code from ${destination}.`,
  passkey: (action) => `To ${action}, use the passkey on this device.`,
  otpDestination: "your authenticator app",
  passwordField: "Password",
  codeField: "Verification code",
  enterPassword: "Enter your password.",
  enterCode: "Enter the 6-digit code.",
  confirmed: "Confirmed.",
  usePasskey: "Use passkey",
  confirm: "Confirm",
  error: "Something went wrong. Try again.",
};

/**
 * "Confirm it's you" before a sensitive action, the way GitHub sudo mode
 * and banks do it: the action is named, the method can be switched, and
 * focus returns where it was.
 */
export function ReauthDialog({
  open: openProp,
  defaultOpen,
  onOpenChange,
  trigger,
  action,
  methods = ["password"],
  onConfirm,
  email,
  otpDestination: otpDestinationProp,
  className,
  labels: labelsProp,
}: ReauthDialogProps) {
  const l = { ...defaultReauthDialogLabels, ...labelsProp, switchTo: { ...defaultReauthDialogLabels.switchTo, ...labelsProp?.switchTo } };
  const otpDestination = otpDestinationProp ?? l.otpDestination;
  const [openState, setOpenState] = React.useState(defaultOpen ?? false);
  const open = openProp ?? openState;
  const [method, setMethod] = React.useState<ReauthMethod>(methods[0] ?? "password");
  const [value, setValue] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOpenState(next);
    onOpenChange?.(next);
    if (!next) {
      setValue("");
      setError(null);
      setMethod(methods[0] ?? "password");
    }
  };

  const confirm = async (current: string = value) => {
    if (pending) return;
    if (method !== "passkey" && !current) {
      setError(method === "password" ? l.enterPassword : l.enterCode);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const result = await onConfirm?.({ method, value: current });
      if (typeof result === "string" && result) {
        setError(result);
        setValue("");
        announce(result, "assertive");
      } else {
        announce(l.confirmed);
        setOpen(false);
      }
    } catch (cause) {
      // The dialog stays open and says why; never "Confirmed" after a failure.
      const message = cause instanceof Error && cause.message ? cause.message : l.error;
      setError(message);
      setValue("");
      announce(message, "assertive");
    } finally {
      setPending(false);
    }
  };

  const others = methods.filter((m) => m !== method);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent data-slot="reauth-dialog" data-method={method} className={cn("max-w-md", className)}>
        <form
          noValidate
          aria-busy={pending || undefined}
          onSubmit={(event) => {
            event.preventDefault();
            void confirm();
          }}
          className="grid gap-5"
        >
          <DialogHeader>
            <span aria-hidden="true" className="mb-1 grid size-11 place-items-center rounded-xl bg-foreground/10 [&_svg]:size-5"><LockIcon /></span>
            <DialogTitle className="font-display text-heading-3">{l.title}</DialogTitle>
            <DialogDescription>
              {method === "password" && l.password(action)}
              {method === "otp" && l.otp(action, otpDestination)}
              {method === "passkey" && l.passkey(action)}
            </DialogDescription>
          </DialogHeader>
          {email ? <input type="text" name="username" autoComplete="username" value={email} readOnly hidden /> : null}
          {method === "password" ? (
            <Field invalid={!!error}>
              <FieldLabel>{l.passwordField}</FieldLabel>
              <PasswordInput name="password" autoComplete="current-password" autoFocus value={value} onChange={(e) => setValue(e.target.value)} />
              <FieldError>{error}</FieldError>
            </Field>
          ) : method === "otp" ? (
            <Field invalid={!!error}>
              <FieldLabel>{l.codeField}</FieldLabel>
              <InputOTP maxLength={6} pattern={REGEXP_ONLY_DIGITS} autoFocus value={value} onChange={setValue} onComplete={(code: string) => void confirm(code)}>
                <InputOTPGroup>
                  {Array.from({ length: 6 }, (_, i) => <InputOTPSlot key={i} index={i} className="h-11 w-10" />)}
                </InputOTPGroup>
              </InputOTP>
              <FieldError>{error}</FieldError>
            </Field>
          ) : (
            <div className="grid gap-1.5">
              {error ? <p role="alert" className="text-body-sm text-destructive">{error}</p> : null}
            </div>
          )}
          <DialogFooter className="items-center sm:justify-between">
            {others.length ? (
              <div className="flex flex-wrap gap-x-4">
                {others.map((m) => (
                  <Button key={m} type="button" variant="link" className="text-body-sm" onClick={() => { setMethod(m); setValue(""); setError(null); }}>
                    {l.switchTo[m]}
                  </Button>
                ))}
              </div>
            ) : <span />}
            <Button type="submit" pending={pending}>
              {method === "passkey" ? <PasskeyIcon /> : null}
              {method === "passkey" ? l.usePasskey : l.confirm}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
