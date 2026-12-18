"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatList, formatNumber } from "../lib/format.ts";
import { UserPlusIcon } from "../lib/icons.tsx";
import { Alert, AlertDescription } from "./alert.tsx";
import { Button } from "./button.tsx";
import { Field, FieldDescription, FieldLabel } from "./field.tsx";
import { useLocale } from "./locale-provider.tsx";
import { RoleSelect, type RoleOption, type RoleSelectLabels } from "./role-select.tsx";
import { isEmail } from "./sign-in-form.tsx";
import { TagInput } from "./tag-input.tsx";
import { Textarea } from "./textarea.tsx";

export interface InviteValues {
  emails: string[];
  role: string;
  message: string;
}

export interface InviteMembersProps extends Omit<React.ComponentProps<"form">, "onSubmit" | "children"> {
  roles: readonly RoleOption[];
  defaultRole?: string;
  /** Send the invites. Return a string to show an error. */
  onInvite?: (values: InviteValues) => void | string | Promise<void | string>;
  /** Seats still free on the plan. Warns when the list is longer. NaN or a negative count is read as 0 seats (blocks sending); Infinity as no limit. */
  seatsLeft?: number;
  /** Company domains: other addresses get a warning, not a block. */
  allowedDomains?: readonly string[];
  /** Addresses already in the team or invited. */
  existing?: readonly string[];
  /** Offer a personal note. Default true. */
  withMessage?: boolean;
  /** Most addresses per batch. Default 50. */
  max?: number;
  /** Every string, for translation; roleSelect goes to the role picker. Defaults in defaultInviteMembersLabels. */
  labels?: Partial<InviteMembersLabels>;
}

export interface InviteMembersLabels {
  addOne: string;
  /** Announced after sending; `count` arrives formatted in the locale. */
  sent: (emails: readonly string[], count: string) => string;
  emails: string;
  notEmail: (address: string) => string;
  alreadyIn: (address: string) => string;
  emailsPlaceholder: string;
  emailsHint: string;
  role: string;
  note: string;
  optional: string;
  notePlaceholder: string;
  /** `addresses` and `domains` arrive as locale lists ("a and b", "x or y"). */
  outside: (addresses: string, count: number, domains: string) => string;
  /** Counts arrive formatted in the locale; `n` values are raw. */
  overSeats: (invites: string, seats: string, extra: string) => string;
  seatsAfter: (left: string, seats: string) => string;
  people: (n: number, count: string) => string;
  send: string;
  sendMany: (count: string) => string;
  /** Announced when the form is sent without a role. */
  roleRequired: string;
  /** Shown when onInvite throws without a message. */
  error: string;
  /** Passed to the role picker. */
  roleSelect?: Partial<RoleSelectLabels>;
}

export const defaultInviteMembersLabels: InviteMembersLabels = {
  addOne: "Add at least one email address.",
  sent: (emails, count) => (emails.length === 1 ? `Invite sent to ${emails[0]}.` : `${count} invites sent.`),
  emails: "Email addresses",
  notEmail: (address) => `${address} isn't an email address.`,
  alreadyIn: (address) => `${address} is already in the team.`,
  emailsPlaceholder: "ines@acme.com, theo@acme.com",
  emailsHint: "Paste a list or press Enter after each address.",
  role: "Role",
  note: "Personal note",
  optional: "(optional)",
  notePlaceholder: "Joining us for the spring launch.",
  outside: (addresses, count, domains) => `${addresses} ${count === 1 ? "is" : "are"} outside ${domains}. Check before you send.`,
  // The counts arrive formatted; Number() reads Latin digits, and anything else falls back to the plural.
  overSeats: (invites, seats, extra) =>
    `${invites} ${Number(invites) === 1 ? "invite" : "invites"}, ${seats} ${Number(seats) === 1 ? "seat" : "seats"} left. Add seats or remove ${extra}.`,
  seatsAfter: (left, seats) => `${left} of ${seats} ${Number(seats) === 1 ? "seat" : "seats"} left after this.`,
  people: (n, count) => `${count} ${n === 1 ? "person" : "people"}`,
  send: "Send invite",
  sendMany: (count) => `Send ${count} invites`,
  roleRequired: "Choose a role.",
  error: "Something went wrong. Try again.",
};

/**
 * Invite several people at once: paste or type addresses (validated as
 * chips), choose a role, add a note, see the seats left and a warning for
 * addresses outside the company.
 */
export function InviteMembers({
  roles,
  defaultRole,
  onInvite,
  seatsLeft: seatsLeftProp,
  allowedDomains,
  existing = [],
  withMessage = true,
  max = 50,
  labels: labelsProp,
  className,
  ...props
}: InviteMembersProps) {
  const { locale } = useLocale();
  const l = { ...defaultInviteMembersLabels, ...labelsProp };
  const [emails, setEmails] = React.useState<string[]>([]);
  const [role, setRole] = React.useState(defaultRole ?? roles.find((r) => !r.disabled)?.value ?? "");
  const [message, setMessage] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  // A corrupt count (NaN, negative) never lets invites through or prints "NaN"; Infinity means no limit.
  const seatsLeft =
    seatsLeftProp === undefined || seatsLeftProp === Number.POSITIVE_INFINITY
      ? undefined
      : Number.isFinite(seatsLeftProp)
        ? Math.max(0, Math.floor(seatsLeftProp))
        : 0;
  const known = React.useMemo(() => new Set(existing.map((e) => e.toLowerCase())), [existing]);

  const outside = allowedDomains?.length
    ? emails.filter((e) => !allowedDomains.some((d) => e.endsWith(`@${d.toLowerCase()}`)))
    : [];
  const overSeats = seatsLeft !== undefined && emails.length > seatsLeft;

  return (
    <form
      data-slot="invite-members"
      noValidate
      aria-busy={pending || undefined}
      onSubmit={async (event) => {
        event.preventDefault();
        if (!emails.length || pending) {
          if (!emails.length) announce(l.addOne, "assertive");
          return;
        }
        // Enter submits the form even when the button is disabled: check the seats and the role here too.
        if (overSeats) {
          announce(l.overSeats(formatNumber(emails.length, locale), formatNumber(seatsLeft, locale), formatNumber(emails.length - seatsLeft, locale)), "assertive");
          return;
        }
        if (!role) {
          announce(l.roleRequired, "assertive");
          return;
        }
        setPending(true);
        setError(null);
        try {
          const result = await onInvite?.({ emails, role, message: message.trim() });
          if (typeof result === "string" && result) {
            setError(result);
            announce(result, "assertive");
          } else {
            announce(l.sent(emails, formatNumber(emails.length, locale)));
            setEmails([]);
            setMessage("");
          }
        } catch (cause) {
          const text = cause instanceof Error && cause.message ? cause.message : l.error;
          setError(text);
          announce(text, "assertive");
        } finally {
          setPending(false);
        }
      }}
      className={cn("grid gap-4", className)}
      {...props}
    >
      {error ? (
        <Alert variant="danger">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem] sm:items-start">
        <Field>
          <FieldLabel>{l.emails}</FieldLabel>
          <TagInput
            variant="sans"
            value={emails}
            onValueChange={setEmails}
            delimiters={["Enter", ",", " ", ";"]}
            maxTags={max}
            transform={(t) => t.replace(/^<|>$/g, "").toLowerCase()}
            validate={(tag) => (!isEmail(tag) ? l.notEmail(tag) : known.has(tag) ? l.alreadyIn(tag) : null)}
            placeholder={emails.length ? "" : l.emailsPlaceholder}
            inputMode="email"
            autoComplete="off"
          />
          <FieldDescription>{l.emailsHint}</FieldDescription>
        </Field>
        <Field>
          {/* Radix's hidden native select carries disabled <option>s, which Field's has-disabled dimming would match. */}
          <FieldLabel>{l.role}</FieldLabel>
          <RoleSelect roles={roles} value={role} onValueChange={setRole} labels={l.roleSelect} />
        </Field>
      </div>
      {withMessage ? (
        <Field>
          <FieldLabel>{l.note} <span className="font-normal text-muted-foreground">{l.optional}</span></FieldLabel>
          <Textarea rows={2} maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={l.notePlaceholder} />
        </Field>
      ) : null}
      {outside.length ? (
        <Alert variant="warning" data-slot="invite-members-outside">
          <AlertDescription>
            {l.outside(formatList(outside, locale), outside.length, formatList(allowedDomains ?? [], locale, { type: "disjunction" }))}
          </AlertDescription>
        </Alert>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className={cn("text-body-sm text-muted-foreground", overSeats && "text-destructive")} aria-live="polite">
          {seatsLeft !== undefined
            ? overSeats
              ? l.overSeats(formatNumber(emails.length, locale), formatNumber(seatsLeft, locale), formatNumber(emails.length - seatsLeft, locale))
              : l.seatsAfter(formatNumber(seatsLeft - emails.length, locale), formatNumber(seatsLeft, locale))
            : emails.length
              ? l.people(emails.length, formatNumber(emails.length, locale))
              : null}
        </p>
        <Button type="submit" pending={pending} disabled={!emails.length || overSeats || !role}>
          <UserPlusIcon />
          {emails.length > 1 ? l.sendMany(formatNumber(emails.length, locale)) : l.send}
        </Button>
      </div>
    </form>
  );
}
