"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatRelativeTime } from "../lib/format.ts";
import { FileCodeIcon, GlobeIcon, MailIcon, UploadIcon } from "../lib/icons.tsx";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./accordion.tsx";
import { Alert, AlertDescription, AlertTitle } from "./alert.tsx";
import { Button } from "./button.tsx";
import { CopyButton, CopyField } from "./copy-button.tsx";
import { useLocale } from "./locale-provider.tsx";
import { formatHydrationSafeDate, useHydratedNow } from "./relative-time.tsx";

export type DomainVerificationMethod = "email" | "meta" | "dns" | "file";
export type DomainVerificationStatus = "idle" | "pending" | "verified" | "failed";

export interface DomainVerificationResult {
  ok: boolean;
  /** Why it failed, in plain words: "No TXT record found on example.com yet." */
  reason?: string;
}

export interface DomainVerificationProps extends Omit<React.ComponentProps<"section">, "children"> {
  /** The domain to prove, without protocol: "example.com". */
  domain: string;
  /** The secret value the checks look for. */
  token: string;
  /** Methods in display order, easiest first. Default email, meta, dns, file. */
  methods?: readonly DomainVerificationMethod[];
  /** DNS record name, relative to the domain. Default "@" (the domain itself). */
  dnsHost?: string;
  /** Text before the token in the TXT value: "kairos-verification=". */
  dnsPrefix?: string;
  /** name attribute of the meta tag. Default "site-verification". */
  metaName?: string;
  /** Path of the file to upload. Default "/.well-known/site-verification.txt". */
  filePath?: string;
  /** Mailboxes at the domain that can receive the link. Default admin, webmaster, postmaster. */
  mailboxes?: readonly string[];
  /** Runs the check for a method. Return ok, or a reason it failed. */
  onVerify?: (method: DomainVerificationMethod) => Promise<DomainVerificationResult | boolean> | DomainVerificationResult | boolean;
  /** Sends the verification link to a mailbox at the domain. */
  onSendEmail?: (address: string) => Promise<void> | void;
  /** Controlled status, e.g. when you poll on the server. */
  status?: DomainVerificationStatus;
  /** Reason shown with a controlled "failed" status. */
  failureReason?: string;
  /** When the last check ran. */
  lastCheckedAt?: Date;
  /** Name of the product, used in the instructions for a developer. Default "our site". */
  productName?: string;
  /** Override method titles, hints or step text. */
  labels?: Partial<Record<DomainVerificationMethod, { title?: string; hint?: string }>>;
  /** Heading level of the title. Default "h3". */
  titleAs?: "h2" | "h3" | "h4";
}

const methodDefaults: Record<DomainVerificationMethod, { title: string; hint: string; icon: React.ReactNode }> = {
  email: { title: "Email at the domain", hint: "About a minute. You need a mailbox at the domain.", icon: <MailIcon /> },
  meta: { title: "Meta tag on the home page", hint: "About 5 minutes. You need to edit the site's HTML head.", icon: <FileCodeIcon /> },
  dns: { title: "DNS TXT record", hint: "About 10 minutes, then up to 48 hours to spread. You need access to DNS.", icon: <GlobeIcon /> },
  file: { title: "Upload a file", hint: "About 5 minutes. You need to upload files to the web server.", icon: <UploadIcon /> },
};

function Value({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div data-slot="domain-verification-value" className={cn("grid gap-1", className)}>
      <span aria-hidden="true" className="text-caption font-medium text-muted-foreground">{label}</span>
      <CopyField label={label} value={value} />
    </div>
  );
}

const stepList = "grid list-decimal gap-3 ps-5 marker:font-semibold marker:text-muted-foreground";

/**
 * Prove control of a domain: a mailbox at the domain, a meta tag, a DNS
 * TXT record or an uploaded file, easiest first. Every value is copyable,
 * the instructions can go to a developer as one message, and the check
 * reports pending, success and failure out loud.
 */
export function DomainVerification({
  domain,
  token,
  methods = ["email", "meta", "dns", "file"],
  dnsHost = "@",
  dnsPrefix = "site-verification=",
  metaName = "site-verification",
  filePath = "/.well-known/site-verification.txt",
  mailboxes = ["admin", "webmaster", "postmaster"],
  onVerify,
  onSendEmail,
  status: statusProp,
  failureReason,
  lastCheckedAt: lastCheckedProp,
  productName = "our site",
  labels,
  titleAs: Title = "h3",
  className,
  ...props
}: DomainVerificationProps) {
  const { locale, timeZone } = useLocale();
  // "Last check 5 minutes ago" needs the clock: the date until hydration, so the server render reads none.
  const now = useHydratedNow();
  const [method, setMethod] = React.useState<string>(methods[0] ?? "");
  const [state, setState] = React.useState<{ status: DomainVerificationStatus; reason?: string; checkedAt?: Date; method?: DomainVerificationMethod }>({ status: "idle" });
  const [mailbox, setMailbox] = React.useState(mailboxes[0] ?? "admin");
  const [sent, setSent] = React.useState<string | null>(null);
  const [sending, setSending] = React.useState(false);
  const status = statusProp ?? state.status;
  const reason = failureReason ?? state.reason;
  const checkedAt = lastCheckedProp ?? state.checkedAt;
  const titleId = React.useId();
  const mailboxName = React.useId();

  const txtValue = `${dnsPrefix}${token}`;
  const metaTag = `<meta name="${metaName}" content="${token}">`;
  const fileUrl = `https://${domain}${filePath}`;
  const meta = (m: DomainVerificationMethod) => ({ ...methodDefaults[m], ...labels?.[m] });

  const instructions = [
    `Please help us verify that we control ${domain} on ${productName}. Any one of these works:`,
    ...methods
      .filter((m) => m !== "email")
      .map((m, i) => {
        if (m === "dns") return `${i + 1}. DNS: add a TXT record. Name: ${dnsHost}. Value: ${txtValue}`;
        if (m === "meta") return `${i + 1}. HTML: add this tag inside <head> of https://${domain}/: ${metaTag}`;
        return `${i + 1}. File: publish ${fileUrl} with this exact content: ${token}`;
      }),
    `Tell me when it is done and I will run the check.`,
  ].join("\n");

  const verify = async (m: DomainVerificationMethod) => {
    if (!onVerify) return;
    setState({ status: "pending", method: m });
    announce(`Checking ${domain}.`);
    let result: DomainVerificationResult;
    try {
      const raw = await onVerify(m);
      result = typeof raw === "boolean" ? { ok: raw } : raw;
    } catch (error) {
      result = { ok: false, reason: error instanceof Error ? error.message : undefined };
    }
    setState({ status: result.ok ? "verified" : "failed", reason: result.reason, checkedAt: new Date(), method: m });
    announce(result.ok ? `${domain} is verified.` : `${domain} is not verified yet. ${result.reason ?? ""}`.trim(), result.ok ? "polite" : "assertive");
  };

  const send = async () => {
    if (!onSendEmail) return;
    const address = `${mailbox}@${domain}`;
    setSending(true);
    try {
      await onSendEmail(address);
      setSent(address);
      announce(`Link sent to ${address}.`);
    } finally {
      setSending(false);
    }
  };

  const verifyButton = (m: DomainVerificationMethod) =>
    onVerify ? (
      <Button
        data-slot="domain-verification-verify"
        size="sm"
        variant={status === "verified" ? "outline" : "primary"}
        pending={status === "pending" && state.method === m}
        onClick={() => void verify(m)}
      >
        {status === "pending" && state.method === m ? "Checking…" : status === "failed" && state.method === m ? "Check again" : "Verify now"}
      </Button>
    ) : null;

  return (
    <section
      data-slot="domain-verification"
      data-status={status}
      aria-labelledby={titleId}
      aria-busy={status === "pending" || undefined}
      className={cn("rounded-2xl border border-border bg-card p-5 text-card-foreground", className)}
      {...props}
    >
      <Title id={titleId} className="font-display text-heading-4 text-balance">
        Verify you own <span className="font-mono text-[0.95em] break-words">{domain}</span>
      </Title>
      <p className="mt-1 max-w-[60ch] text-pretty text-body-sm text-muted-foreground">
        Pick one method. They all prove the same thing; the first ones need the least access.
      </p>

      {status === "verified" ? (
        <Alert variant="success" className="mt-4 animate-snap-in" data-slot="domain-verification-result">
          <AlertTitle>{domain} is verified</AlertTitle>
          <AlertDescription>Keep the record, tag or file in place: we may check again.</AlertDescription>
        </Alert>
      ) : status === "failed" ? (
        <Alert variant="danger" className="mt-4" data-slot="domain-verification-result">
          <AlertTitle>Not verified yet</AlertTitle>
          <AlertDescription>
            {reason ?? `We could not find the value on ${domain}.`} DNS changes can take up to 48 hours to show up.
            {checkedAt ? ` Last check ${now === null ? formatHydrationSafeDate(checkedAt, locale, timeZone) : formatRelativeTime(checkedAt, locale, { now })}.` : null}
          </AlertDescription>
        </Alert>
      ) : null}

      <Accordion type="single" collapsible value={method} onValueChange={setMethod} className="mt-4">
        {methods.map((m, index) => {
          const info = meta(m);
          return (
            <AccordionItem key={m} value={m} data-slot="domain-verification-method" data-method={m}>
              <AccordionTrigger startIcon={info.icon} className="py-3">
                <span className="flex flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-2">
                    {info.title}
                    {index === 0 ? (
                      <span className="inline-flex h-5 items-center rounded-full border border-border px-2 text-caption font-semibold text-muted-foreground">Easiest</span>
                    ) : null}
                  </span>
                  <span className="text-caption font-normal text-muted-foreground">{info.hint}</span>
                </span>
              </AccordionTrigger>
              <AccordionContent className="pt-1">
                {m === "email" ? (
                  <div className="grid gap-3">
                    <fieldset className="grid gap-2">
                      <legend className="mb-2 text-body-sm">We send a link to a mailbox at {domain}. Open it to finish.</legend>
                      <div className="flex flex-wrap gap-2">
                        {mailboxes.map((box) => (
                          <label
                            key={box}
                            className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-input px-3 font-mono text-code has-checked:border-transparent has-checked:bg-highlight has-checked:text-highlight-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring pointer-coarse:h-10"
                          >
                            <input type="radio" name={mailboxName} value={box} checked={mailbox === box} onChange={() => setMailbox(box)} className="sr-only" />
                            {box}@{domain}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button size="sm" variant={sent ? "outline" : "primary"} pending={sending} onClick={() => void send()} disabled={!onSendEmail}>
                        {sent ? "Send again" : "Send link"}
                      </Button>
                      {sent ? <p role="status" className="text-body-sm text-muted-foreground">Sent to {sent}. The link works for 24 hours.</p> : null}
                    </div>
                  </div>
                ) : m === "meta" ? (
                  <ol className={stepList}>
                    <li>
                      Copy this tag.
                      <Value className="mt-2" label="Meta tag" value={metaTag} />
                    </li>
                    <li>Paste it inside the <code className="rounded-xs bg-foreground/10 px-1 font-mono text-code">{"<head>"}</code> of https://{domain}/ and publish.</li>
                    <li className="flex flex-wrap items-center gap-x-3 gap-y-2">Then check. {verifyButton(m)}</li>
                  </ol>
                ) : m === "dns" ? (
                  <ol className={stepList}>
                    <li>Open the DNS settings where {domain} is registered or hosted.</li>
                    <li>
                      Add a TXT record with these values.
                      <div className="mt-2 grid gap-2">
                        <div className="grid grid-cols-[6rem_1fr] gap-2">
                          <Value label="Type" value="TXT" />
                          <Value label="Name or host" value={dnsHost} />
                        </div>
                        <Value label="Value" value={txtValue} />
                      </div>
                    </li>
                    <li className="flex flex-wrap items-center gap-x-3 gap-y-2">Save, then check. Most providers update within minutes. {verifyButton(m)}</li>
                  </ol>
                ) : (
                  <ol className={stepList}>
                    <li>
                      Create a text file whose only content is this value.
                      <Value className="mt-2" label="File content" value={token} />
                    </li>
                    <li>
                      Publish it at this address.
                      <Value className="mt-2" label="File address" value={fileUrl} />
                    </li>
                    <li className="flex flex-wrap items-center gap-x-3 gap-y-2">Then check. {verifyButton(m)}</li>
                  </ol>
                )}
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>

      {methods.some((m) => m !== "email") ? (
        <div data-slot="domain-verification-handoff" className="mt-4 flex flex-col gap-3 rounded-xl bg-foreground/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-label">Someone else runs the site?</p>
            <p className="text-body-sm text-muted-foreground">Send the instructions to your developer.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <CopyButton value={instructions} label="Copy instructions" copiedLabel="Copied" showLabel variant="outline" />
            <Button asChild size="sm" variant="ghost" startIcon={<MailIcon />}>
              <a href={`mailto:?subject=${encodeURIComponent(`Verify ${domain}`)}&body=${encodeURIComponent(instructions)}`}>Email them</a>
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
