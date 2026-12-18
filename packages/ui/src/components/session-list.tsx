"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatNumber, formatRelativeTime, isValidDate } from "../lib/format.ts";
import { LaptopIcon, MonitorIcon, SmartphoneIcon, TabletIcon } from "../lib/icons.tsx";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./alert-dialog.tsx";
import { Badge } from "./badge.tsx";
import { Button } from "./button.tsx";
import { useLocale } from "./locale-provider.tsx";
import { formatHydrationSafeDate, useHydratedNow } from "./relative-time.tsx";

export interface AccountSession {
  id: string;
  /** "MacBook Pro", "iPhone 16", "Windows PC". UA parsing is left to you. */
  device: string;
  kind?: "desktop" | "laptop" | "mobile" | "tablet" | "other";
  /** "Chrome 142", "Safari", "Kairos for iOS 3.2". */
  browser?: string;
  os?: string;
  /** Approximate: "Valencia, Spain". */
  location?: string;
  ip?: string;
  lastActiveAt: Date;
  /** The session reading this page. */
  current?: boolean;
  /** Your own device icon. */
  icon?: React.ReactNode;
}

export interface SessionListProps extends Omit<React.ComponentProps<"div">, "children"> {
  sessions: readonly AccountSession[];
  /** Sign one session out. Return a promise to show it busy. */
  onRevoke?: (id: string) => void | Promise<void>;
  /** Sign out every session except this one; asks first. */
  onRevokeOthers?: () => void | Promise<void>;
  /** Show IP addresses. Default true. */
  showIp?: boolean;
  /** Treat sessions active within this many ms as "Active now". Default 5 minutes. */
  activeWindow?: number;
  /** Every string, for translation. Defaults in defaultSessionListLabels. */
  labels?: Partial<SessionListLabels>;
}

export interface SessionListLabels {
  /** "Chrome 142 on macOS". */
  browserOn: (browser: string, os: string) => string;
  thisDevice: string;
  activeNow: string;
  /** "Last active 2 days ago"; `when` is already formatted. */
  lastActive: (when: string) => string;
  signOutOf: (device: string) => string;
  signOut: string;
  signedOutOf: (device: string) => string;
  hint: string;
  signOutAll: string;
  /** The third argument formats a number in the locale. */
  confirmTitle: (others: number, fmt: (n: number) => string) => string;
  confirmDescription: string;
  cancel: string;
  confirm: string;
  signedOutOthers: string;
  /** Shown when onRevoke or onRevokeOthers throws without a message. */
  error: string;
}

export const defaultSessionListLabels: SessionListLabels = {
  browserOn: (browser, os) => `${browser} on ${os}`,
  thisDevice: "This device",
  activeNow: "Active now",
  lastActive: (when) => `Last active ${when}`,
  signOutOf: (device) => `Sign out of ${device}`,
  signOut: "Sign out",
  signedOutOf: (device) => `Signed out of ${device}.`,
  hint: "Don't recognise a device? Sign it out and change your password.",
  signOutAll: "Sign out of all other sessions",
  confirmTitle: (n, f) => `Sign out of ${n === 1 ? "1 other session" : `${f(n)} other sessions`}?`,
  confirmDescription: "You'll stay signed in here. Everywhere else will need your password again.",
  cancel: "Cancel",
  confirm: "Sign out others",
  signedOutOthers: "Signed out of all other sessions.",
  error: "Something went wrong. Try again.",
};

const kindIcons = { desktop: MonitorIcon, laptop: LaptopIcon, mobile: SmartphoneIcon, tablet: TabletIcon, other: MonitorIcon } as const;

/**
 * Where this account is signed in: device, browser, approximate place, last
 * activity, "This device", and sign-out per session or for all others.
 */
export function SessionList({
  sessions,
  onRevoke,
  onRevokeOthers,
  showIp = true,
  activeWindow = 5 * 60_000,
  labels: labelsProp,
  className,
  ...props
}: SessionListProps) {
  const t = { ...defaultSessionListLabels, ...labelsProp };
  const { locale, timeZone } = useLocale();
  const [busy, setBusy] = React.useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const failure = (cause: unknown) => setError(cause instanceof Error && cause.message ? cause.message : t.error);
  // "Active now" and "Last active 2 days ago" need the clock, read after hydration so server and
  // client agree and the server render reads none (Next.js cannot prerender one that does).
  const now = useHydratedNow();
  const sorted = [...sessions].sort((a, b) => (a.current ? -1 : b.current ? 1 : b.lastActiveAt.getTime() - a.lastActiveAt.getTime()));
  const others = sessions.filter((s) => !s.current).length;

  const revoke = async (session: AccountSession) => {
    setBusy(session.id);
    setError(null);
    try {
      await onRevoke?.(session.id);
      announce(t.signedOutOf(session.device));
    } catch (cause) {
      failure(cause);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div data-slot="session-list" className={cn("grid gap-3", className)} {...props}>
      <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
        {sorted.map((s) => {
          const Icon = kindIcons[s.kind ?? "desktop"];
          // An invalid date shows no "Last active" rather than breaking the list.
          const known = isValidDate(s.lastActiveAt);
          const active = s.current || (known && now !== null && now - s.lastActiveAt.getTime() < activeWindow);
          const meta = [s.browser && s.os ? t.browserOn(s.browser, s.os) : (s.browser ?? s.os), s.location].filter(Boolean).join(" · ");
          return (
            <li key={s.id} data-slot="session" data-current={s.current || undefined} className="flex items-start gap-3 p-4 sm:items-center">
              <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-foreground/10 [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5 [&_[data-icon]]:shrink-0">
                {s.icon ?? <Icon />}
              </span>
              <div className="grid min-w-0 flex-1 gap-0.5">
                <span className="flex flex-wrap items-center gap-2 text-label">
                  {s.device}
                  {s.current ? <Badge variant="outline">{t.thisDevice}</Badge> : null}
                </span>
                {meta ? <span className="text-body-sm text-muted-foreground">{meta}</span> : null}
                <span className="flex flex-wrap gap-x-2 text-caption text-muted-foreground">
                  <span>
                    {active ? (
                      <span className="inline-flex items-center gap-1.5 text-foreground">
                        <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
                        {t.activeNow}
                      </span>
                    ) : known ? (
                      <time dateTime={s.lastActiveAt.toISOString()} suppressHydrationWarning>
                        {t.lastActive(now === null ? formatHydrationSafeDate(s.lastActiveAt, locale, timeZone) : formatRelativeTime(s.lastActiveAt, locale, { now }))}
                      </time>
                    ) : null}
                  </span>
                  {showIp && s.ip ? <span className="font-mono">{s.ip}</span> : null}
                </span>
              </div>
              {!s.current && onRevoke ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  pending={busy === s.id}
                  onClick={() => void revoke(s)}
                  aria-label={t.signOutOf(s.device)}
                  className="shrink-0"
                >
                  {t.signOut}
                </Button>
              ) : null}
            </li>
          );
        })}
      </ul>
      {error ? (
        <p role="alert" data-slot="session-list-error" className="text-body-sm text-destructive">
          {error}
        </p>
      ) : null}
      {onRevokeOthers && others > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-body-sm text-muted-foreground">{t.hint}</p>
          <Button type="button" variant="outline" onClick={() => setConfirmOpen(true)}>
            {t.signOutAll}
          </Button>
        </div>
      ) : null}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.confirmTitle(others, (n) => formatNumber(n, locale))}</AlertDialogTitle>
            <AlertDialogDescription>{t.confirmDescription}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.cancel}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={async () => {
                setError(null);
                try {
                  await onRevokeOthers?.();
                  announce(t.signedOutOthers);
                } catch (cause) {
                  failure(cause);
                }
              }}
            >
              {t.confirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
