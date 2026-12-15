"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatDate } from "../lib/format.ts";
import { Button } from "./button.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydrationSafeTimeZone } from "./relative-time.tsx";
import { ProviderMark } from "./social-login-buttons.tsx";

export interface ConnectedAccount {
  /** Provider id: "google", "apple", "github", or your own. */
  id: string;
  name: string;
  connected: boolean;
  /** The linked identity: "ines@gmail.com", "@inesr". */
  account?: string;
  connectedAt?: Date;
  /** Can be used to sign in (vs. an integration only). Default true. */
  signIn?: boolean;
  /** What connecting does, shown when not connected. */
  description?: string;
  icon?: React.ReactNode;
}

export interface ConnectedAccountsProps extends Omit<React.ComponentProps<"ul">, "children"> {
  accounts: readonly ConnectedAccount[];
  onConnect?: (id: string) => void | Promise<void>;
  onDisconnect?: (id: string) => void | Promise<void>;
  /** The account also has a password. If not, the last sign-in provider can't be disconnected. */
  hasPassword?: boolean;
}

/**
 * Linked sign-in providers and integrations, with a guard that keeps the
 * last way to sign in from being removed.
 */
export function ConnectedAccounts({ accounts, onConnect, onDisconnect, hasPassword = false, className, ...props }: ConnectedAccountsProps) {
  const { locale } = useLocale();
  const timeZone = useHydrationSafeTimeZone();
  const [busy, setBusy] = React.useState<string | null>(null);
  const signInMethods = accounts.filter((a) => a.connected && a.signIn !== false).length + (hasPassword ? 1 : 0);

  const run = async (account: ConnectedAccount, connect: boolean) => {
    setBusy(account.id);
    try {
      await (connect ? onConnect : onDisconnect)?.(account.id);
      announce(connect ? `${account.name} connected.` : `${account.name} disconnected.`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <ul data-slot="connected-accounts" className={cn("divide-y divide-border rounded-2xl border border-border bg-card", className)} {...props}>
      {accounts.map((a) => {
        const isLast = a.connected && a.signIn !== false && signInMethods <= 1;
        const guardId = `${a.id}-guard`;
        return (
          <li key={a.id} data-slot="connected-account" data-state={a.connected ? "connected" : "disconnected"} className="flex flex-wrap items-center gap-3 p-4">
            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-background [&_[data-icon]]:size-5 [&_svg:not([class*='size-'])]:size-5">
              {a.icon ?? <ProviderMark provider={a.id} name={a.name} />}
            </span>
            <div className="grid min-w-0 flex-1 gap-0.5">
              <span className="text-label">{a.name}</span>
              <span className="truncate text-body-sm text-muted-foreground">
                {a.connected
                  ? [a.account, a.connectedAt ? `connected ${formatDate(a.connectedAt, locale, { timeZone })}` : null].filter(Boolean).join(" · ") || "Connected"
                  : a.description ?? "Not connected"}
              </span>
              {isLast ? (
                <span id={guardId} className="text-caption text-muted-foreground">
                  Your only way to sign in. Add a password or another provider before disconnecting.
                </span>
              ) : null}
            </div>
            {a.connected ? (
              onDisconnect ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  pending={busy === a.id}
                  disabled={isLast}
                  aria-describedby={isLast ? guardId : undefined}
                  aria-label={`Disconnect ${a.name}`}
                  onClick={() => void run(a, false)}
                >
                  Disconnect
                </Button>
              ) : null
            ) : onConnect ? (
              <Button type="button" variant="secondary" size="sm" pending={busy === a.id} aria-label={`Connect ${a.name}`} onClick={() => void run(a, true)}>
                Connect
              </Button>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
