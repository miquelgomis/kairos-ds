"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatDate } from "../lib/format.ts";
import { CheckIcon, CircleCheckIcon, CopyIcon, DownloadIcon, KeyIcon, PasskeyIcon, PhoneIcon, PrinterIcon, ShieldCheckIcon, SmartphoneIcon } from "../lib/icons.tsx";
import { Alert, AlertDescription } from "./alert.tsx";
import { Badge } from "./badge.tsx";
import { Button } from "./button.tsx";
import { Checkbox } from "./checkbox.tsx";
import { Label } from "./field.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydrationSafeTimeZone } from "./relative-time.tsx";
import { OtpVerification } from "./otp-verification.tsx";
import type { AuthResult } from "./sign-in-form.tsx";

async function copyText(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    announce(`${what} copied.`);
    return true;
  } catch {
    announce(`Couldn't copy. Select the ${what.toLowerCase()} and copy it by hand.`, "assertive");
    return false;
  }
}

function useCopied() {
  const [copied, setCopied] = React.useState(false);
  React.useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(id);
  }, [copied]);
  return [copied, setCopied] as const;
}

/** "JBSW Y3DP EHPK 3PXP": a base32 secret in groups of four, easier to type. */
export function groupSecret(secret: string, size = 4): string {
  return secret.replace(/\s+/g, "").match(new RegExp(`.{1,${size}}`, "g"))?.join(" ") ?? secret;
}

export interface RecoveryCodesProps extends React.ComponentProps<"div"> {
  codes: readonly string[];
  /** File name for Download. Default "recovery-codes.txt". */
  fileName?: string;
  /** First line of the downloaded and printed file, e.g. "Kairos recovery codes for ines@example.com". */
  title?: string;
  /** Codes already used, shown struck through. */
  used?: readonly string[];
}

/** Recovery codes in a grid with copy, download and print. */
export function RecoveryCodes({ codes, fileName = "recovery-codes.txt", title = "Recovery codes", used = [], className, ...props }: RecoveryCodesProps) {
  const [copied, setCopied] = useCopied();
  const text = `${title}\n\nEach code works once. Keep them somewhere safe.\n\n${codes.join("\n")}\n`;

  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    announce("Recovery codes downloaded.");
  };

  const print = () => {
    const frame = document.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    Object.assign(frame.style, { position: "fixed", width: "0", height: "0", border: "0", right: "0", bottom: "0" });
    document.body.append(frame);
    const doc = frame.contentDocument;
    if (!doc) return frame.remove();
    const pre = doc.createElement("pre");
    pre.textContent = text;
    pre.style.font = "14px/1.6 ui-monospace, monospace";
    doc.body.append(pre);
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    setTimeout(() => frame.remove(), 1000);
  };

  return (
    <div data-slot="recovery-codes" className={cn("grid gap-3", className)} {...props}>
      <ol data-slot="recovery-codes-list" aria-label="Recovery codes" className="grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-xl bg-ink p-4 font-mono text-code text-ink-foreground sm:grid-cols-2">
        {codes.map((code) => (
          <li key={code} data-state={used.includes(code) ? "used" : "unused"} className="tabular-nums data-[state=used]:line-through data-[state=used]:opacity-50">
            {code}
            {used.includes(code) ? <span className="sr-only"> (used)</span> : null}
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={async () => setCopied(await copyText(codes.join("\n"), "Recovery codes"))}
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
          {copied ? "Copied" : "Copy"}
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={download}>
          <DownloadIcon />
          Download
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={print}>
          <PrinterIcon />
          Print
        </Button>
      </div>
    </div>
  );
}

export type TwoFactorMethodId = "app" | "sms" | "passkey" | "security-key";

export interface TwoFactorMethodOption {
  id: TwoFactorMethodId | (string & {});
  label: string;
  description: string;
  icon?: React.ReactNode;
  recommended?: boolean;
}

export const defaultTwoFactorMethods: readonly TwoFactorMethodOption[] = [
  { id: "app", label: "Authenticator app", description: "Codes from 1Password, Google Authenticator, Authy or similar.", icon: <SmartphoneIcon />, recommended: true },
  { id: "passkey", label: "Passkey", description: "Your fingerprint, face or screen lock on this device.", icon: <PasskeyIcon /> },
  { id: "security-key", label: "Security key", description: "A hardware key such as a YubiKey.", icon: <KeyIcon /> },
  { id: "sms", label: "Text message", description: "Codes by SMS. The least safe option: use it as a backup.", icon: <PhoneIcon /> },
];

type Step = "method" | "scan" | "verify" | "codes" | "done";

export interface TwoFactorSetupProps extends React.ComponentProps<"div"> {
  /** Methods offered in the first step. Pass one to skip the choice. Default: authenticator app only. */
  methods?: readonly TwoFactorMethodOption[];
  /** Called when a method other than "app" is chosen; run that method's own flow. */
  onMethodSelect?: (id: string) => void;
  /** Base32 secret for the authenticator app. */
  secret: string;
  /** The QR code for the otpauth:// URI: an <svg>, an <img>, or a QR component. */
  qr?: React.ReactNode;
  /** Shown under the QR, e.g. "Kairos (ines@example.com)". */
  accountLabel?: string;
  /** Check the first code. Return an error message to show it. */
  onVerify?: (code: string) => AuthResult | Promise<AuthResult>;
  recoveryCodes: readonly string[];
  /** Title line of the downloaded codes file. */
  recoveryTitle?: string;
  onComplete?: () => void;
  onCancel?: () => void;
}

/**
 * Two-step verification enrolment: pick a method, scan the QR or type the
 * key, confirm a first code, then save recovery codes behind an "I saved
 * them" gate.
 */
export function TwoFactorSetup({
  methods = defaultTwoFactorMethods.slice(0, 1),
  onMethodSelect,
  secret,
  qr,
  accountLabel,
  onVerify,
  recoveryCodes,
  recoveryTitle,
  onComplete,
  onCancel,
  className,
  ...props
}: TwoFactorSetupProps) {
  const [step, setStep] = React.useState<Step>(methods.length > 1 ? "method" : "scan");
  const [method, setMethod] = React.useState<string>(methods.find((m) => m.recommended)?.id ?? methods[0]?.id ?? "app");
  const [saved, setSaved] = React.useState(false);
  const [copied, setCopied] = useCopied();
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const savedId = React.useId();
  const steps: Step[] = methods.length > 1 ? ["method", "scan", "verify", "codes"] : ["scan", "verify", "codes"];
  const index = steps.indexOf(step);

  const go = (next: Step) => {
    setStep(next);
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const titles: Record<Step, string> = {
    method: "Choose how to verify",
    scan: "Scan the QR code",
    verify: "Enter the code",
    codes: "Save your recovery codes",
    done: "Two-step verification is on",
  };

  return (
    <div data-slot="two-factor-setup" data-step={step} className={cn("grid gap-5", className)} {...props}>
      {step !== "done" ? (
        <div className="grid gap-2">
          <p className="text-caption text-muted-foreground">
            Step {index + 1} of {steps.length}
          </p>
          <div aria-hidden="true" className="grid gap-1" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
            {steps.map((s, i) => (
              <span key={s} className={cn("h-1 rounded-full transition-colors motion-layout", i <= index ? "bg-foreground" : "bg-foreground/15")} />
            ))}
          </div>
        </div>
      ) : null}
      <h3 ref={headingRef} tabIndex={-1} data-slot="two-factor-setup-title" className="font-display text-heading-3 outline-none">
        {titles[step]}
      </h3>

      {step === "method" ? (
        <div className="grid gap-4">
          <div role="radiogroup" aria-label="Verification method" className="grid gap-2">
            {methods.map((m) => (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={method === m.id}
                data-state={method === m.id ? "checked" : "unchecked"}
                onClick={() => setMethod(m.id)}
                onKeyDown={(event) => {
                  if (!["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"].includes(event.key)) return;
                  event.preventDefault();
                  const i = methods.findIndex((x) => x.id === m.id);
                  const next = methods[(i + (event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : methods.length - 1)) % methods.length];
                  if (next) {
                    setMethod(next.id);
                    (event.currentTarget.parentElement?.querySelector(`[data-method="${next.id}"]`) as HTMLElement | null)?.focus();
                  }
                }}
                tabIndex={method === m.id ? 0 : -1}
                data-method={m.id}
                className={cn(
                  "flex items-start gap-3 rounded-2xl border border-border bg-card p-4 text-left focus-ring",
                  "transition-[border-color,box-shadow] motion-hover hover:border-foreground",
                  "data-[state=checked]:border-2 data-[state=checked]:border-foreground data-[state=checked]:p-[calc(1rem-1px)]",
                  "[&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5 [&_[data-icon]]:shrink-0",
                )}
              >
                <span aria-hidden="true" className="mt-0.5 text-muted-foreground">{m.icon}</span>
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="flex flex-wrap items-center gap-2 text-label">
                    {m.label}
                    {m.recommended ? <Badge variant="outline">Recommended</Badge> : null}
                  </span>
                  <span className="text-body-sm text-muted-foreground">{m.description}</span>
                </span>
                <span aria-hidden="true" className={cn("mt-1 grid size-4 shrink-0 place-items-center rounded-full border-[1.5px] border-input", method === m.id && "border-primary bg-primary")}>
                  {method === m.id ? <span className="size-1.5 rounded-full bg-primary-foreground" /> : null}
                </span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            {onCancel ? <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button> : null}
            <Button
              type="button"
              onClick={() => {
                if (method === "app") go("scan");
                else onMethodSelect?.(method);
              }}
            >
              Continue
            </Button>
          </div>
        </div>
      ) : null}

      {step === "scan" ? (
        <div className="grid gap-5">
          <p className="text-body-sm text-pretty text-muted-foreground">
            Open your authenticator app, add an account and scan this code. If you can&apos;t scan it, type the key instead.
          </p>
          <div className="grid gap-5 sm:grid-cols-[auto_1fr] sm:items-center">
            <figure data-slot="two-factor-setup-qr" className="mx-auto grid justify-items-center gap-2 sm:mx-0">
              {/* QR codes need a light ground to scan, so this tile is always the light theme. */}
              <div data-theme="light" className="grid size-44 place-items-center rounded-2xl border border-border bg-card p-3 text-foreground [&_img]:size-full [&_svg]:size-full">
                {qr ?? <span className="text-caption text-center text-muted-foreground">QR code</span>}
              </div>
              {accountLabel ? <figcaption className="text-caption text-muted-foreground">{accountLabel}</figcaption> : null}
            </figure>
            <div className="grid gap-2">
              <p id={`${savedId}-key`} className="text-label">Setup key</p>
              <div className="flex items-center gap-2 rounded-lg border border-border bg-background p-1.5 ps-3">
                <code aria-labelledby={`${savedId}-key`} data-slot="two-factor-setup-secret" className="min-w-0 flex-1 font-mono text-code break-all select-all">
                  {groupSecret(secret)}
                </code>
                <Button type="button" variant="ghost" size="sm" onClick={async () => setCopied(await copyText(secret.replace(/\s+/g, ""), "Setup key"))}>
                  {copied ? <CheckIcon /> : <CopyIcon />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
              <p className="text-caption text-muted-foreground">Time-based, 6 digits, every 30 seconds.</p>
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            {methods.length > 1 ? <Button type="button" variant="ghost" onClick={() => go("method")}>Back</Button> : onCancel ? <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button> : null}
            <Button type="button" onClick={() => go("verify")}>Next</Button>
          </div>
        </div>
      ) : null}

      {step === "verify" ? (
        <div className="grid gap-4">
          <OtpVerification
            channel="app"
            autoFocus
            onVerify={async (code) => {
              const result = await onVerify?.(code);
              if (!(typeof result === "string" && result)) go("codes");
              return result;
            }}
            className="[&_[data-slot=otp-verification-destination]]:text-body-sm"
          />
          <div className="flex justify-start">
            <Button type="button" variant="ghost" onClick={() => go("scan")}>Back</Button>
          </div>
        </div>
      ) : null}

      {step === "codes" ? (
        <div className="grid gap-4">
          <p className="text-body-sm text-pretty text-muted-foreground">
            If you lose your phone, each of these codes signs you in once. We won&apos;t show them again.
          </p>
          <RecoveryCodes codes={recoveryCodes} title={recoveryTitle} />
          <div className="flex items-start gap-2.5">
            <Checkbox id={savedId} checked={saved} onCheckedChange={(v) => setSaved(v === true)} className="mt-0.5" />
            <Label htmlFor={savedId} className="font-normal text-body-sm">I saved my recovery codes somewhere safe</Label>
          </div>
          <div className="flex justify-end">
            <Button
              type="button"
              disabled={!saved}
              onClick={() => {
                go("done");
                announce("Two-step verification is on.");
                onComplete?.();
              }}
            >
              Turn on two-step verification
            </Button>
          </div>
        </div>
      ) : null}

      {step === "done" ? (
        <div role="status" className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4">
          <span aria-hidden="true" className="grid size-9 shrink-0 animate-snap-in place-items-center rounded-full bg-success text-success-foreground"><CircleCheckIcon className="size-5" /></span>
          <p className="text-body-sm text-pretty">
            Next time you sign in on a new device, we&apos;ll ask for a code from your authenticator app.
          </p>
        </div>
      ) : null}
    </div>
  );
}

export interface TwoFactorMethod {
  id: string;
  /** "Authenticator app", "Text message to •• 812", "YubiKey 5C". */
  label: string;
  kind: TwoFactorMethodId | (string & {});
  addedAt?: Date;
  lastUsedAt?: Date;
  /** The method asked for first. */
  primary?: boolean;
  icon?: React.ReactNode;
}

export interface TwoFactorManageProps extends React.ComponentProps<"div"> {
  methods: readonly TwoFactorMethod[];
  /** How many unused recovery codes remain. */
  recoveryCodesLeft?: number;
  onAddMethod?: () => void;
  onRemoveMethod?: (id: string) => void;
  onMakePrimary?: (id: string) => void;
  onRegenerateCodes?: () => void;
  onViewCodes?: () => void;
  /** Turn it off. Wrap it in a ReauthDialog: never disable 2FA without asking again. */
  onDisable?: () => void;
}

const kindIcon: Record<string, React.ReactNode> = {
  app: <SmartphoneIcon />,
  sms: <PhoneIcon />,
  passkey: <PasskeyIcon />,
  "security-key": <KeyIcon />,
};

/** The manage view once two-step verification is on: methods, recovery codes, turn off. */
export function TwoFactorManage({
  methods,
  recoveryCodesLeft,
  onAddMethod,
  onRemoveMethod,
  onMakePrimary,
  onRegenerateCodes,
  onViewCodes,
  onDisable,
  className,
  ...props
}: TwoFactorManageProps) {
  const { locale } = useLocale();
  const timeZone = useHydrationSafeTimeZone();
  return (
    <div data-slot="two-factor-manage" className={cn("grid gap-4", className)} {...props}>
      <div className="flex items-center gap-2 text-body-sm">
        <ShieldCheckIcon className="size-4 text-success" />
        <span className="font-semibold">Two-step verification is on</span>
      </div>
      <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
        {methods.map((m) => (
          <li key={m.id} data-slot="two-factor-method" className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4 [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5">
            <span aria-hidden="true" className="text-muted-foreground">{m.icon ?? kindIcon[m.kind]}</span>
            <div className="grid min-w-0 flex-1 gap-0.5">
              <span className="flex flex-wrap items-center gap-2 text-label">
                {m.label}
                {m.primary ? <Badge variant="outline">Primary</Badge> : null}
              </span>
              <span className="text-caption text-muted-foreground">
                {[m.addedAt ? `Added ${formatDate(m.addedAt, locale, { timeZone })}` : null, m.lastUsedAt ? `last used ${formatDate(m.lastUsedAt, locale, { timeZone })}` : null].filter(Boolean).join(", ")}
              </span>
            </div>
            <div className="flex gap-1">
              {!m.primary && onMakePrimary ? <Button type="button" variant="ghost" size="sm" onClick={() => onMakePrimary(m.id)}>Make primary</Button> : null}
              {onRemoveMethod && methods.length > 1 ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => onRemoveMethod(m.id)} aria-label={`Remove ${m.label}`}>Remove</Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      {recoveryCodesLeft !== undefined ? (
        recoveryCodesLeft <= 3 ? (
          <Alert variant="warning">
            <AlertDescription>
              {recoveryCodesLeft === 0 ? "You have no recovery codes left." : recoveryCodesLeft === 1 ? "You have 1 recovery code left." : `You have ${recoveryCodesLeft} recovery codes left.`} Make new ones so you can&apos;t get locked out.
            </AlertDescription>
          </Alert>
        ) : (
          <p className="text-body-sm text-muted-foreground">{recoveryCodesLeft} recovery codes left.</p>
        )
      ) : null}
      <div className="flex flex-wrap gap-2">
        {onAddMethod ? <Button type="button" variant="secondary" onClick={onAddMethod}>Add a method</Button> : null}
        {onViewCodes ? <Button type="button" variant="outline" onClick={onViewCodes}>View recovery codes</Button> : null}
        {onRegenerateCodes ? <Button type="button" variant="outline" onClick={onRegenerateCodes}>Make new codes</Button> : null}
        {onDisable ? <Button type="button" variant="ghost" className="text-destructive hover:text-destructive" onClick={onDisable}>Turn off</Button> : null}
      </div>
    </div>
  );
}
