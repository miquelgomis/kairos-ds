"use client";

import * as React from "react";
import { logicalKey } from "../lib/direction.ts";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatDate, formatNumber } from "../lib/format.ts";
import { CheckIcon, CircleCheckIcon, CopyIcon, DownloadIcon, KeyIcon, PasskeyIcon, PhoneIcon, PrinterIcon, ShieldCheckIcon, SmartphoneIcon } from "../lib/icons.tsx";
import { Alert, AlertDescription } from "./alert.tsx";
import { Badge } from "./badge.tsx";
import { Button } from "./button.tsx";
import { Checkbox } from "./checkbox.tsx";
import { Label } from "./field.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydrationSafeTimeZone } from "./relative-time.tsx";
import { OtpVerification, type OtpVerificationLabels } from "./otp-verification.tsx";
import type { AuthResult } from "./sign-in-form.tsx";

async function copyText(text: string, done: string, failed: string) {
  try {
    await navigator.clipboard.writeText(text);
    announce(done);
    return true;
  } catch {
    announce(failed, "assertive");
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
  /** Every string, for translation. `title` wins over labels.title. Defaults in defaultRecoveryCodesLabels. */
  labels?: Partial<RecoveryCodesLabels>;
}

export interface RecoveryCodesLabels {
  /** First line of the file. */
  title: string;
  /** Second line of the file. */
  fileIntro: string;
  /** Name of the list. */
  list: string;
  /** Read after a used code. */
  used: string;
  copy: string;
  copied: string;
  download: string;
  print: string;
  copiedAnnouncement: string;
  copyFailed: string;
  downloaded: string;
}

export const defaultRecoveryCodesLabels: RecoveryCodesLabels = {
  title: "Recovery codes",
  fileIntro: "Each code works once. Keep them somewhere safe.",
  list: "Recovery codes",
  used: "(used)",
  copy: "Copy",
  copied: "Copied",
  download: "Download",
  print: "Print",
  copiedAnnouncement: "Recovery codes copied.",
  copyFailed: "Couldn't copy. Select the recovery codes and copy it by hand.",
  downloaded: "Recovery codes downloaded.",
};

/** Recovery codes in a grid with copy, download and print. */
export function RecoveryCodes({ codes, fileName = "recovery-codes.txt", title: titleProp, used = [], labels: labelsProp, className, ...props }: RecoveryCodesProps) {
  const l = { ...defaultRecoveryCodesLabels, ...labelsProp };
  const title = titleProp ?? l.title;
  const [copied, setCopied] = useCopied();
  const text = `${title}\n\n${l.fileIntro}\n\n${codes.join("\n")}\n`;

  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    announce(l.downloaded);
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
      <ol data-slot="recovery-codes-list" aria-label={l.list} className="grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-xl bg-ink p-4 font-mono text-code text-ink-foreground sm:grid-cols-2">
        {codes.map((code) => (
          <li key={code} data-state={used.includes(code) ? "used" : "unused"} className="tabular-nums data-[state=used]:line-through data-[state=used]:opacity-50">
            {code}
            {used.includes(code) ? <span className="sr-only"> {l.used}</span> : null}
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={async () => setCopied(await copyText(codes.join("\n"), l.copiedAnnouncement, l.copyFailed))}
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
          {copied ? l.copied : l.copy}
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={download}>
          <DownloadIcon />
          {l.download}
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={print}>
          <PrinterIcon />
          {l.print}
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

type Step = "method" | "scan" | "verify" | "codes" | "done";

export interface TwoFactorSetupLabels {
  /** Words of the built-in methods; applied to the entries of defaultTwoFactorMethods. */
  methods: Record<TwoFactorMethodId, { label: string; description: string }>;
  /** Heading of each step. */
  titles: Record<Step, string>;
  /** Numbers arrive formatted in the locale. */
  step: (current: string, total: string) => string;
  methodGroup: string;
  recommended: string;
  cancel: string;
  continue: string;
  scanIntro: string;
  qrPlaceholder: string;
  setupKey: string;
  copy: string;
  copied: string;
  keyCopied: string;
  keyCopyFailed: string;
  keyHint: string;
  back: string;
  next: string;
  codesIntro: string;
  savedCheckbox: string;
  turnOn: string;
  turnedOn: string;
  doneBody: string;
  /** Passed to the recovery codes. */
  recoveryCodes?: Partial<RecoveryCodesLabels>;
  /** Passed to the code step. */
  otp?: Partial<OtpVerificationLabels>;
}

export const defaultTwoFactorSetupLabels: TwoFactorSetupLabels = {
  methods: {
    app: { label: "Authenticator app", description: "Codes from 1Password, Google Authenticator, Authy or similar." },
    passkey: { label: "Passkey", description: "Your fingerprint, face or screen lock on this device." },
    "security-key": { label: "Security key", description: "A hardware key such as a YubiKey." },
    sms: { label: "Text message", description: "Codes by SMS. The least safe option: use it as a backup." },
  },
  titles: {
    method: "Choose how to verify",
    scan: "Scan the QR code",
    verify: "Enter the code",
    codes: "Save your recovery codes",
    done: "Two-step verification is on",
  },
  step: (current, total) => `Step ${current} of ${total}`,
  methodGroup: "Verification method",
  recommended: "Recommended",
  cancel: "Cancel",
  continue: "Continue",
  scanIntro: "Open your authenticator app, add an account and scan this code. If you can't scan it, type the key instead.",
  qrPlaceholder: "QR code",
  setupKey: "Setup key",
  copy: "Copy",
  copied: "Copied",
  keyCopied: "Setup key copied.",
  keyCopyFailed: "Couldn't copy. Select the setup key and copy it by hand.",
  keyHint: "Time-based, 6 digits, every 30 seconds.",
  back: "Back",
  next: "Next",
  codesIntro: "If you lose your phone, each of these codes signs you in once. We won't show them again.",
  savedCheckbox: "I saved my recovery codes somewhere safe",
  turnOn: "Turn on two-step verification",
  turnedOn: "Two-step verification is on.",
  doneBody: "Next time you sign in on a new device, we'll ask for a code from your authenticator app.",
};

const methodWords = defaultTwoFactorSetupLabels.methods;

/** The built-in methods. Their words follow labels.methods. */
export const defaultTwoFactorMethods: readonly TwoFactorMethodOption[] = [
  { id: "app", ...methodWords.app, icon: <SmartphoneIcon />, recommended: true },
  { id: "passkey", ...methodWords.passkey, icon: <PasskeyIcon /> },
  { id: "security-key", ...methodWords["security-key"], icon: <KeyIcon /> },
  { id: "sms", ...methodWords.sms, icon: <PhoneIcon /> },
];

export type TwoFactorSetupLabelsInput = Partial<Omit<TwoFactorSetupLabels, "methods" | "titles">> & {
  methods?: Partial<Record<TwoFactorMethodId, Partial<TwoFactorSetupLabels["methods"][TwoFactorMethodId]>>>;
  titles?: Partial<TwoFactorSetupLabels["titles"]>;
};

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
  /** Every string, for translation; recoveryCodes and otp go to those parts. Defaults in defaultTwoFactorSetupLabels. */
  labels?: TwoFactorSetupLabelsInput;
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
  labels: labelsProp,
  className,
  ...props
}: TwoFactorSetupProps) {
  const { locale } = useLocale();
  const d = defaultTwoFactorSetupLabels;
  const l: TwoFactorSetupLabels = { ...d, ...labelsProp, titles: { ...d.titles, ...labelsProp?.titles }, methods: d.methods };
  const methodText = (m: TwoFactorMethodOption) => {
    if (!defaultTwoFactorMethods.includes(m)) return m;
    const id = m.id as TwoFactorMethodId;
    return { label: labelsProp?.methods?.[id]?.label ?? m.label, description: labelsProp?.methods?.[id]?.description ?? m.description };
  };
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

  const titles = l.titles;

  return (
    <div data-slot="two-factor-setup" data-step={step} className={cn("grid gap-5", className)} {...props}>
      {step !== "done" ? (
        <div className="grid gap-2">
          <p className="text-caption text-muted-foreground">
            {l.step(formatNumber(index + 1, locale), formatNumber(steps.length, locale))}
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
          <div role="radiogroup" aria-label={l.methodGroup} className="grid gap-2">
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
                  const key = logicalKey(event);
                  const next = methods[(i + (key === "ArrowDown" || key === "ArrowRight" ? 1 : methods.length - 1)) % methods.length];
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
                    {methodText(m).label}
                    {m.recommended ? <Badge variant="outline">{l.recommended}</Badge> : null}
                  </span>
                  <span className="text-body-sm text-muted-foreground">{methodText(m).description}</span>
                </span>
                <span aria-hidden="true" className={cn("mt-1 grid size-4 shrink-0 place-items-center rounded-full border-[1.5px] border-input", method === m.id && "border-primary bg-primary")}>
                  {method === m.id ? <span className="size-1.5 rounded-full bg-primary-foreground" /> : null}
                </span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            {onCancel ? <Button type="button" variant="ghost" onClick={onCancel}>{l.cancel}</Button> : null}
            <Button
              type="button"
              onClick={() => {
                if (method === "app") go("scan");
                else onMethodSelect?.(method);
              }}
            >
              {l.continue}
            </Button>
          </div>
        </div>
      ) : null}

      {step === "scan" ? (
        <div className="grid gap-5">
          <p className="text-body-sm text-pretty text-muted-foreground">
            {l.scanIntro}
          </p>
          <div className="grid gap-5 sm:grid-cols-[auto_1fr] sm:items-center">
            <figure data-slot="two-factor-setup-qr" className="mx-auto grid justify-items-center gap-2 sm:mx-0">
              {/* QR codes need a light ground to scan, so this tile is always the light theme. */}
              <div data-theme="light" className="grid size-44 place-items-center rounded-2xl border border-border bg-card p-3 text-foreground [&_img]:size-full [&_svg]:size-full">
                {qr ?? <span className="text-caption text-center text-muted-foreground">{l.qrPlaceholder}</span>}
              </div>
              {accountLabel ? <figcaption className="text-caption text-muted-foreground">{accountLabel}</figcaption> : null}
            </figure>
            <div className="grid gap-2">
              <p id={`${savedId}-key`} className="text-label">{l.setupKey}</p>
              <div className="flex items-center gap-2 rounded-lg border border-border bg-background p-1.5 ps-3">
                <code aria-labelledby={`${savedId}-key`} data-slot="two-factor-setup-secret" className="min-w-0 flex-1 font-mono text-code break-all select-all">
                  {groupSecret(secret)}
                </code>
                <Button type="button" variant="ghost" size="sm" onClick={async () => setCopied(await copyText(secret.replace(/\s+/g, ""), l.keyCopied, l.keyCopyFailed))}>
                  {copied ? <CheckIcon /> : <CopyIcon />}
                  {copied ? l.copied : l.copy}
                </Button>
              </div>
              <p className="text-caption text-muted-foreground">{l.keyHint}</p>
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            {methods.length > 1 ? <Button type="button" variant="ghost" onClick={() => go("method")}>{l.back}</Button> : onCancel ? <Button type="button" variant="ghost" onClick={onCancel}>{l.cancel}</Button> : null}
            <Button type="button" onClick={() => go("verify")}>{l.next}</Button>
          </div>
        </div>
      ) : null}

      {step === "verify" ? (
        <div className="grid gap-4">
          <OtpVerification
            channel="app"
            autoFocus
            labels={l.otp}
            onVerify={async (code) => {
              const result = await onVerify?.(code);
              if (!(typeof result === "string" && result)) go("codes");
              return result;
            }}
            className="[&_[data-slot=otp-verification-destination]]:text-body-sm"
          />
          <div className="flex justify-start">
            <Button type="button" variant="ghost" onClick={() => go("scan")}>{l.back}</Button>
          </div>
        </div>
      ) : null}

      {step === "codes" ? (
        <div className="grid gap-4">
          <p className="text-body-sm text-pretty text-muted-foreground">
            {l.codesIntro}
          </p>
          <RecoveryCodes codes={recoveryCodes} title={recoveryTitle} labels={l.recoveryCodes} />
          <div className="flex items-start gap-2.5">
            <Checkbox id={savedId} checked={saved} onCheckedChange={(v) => setSaved(v === true)} className="mt-0.5" />
            <Label htmlFor={savedId} className="font-normal text-body-sm">{l.savedCheckbox}</Label>
          </div>
          <div className="flex justify-end">
            <Button
              type="button"
              disabled={!saved}
              onClick={() => {
                go("done");
                announce(l.turnedOn);
                onComplete?.();
              }}
            >
              {l.turnOn}
            </Button>
          </div>
        </div>
      ) : null}

      {step === "done" ? (
        <div role="status" className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4">
          <span aria-hidden="true" className="grid size-9 shrink-0 animate-snap-in place-items-center rounded-full bg-success text-success-foreground"><CircleCheckIcon className="size-5" /></span>
          <p className="text-body-sm text-pretty">
            {l.doneBody}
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
  /** Every string, for translation. Defaults in defaultTwoFactorManageLabels. */
  labels?: Partial<TwoFactorManageLabels>;
}

export interface TwoFactorManageLabels {
  on: string;
  primary: string;
  /** Dates arrive formatted in the locale. */
  added: (date: string) => string;
  lastUsed: (date: string) => string;
  makePrimary: string;
  remove: string;
  /** Name of the remove button. */
  removeMethod: (label: string) => string;
  /** Three codes or fewer; `count` arrives formatted in the locale. */
  codesLow: (n: number, count: string) => string;
  codesLeft: (n: number, count: string) => string;
  addMethod: string;
  viewCodes: string;
  makeNewCodes: string;
  turnOff: string;
}

export const defaultTwoFactorManageLabels: TwoFactorManageLabels = {
  on: "Two-step verification is on",
  primary: "Primary",
  added: (date) => `Added ${date}`,
  lastUsed: (date) => `last used ${date}`,
  makePrimary: "Make primary",
  remove: "Remove",
  removeMethod: (label) => `Remove ${label}`,
  codesLow: (n, count) =>
    `${n === 0 ? "You have no recovery codes left." : n === 1 ? "You have 1 recovery code left." : `You have ${count} recovery codes left.`} Make new ones so you can't get locked out.`,
  codesLeft: (_n, count) => `${count} recovery codes left.`,
  addMethod: "Add a method",
  viewCodes: "View recovery codes",
  makeNewCodes: "Make new codes",
  turnOff: "Turn off",
};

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
  labels: labelsProp,
  className,
  ...props
}: TwoFactorManageProps) {
  const { locale } = useLocale();
  const l = { ...defaultTwoFactorManageLabels, ...labelsProp };
  const timeZone = useHydrationSafeTimeZone();
  return (
    <div data-slot="two-factor-manage" className={cn("grid gap-4", className)} {...props}>
      <div className="flex items-center gap-2 text-body-sm">
        <ShieldCheckIcon className="size-4 text-success" />
        <span className="font-semibold">{l.on}</span>
      </div>
      <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
        {methods.map((m) => (
          <li key={m.id} data-slot="two-factor-method" className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4 [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5">
            <span aria-hidden="true" className="text-muted-foreground">{m.icon ?? kindIcon[m.kind]}</span>
            <div className="grid min-w-0 flex-1 gap-0.5">
              <span className="flex flex-wrap items-center gap-2 text-label">
                {m.label}
                {m.primary ? <Badge variant="outline">{l.primary}</Badge> : null}
              </span>
              <span className="text-caption text-muted-foreground">
                {[m.addedAt ? l.added(formatDate(m.addedAt, locale, { timeZone })) : null, m.lastUsedAt ? l.lastUsed(formatDate(m.lastUsedAt, locale, { timeZone })) : null].filter(Boolean).join(", ")}
              </span>
            </div>
            <div className="flex gap-1">
              {!m.primary && onMakePrimary ? <Button type="button" variant="ghost" size="sm" onClick={() => onMakePrimary(m.id)}>{l.makePrimary}</Button> : null}
              {onRemoveMethod && methods.length > 1 ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => onRemoveMethod(m.id)} aria-label={l.removeMethod(m.label)}>{l.remove}</Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      {recoveryCodesLeft !== undefined ? (
        recoveryCodesLeft <= 3 ? (
          <Alert variant="warning">
            <AlertDescription>
              {l.codesLow(recoveryCodesLeft, formatNumber(recoveryCodesLeft, locale))}
            </AlertDescription>
          </Alert>
        ) : (
          <p className="text-body-sm text-muted-foreground">{l.codesLeft(recoveryCodesLeft, formatNumber(recoveryCodesLeft, locale))}</p>
        )
      ) : null}
      <div className="flex flex-wrap gap-2">
        {onAddMethod ? <Button type="button" variant="secondary" onClick={onAddMethod}>{l.addMethod}</Button> : null}
        {onViewCodes ? <Button type="button" variant="outline" onClick={onViewCodes}>{l.viewCodes}</Button> : null}
        {onRegenerateCodes ? <Button type="button" variant="outline" onClick={onRegenerateCodes}>{l.makeNewCodes}</Button> : null}
        {onDisable ? <Button type="button" variant="ghost" className="text-destructive hover:text-destructive" onClick={onDisable}>{l.turnOff}</Button> : null}
      </div>
    </div>
  );
}
