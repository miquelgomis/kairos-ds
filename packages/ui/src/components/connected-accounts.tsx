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
  /** Every string, for translation. Defaults in defaultConnectedAccountsLabels. */
  labels?: Partial<ConnectedAccountsLabels>;
}

export interface ConnectedAccountsLabels {
  connectedAnnouncement: (name: string) => string;
  disconnectedAnnouncement: (name: string) => string;
  /** `date` arrives formatted in the locale. */
  connectedOn: (date: string) => string;
  connected: string;
  notConnected: string;
  onlyWay: string;
  disconnect: string;
  disconnectName: (name: string) => string;
  connect: string;
  connectName: (name: string) => string;
  /** Shown when onConnect or onDisconnect throws without a message. */
  error: string;
}

export const defaultConnectedAccountsLabels: ConnectedAccountsLabels = {
  connectedAnnouncement: (name) => `${name} connected.`,
  disconnectedAnnouncement: (name) => `${name} disconnected.`,
  connectedOn: (date) => `connected ${date}`,
  connected: "Connected",
  notConnected: "Not connected",
  onlyWay: "Your only way to sign in. Add a password or another provider before disconnecting.",
  disconnect: "Disconnect",
  disconnectName: (name) => `Disconnect ${name}`,
  connect: "Connect",
  connectName: (name) => `Connect ${name}`,
  error: "Something went wrong. Try again.",
};

/**
 * Linked sign-in providers and integrations, with a guard that keeps the
 * last way to sign in from being removed.
 */
export function ConnectedAccounts({ accounts, onConnect, onDisconnect, hasPassword = false, labels: labelsProp, className, ...props }: ConnectedAccountsProps) {
  const { locale } = useLocale();
  const l = { ...defaultConnectedAccountsLabels, ...labelsProp };
  const timeZone = useHydrationSafeTimeZone();
  const [busy, setBusy] = React.useState<string | null>(null);
  const [failed, setFailed] = React.useState<{ id: string; message: string } | null>(null);
  const signInMethods = accounts.filter((a) => a.connected && a.signIn !== false).length + (hasPassword ? 1 : 0);

  const run = async (account: ConnectedAccount, connect: boolean) => {
    setBusy(account.id);
    setFailed(null);
    try {
      await (connect ? onConnect : onDisconnect)?.(account.id);
      announce(connect ? l.connectedAnnouncement(account.name) : l.disconnectedAnnouncement(account.name));
    } catch (cause) {
      // A failed connect or disconnect says so next to the account; never announces success.
      setFailed({ id: account.id, message: cause instanceof Error && cause.message ? cause.message : l.error });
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
                  ? [a.account, a.connectedAt ? l.connectedOn(formatDate(a.connectedAt, locale, { timeZone })) : null].filter(Boolean).join(" · ") || l.connected
                  : a.description ?? l.notConnected}
              </span>
              {isLast ? (
                <span id={guardId} className="text-caption text-muted-foreground">
                  {l.onlyWay}
                </span>
              ) : null}
              {failed?.id === a.id ? (
                <span role="alert" data-slot="connected-account-error" className="text-caption text-destructive">
                  {failed.message}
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
                  aria-label={l.disconnectName(a.name)}
                  onClick={() => void run(a, false)}
                >
                  {l.disconnect}
                </Button>
              ) : null
            ) : onConnect ? (
              <Button type="button" variant="secondary" size="sm" pending={busy === a.id} aria-label={l.connectName(a.name)} onClick={() => void run(a, true)}>
                {l.connect}
              </Button>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
