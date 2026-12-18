"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { announce } from "../lib/announce.ts";
import { BellIcon } from "../lib/icons.tsx";
import { formatDate, isValidDate, usableTimeZone } from "../lib/format.ts";
import { sanitizeUrl } from "../lib/url.ts";
import { Button } from "./button.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";
import { useHydratedNow } from "./relative-time.tsx";

export interface NotificationEntry {
  id: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** When it happened. Shown as relative time ("4 min ago"); an invalid date shows no time. */
  time: Date | number;
  read?: boolean;
  /**
   * "moment" marks a notification that needs a person (an approval, a
   * question). It spends the accent, on the row and on the bell count.
   */
  tone?: "default" | "moment";
  /** Leading media: an Avatar, an icon tile. */
  media?: React.ReactNode;
  /**
   * Makes the row a link. Without it, or when it is not a safe URL
   * (javascript:, data:, vbscript:…), the row is a button that calls onOpen.
   */
  href?: string;
}

export interface NotificationCenterLabels {
  /** Heading and accessible name of the list. */
  title: string;
  /** Bell button name: "Notifications, 3 unread". */
  trigger: (title: string, unread: number) => string;
  /** Accessible name of the All/Unread filter group. */
  filter: string;
  all: string;
  unread: (count: number) => string;
  markAllRead: string;
  markedAllRead: string;
  /** Announced when new notifications arrive. */
  arrived: (count: number) => string;
  emptyTitle: string;
  emptyUnread: string;
  emptyAll: string;
  /** Screen-reader text beside the unread dot. */
  unreadRow: string;
  unreadMomentRow: string;
}

export const defaultNotificationCenterLabels: NotificationCenterLabels = {
  title: "Notifications",
  trigger: (title, unread) => `${title}${unread ? `, ${unread} unread` : ""}`,
  filter: "Show",
  all: "All",
  unread: (count) => `Unread ${count}`,
  markAllRead: "Mark all read",
  markedAllRead: "All notifications marked as read",
  arrived: (count) => `${count} new ${count === 1 ? "notification" : "notifications"}`,
  emptyTitle: "You are all caught up.",
  emptyUnread: "Nothing unread.",
  emptyAll: "New activity will appear here.",
  unreadRow: "Unread",
  unreadMomentRow: "Unread, needs you",
};

export interface NotificationCenterProps extends Omit<React.ComponentProps<typeof PopoverContent>, "children"> {
  notifications: readonly NotificationEntry[];
  /** A row was opened (clicked or Enter). Mark it read here. */
  onOpen?: (id: string) => void;
  onMarkAllRead?: () => void;
  /** Heading and accessible name. Default labels.title ("Notifications"). */
  label?: string;
  /** Every string, for translation. Times follow the nearest LocaleProvider. */
  labels?: Partial<NotificationCenterLabels>;
  /** BCP 47 locale for the relative times. Default: the nearest LocaleProvider. */
  locale?: string;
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

/** Relative-time words in the locale, or in en-US for a tag Intl can't read ("not_a_locale!!"), like LocaleProvider. */
function relativeFormat(locale: string): Intl.RelativeTimeFormat {
  let tag = "en-US";
  try {
    tag = Intl.getCanonicalLocales(String(locale).replace(/_/g, "-"))[0] ?? tag;
  } catch {
    // Not a BCP 47 tag: keep en-US.
  }
  return new Intl.RelativeTimeFormat(tag, { numeric: "auto", style: "short" });
}

/**
 * "now", "4 min. ago", "yesterday", "3 days ago"; older than 30 days, a short
 * date ("Nov 3"). Words come from Intl in the given locale ("hace 4 min").
 * An invalid time (Invalid Date, NaN) gives ""; an invalid locale falls back
 * to en-US and an invalid time zone to the device's, instead of throwing.
 */
export function relativeTime(time: Date | number, now: number = Date.now(), locale = "en-US", timeZone?: string): string {
  if (!isValidDate(time)) return "";
  const t = typeof time === "number" ? time : time.getTime();
  const reference = Number.isFinite(now) ? now : t;
  const s = Math.round((t - reference) / 1000);
  const abs = Math.abs(s);
  if (typeof Intl === "undefined") return new Date(t).toISOString();
  const rtf = relativeFormat(locale);
  if (abs < 45) return rtf.format(0, "second");
  if (abs < 3600) return rtf.format(Math.round(s / 60), "minute");
  if (abs < 86_400) return rtf.format(Math.round(s / 3600), "hour");
  if (abs < 86_400 * 30) return rtf.format(Math.round(s / 86_400), "day");
  return formatDate(t, rtf.resolvedOptions().locale, { month: "short", day: "numeric", timeZone: usableTimeZone(timeZone) });
}

/**
 * A bell with an unread count that opens a list of notifications. New
 * arrivals are announced politely; focus never moves on its own.
 */
export function NotificationCenter({
  notifications,
  onOpen,
  onMarkAllRead,
  label: labelProp,
  labels: labelsProp,
  locale: localeProp,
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
  const labels = { ...defaultNotificationCenterLabels, ...labelsProp };
  const label = labelProp ?? labels.title;
  const { locale, timeZone } = useLocale(localeProp);
  const [filter, setFilter] = React.useState<"all" | "unread">("all");
  const unread = notifications.filter((n) => !n.read);
  const needsYou = unread.some((n) => n.tone === "moment");
  const shown = filter === "unread" ? unread : notifications;
  const headingId = React.useId();

  // Speak arrivals: unread notifications whose id was never listed before. The first list with
  // data is the starting point (an inbox that loads after mount is not "new"), and a read one
  // marked unread again is not an arrival.
  const arrivedRef = React.useRef(labels.arrived);
  React.useEffect(() => {
    arrivedRef.current = labels.arrived;
  });
  const seen = React.useRef<Set<string> | null>(null);
  React.useEffect(() => {
    if (seen.current === null) {
      if (notifications.length === 0) return;
      seen.current = new Set(notifications.map((n) => n.id));
      return;
    }
    const known = seen.current;
    const added = notifications.filter((n) => !n.read && !known.has(n.id)).length;
    for (const n of notifications) known.add(n.id);
    if (added > 0) announce(arrivedRef.current(added));
  }, [notifications]);

  const triggerLabel = labels.trigger(label, unread.length);

  return (
    <Popover open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        {trigger ?? (
          <Button data-slot="notification-center-trigger" variant="ghost" size="icon" aria-label={triggerLabel} className="relative overflow-visible">
            <BellIcon />
            {unread.length > 0 ? (
              <span
                data-slot="notification-center-count"
                data-tone={needsYou ? "moment" : "default"}
                aria-hidden="true"
                className={cn(
                  // Anchored to the bell, not the button's corner: it starts just right of the icon's centre and above it, so it
                  // sits on the bell's top corner and grows outward (99+) instead of over the icon. The button lets it overflow
                  // (Button clips its content to the round shape by default).
                  "absolute -top-0.5 start-[calc(50%+3px)] grid h-4.5 min-w-4.5 animate-snap-in place-content-center rounded-full px-1 text-overline leading-none tabular-nums ring-2 ring-background",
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
          <div role="group" aria-label={labels.filter} className="ms-1 flex gap-0.5 rounded-full bg-foreground/10 p-0.5">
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
                {f === "all" ? labels.all : labels.unread(unread.length)}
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
                announce(labels.markedAllRead);
              }}
            >
              {labels.markAllRead}
            </Button>
          ) : null}
        </div>
        {shown.length === 0 ? (
          <div data-slot="notification-center-empty" className="grid justify-items-center gap-1 px-6 py-10 text-center">
            {empty ?? (
              <>
                <p className="font-display text-heading-4">{labels.emptyTitle}</p>
                <p className="text-body-sm text-muted-foreground">
                  {filter === "unread" ? labels.emptyUnread : labels.emptyAll}
                </p>
              </>
            )}
          </div>
        ) : (
          <ul data-slot="notification-center-list" aria-labelledby={headingId} className="grid max-h-96 gap-0.5 overflow-y-auto overscroll-contain p-1.5">
            {shown.map((n) => (
              <li key={n.id}>
                <NotificationRow notification={n} onOpen={onOpen} labels={labels} locale={locale} timeZone={timeZone} />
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

function NotificationRow({
  notification: n,
  onOpen,
  labels,
  locale,
  timeZone,
}: {
  notification: NotificationEntry;
  onOpen?: (id: string) => void;
  labels: NotificationCenterLabels;
  locale: string;
  timeZone?: string;
}) {
  // Rows only render in the open popover, after hydration: the clock is read there, never on the server.
  const valid = isValidDate(n.time);
  const now = useHydratedNow() ?? (valid ? new Date(n.time).getTime() : 0);
  const state = n.read ? "read" : "unread";
  const body = (
    <>
      {n.media ? <span data-slot="notification-media" className="mt-0.5 grid shrink-0 place-content-center [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0">{n.media}</span> : null}
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className={cn("text-body-sm", n.read ? "text-muted-foreground" : "font-medium text-foreground")}>{n.title}</span>
        {n.description ? <span className="line-clamp-2 text-body-sm text-muted-foreground">{n.description}</span> : null}
        {valid ? (
          <time
            dateTime={new Date(n.time).toISOString()}
            suppressHydrationWarning
            className="text-caption tabular-nums text-muted-foreground"
          >
            {relativeTime(n.time, now, locale, timeZone)}
          </time>
        ) : null}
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
            <span className="sr-only">{n.tone === "moment" ? labels.unreadMomentRow : labels.unreadRow}</span>
          </>
        ) : null}
      </span>
    </>
  );
  const classes = cn(
    "flex w-full items-start gap-3 rounded-md px-2.5 py-2.5 text-start transition-colors motion-hover hover:bg-accent hover:text-accent-foreground",
    "focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring",
    n.tone === "moment" && !n.read && "bg-moment-muted",
  );
  const href = sanitizeUrl(n.href);
  if (href) {
    return (
      <a data-slot="notification" data-state={state} data-tone={n.tone ?? "default"} href={href} onClick={() => onOpen?.(n.id)} className={classes}>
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
