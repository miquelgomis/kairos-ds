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
}

const channelLabel: Record<SubscribeChannel, string> = { email: "Email", sms: "SMS", webhook: "Webhook", slack: "Slack", feed: "RSS / Atom" };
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
  smsNote = "Standard message rates may apply.",
  manageHref,
  defaultChannel,
  icons,
  className,
  ...props
}: StatusSubscribeProps) {
  return (
    // grid-cols-1 is minmax(0, 1fr): the channel row scrolls inside a narrow parent instead of widening it.
    <div data-slot="status-subscribe" className={cn("grid grid-cols-1 gap-4", className)} {...props}>
      <Tabs defaultValue={defaultChannel ?? channels[0]} className="min-w-0">
        <div className="-mx-1 overflow-x-auto px-1">
          <TabsList aria-label="Subscribe by">
            {channels.map((c) => (
              <TabsTrigger key={c} value={c} data-channel={c}>
                {icons?.[c] ? <span aria-hidden="true" className="flex [&_svg]:size-4 [&_[data-icon]]:size-4">{icons[c]}</span> : null}
                {channelLabel[c]}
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
              />
            ) : null}
            {c === "slack" ? (
              <div className="grid gap-3">
                <p className="text-body-sm text-pretty text-muted-foreground">Get incident and maintenance updates in a channel. You choose the channel when you connect.</p>
                <div className="flex flex-wrap gap-2">
                  {slackHref ? (
                    <Button asChild variant="secondary">
                      <a href={slackHref}>
                        Connect Slack <ExternalLinkIcon />
                      </a>
                    </Button>
                  ) : null}
                  {teamsHref ? (
                    <Button asChild variant="secondary">
                      <a href={teamsHref}>
                        Connect Microsoft Teams <ExternalLinkIcon />
                      </a>
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : null}
            {c === "feed" ? (
              <div className="grid gap-3">
                <p className="text-body-sm text-pretty text-muted-foreground">Paste a link into your feed reader. Updates arrive as they are posted.</p>
                {feeds.rss ? (
                  <Field>
                    <FieldLabel>RSS</FieldLabel>
                    <CopyField value={feeds.rss} label="RSS feed URL" />
                  </Field>
                ) : null}
                {feeds.atom ? (
                  <Field>
                    <FieldLabel>Atom</FieldLabel>
                    <CopyField value={feeds.atom} label="Atom feed URL" />
                  </Field>
                ) : null}
              </div>
            ) : null}
          </TabsContent>
        ))}
      </Tabs>
      {manageHref ? (
        <a href={manageHref} data-slot="status-subscribe-manage" className="w-fit rounded-xs text-caption text-muted-foreground underline decoration-border decoration-2 underline-offset-4 hover:text-foreground hover:decoration-primary focus-ring">
          Manage or cancel a subscription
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
}: {
  channel: "email" | "sms" | "webhook";
  components: readonly StatusListItem[];
  onSubscribe?: StatusSubscribeProps["onSubscribe"];
  onVerify?: StatusSubscribeProps["onVerify"];
  onResend?: StatusSubscribeProps["onResend"];
  codeLength: number;
  smsNote: React.ReactNode;
}) {
  const [step, setStep] = React.useState<"form" | "verify" | "done">("form");
  const [address, setAddress] = React.useState("");
  const [fallback, setFallback] = React.useState("");
  const [selected, setSelected] = React.useState<string[]>([]);
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);
  const request: SubscribeRequest = { channel, address: address.trim(), componentIds: selected, fallbackEmail: channel === "webhook" && fallback.trim() ? fallback.trim() : undefined };
  const formId = React.useId();

  const validate = (): string | null => {
    const a = address.trim();
    if (channel === "email" && !EMAIL.test(a)) return "Enter an email address like name@example.com.";
    if (channel === "sms" && a.replace(/[^\d]/g, "").length < 7) return "Enter a phone number with its country code, like +34 600 000 000.";
    if (channel === "sms" && !a.startsWith("+")) return "Start with the country code, like +34.";
    if (channel === "webhook") {
      try {
        const url = new URL(a);
        if (url.protocol !== "https:") return "Use an https:// address.";
      } catch {
        return "Enter a full URL, like https://example.com/hooks/status.";
      }
      if (fallback.trim() && !EMAIL.test(fallback.trim())) return "The fallback email does not look right.";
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
      announce(verify ? `We sent a code to ${request.address}.` : "Subscribed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not subscribe. Try again.");
    } finally {
      setPending(false);
    }
  };

  const verify = async (value = code) => {
    if (value.length < codeLength) {
      setError(`Enter all ${codeLength} digits.`);
      return;
    }
    setPending(true);
    try {
      const ok = await onVerify?.({ ...request, code: value });
      if (ok === false) {
        setError("That code did not match. Check the latest message and try again.");
        return;
      }
      setError(null);
      setStep("done");
      announce("Subscribed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "That code did not match.");
    } finally {
      setPending(false);
    }
  };

  if (step === "done") {
    return (
      <div data-slot="status-subscribe-done" className="flex items-start gap-3 rounded-xl border border-border bg-background p-4 animate-snap-in">
        <CircleCheckIcon className="mt-0.5 size-5 shrink-0 text-success" />
        <div className="grid gap-1">
          <p className="text-label">You are subscribed</p>
          <p className="text-body-sm text-muted-foreground">
            Updates go to <span className="font-mono text-code text-foreground break-all">{request.address}</span>
            {selected.length ? ` for ${selected.length === 1 ? "1 component" : `${selected.length} components`}.` : " for every component."}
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
          <FieldLabel>Enter the code we sent</FieldLabel>
          <FieldDescription>
            Sent to <span className="font-mono text-foreground break-all">{request.address}</span>. It expires in 10 minutes.
          </FieldDescription>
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
            Confirm
          </Button>
          {onResend ? (
            <Button type="button" variant="ghost" onClick={() => void Promise.resolve(onResend(request)).then(() => announce("We sent a new code."))}>
              Send a new code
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
            Change {channel === "sms" ? "number" : "address"}
          </Button>
        </div>
      </form>
    );
  }

  return (
    <form data-slot="status-subscribe-form" className="grid gap-3" onSubmit={submit} noValidate aria-describedby={`${formId}-hint`}>
      <p id={`${formId}-hint`} className="text-body-sm text-pretty text-muted-foreground">
        {channel === "email"
          ? "Get an email when an incident is posted, updated or resolved, and before maintenance."
          : channel === "sms"
            ? "Get a text message when an incident is posted or resolved."
            : "We POST a JSON payload to your endpoint for every update."}
      </p>
      <Field invalid={!!error}>
        <FieldLabel>{channel === "email" ? "Email" : channel === "sms" ? "Phone number" : "Endpoint URL"}</FieldLabel>
        <Input
          type={channel === "email" ? "email" : channel === "sms" ? "tel" : "url"}
          inputMode={channel === "sms" ? "tel" : undefined}
          autoComplete={channel === "email" ? "email" : channel === "sms" ? "tel" : "url"}
          placeholder={channel === "email" ? "ops@yourcompany.com" : channel === "sms" ? "+34 600 000 000" : "https://example.com/hooks/status"}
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
          <FieldLabel>Fallback email</FieldLabel>
          <Input type="email" autoComplete="email" placeholder="ops@yourcompany.com" value={fallback} onChange={(e) => setFallback(e.target.value)} />
          <FieldDescription>We write here if deliveries keep failing.</FieldDescription>
        </Field>
      ) : null}
      {components.length ? <ComponentPicker items={components} value={selected} onChange={setSelected} /> : null}
      <Button type="submit" pending={pending} className="w-fit">
        Subscribe
      </Button>
    </form>
  );
}

/** A checkbox tree: every component, or groups and components one by one. Groups go indeterminate when partly chosen. */
function ComponentPicker({ items, value, onChange }: { items: readonly StatusListItem[]; value: string[]; onChange: (ids: string[]) => void }) {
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
      <legend className="mb-1 text-label">Components</legend>
      <p className="text-caption text-muted-foreground">Leave all unchecked to hear about everything.</p>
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
