"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatNumber, formatRelativeTime } from "../lib/format.ts";
import { MoreHorizontalIcon, SearchIcon, ShieldCheckIcon } from "../lib/icons.tsx";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.tsx";
import { initialsOf } from "../lib/initials.ts";
import { Badge } from "./badge.tsx";
import { Button } from "./button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "./dropdown-menu.tsx";
import { useLocale } from "./locale-provider.tsx";
import { formatHydrationSafeDate, useHydratedNow } from "./relative-time.tsx";
import { RoleSelect, type RoleOption, type RoleSelectLabels } from "./role-select.tsx";

export interface AccountMember {
  id: string;
  name?: string;
  email: string;
  avatarSrc?: string;
  role: string;
  /** "active" members, or "invited" / "expired" invitations. */
  status?: "active" | "invited" | "expired";
  lastActiveAt?: Date | null;
  invitedAt?: Date;
  /** Two-step verification on. undefined = unknown. */
  twoFactor?: boolean;
  /** Signs in through the company's SSO. */
  sso?: boolean;
  /** The person viewing the list. */
  you?: boolean;
  owner?: boolean;
}

export interface MembersListProps extends Omit<React.ComponentProps<"div">, "children"> {
  members: readonly AccountMember[];
  roles: readonly RoleOption[];
  /** Change a role inline. Omit to show the role as text. */
  onRoleChange?: (id: string, role: string) => void | Promise<void>;
  onRemove?: (id: string) => void;
  onResendInvite?: (id: string) => void | Promise<void>;
  onRevokeInvite?: (id: string) => void;
  onTransferOwnership?: (id: string) => void;
  /** Show a filter box. Default true above 8 people. */
  searchable?: boolean;
  /** Every string, for translation; roleSelect goes to the inline role pickers. Defaults in defaultMembersListLabels. */
  labels?: Partial<MembersListLabels>;
}

export interface MembersListLabels {
  /** "3 members, 1 pending invite"; the counts also arrive formatted in the locale. */
  summary: (active: number, activeCount: string, pending: number, pendingCount: string) => string;
  filter: string;
  filterPlaceholder: string;
  you: string;
  owner: string;
  inviteExpired: string;
  invited: string;
  /** `when` is a relative time ("2 days ago") or a date. */
  invitedAgo: (when: string) => string;
  activeAgo: (when: string) => string;
  neverSignedIn: string;
  sso: string;
  twoFactorOn: string;
  /** Short visible tag next to the shield. */
  twoFactorShort: string;
  noTwoFactor: string;
  roleFor: (name: string) => string;
  roleChanged: (name: string, role: string) => string;
  actionsFor: (name: string) => string;
  resendInvite: string;
  inviteResent: (email: string) => string;
  revokeInvite: string;
  transferOwnership: string;
  remove: string;
  noMatch: (query: string) => string;
  /** Shown when onRoleChange or onResendInvite throws without a message. */
  error: string;
  /** Passed to the inline role pickers. */
  roleSelect?: Partial<RoleSelectLabels>;
}

export const defaultMembersListLabels: MembersListLabels = {
  summary: (active, activeCount, pending, pendingCount) =>
    `${activeCount} ${active === 1 ? "member" : "members"}${pending ? `, ${pendingCount} pending ${pending === 1 ? "invite" : "invites"}` : ""}`,
  filter: "Filter members",
  filterPlaceholder: "Filter by name or email",
  you: "(you)",
  owner: "Owner",
  inviteExpired: "Invite expired",
  invited: "Invited",
  invitedAgo: (when) => `Invited ${when}`,
  activeAgo: (when) => `Active ${when}`,
  neverSignedIn: "Never signed in",
  sso: "SSO",
  twoFactorOn: "Two-step verification on",
  twoFactorShort: "2FA",
  noTwoFactor: "No 2FA",
  roleFor: (name) => `Role for ${name}`,
  roleChanged: (name, role) => `${name} is now ${role}.`,
  actionsFor: (name) => `Actions for ${name}`,
  resendInvite: "Resend invite",
  inviteResent: (email) => `Invite sent again to ${email}.`,
  revokeInvite: "Revoke invite",
  transferOwnership: "Transfer ownership",
  remove: "Remove from team",
  noMatch: (query) => `No one matches “${query}”.`,
  error: "Something went wrong. Try again.",
};

/**
 * Members and pending invites in one list: avatar, role (editable), last
 * active, two-step and SSO state, and the actions an admin needs. Rows wrap
 * into two lines on phones.
 */
export function MembersList({
  members,
  roles,
  onRoleChange,
  onRemove,
  onResendInvite,
  onRevokeInvite,
  onTransferOwnership,
  searchable,
  labels: labelsProp,
  className,
  ...props
}: MembersListProps) {
  const { locale, timeZone } = useLocale();
  const l = { ...defaultMembersListLabels, ...labelsProp };
  // "Active 2 days ago" needs the clock: the date until hydration, so the server render reads none.
  const now = useHydratedNow();
  const ago = (date: Date | number) => (now === null ? formatHydrationSafeDate(date, locale, timeZone) : formatRelativeTime(date, locale, { now }));
  const [query, setQuery] = React.useState("");
  const q = query.trim().toLowerCase();
  const shown = members.filter((m) => !q || `${m.name ?? ""} ${m.email}`.toLowerCase().includes(q));
  const active = members.filter((m) => (m.status ?? "active") === "active").length;
  const pending = members.length - active;
  const roleLabel = (value: string) => roles.find((r) => r.value === value)?.label ?? value;
  const [failed, setFailed] = React.useState<{ id: string; message: string } | null>(null);
  // A role change or resend that fails says so on the member's row; never announces success.
  const attempt = async (id: string, action: () => void | Promise<void>, done: string) => {
    setFailed(null);
    try {
      await action();
      announce(done);
    } catch (cause) {
      setFailed({ id, message: cause instanceof Error && cause.message ? cause.message : l.error });
    }
  };

  return (
    <div data-slot="members-list" className={cn("grid gap-3", className)} {...props}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body-sm text-muted-foreground">
          {l.summary(active, formatNumber(active, locale), pending, formatNumber(pending, locale))}
        </p>
        {(searchable ?? members.length > 8) ? (
          <div className="relative w-full sm:w-64">
            <SearchIcon className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              aria-label={l.filter}
              placeholder={l.filterPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-9 w-full rounded-lg border border-input bg-card ps-9 pe-3 text-body-sm shadow-xs outline-none placeholder:text-muted-foreground hover:border-foreground focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
          </div>
        ) : null}
      </div>
      <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
        {shown.map((m) => {
          const status = m.status ?? "active";
          const invite = status !== "active";
          const display = m.name ?? m.email;
          const canEditRole = onRoleChange && !m.owner && !m.you && status === "active";
          const hasActions = !m.you && !m.owner && (invite ? onResendInvite || onRevokeInvite : onRemove || onTransferOwnership);
          return (
            <li key={m.id} data-slot="member" data-status={status} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4">
              <Avatar size="lg" className={cn(invite && "border-2 border-dashed border-foreground/25 bg-transparent")}>
                {m.avatarSrc ? <AvatarImage src={m.avatarSrc} alt="" /> : null}
                <AvatarFallback>{invite ? "" : initialsOf(display)}</AvatarFallback>
              </Avatar>
              <div className="grid min-w-0 flex-1 basis-40 gap-0.5">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-label">
                  <span className="truncate">{display}</span>
                  {m.you ? <span className="text-body-sm font-normal text-muted-foreground">{l.you}</span> : null}
                  {m.owner ? <Badge variant="outline">{l.owner}</Badge> : null}
                  {invite ? <Badge variant={status === "expired" ? "danger" : "neutral"}>{status === "expired" ? l.inviteExpired : l.invited}</Badge> : null}
                </span>
                <span className="flex flex-wrap gap-x-2 text-caption text-muted-foreground">
                  {m.name ? <span className="truncate">{m.email}</span> : null}
                  {invite && m.invitedAt ? <span suppressHydrationWarning>{l.invitedAgo(ago(m.invitedAt))}</span> : null}
                  {!invite && m.lastActiveAt ? <span suppressHydrationWarning>{l.activeAgo(ago(m.lastActiveAt))}</span> : null}
                  {!invite && m.lastActiveAt === null ? <span>{l.neverSignedIn}</span> : null}
                </span>
                {failed?.id === m.id ? (
                  <span role="alert" data-slot="member-error" className="text-caption text-destructive">
                    {failed.message}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:ps-[3.25rem]">
                {m.sso ? <Badge variant="outline">{l.sso}</Badge> : null}
                {m.twoFactor === true ? (
                  <span title={l.twoFactorOn} className="inline-flex items-center gap-1 text-caption text-muted-foreground">
                    <ShieldCheckIcon className="size-4 text-success" />
                    <span className="sr-only">{l.twoFactorOn}</span>
                    <span aria-hidden="true" className="max-lg:hidden">{l.twoFactorShort}</span>
                  </span>
                ) : m.twoFactor === false && !invite ? (
                  <Badge variant="warning">{l.noTwoFactor}</Badge>
                ) : null}
                <span className="max-sm:me-auto sm:ms-1">
                  {canEditRole ? (
                    <RoleSelect
                      size="sm"
                      roles={roles}
                      value={m.role}
                      aria-label={l.roleFor(display)}
                      labels={l.roleSelect}
                      onValueChange={(role) => void attempt(m.id, () => onRoleChange?.(m.id, role), l.roleChanged(display, roleLabel(role)))}
                    />
                  ) : (
                    <span className="inline-flex h-8 items-center px-3 text-body-sm text-muted-foreground">{roleLabel(m.role)}</span>
                  )}
                </span>
                {hasActions ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button type="button" variant="ghost" size="icon" className="size-8" aria-label={l.actionsFor(display)}>
                        <MoreHorizontalIcon />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {invite ? (
                        <>
                          {onResendInvite ? (
                            <DropdownMenuItem
                              onSelect={() => void attempt(m.id, () => onResendInvite(m.id), l.inviteResent(m.email))}
                            >
                              {l.resendInvite}
                            </DropdownMenuItem>
                          ) : null}
                          {onRevokeInvite ? (
                            <DropdownMenuItem variant="destructive" onSelect={() => onRevokeInvite(m.id)}>
                              {l.revokeInvite}
                            </DropdownMenuItem>
                          ) : null}
                        </>
                      ) : (
                        <>
                          {onTransferOwnership ? <DropdownMenuItem onSelect={() => onTransferOwnership(m.id)}>{l.transferOwnership}</DropdownMenuItem> : null}
                          {onTransferOwnership && onRemove ? <DropdownMenuSeparator /> : null}
                          {onRemove ? (
                            <DropdownMenuItem variant="destructive" onSelect={() => onRemove(m.id)}>
                              {l.remove}
                            </DropdownMenuItem>
                          ) : null}
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <span aria-hidden="true" className="size-8 max-sm:hidden" />
                )}
              </div>
            </li>
          );
        })}
        {shown.length === 0 ? <li className="p-6 text-center text-body-sm text-muted-foreground">{l.noMatch(query)}</li> : null}
      </ul>
    </div>
  );
}
