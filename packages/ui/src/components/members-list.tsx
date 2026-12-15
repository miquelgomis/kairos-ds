"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatNumber, formatRelativeTime } from "../lib/format.ts";
import { MoreHorizontalIcon, SearchIcon, ShieldCheckIcon } from "../lib/icons.tsx";
import { Avatar, AvatarFallback, AvatarImage, initialsOf } from "./avatar.tsx";
import { Badge } from "./badge.tsx";
import { Button } from "./button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "./dropdown-menu.tsx";
import { useLocale } from "./locale-provider.tsx";
import { formatHydrationSafeDate, useHydratedNow } from "./relative-time.tsx";
import { RoleSelect, type RoleOption } from "./role-select.tsx";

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
}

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
  className,
  ...props
}: MembersListProps) {
  const { locale, timeZone } = useLocale();
  // "Active 2 days ago" needs the clock: the date until hydration, so the server render reads none.
  const now = useHydratedNow();
  const ago = (date: Date | number) => (now === null ? formatHydrationSafeDate(date, locale, timeZone) : formatRelativeTime(date, locale, { now }));
  const [query, setQuery] = React.useState("");
  const q = query.trim().toLowerCase();
  const shown = members.filter((m) => !q || `${m.name ?? ""} ${m.email}`.toLowerCase().includes(q));
  const active = members.filter((m) => (m.status ?? "active") === "active").length;
  const pending = members.length - active;
  const roleLabel = (value: string) => roles.find((r) => r.value === value)?.label ?? value;

  return (
    <div data-slot="members-list" className={cn("grid gap-3", className)} {...props}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body-sm text-muted-foreground">
          {formatNumber(active, locale)} {active === 1 ? "member" : "members"}
          {pending ? `, ${formatNumber(pending, locale)} pending ${pending === 1 ? "invite" : "invites"}` : ""}
        </p>
        {(searchable ?? members.length > 8) ? (
          <div className="relative w-full sm:w-64">
            <SearchIcon className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              aria-label="Filter members"
              placeholder="Filter by name or email"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-9 w-full rounded-lg border border-input bg-card ps-9 pe-3 text-body-sm shadow-xs outline-none placeholder:text-muted-foreground hover:border-foreground focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
                  {m.you ? <span className="text-body-sm font-normal text-muted-foreground">(you)</span> : null}
                  {m.owner ? <Badge variant="outline">Owner</Badge> : null}
                  {invite ? <Badge variant={status === "expired" ? "danger" : "neutral"}>{status === "expired" ? "Invite expired" : "Invited"}</Badge> : null}
                </span>
                <span className="flex flex-wrap gap-x-2 text-caption text-muted-foreground">
                  {m.name ? <span className="truncate">{m.email}</span> : null}
                  {invite && m.invitedAt ? <span suppressHydrationWarning>Invited {ago(m.invitedAt)}</span> : null}
                  {!invite && m.lastActiveAt ? <span suppressHydrationWarning>Active {ago(m.lastActiveAt)}</span> : null}
                  {!invite && m.lastActiveAt === null ? <span>Never signed in</span> : null}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:ps-[3.25rem]">
                {m.sso ? <Badge variant="outline">SSO</Badge> : null}
                {m.twoFactor === true ? (
                  <span title="Two-step verification on" className="inline-flex items-center gap-1 text-caption text-muted-foreground">
                    <ShieldCheckIcon className="size-4 text-success" />
                    <span className="sr-only">Two-step verification on</span>
                    <span aria-hidden="true" className="max-lg:hidden">2FA</span>
                  </span>
                ) : m.twoFactor === false && !invite ? (
                  <Badge variant="warning">No 2FA</Badge>
                ) : null}
                <span className="max-sm:me-auto sm:ms-1">
                  {canEditRole ? (
                    <RoleSelect
                      size="sm"
                      roles={roles}
                      value={m.role}
                      aria-label={`Role for ${display}`}
                      onValueChange={async (role) => {
                        await onRoleChange?.(m.id, role);
                        announce(`${display} is now ${roleLabel(role)}.`);
                      }}
                    />
                  ) : (
                    <span className="inline-flex h-8 items-center px-3 text-body-sm text-muted-foreground">{roleLabel(m.role)}</span>
                  )}
                </span>
                {hasActions ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button type="button" variant="ghost" size="icon" className="size-8" aria-label={`Actions for ${display}`}>
                        <MoreHorizontalIcon />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {invite ? (
                        <>
                          {onResendInvite ? (
                            <DropdownMenuItem
                              onSelect={async () => {
                                await onResendInvite(m.id);
                                announce(`Invite sent again to ${m.email}.`);
                              }}
                            >
                              Resend invite
                            </DropdownMenuItem>
                          ) : null}
                          {onRevokeInvite ? (
                            <DropdownMenuItem variant="destructive" onSelect={() => onRevokeInvite(m.id)}>
                              Revoke invite
                            </DropdownMenuItem>
                          ) : null}
                        </>
                      ) : (
                        <>
                          {onTransferOwnership ? <DropdownMenuItem onSelect={() => onTransferOwnership(m.id)}>Transfer ownership</DropdownMenuItem> : null}
                          {onTransferOwnership && onRemove ? <DropdownMenuSeparator /> : null}
                          {onRemove ? (
                            <DropdownMenuItem variant="destructive" onSelect={() => onRemove(m.id)}>
                              Remove from team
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
        {shown.length === 0 ? <li className="p-6 text-center text-body-sm text-muted-foreground">No one matches “{query}”.</li> : null}
      </ul>
    </div>
  );
}
