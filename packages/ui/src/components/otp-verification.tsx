"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatNumber, formatTime } from "../lib/format.ts";
import { Alert, AlertDescription } from "./alert.tsx";
import { Button } from "./button.tsx";
import { Field, FieldError, FieldLabel } from "./field.tsx";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot, REGEXP_ONLY_DIGITS } from "./input-otp.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydratedNow, useHydrationSafeTimeZone } from "./relative-time.tsx";
import { useResendCooldown } from "./magic-link-sent.tsx";
import type { AuthResult } from "./sign-in-form.tsx";

/** "m•••@gmail.com": first letter and the domain. */
export function maskEmail(email: string): string {
  const [user = "", domain = ""] = email.split("@");
  if (!domain) return email;
  return `${user.slice(0, 1)}${"•".repeat(Math.max(2, Math.min(4, user.length - 1)))}@${domain}`;
}

/** "•• ••• 812": only the last digits stay. */
export function maskPhoneTail(phone: string, visible = 3): string {
  const digits = phone.replace(/\D/g, "");
  return `•• ••• ${digits.slice(-visible)}`;
}

export interface OtpVerificationProps extends Omit<React.ComponentProps<"form">, "onSubmit" | "children"> {
  /** Where the code went. "sms" and "email" show a resend; "app" reads from an authenticator. */
  channel?: "sms" | "email" | "app";
  /** Masked address or number: use maskEmail / maskPhoneTail. */
  destination?: string;
  length?: number;
  /** Called with the full code. Return an error message to show it; the code is cleared. */
  onVerify?: (code: string) => AuthResult | Promise<AuthResult>;
  /** Submit as soon as the last digit is typed or pasted. Default true. */
  autoSubmit?: boolean;
  onResend?: () => void | Promise<void>;
  /** Seconds between resends. Default 30. */
  cooldown?: number;
  /** "Use another method" action: recovery code, another phone. */
  onUseAnotherMethod?: () => void;
  /** Too many tries: the input locks until this time. */
  lockedUntil?: Date | null;
  /** Shown under an error, e.g. 2. */
  attemptsLeft?: number;
  /** Accept letters too, for recovery codes. Default digits only. */
  pattern?: string;
  /** Hidden label of the slots. Wins over labels.label. */
  label?: string;
  /** Focus the first slot on mount. Use it on a page that is only this step. */
  autoFocus?: boolean;
  /** Every string, for translation. Defaults in defaultOtpVerificationLabels. */
  labels?: Partial<OtpVerificationLabels>;
}

export interface OtpVerificationLabels {
  /** Hidden label of the slots. */
  label: string;
  /** Where the code went; `destination` is the styled masked address, or undefined. */
  sentTo: (channel: "sms" | "email", destination: React.ReactNode | undefined) => React.ReactNode;
  /** The line for channel "app". */
  fromApp: string;
  /** `time` arrives formatted in the locale. */
  locked: (time: string) => string;
  accepted: string;
  /** Shown when onVerify throws without an Error message. */
  failed: string;
  /** `count` arrives formatted in the locale. */
  triesLeft: (n: number, count: string) => string;
  verify: string;
  checking: string;
  newCodeSent: (destination: string | undefined) => string;
  sendNewCode: string;
  /** Shown when onResend throws without a message. */
  resendFailed: string;
  /** `seconds` is the styled countdown. */
  newCodeIn: (seconds: React.ReactNode) => React.ReactNode;
  useAnotherMethod: string;
}

export const defaultOtpVerificationLabels: OtpVerificationLabels = {
  label: "Verification code",
  sentTo: (channel, destination) => (
    <>
      {channel === "sms" ? "We texted a code to" : "We emailed a code to"}
      {destination ? <> {destination}.</> : null}
    </>
  ),
  fromApp: "Enter the code from your authenticator app.",
  locked: (time) => `Too many tries. You can try again at ${time}.`,
  accepted: "Code accepted.",
  failed: "That code didn't work. Try again.",
  triesLeft: (n, count) => (n === 1 ? "1 try left." : `${count} tries left.`),
  verify: "Verify",
  checking: "Checking the code…",
  newCodeSent: (destination) => `New code sent${destination ? ` to ${destination}` : ""}.`,
  sendNewCode: "Send a new code",
  resendFailed: "We couldn't send a new code. Try again.",
  newCodeIn: (seconds) => <>New code in {seconds} s</>,
  useAnotherMethod: "Use another method",
};

/**
 * A one-time code step: where the code went, slots that auto-submit when
 * full, resend with a countdown, another-method escape, and clear error and
 * lockout states.
 */
export function OtpVerification({
  channel = "sms",
  destination,
  length = 6,
  onVerify,
  autoSubmit = true,
  onResend,
  cooldown = 30,
  onUseAnotherMethod,
  lockedUntil,
  attemptsLeft,
  pattern = REGEXP_ONLY_DIGITS,
  label: labelProp,
  autoFocus = false,
  labels: labelsProp,
  className,
  ...props
}: OtpVerificationProps) {
  const { locale, hourCycle } = useLocale();
  const l = { ...defaultOtpVerificationLabels, ...labelsProp };
  const label = labelProp ?? l.label;
  const timeZone = useHydrationSafeTimeZone();
  const [code, setCode] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [verified, setVerified] = React.useState(false);
  const [resendError, setResendError] = React.useState<string | null>(null);
  const { remaining, ready, start } = useResendCooldown(cooldown, { startOnMount: channel !== "app" });
  // The clock is read after hydration, and again when the lock runs out.
  const hydratedNow = useHydratedNow();
  const [tickNow, setTickNow] = React.useState<number | null>(null);
  const now = hydratedNow === null ? null : Math.max(hydratedNow, tickNow ?? hydratedNow);
  const lockedUntilMs = lockedUntil?.getTime();
  const locked = lockedUntilMs !== undefined && now !== null && lockedUntilMs > now;
  React.useEffect(() => {
    if (!locked || lockedUntilMs === undefined) return;
    const id = setTimeout(() => setTickNow(Date.now()), Math.max(0, lockedUntilMs - Date.now()) + 50);
    return () => clearTimeout(id);
  }, [locked, lockedUntilMs]);
  const half = length % 2 === 0 && length >= 6 ? length / 2 : null;

  const verify = async (value: string) => {
    if (pending || locked || value.length !== length) return;
    setPending(true);
    setError(null);
    try {
      const result = await onVerify?.(value);
      if (typeof result === "string" && result) {
        setError(result);
        setCode("");
        announce(result, "assertive");
      } else {
        setVerified(true);
        announce(l.accepted);
      }
    } catch (cause) {
      // An Error without a message still says something.
      const message = cause instanceof Error && cause.message ? cause.message : l.failed;
      setError(message);
      setCode("");
      announce(message, "assertive");
    } finally {
      setPending(false);
    }
  };

  return (
    <form
      data-slot="otp-verification"
      data-state={locked ? "locked" : verified ? "verified" : error ? "error" : pending ? "verifying" : "idle"}
      noValidate
      aria-busy={pending || undefined}
      onSubmit={(event) => {
        event.preventDefault();
        void verify(code);
      }}
      className={cn("grid gap-5", className)}
      {...props}
    >
      <p data-slot="otp-verification-destination" className="text-body text-pretty text-muted-foreground">
        {channel === "app"
          ? l.fromApp
          : l.sentTo(channel, destination ? <strong className="font-semibold whitespace-nowrap text-foreground">{destination}</strong> : undefined)}
      </p>
      {locked && lockedUntil ? (
        <Alert variant="warning" data-slot="otp-verification-locked">
          <AlertDescription>
            {l.locked(formatTime(lockedUntil, locale, { hour: "numeric", minute: "2-digit", hourCycle, timeZone }))}
          </AlertDescription>
        </Alert>
      ) : null}
      <Field invalid={!!error}>
        <FieldLabel className="sr-only">{label}</FieldLabel>
        <InputOTP
          maxLength={length}
          pattern={pattern}
          value={code}
          disabled={locked || pending}
          autoFocus={autoFocus}
          onChange={(value) => {
            setCode(value);
            if (error) setError(null);
          }}
          onComplete={autoSubmit ? (value: string) => void verify(value) : undefined}
          containerClassName="justify-center"
        >
          {half ? (
            <>
              <InputOTPGroup>
                {Array.from({ length: half }, (_, i) => <InputOTPSlot key={i} index={i} className="h-12 w-10 text-body-lg sm:w-11" />)}
              </InputOTPGroup>
              <InputOTPSeparator />
              <InputOTPGroup>
                {Array.from({ length: half }, (_, i) => <InputOTPSlot key={i} index={half + i} className="h-12 w-10 text-body-lg sm:w-11" />)}
              </InputOTPGroup>
            </>
          ) : (
            <InputOTPGroup>
              {Array.from({ length }, (_, i) => <InputOTPSlot key={i} index={i} className="h-12 w-10 text-body-lg sm:w-11" />)}
            </InputOTPGroup>
          )}
        </InputOTP>
        <FieldError className="justify-center">
          {error}
          {error && attemptsLeft !== undefined ? ` ${l.triesLeft(attemptsLeft, formatNumber(attemptsLeft, locale))}` : null}
        </FieldError>
      </Field>
      {!autoSubmit ? (
        <Button type="submit" size="lg" pending={pending} disabled={code.length !== length || locked} className="w-full">
          {l.verify}
        </Button>
      ) : pending ? (
        <p role="status" className="text-center text-body-sm text-muted-foreground">{l.checking}</p>
      ) : null}
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-body-sm text-muted-foreground">
        {onResend && channel !== "app" ? (
          <Button
            type="button"
            variant="link"
            data-slot="otp-verification-resend"
            data-state={ready ? "ready" : "cooling"}
            disabled={!ready || locked}
            onClick={async () => {
              setResendError(null);
              try {
                await onResend();
              } catch (cause) {
                // No cooldown and no "sent" after a failure: say so and let them try again.
                setResendError(cause instanceof Error && cause.message ? cause.message : l.resendFailed);
                return;
              }
              start();
              announce(l.newCodeSent(destination));
            }}
            className="text-body-sm disabled:opacity-60"
          >
            {ready ? l.sendNewCode : l.newCodeIn(<span className="font-mono tabular-nums">{formatNumber(remaining, locale)}</span>)}
          </Button>
        ) : null}
        {onUseAnotherMethod ? (
          <Button type="button" variant="link" onClick={onUseAnotherMethod} className="text-body-sm">
            {l.useAnotherMethod}
          </Button>
        ) : null}
        {resendError ? (
          <p role="alert" data-slot="otp-verification-resend-error" className="basis-full text-center text-destructive">
            {resendError}
          </p>
        ) : null}
      </div>
    </form>
  );
}
