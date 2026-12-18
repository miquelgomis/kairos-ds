"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { ArrowLeftIcon, CircleCheckIcon, ExternalLinkIcon } from "../lib/icons.tsx";
import { isStatusGroup, type StatusListItem } from "../lib/status-page.ts";
import { Button } from "./button.tsx";
import { Checkbox } from "./checkbox.tsx";
import { CopyField } from "./copy-button.tsx";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.tsx";
import { Input } from "./input.tsx";
import { InputOTP, InputOTPGroup, InputOTPSlot, REGEXP_ONLY_DIGITS } from "./input-otp.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs.tsx";
import { formatNumber } from "../lib/format.ts";
import { sanitizeUrl } from "../lib/url.ts";
import { useLocale } from "./locale-provider.tsx";

export type SubscribeChannel = "email" | "sms" | "webhook" | "slack" | "feed";

export interface SubscribeRequest {
  channel: "email" | "sms" | "webhook";
  /** Email address, phone number with country code, or webhook URL. */
  address: string;
  /** Empty means every component. */
  componentIds: string[];
  /** Webhook only: where to write when deliveries fail. */
  fallbackEmail?: string;
}

export interface StatusSubscribeProps extends Omit<React.ComponentProps<"div">, "onSubmit"> {
  /** Tabs to offer, in order. Default email, webhook, Slack, RSS/Atom. */
  channels?: readonly SubscribeChannel[];
  /** Offer per-component subscriptions with a checkbox tree. */
  components?: readonly StatusListItem[];
  /**
   * Save the subscription. Resolve with `{ verify: true }` to ask for the
   * code sent to the address (email and SMS default to verifying), throw an
   * Error to show its message. Sending is the host's job.
   */
  onSubscribe?: (request: SubscribeRequest) => Promise<{ verify?: boolean } | void> | { verify?: boolean } | void;
  /** Check the code. Resolve false or throw to reject it. */
  onVerify?: (request: SubscribeRequest & { code: string }) => Promise<boolean | void> | boolean | void;
  /** Send the code again. */
  onResend?: (request: SubscribeRequest) => Promise<void> | void;
  /** Length of the verification code. Default 6. */
  codeLength?: number;
  feeds?: { rss?: string; atom?: string };
  /** OAuth install links. */
  slackHref?: string;
  teamsHref?: string;
  /** Shown under the SMS form. Be honest about costs. Default "Standard message rates may apply." */
  smsNote?: React.ReactNode;
  /** Link to manage or cancel an existing subscription. */
  manageHref?: string;
  defaultChannel?: SubscribeChannel;
  /** Leading icon per channel tab. Any source. */
  icons?: Partial<Record<SubscribeChannel, React.ReactNode>>;
  /** Every string, for translation. Defaults in defaultStatusSubscribeLabels. */
  labels?: Partial<StatusSubscribeLabels>;
}

export interface StatusSubscribeLabels extends Record<SubscribeChannel, string> {
  /** Name of the channel tabs. */
  subscribeBy: string;
  slackIntro: string;
  connectSlack: string;
  connectTeams: string;
  feedIntro: string;
  rss: string;
  rssUrl: string;
  atom: string;
  atomUrl: string;
  manage: string;
  /** Default of smsNote. */
  smsNote: string;
  invalidEmail: string;
  invalidPhone: string;
  phoneCountryCode: string;
  useHttps: string;
  invalidUrl: string;
  invalidFallback: string;
  codeSent: (address: string) => string;
  subscribed: string;
  subscribeFailed: string;
  /** The third argument formats a number in the locale. */
  enterAllDigits: (digits: number, fmt: (n: number) => string) => string;
  codeMismatch: string;
  codeMismatchShort: string;
  doneTitle: string;
  /** "Updates go to {address} for 2 components." `components` is 0 for every component. */
  doneTo: (address: React.ReactNode, components: number, fmt: (n: number) => string) => React.ReactNode;
  codeLabel: string;
  /** "Sent to {address}. It expires in 10 minutes." */
  codeSentTo: (address: React.ReactNode) => React.ReactNode;
  confirm: string;
  resend: string;
  codeResent: string;
  /** Shown when onResend rejects: no new code was sent. */
  resendFailed: string;
  changeNumber: string;
  changeAddress: string;
  emailHint: string;
  smsHint: string;
  webhookHint: string;
  emailField: string;
  phoneField: string;
  endpointField: string;
  emailPlaceholder: string;
  phonePlaceholder: string;
  endpointPlaceholder: string;
  fallbackEmail: string;
  fallbackHint: string;
  subscribe: string;
  components: string;
  componentsHint: string;
}

export const defaultStatusSubscribeLabels: StatusSubscribeLabels = {
  email: "Email",
  sms: "SMS",
  webhook: "Webhook",
  slack: "Slack",
  feed: "RSS / Atom",
  subscribeBy: "Subscribe by",
  slackIntro: "Get incident and maintenance updates in a channel. You choose the channel when you connect.",
  connectSlack: "Connect Slack",
  connectTeams: "Connect Microsoft Teams",
  feedIntro: "Paste a link into your feed reader. Updates arrive as they are posted.",
  rss: "RSS",
  rssUrl: "RSS feed URL",
  atom: "Atom",
  atomUrl: "Atom feed URL",
  manage: "Manage or cancel a subscription",
  smsNote: "Standard message rates may apply.",
  invalidEmail: "Enter an email address like name@example.com.",
  invalidPhone: "Enter a phone number with its country code, like +34 600 000 000.",
  phoneCountryCode: "Start with the country code, like +34.",
  useHttps: "Use an https:// address.",
  invalidUrl: "Enter a full URL, like https://example.com/hooks/status.",
  invalidFallback: "The fallback email does not look right.",
  codeSent: (address) => `We sent a code to ${address}.`,
  subscribed: "Subscribed.",
  subscribeFailed: "Could not subscribe. Try again.",
  enterAllDigits: (n, f) => `Enter all ${f(n)} digits.`,
  codeMismatch: "That code did not match. Check the latest message and try again.",
  codeMismatchShort: "That code did not match.",
  doneTitle: "You are subscribed",
  doneTo: (address, n, f) => (
    <>
      Updates go to {address}
      {n ? ` for ${n === 1 ? "1 component" : `${f(n)} components`}.` : " for every component."}
    </>
  ),
  codeLabel: "Enter the code we sent",
  codeSentTo: (address) => <>Sent to {address}. It expires in 10 minutes.</>,
  confirm: "Confirm",
  resend: "Send a new code",
  codeResent: "We sent a new code.",
  resendFailed: "Could not send a new code. Try again.",
  changeNumber: "Change number",
  changeAddress: "Change address",
  emailHint: "Get an email when an incident is posted, updated or resolved, and before maintenance.",
  smsHint: "Get a text message when an incident is posted or resolved.",
  webhookHint: "We POST a JSON payload to your endpoint for every update.",
  emailField: "Email",
  phoneField: "Phone number",
  endpointField: "Endpoint URL",
  emailPlaceholder: "ops@yourcompany.com",
  phonePlaceholder: "+34 600 000 000",
  endpointPlaceholder: "https://example.com/hooks/status",
  fallbackEmail: "Fallback email",
  fallbackHint: "We write here if deliveries keep failing.",
  subscribe: "Subscribe",
  components: "Components",
  componentsHint: "Leave all unchecked to hear about everything.",
};
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Subscribe to updates: email or SMS with a code to confirm, a webhook with a
 * fallback address, Slack or Teams, and RSS and Atom links to copy. Pick the
 * components you care about from a checkbox tree. The component collects and
 * validates; sending is the host's job.
 */
export function StatusSubscribe({
  channels = ["email", "webhook", "slack", "feed"],
  components = [],
  onSubscribe,
  onVerify,
  onResend,
  codeLength = 6,
  feeds = {},
  slackHref,
  teamsHref,
  smsNote: smsNoteProp,
  manageHref,
  defaultChannel,
  icons,
  labels: labelsProp,
  className,
  ...props
}: StatusSubscribeProps) {
  const labels = { ...defaultStatusSubscribeLabels, ...labelsProp };
  const smsNote = smsNoteProp ?? labels.smsNote;
  // Links from config or data: javascript:, data: and other schemes drop the link.
  const slackUrl = sanitizeUrl(slackHref);
  const teamsUrl = sanitizeUrl(teamsHref);
  const manageUrl = sanitizeUrl(manageHref);
  return (
    // grid-cols-1 is minmax(0, 1fr): the channel row scrolls inside a narrow parent instead of widening it.
    <div data-slot="status-subscribe" className={cn("grid grid-cols-1 gap-4", className)} {...props}>
      <Tabs defaultValue={defaultChannel ?? channels[0]} className="min-w-0">
        <div className="-mx-1 overflow-x-auto px-1">
          <TabsList aria-label={labels.subscribeBy}>
            {channels.map((c) => (
              <TabsTrigger key={c} value={c} data-channel={c}>
                {icons?.[c] ? <span aria-hidden="true" className="flex [&_svg]:size-4 [&_[data-icon]]:size-4">{icons[c]}</span> : null}
                {labels[c]}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        {channels.map((c) => (
          <TabsContent key={c} value={c} className="pt-2">
            {c === "email" || c === "sms" || c === "webhook" ? (
              <AddressForm
                channel={c}
                components={components}
                onSubscribe={onSubscribe}
                onVerify={onVerify}
                onResend={onResend}
                codeLength={codeLength}
                smsNote={smsNote}
                labels={labels}
              />
            ) : null}
            {c === "slack" ? (
              <div className="grid gap-3">
                <p className="text-body-sm text-pretty text-muted-foreground">{labels.slackIntro}</p>
                <div className="flex flex-wrap gap-2">
                  {slackUrl ? (
                    <Button asChild variant="secondary">
                      <a href={slackUrl}>
                        {labels.connectSlack} <ExternalLinkIcon />
                      </a>
                    </Button>
                  ) : null}
                  {teamsUrl ? (
                    <Button asChild variant="secondary">
                      <a href={teamsUrl}>
                        {labels.connectTeams} <ExternalLinkIcon />
                      </a>
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : null}
            {c === "feed" ? (
              <div className="grid gap-3">
                <p className="text-body-sm text-pretty text-muted-foreground">{labels.feedIntro}</p>
                {feeds.rss ? (
                  <Field>
                    <FieldLabel>{labels.rss}</FieldLabel>
                    <CopyField value={feeds.rss} label={labels.rssUrl} />
                  </Field>
                ) : null}
                {feeds.atom ? (
                  <Field>
                    <FieldLabel>{labels.atom}</FieldLabel>
                    <CopyField value={feeds.atom} label={labels.atomUrl} />
                  </Field>
                ) : null}
              </div>
            ) : null}
          </TabsContent>
        ))}
      </Tabs>
      {manageUrl ? (
        <a href={manageUrl} data-slot="status-subscribe-manage" className="w-fit rounded-xs text-caption text-muted-foreground underline decoration-border decoration-2 underline-offset-4 hover:text-foreground hover:decoration-primary focus-ring">
          {labels.manage}
        </a>
      ) : null}
    </div>
  );
}

function AddressForm({
  channel,
  components,
  onSubscribe,
  onVerify,
  onResend,
  codeLength,
  smsNote,
  labels,
}: {
  channel: "email" | "sms" | "webhook";
  components: readonly StatusListItem[];
  onSubscribe?: StatusSubscribeProps["onSubscribe"];
  onVerify?: StatusSubscribeProps["onVerify"];
  onResend?: StatusSubscribeProps["onResend"];
  codeLength: number;
  smsNote: React.ReactNode;
  labels: StatusSubscribeLabels;
}) {
  const { locale } = useLocale();
  const fmt = (n: number) => formatNumber(n, locale);
  const [step, setStep] = React.useState<"form" | "verify" | "done">("form");
  const [address, setAddress] = React.useState("");
  const [fallback, setFallback] = React.useState("");
  const [selected, setSelected] = React.useState<string[]>([]);
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);
  const [resending, setResending] = React.useState(false);
  const resendRunning = React.useRef(false);
  const request: SubscribeRequest = { channel, address: address.trim(), componentIds: selected, fallbackEmail: channel === "webhook" && fallback.trim() ? fallback.trim() : undefined };
  const formId = React.useId();

  const validate = (): string | null => {
    const a = address.trim();
    if (channel === "email" && !EMAIL.test(a)) return labels.invalidEmail;
    if (channel === "sms" && a.replace(/[^\d]/g, "").length < 7) return labels.invalidPhone;
    if (channel === "sms" && !a.startsWith("+")) return labels.phoneCountryCode;
    if (channel === "webhook") {
      try {
        const url = new URL(a);
        if (url.protocol !== "https:") return labels.useHttps;
      } catch {
        return labels.invalidUrl;
      }
      if (fallback.trim() && !EMAIL.test(fallback.trim())) return labels.invalidFallback;
    }
    return null;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validate();
    setError(problem);
    if (problem) return;
    setPending(true);
    try {
      const result = await onSubscribe?.(request);
      const verify = result && typeof result === "object" && "verify" in result ? result.verify : channel !== "webhook";
      setStep(verify ? "verify" : "done");
      announce(verify ? labels.codeSent(request.address) : labels.subscribed);
    } catch (err) {
      setError(err instanceof Error ? err.message : labels.subscribeFailed);
    } finally {
      setPending(false);
    }
  };

  const verify = async (value = code) => {
    if (value.length < codeLength) {
      setError(labels.enterAllDigits(codeLength, fmt));
      return;
    }
    setPending(true);
    try {
      const ok = await onVerify?.({ ...request, code: value });
      if (ok === false) {
        setError(labels.codeMismatch);
        return;
      }
      setError(null);
      setStep("done");
      announce(labels.subscribed);
    } catch (err) {
      setError(err instanceof Error ? err.message : labels.codeMismatchShort);
    } finally {
      setPending(false);
    }
  };

  // One resend at a time; a rejection says so instead of an unhandled rejection under "We sent a code".
  const resend = async () => {
    if (!onResend || resendRunning.current) return;
    resendRunning.current = true;
    setResending(true);
    try {
      await onResend(request);
      setError(null);
      announce(labels.codeResent);
    } catch {
      setError(labels.resendFailed);
      announce(labels.resendFailed);
    } finally {
      resendRunning.current = false;
      setResending(false);
    }
  };

  if (step === "done") {
    return (
      <div data-slot="status-subscribe-done" className="flex items-start gap-3 rounded-xl border border-border bg-background p-4 animate-snap-in">
        <CircleCheckIcon className="mt-0.5 size-5 shrink-0 text-success" />
        <div className="grid gap-1">
          <p className="text-label">{labels.doneTitle}</p>
          <p className="text-body-sm text-muted-foreground">
            {labels.doneTo(<span className="font-mono text-code text-foreground break-all">{request.address}</span>, selected.length, fmt)}
          </p>
        </div>
      </div>
    );
  }

  if (step === "verify") {
    return (
      <form
        data-slot="status-subscribe-verify"
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void verify();
        }}
      >
        <Field invalid={!!error}>
          <FieldLabel>{labels.codeLabel}</FieldLabel>
          <FieldDescription>{labels.codeSentTo(<span className="font-mono text-foreground break-all">{request.address}</span>)}</FieldDescription>
          <InputOTP
            maxLength={codeLength}
            pattern={REGEXP_ONLY_DIGITS}
            value={code}
            onChange={(v) => {
              setCode(v);
              setError(null);
            }}
            onComplete={(v: string) => void verify(v)}
          >
            <InputOTPGroup className="gap-1.5">
              {Array.from({ length: codeLength }, (_, i) => (
                <InputOTPSlot key={i} index={i} className="w-9 sm:w-10" />
              ))}
            </InputOTPGroup>
          </InputOTP>
          <FieldError>{error}</FieldError>
        </Field>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" pending={pending}>
            {labels.confirm}
          </Button>
          {onResend ? (
            <Button type="button" variant="ghost" pending={resending} onClick={() => void resend()}>
              {labels.resend}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setStep("form");
              setCode("");
              setError(null);
            }}
          >
            <ArrowLeftIcon className="rtl:rotate-180" />
            {channel === "sms" ? labels.changeNumber : labels.changeAddress}
          </Button>
        </div>
      </form>
    );
  }

  return (
    <form data-slot="status-subscribe-form" className="grid gap-3" onSubmit={submit} noValidate aria-describedby={`${formId}-hint`}>
      <p id={`${formId}-hint`} className="text-body-sm text-pretty text-muted-foreground">
        {channel === "email" ? labels.emailHint : channel === "sms" ? labels.smsHint : labels.webhookHint}
      </p>
      <Field invalid={!!error}>
        <FieldLabel>{channel === "email" ? labels.emailField : channel === "sms" ? labels.phoneField : labels.endpointField}</FieldLabel>
        <Input
          type={channel === "email" ? "email" : channel === "sms" ? "tel" : "url"}
          inputMode={channel === "sms" ? "tel" : undefined}
          autoComplete={channel === "email" ? "email" : channel === "sms" ? "tel" : "url"}
          placeholder={channel === "email" ? labels.emailPlaceholder : channel === "sms" ? labels.phonePlaceholder : labels.endpointPlaceholder}
          value={address}
          onChange={(e) => {
            setAddress(e.target.value);
            setError(null);
          }}
          className={channel === "webhook" ? "font-mono text-code" : undefined}
        />
        {channel === "sms" ? <FieldDescription>{smsNote}</FieldDescription> : null}
        <FieldError>{error}</FieldError>
      </Field>
      {channel === "webhook" ? (
        <Field>
          <FieldLabel>{labels.fallbackEmail}</FieldLabel>
          <Input type="email" autoComplete="email" placeholder={labels.emailPlaceholder} value={fallback} onChange={(e) => setFallback(e.target.value)} />
          <FieldDescription>{labels.fallbackHint}</FieldDescription>
        </Field>
      ) : null}
      {components.length ? <ComponentPicker items={components} value={selected} onChange={setSelected} labels={labels} /> : null}
      <Button type="submit" pending={pending} className="w-fit">
        {labels.subscribe}
      </Button>
    </form>
  );
}

/** A checkbox tree: every component, or groups and components one by one. Groups go indeterminate when partly chosen. */
function ComponentPicker({
  items,
  value,
  onChange,
  labels,
}: {
  items: readonly StatusListItem[];
  value: string[];
  onChange: (ids: string[]) => void;
  labels: StatusSubscribeLabels;
}) {
  const all = items.flatMap((i) => (isStatusGroup(i) ? i.components.map((c) => c.id) : [i.id]));
  const set = new Set(value);
  const state = (ids: string[]): boolean | "indeterminate" => {
    const n = ids.filter((id) => set.has(id)).length;
    return n === 0 ? false : n === ids.length ? true : "indeterminate";
  };
  const toggle = (ids: string[], on: boolean) => {
    const next = new Set(set);
    for (const id of ids) {
      if (on) next.add(id);
      else next.delete(id);
    }
    onChange(all.filter((id) => next.has(id)));
  };
  const id = React.useId();
  const row = (key: string, label: string, ids: string[], nested: boolean) => (
    <li key={key} className={cn("flex items-center gap-2.5 py-1", nested && "ps-7")}>
      <Checkbox id={`${id}-${key}`} checked={state(ids)} onCheckedChange={(v) => toggle(ids, v === true)} />
      <label htmlFor={`${id}-${key}`} className="text-body-sm select-none">
        {label}
      </label>
    </li>
  );
  return (
    <fieldset data-slot="status-subscribe-components" className="grid gap-1">
      <legend className="mb-1 text-label">{labels.components}</legend>
      <p className="text-caption text-muted-foreground">{labels.componentsHint}</p>
      <ul className="max-h-56 overflow-y-auto rounded-lg border border-border bg-background px-3 py-2">
        {items.map((item) =>
          isStatusGroup(item) ? (
            <React.Fragment key={item.id}>
              {row(item.id, item.name, item.components.map((c) => c.id), false)}
              {item.components.map((c) => row(c.id, c.name, [c.id], true))}
            </React.Fragment>
          ) : (
            row(item.id, item.name, [item.id], false)
          ),
        )}
      </ul>
    </fieldset>
  );
}
