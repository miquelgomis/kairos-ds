"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { announce } from "../lib/announce.ts";
import { BellIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";

export interface NotificationEntry {
  id: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** When it happened. Shown as relative time ("4 min ago"). */
  time: Date | number;
  read?: boolean;
  /**
   * "moment" marks a notification that needs a person (an approval, a
   * question). It spends the accent, on the row and on the bell count.
   */
  tone?: "default" | "moment";
  /** Leading media: an Avatar, an icon tile. */
  media?: React.ReactNode;
  /** Makes the row a link. Without it the row is a button that calls onOpen. */
  href?: string;
}

export interface NotificationCenterProps extends Omit<React.ComponentProps<typeof PopoverContent>, "children"> {
  notifications: readonly NotificationEntry[];
  /** A row was opened (clicked or Enter). Mark it read here. */
  onOpen?: (id: string) => void;
  onMarkAllRead?: () => void;
  /** Heading and accessible name. Default "Notifications". */
  label?: string;
  /** Shown when there is nothing to list. */
  empty?: React.ReactNode;
  /** A link to the full inbox, settings… */
  footer?: React.ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Replace the default bell button. It must be a single focusable element. */
  trigger?: React.ReactElement;
}

const rtf = typeof Intl !== "undefined" ? new Intl.RelativeTimeFormat("en", { numeric: "auto", style: "short" }) : undefined;

/** "now", "4 min ago", "yesterday", "3 days ago". */
export function relativeTime(time: Date | number, now = Date.now()): string {
  const t = typeof time === "number" ? time : time.getTime();
  const s = Math.round((t - now) / 1000);
  const abs = Math.abs(s);
  if (!rtf) return new Date(t).toISOString();
  if (abs < 45) return "now";
  if (abs < 3600) return rtf.format(Math.round(s / 60), "minute");
  if (abs < 86_400) return rtf.format(Math.round(s / 3600), "hour");
  if (abs < 86_400 * 30) return rtf.format(Math.round(s / 86_400), "day");
  return new Date(t).toLocaleDateString("en", { month: "short", day: "numeric" });
}

/**
 * A bell with an unread count that opens a list of notifications. New
 * arrivals are announced politely; focus never moves on its own.
 */
export function NotificationCenter({
  notifications,
  onOpen,
  onMarkAllRead,
  label = "Notifications",
  empty,
  footer,
  open,
  defaultOpen,
  onOpenChange,
  trigger,
  className,
  align = "end",
  ...props
}: NotificationCenterProps) {
  const [filter, setFilter] = React.useState<"all" | "unread">("all");
  const unread = notifications.filter((n) => !n.read);
  const needsYou = unread.some((n) => n.tone === "moment");
  const shown = filter === "unread" ? unread : notifications;
  const headingId = React.useId();

  // Speak arrivals once; never on first render.
  const previous = React.useRef<number | null>(null);
  React.useEffect(() => {
    if (previous.current !== null && unread.length > previous.current) {
      const added = unread.length - previous.current;
      announce(`${added} new ${added === 1 ? "notification" : "notifications"}`);
    }
    previous.current = unread.length;
  }, [unread.length]);

  const triggerLabel = `${label}${unread.length ? `, ${unread.length} unread` : ""}`;

  return (
    <Popover open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        {trigger ?? (
          <Button data-slot="notification-center-trigger" variant="ghost" size="icon" aria-label={triggerLabel} className="relative">
            <BellIcon />
            {unread.length > 0 ? (
              <span
                data-slot="notification-center-count"
                data-tone={needsYou ? "moment" : "default"}
                aria-hidden="true"
                className={cn(
                  "absolute top-0.5 right-0.5 grid h-4.5 min-w-4.5 animate-snap-in place-content-center rounded-full px-1 text-overline leading-none tabular-nums ring-2 ring-background",
                  needsYou ? "bg-primary text-primary-foreground" : "bg-foreground text-background",
                )}
              >
                {unread.length > 99 ? "99+" : unread.length}
              </span>
            ) : null}
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent
        data-slot="notification-center"
        align={align}
        aria-labelledby={headingId}
        className={cn("grid w-[min(24rem,calc(100vw-2rem))] gap-0 p-0", className)}
        {...props}
      >
        <div data-slot="notification-center-header" className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
          <h2 id={headingId} className="font-display text-heading-4">{label}</h2>
          <div role="group" aria-label="Show" className="ms-1 flex gap-0.5 rounded-full bg-foreground/10 p-0.5">
            {(["all", "unread"] as const).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={cn(
                  "h-7 rounded-full px-3 text-caption font-semibold tabular-nums text-muted-foreground transition-colors motion-hover hover:text-foreground pointer-coarse:h-9",
                  "aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm",
                  "pressable focus-ring",
                )}
              >
                {f === "all" ? "All" : `Unread ${unread.length}`}
              </button>
            ))}
          </div>
          {onMarkAllRead ? (
            <Button
              variant="link"
              size="sm"
              className="ms-auto text-caption"
              aria-disabled={unread.length === 0 || undefined}
              onClick={() => {
                if (unread.length === 0) return;
                onMarkAllRead();
                announce("All notifications marked as read");
              }}
            >
              Mark all read
            </Button>
          ) : null}
        </div>
        {shown.length === 0 ? (
          <div data-slot="notification-center-empty" className="grid justify-items-center gap-1 px-6 py-10 text-center">
            {empty ?? (
              <>
                <p className="font-display text-heading-4">You are all caught up.</p>
                <p className="text-body-sm text-muted-foreground">
                  {filter === "unread" ? "Nothing unread." : "New activity will appear here."}
                </p>
              </>
            )}
          </div>
        ) : (
          <ul data-slot="notification-center-list" aria-labelledby={headingId} className="grid max-h-96 gap-0.5 overflow-y-auto overscroll-contain p-1.5">
            {shown.map((n) => (
              <li key={n.id}>
                <NotificationRow notification={n} onOpen={onOpen} />
              </li>
            ))}
          </ul>
        )}
        {footer ? (
          <div data-slot="notification-center-footer" className="flex items-center justify-center border-t border-border px-3 py-2.5 text-body-sm">
            {footer}
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

function NotificationRow({ notification: n, onOpen }: { notification: NotificationEntry; onOpen?: (id: string) => void }) {
  const state = n.read ? "read" : "unread";
  const body = (
    <>
      {n.media ? <span data-slot="notification-media" className="mt-0.5 grid shrink-0 place-content-center [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0">{n.media}</span> : null}
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className={cn("text-body-sm", n.read ? "text-muted-foreground" : "font-medium text-foreground")}>{n.title}</span>
        {n.description ? <span className="line-clamp-2 text-body-sm text-muted-foreground">{n.description}</span> : null}
        <time
          dateTime={new Date(n.time).toISOString()}
          suppressHydrationWarning
          className="text-caption tabular-nums text-muted-foreground"
        >
          {relativeTime(n.time)}
        </time>
      </span>
      <span className="mt-1.5 flex w-2 shrink-0 justify-center" aria-hidden={n.read ? true : undefined}>
        {!n.read ? (
          <>
            <span
              className={cn(
                "size-2 rounded-full",
                n.tone === "moment" ? "bg-primary" : "bg-foreground",
              )}
            />
            <span className="sr-only">{n.tone === "moment" ? "Unread, needs you" : "Unread"}</span>
          </>
        ) : null}
      </span>
    </>
  );
  const classes = cn(
    "flex w-full items-start gap-3 rounded-md px-2.5 py-2.5 text-left transition-colors motion-hover hover:bg-accent hover:text-accent-foreground",
    "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
    n.tone === "moment" && !n.read && "bg-moment-muted",
  );
  if (n.href) {
    return (
      <a data-slot="notification" data-state={state} data-tone={n.tone ?? "default"} href={n.href} onClick={() => onOpen?.(n.id)} className={classes}>
        {body}
      </a>
    );
  }
  return (
    <button type="button" data-slot="notification" data-state={state} data-tone={n.tone ?? "default"} onClick={() => onOpen?.(n.id)} className={classes}>
      {body}
    </button>
  );
}
