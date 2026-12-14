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
import { RoleSelect, type RoleOption } from "./role-select.tsx";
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
  /** Seats still free on the plan. Warns when the list is longer. */
  seatsLeft?: number;
  /** Company domains: other addresses get a warning, not a block. */
  allowedDomains?: readonly string[];
  /** Addresses already in the team or invited. */
  existing?: readonly string[];
  /** Offer a personal note. Default true. */
  withMessage?: boolean;
  /** Most addresses per batch. Default 50. */
  max?: number;
}

/**
 * Invite several people at once: paste or type addresses (validated as
 * chips), choose a role, add a note, see the seats left and a warning for
 * addresses outside the company.
 */
export function InviteMembers({
  roles,
  defaultRole,
  onInvite,
  seatsLeft,
  allowedDomains,
  existing = [],
  withMessage = true,
  max = 50,
  className,
  ...props
}: InviteMembersProps) {
  const { locale } = useLocale();
  const [emails, setEmails] = React.useState<string[]>([]);
  const [role, setRole] = React.useState(defaultRole ?? roles.find((r) => !r.disabled)?.value ?? "");
  const [message, setMessage] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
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
          if (!emails.length) announce("Add at least one email address.", "assertive");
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
            announce(emails.length === 1 ? `Invite sent to ${emails[0]}.` : `${emails.length} invites sent.`);
            setEmails([]);
            setMessage("");
          }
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
          <FieldLabel>Email addresses</FieldLabel>
          <TagInput
            variant="sans"
            value={emails}
            onValueChange={setEmails}
            delimiters={["Enter", ",", " ", ";"]}
            maxTags={max}
            transform={(t) => t.replace(/^<|>$/g, "").toLowerCase()}
            validate={(tag) => (!isEmail(tag) ? `${tag} isn't an email address.` : known.has(tag) ? `${tag} is already in the team.` : null)}
            placeholder={emails.length ? "" : "ines@acme.com, theo@acme.com"}
            inputMode="email"
            autoComplete="off"
          />
          <FieldDescription>Paste a list or press Enter after each address.</FieldDescription>
        </Field>
        <Field>
          {/* Radix's hidden native select carries disabled <option>s, which Field's has-disabled dimming would match. */}
          <FieldLabel>Role</FieldLabel>
          <RoleSelect roles={roles} value={role} onValueChange={setRole} />
        </Field>
      </div>
      {withMessage ? (
        <Field>
          <FieldLabel>Personal note <span className="font-normal text-muted-foreground">(optional)</span></FieldLabel>
          <Textarea rows={2} maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Joining us for the spring launch." />
        </Field>
      ) : null}
      {outside.length ? (
        <Alert variant="warning" data-slot="invite-members-outside">
          <AlertDescription>
            {formatList(outside, locale)} {outside.length === 1 ? "is" : "are"} outside {formatList(allowedDomains ?? [], locale, { type: "disjunction" })}. Check before you send.
          </AlertDescription>
        </Alert>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className={cn("text-body-sm text-muted-foreground", overSeats && "text-destructive")} aria-live="polite">
          {seatsLeft !== undefined
            ? overSeats
              ? `${formatNumber(emails.length, locale)} invites, ${formatNumber(seatsLeft, locale)} seats left. Add seats or remove ${formatNumber(emails.length - seatsLeft, locale)}.`
              : `${formatNumber(seatsLeft - emails.length, locale)} of ${formatNumber(seatsLeft, locale)} seats left after this.`
            : emails.length
              ? `${formatNumber(emails.length, locale)} ${emails.length === 1 ? "person" : "people"}`
              : null}
        </p>
        <Button type="submit" pending={pending} disabled={!emails.length || overSeats || !role}>
          <UserPlusIcon />
          {emails.length > 1 ? `Send ${formatNumber(emails.length, locale)} invites` : "Send invite"}
        </Button>
      </div>
    </form>
  );
}
