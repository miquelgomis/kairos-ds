"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { ExternalLinkIcon, MailIcon } from "../lib/icons.tsx";
import { sanitizeUrl } from "../lib/url.ts";
import { Button } from "./button.tsx";
import { useHydratedNow } from "./relative-time.tsx";

/**
 * A resend cooldown: `remaining` seconds tick down to 0, `start()` begins a
 * new wait. Starts running on mount, because the first message was just sent.
 */
export function useResendCooldown(seconds = 30, { startOnMount = true }: { startOnMount?: boolean } = {}) {
  // The clock is read after hydration, so server and client agree; the first wait starts then.
  const hydratedNow = useHydratedNow();
  const [tickNow, setNow] = React.useState<number | null>(null);
  const [started, setUntil] = React.useState<number | null>(null);
  const until = started ?? (startOnMount && hydratedNow !== null ? hydratedNow + seconds * 1000 : null);
  const now = Math.max(hydratedNow ?? 0, tickNow ?? 0);
  React.useEffect(() => {
    if (until === null) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= until) clearInterval(id);
    }, 250);
    return () => clearInterval(id);
  }, [until]);
  const remaining = until === null ? 0 : Math.max(0, Math.ceil((until - now) / 1000));
  const start = React.useCallback(() => {
    const t = Date.now();
    setNow(t);
    setUntil(t + seconds * 1000);
  }, [seconds]);
  return { remaining, ready: remaining === 0, start };
}

export interface MailApp {
  name: string;
  href: string;
  icon?: React.ReactNode;
}

/** Webmail inboxes people most often use. Pass your own list for other regions. */
export const defaultMailApps: readonly MailApp[] = [
  { name: "Gmail", href: "https://mail.google.com/mail/u/0/#inbox" },
  { name: "Outlook", href: "https://outlook.live.com/mail/0/inbox" },
];

export interface MagicLinkSentProps extends React.ComponentProps<"div"> {
  /** The address the message went to. */
  email: string;
  /** What the link does; changes the copy. Default "sign-in". */
  purpose?: "sign-in" | "verify" | "reset";
  /** Send again. Return a promise to show a busy state; return a string to show it as an error. */
  onResend?: () => void | string | Promise<void | string>;
  /** Seconds before another resend. Default 30. */
  cooldown?: number;
  /** "Wrong address?" action. */
  onChangeEmail?: () => void;
  /** Inbox shortcuts. Pass [] to hide them. */
  mailApps?: readonly MailApp[];
  /** How long the link works, e.g. "15 minutes". */
  expiresIn?: string;
  /** Heading level element. Default h2. */
  headingLevel?: "h1" | "h2" | "h3";
  /** Every string, for translation. */
  labels?: Partial<MagicLinkSentLabels>;
}

type MagicLinkPurpose = "sign-in" | "verify" | "reset";

export interface MagicLinkSentLabels {
  title: Record<MagicLinkPurpose, string>;
  /** Text before the address. */
  body: Record<MagicLinkPurpose, string>;
  /** After the address when expiresIn is set: " It works for 15 minutes." */
  expires: (expiresIn: string) => string;
  open: (app: string) => string;
  newTab: string;
  nothingYet: string;
  resend: string;
  /** The cooling-down resend link; seconds arrives already styled. */
  resendIn: (seconds: React.ReactNode) => React.ReactNode;
  /** Announced after a resend. */
  sentAgain: (email: string) => string;
  changeEmail: string;
  /** Shown when onResend throws without a message. */
  error: string;
}

export const defaultMagicLinkSentLabels: MagicLinkSentLabels = {
  title: { "sign-in": "Check your inbox", verify: "Verify your email", reset: "Check your inbox" },
  body: {
    "sign-in": "We sent a sign-in link to",
    verify: "We sent a confirmation link to",
    reset: "If an account exists for this address, we sent a reset link to",
  },
  expires: (expiresIn) => ` It works for ${expiresIn}.`,
  open: (app) => `Open ${app}`,
  newTab: "(opens in a new tab)",
  nothingYet: "Nothing yet? Check spam, or",
  resend: "send it again",
  resendIn: (seconds) => <>send again in {seconds} s</>,
  sentAgain: (email) => `Sent again to ${email}.`,
  changeEmail: "Use a different email",
  error: "Something went wrong. Try again.",
};

/**
 * The "check your inbox" state after a magic link, verification or reset
 * email: where it went, shortcuts to webmail, resend with a visible
 * cooldown, and a way to fix a mistyped address.
 */
export function MagicLinkSent({
  email,
  purpose = "sign-in",
  onResend,
  cooldown = 30,
  onChangeEmail,
  mailApps = defaultMailApps,
  expiresIn,
  headingLevel: Heading = "h2",
  labels: labelsProp,
  className,
  ...props
}: MagicLinkSentProps) {
  const { remaining, ready, start } = useResendCooldown(cooldown);
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const labels = {
    ...defaultMagicLinkSentLabels,
    ...labelsProp,
    title: { ...defaultMagicLinkSentLabels.title, ...labelsProp?.title },
    body: { ...defaultMagicLinkSentLabels.body, ...labelsProp?.body },
  };
  const text = { title: labels.title[purpose], body: labels.body[purpose] };

  const resend = async () => {
    if (!ready || pending) return;
    setPending(true);
    setError(null);
    try {
      const result = await onResend?.();
      if (typeof result === "string" && result) {
        setError(result);
        announce(result, "assertive");
      } else {
        start();
        announce(labels.sentAgain(email));
      }
    } catch (cause) {
      const message = cause instanceof Error && cause.message ? cause.message : labels.error;
      setError(message);
      announce(message, "assertive");
    } finally {
      setPending(false);
    }
  };

  return (
    <div data-slot="magic-link-sent" data-purpose={purpose} className={cn("grid gap-5 text-center", className)} {...props}>
      <span aria-hidden="true" className="mx-auto grid size-14 animate-snap-in place-items-center rounded-2xl bg-foreground/10 text-foreground [&_svg]:size-6">
        <MailIcon />
      </span>
      <div className="grid gap-1.5">
        <Heading data-slot="magic-link-sent-title" className="font-display text-heading-3 text-balance">
          {text.title}
        </Heading>
        <p className="text-body text-pretty text-muted-foreground">
          {text.body} <strong data-slot="magic-link-sent-email" className="font-semibold break-all text-foreground">{email}</strong>.
          {expiresIn ? labels.expires(expiresIn) : null}
        </p>
      </div>
      {mailApps.length ? (
        <div data-slot="magic-link-sent-apps" className="flex flex-wrap justify-center gap-2">
          {mailApps.map((app) => {
            // A javascript: or data: href never becomes a link.
            const href = sanitizeUrl(app.href);
            return href ? (
              <Button key={app.name} asChild variant="outline" size="md">
                <a href={href} target="_blank" rel="noreferrer">
                  {app.icon}
                  {labels.open(app.name)}
                  <ExternalLinkIcon className="text-muted-foreground" />
                  <span className="sr-only">{labels.newTab}</span>
                </a>
              </Button>
            ) : null;
          })}
        </div>
      ) : null}
      <div className="grid justify-items-center gap-1 text-body-sm text-muted-foreground">
        {onResend ? (
          <p>
            {labels.nothingYet}{" "}
            <Button
              type="button"
              variant="link"
              data-slot="magic-link-sent-resend"
              data-state={ready ? "ready" : "cooling"}
              disabled={!ready}
              pending={pending}
              onClick={() => void resend()}
              className="text-body-sm disabled:opacity-60"
            >
              {ready ? labels.resend : labels.resendIn(<span className="font-mono tabular-nums">{remaining}</span>)}
            </Button>
          </p>
        ) : null}
        {error ? <p role="alert" className="text-destructive">{error}</p> : null}
        {onChangeEmail ? (
          <Button type="button" variant="link" onClick={onChangeEmail} className="text-body-sm">
            {labels.changeEmail}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
