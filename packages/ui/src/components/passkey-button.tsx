"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { PasskeyIcon } from "../lib/icons.tsx";
import { Button, type ButtonProps } from "./button.tsx";

export interface PasskeySupport {
  /** WebAuthn exists in this browser. null until checked on the client. */
  supported: boolean | null;
  /** The browser can offer passkeys from the username field's autofill (conditional UI). */
  conditional: boolean;
}

const noopSubscribe = () => () => {};
const publicKeyCredential = () =>
  (globalThis as { PublicKeyCredential?: { isConditionalMediationAvailable?: () => Promise<boolean> } }).PublicKeyCredential;

/** Detects WebAuthn and conditional mediation on the client. */
export function usePasskeySupport(): PasskeySupport {
  // null on the server and while hydrating, so both render the same.
  const supported = React.useSyncExternalStore(noopSubscribe, () => Boolean(publicKeyCredential()), () => null);
  const [conditional, setConditional] = React.useState(false);
  React.useEffect(() => {
    const PKC = publicKeyCredential();
    if (!PKC) return;
    let live = true;
    PKC.isConditionalMediationAvailable?.()
      .then((available) => live && setConditional(available))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return React.useMemo(() => ({ supported, conditional: supported === true && conditional }), [supported, conditional]);
}

export interface PasskeyButtonProps extends Omit<ButtonProps, "onClick" | "children"> {
  /** "sign-in" (default) or "register" (add a passkey to this account). */
  mode?: "sign-in" | "register";
  /**
   * Run the WebAuthn ceremony (navigator.credentials.get or .create, or your
   * library's wrapper). Return a string to show it as an error.
   */
  onPasskey?: () => void | string | Promise<void | string>;
  /** Show the "pick a passkey from the email field" hint when the browser supports it. Default true for sign-in. */
  conditionalHint?: boolean;
  /** Replace the passkey glyph. */
  icon?: React.ReactNode;
  children?: React.ReactNode;
  /** Every string, for translation. children wins over the button text. Defaults in defaultPasskeyButtonLabels. */
  labels?: Partial<PasskeyButtonLabels>;
}

export interface PasskeyButtonLabels {
  signIn: string;
  register: string;
  failed: string;
  unsupported: string;
  conditionalHint: string;
}

export const defaultPasskeyButtonLabels: PasskeyButtonLabels = {
  signIn: "Sign in with a passkey",
  register: "Add a passkey",
  failed: "That passkey didn't work. Try again or use another method.",
  unsupported: "This browser can't use passkeys. Try another sign-in method.",
  conditionalHint: "Or pick a passkey from the suggestions in the email field.",
};

/**
 * "Sign in with a passkey" or "Add a passkey", with WebAuthn detection: it
 * explains itself instead of failing when the browser can't use passkeys.
 */
export function PasskeyButton({
  mode = "sign-in",
  onPasskey,
  conditionalHint,
  icon,
  variant = "outline",
  size = "lg",
  className,
  children,
  disabled,
  labels: labelsProp,
  ...props
}: PasskeyButtonProps) {
  const l = { ...defaultPasskeyButtonLabels, ...labelsProp };
  const { supported, conditional } = usePasskeySupport();
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const hintId = React.useId();
  const showHint = (conditionalHint ?? mode === "sign-in") && conditional;

  const run = async () => {
    setPending(true);
    setError(null);
    try {
      const result = await onPasskey?.();
      if (typeof result === "string" && result) {
        setError(result);
        announce(result, "assertive");
      }
    } catch (cause) {
      // NotAllowedError is the person cancelling the browser sheet: not worth an error.
      if (!(cause instanceof DOMException && cause.name === "NotAllowedError")) {
        const message = l.failed;
        setError(message);
        announce(message, "assertive");
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <div data-slot="passkey-button" data-supported={supported === null ? undefined : String(supported)} className={cn("grid gap-1.5", className)}>
      <Button
        type="button"
        variant={variant}
        size={size}
        pending={pending}
        disabled={disabled || supported === false}
        aria-describedby={supported === false || showHint || error ? hintId : undefined}
        onClick={() => void run()}
        className="w-full"
        {...props}
      >
        {icon ?? <PasskeyIcon />}
        {children ?? (mode === "sign-in" ? l.signIn : l.register)}
      </Button>
      <p id={hintId} className={cn("text-center text-caption text-muted-foreground", error && "text-destructive")} hidden={!(supported === false || showHint || error)}>
        {error ?? (supported === false ? l.unsupported : l.conditionalHint)}
      </p>
    </div>
  );
}
