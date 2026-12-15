"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatRelativeTime } from "../lib/format.ts";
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
}

const kindIcons = { desktop: MonitorIcon, laptop: LaptopIcon, mobile: SmartphoneIcon, tablet: TabletIcon, other: MonitorIcon } as const;

/**
 * Where this account is signed in: device, browser, approximate place, last
 * activity, "This device", and sign-out per session or for all others.
 */
export function SessionList({ sessions, onRevoke, onRevokeOthers, showIp = true, activeWindow = 5 * 60_000, className, ...props }: SessionListProps) {
  const { locale, timeZone } = useLocale();
  const [busy, setBusy] = React.useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  // "Active now" and "Last active 2 days ago" need the clock, read after hydration so server and
  // client agree and the server render reads none (Next.js cannot prerender one that does).
  const now = useHydratedNow();
  const sorted = [...sessions].sort((a, b) => (a.current ? -1 : b.current ? 1 : b.lastActiveAt.getTime() - a.lastActiveAt.getTime()));
  const others = sessions.filter((s) => !s.current).length;

  const revoke = async (session: AccountSession) => {
    setBusy(session.id);
    try {
      await onRevoke?.(session.id);
      announce(`Signed out of ${session.device}.`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div data-slot="session-list" className={cn("grid gap-3", className)} {...props}>
      <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
        {sorted.map((s) => {
          const Icon = kindIcons[s.kind ?? "desktop"];
          const active = s.current || (now !== null && now - s.lastActiveAt.getTime() < activeWindow);
          const meta = [s.browser && s.os ? `${s.browser} on ${s.os}` : s.browser ?? s.os, s.location].filter(Boolean).join(" · ");
          return (
            <li key={s.id} data-slot="session" data-current={s.current || undefined} className="flex items-start gap-3 p-4 sm:items-center">
              <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-foreground/10 [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5 [&_[data-icon]]:shrink-0">
                {s.icon ?? <Icon />}
              </span>
              <div className="grid min-w-0 flex-1 gap-0.5">
                <span className="flex flex-wrap items-center gap-2 text-label">
                  {s.device}
                  {s.current ? <Badge variant="outline">This device</Badge> : null}
                </span>
                {meta ? <span className="text-body-sm text-muted-foreground">{meta}</span> : null}
                <span className="flex flex-wrap gap-x-2 text-caption text-muted-foreground">
                  <span>
                    {active ? (
                      <span className="inline-flex items-center gap-1.5 text-foreground">
                        <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
                        Active now
                      </span>
                    ) : (
                      <time dateTime={s.lastActiveAt.toISOString()} suppressHydrationWarning>Last active {now === null ? formatHydrationSafeDate(s.lastActiveAt, locale, timeZone) : formatRelativeTime(s.lastActiveAt, locale, { now })}</time>
                    )}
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
                  aria-label={`Sign out of ${s.device}`}
                  className="shrink-0"
                >
                  Sign out
                </Button>
              ) : null}
            </li>
          );
        })}
      </ul>
      {onRevokeOthers && others > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-body-sm text-muted-foreground">Don&apos;t recognise a device? Sign it out and change your password.</p>
          <Button type="button" variant="outline" onClick={() => setConfirmOpen(true)}>
            Sign out of all other sessions
          </Button>
        </div>
      ) : null}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sign out of {others === 1 ? "1 other session" : `${others} other sessions`}?</AlertDialogTitle>
            <AlertDialogDescription>You&apos;ll stay signed in here. Everywhere else will need your password again.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={async () => {
                await onRevokeOthers?.();
                announce("Signed out of all other sessions.");
              }}
            >
              Sign out others
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
