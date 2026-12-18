"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { CheckIcon, ChevronsUpDownIcon, LogOutIcon, PlusIcon, UserIcon } from "../lib/icons.tsx";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.tsx";
import { initialsOf } from "../lib/initials.ts";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./dropdown-menu.tsx";

export interface SwitchableAccount {
  id: string;
  name: string;
  email?: string;
  avatarSrc?: string;
  /** "Host", "Work": a hint when one person has several accounts. */
  tag?: string;
  /** Needs signing in again. */
  signedOut?: boolean;
}

export interface AccountSwitcherProps {
  accounts: readonly SwitchableAccount[];
  /** The active account id. */
  value: string;
  onValueChange?: (id: string) => void;
  onAddAccount?: () => void;
  onSignOutAll?: () => void;
  align?: "start" | "center" | "end";
  /** "full" shows name and email in the trigger; "avatar" only the picture. */
  trigger?: "full" | "avatar";
  className?: string;
  /** Every string, for translation. Defaults in defaultAccountSwitcherLabels. */
  labels?: Partial<AccountSwitcherLabels>;
}

export interface AccountSwitcherLabels {
  /** Name of the avatar-only trigger. */
  trigger: (current: string) => string;
  signedInAs: string;
  current: string;
  switchTo: string;
  signedOut: string;
  addAccount: string;
  signOutAll: string;
  signOut: string;
  /** The trigger when `value` matches no account (still loading, just signed out). */
  choose: string;
}

export const defaultAccountSwitcherLabels: AccountSwitcherLabels = {
  trigger: (current) => `Switch account, current: ${current}`,
  signedInAs: "Signed in as",
  current: "Current account",
  switchTo: "Switch to",
  signedOut: "Signed out",
  addAccount: "Add another account",
  signOutAll: "Sign out of all accounts",
  signOut: "Sign out",
  choose: "Choose an account",
};

function AccountAvatar({ account, size = "md" }: { account: SwitchableAccount; size?: "sm" | "md" | "lg" }) {
  return (
    <Avatar size={size}>
      {account.avatarSrc ? <AvatarImage src={account.avatarSrc} alt="" /> : null}
      <AvatarFallback>{initialsOf(account.name)}</AvatarFallback>
    </Avatar>
  );
}

/**
 * Switch between signed-in accounts (Google's account chooser, Airbnb's
 * host/guest switch): the current one, the others, add one, sign out of all.
 */
export function AccountSwitcher({ accounts, value, onValueChange, onAddAccount, onSignOutAll, align = "start", trigger = "full", className, labels: labelsProp }: AccountSwitcherProps) {
  const l = { ...defaultAccountSwitcherLabels, ...labelsProp };
  // A value that matches no account shows none as current, never the first one.
  const current = accounts.find((a) => a.id === value);
  if (!accounts.length) return null;
  const others = accounts.filter((a) => a.id !== current?.id);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-slot="account-switcher-trigger"
          aria-label={trigger === "avatar" ? (current ? l.trigger(current.name) : l.choose) : undefined}
          className={cn(
            "flex min-w-0 items-center gap-3 rounded-xl p-2 text-left pressable focus-ring hover:bg-accent hover:text-accent-foreground data-[state=open]:bg-accent",
            trigger === "avatar" && "rounded-full p-1",
            className,
          )}
        >
          {current ? (
            <AccountAvatar account={current} />
          ) : (
            <Avatar>
              <AvatarFallback>
                <UserIcon aria-hidden="true" className="size-4" />
              </AvatarFallback>
            </Avatar>
          )}
          {trigger === "full" ? (
            <>
              <span className="grid min-w-0 flex-1">
                <span className={cn("truncate text-label", !current && "text-muted-foreground")}>{current ? current.name : l.choose}</span>
                {current?.email ? <span className="truncate text-caption text-muted-foreground">{current.email}</span> : null}
              </span>
              <ChevronsUpDownIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            </>
          ) : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent data-slot="account-switcher" align={align} className="w-72">
        {current ? (
          <>
            <DropdownMenuLabel className="text-caption font-semibold text-muted-foreground">{l.signedInAs}</DropdownMenuLabel>
            <DropdownMenuItem data-state="active" className="gap-3" onSelect={() => onValueChange?.(current.id)}>
              <AccountAvatar account={current} />
              <span className="grid min-w-0 flex-1">
                <span className="flex items-center gap-2 truncate font-semibold">
                  {current.name}
                  {current.tag ? <span className="rounded-full border border-border px-1.5 text-caption font-medium text-muted-foreground">{current.tag}</span> : null}
                </span>
                {current.email ? <span className="truncate text-caption text-muted-foreground">{current.email}</span> : null}
              </span>
              <CheckIcon aria-label={l.current} className="text-primary" />
            </DropdownMenuItem>
          </>
        ) : null}
        {others.length ? (
          <>
            {current ? <DropdownMenuSeparator /> : null}
            <DropdownMenuLabel className="text-caption font-semibold text-muted-foreground">{l.switchTo}</DropdownMenuLabel>
            {others.map((a) => (
              <DropdownMenuItem key={a.id} className="gap-3" onSelect={() => onValueChange?.(a.id)}>
                <AccountAvatar account={a} />
                <span className="grid min-w-0 flex-1">
                  <span className="flex items-center gap-2 truncate">
                    {a.name}
                    {a.tag ? <span className="rounded-full border border-border px-1.5 text-caption font-medium text-muted-foreground">{a.tag}</span> : null}
                  </span>
                  <span className="truncate text-caption text-muted-foreground">{a.signedOut ? l.signedOut : a.email}</span>
                </span>
              </DropdownMenuItem>
            ))}
          </>
        ) : null}
        {onAddAccount || onSignOutAll ? <DropdownMenuSeparator /> : null}
        {onAddAccount ? (
          <DropdownMenuItem onSelect={onAddAccount}>
            <PlusIcon />
            {l.addAccount}
          </DropdownMenuItem>
        ) : null}
        {onSignOutAll ? (
          <DropdownMenuItem onSelect={onSignOutAll}>
            <LogOutIcon className="rtl:-scale-x-100" />
            {accounts.length > 1 ? l.signOutAll : l.signOut}
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
