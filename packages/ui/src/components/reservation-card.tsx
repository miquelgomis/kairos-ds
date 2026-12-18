"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatCurrency, formatDateRange, isValidDate } from "../lib/format.ts";
import { sanitizeImgElementSrc, sanitizeUrl } from "../lib/url.ts";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.tsx";
import { initialsOf } from "../lib/initials.ts";
import { Badge } from "./badge.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydrationSafeTimeZone } from "./relative-time.tsx";

export type ReservationStatus = "upcoming" | "in_progress" | "completed" | "cancelled" | "pending" | "request";

export interface ReservationPerson {
  name: string;
  avatar?: string;
}

export interface ReservationCardLabels {
  status: Record<ReservationStatus, string>;
  code: string;
  /** Terms for screen readers before the dates and the guests. */
  dates: string;
  guests: string;
  hostedBy: (name: string) => string;
  guest: string;
  payout: string;
  total: string;
}

export const defaultReservationLabels: ReservationCardLabels = {
  status: {
    upcoming: "Confirmed",
    in_progress: "Checked in",
    completed: "Completed",
    cancelled: "Cancelled",
    pending: "Waiting for the host",
    request: "Needs your answer",
  },
  code: "Code",
  dates: "Dates",
  guests: "Guests",
  hostedBy: (n) => `Hosted by ${n}`,
  guest: "Guest",
  payout: "Payout",
  total: "Total",
};

const statusVariant = {
  upcoming: "success",
  in_progress: "outline",
  completed: "neutral",
  cancelled: "danger",
  pending: "warning",
  // The host must decide: the one pink status.
  request: "moment",
} as const;

export interface ReservationCardProps extends Omit<React.ComponentProps<"article">, "title"> {
  title: React.ReactNode;
  /** "Sóller, Mallorca". */
  location?: React.ReactNode;
  image?: string;
  imageAlt?: string;
  checkIn: Date;
  checkOut: Date;
  /** "2 guests · 1 pet". */
  guests?: React.ReactNode;
  status: ReservationStatus;
  /** Confirmation code, in mono. */
  code?: string;
  /** "guest" shows the host; "host" shows the guest and the payout. Default "guest". */
  perspective?: "guest" | "host";
  host?: ReservationPerson;
  guest?: ReservationPerson;
  /** Guest: what they paid. Host: the payout. */
  amount?: number;
  currency?: string;
  /** Where the card goes: the reservation detail. Makes the title a stretched link. */
  href?: string;
  /** "Message host", "Get directions", "Check in". Buttons or links. */
  actions?: React.ReactNode;
  /** A compact OrderTracker / ProcessTracker, or any status line. */
  tracker?: React.ReactNode;
  labels?: Partial<ReservationCardLabels>;
  locale?: string;
}

/**
 * One booking in a list: picture, place, dates, guests, status, code and
 * the next thing to do. The host version shows the guest and the payout.
 */
export function ReservationCard({
  title,
  location,
  image: imageProp,
  imageAlt = "",
  checkIn,
  checkOut,
  guests,
  status,
  code,
  perspective = "guest",
  host,
  guest,
  amount,
  currency: currencyProp,
  href: hrefProp,
  actions,
  tracker,
  labels: labelsProp,
  locale,
  className,
  ...props
}: ReservationCardProps) {
  const labels = { ...defaultReservationLabels, ...labelsProp, status: { ...defaultReservationLabels.status, ...labelsProp?.status } };
  const ctx = useLocale(locale);
  // Check-in and check-out usually come from the server as instants: the provider's zone, or UTC until hydration.
  const timeZone = useHydrationSafeTimeZone();
  const currency = currencyProp ?? ctx.currency;
  const person = perspective === "host" ? guest : host;
  // Backend data: a javascript:, data: or vbscript: address is never followed or loaded.
  const href = sanitizeUrl(hrefProp) ?? undefined;
  const image = sanitizeImgElementSrc(imageProp) ?? undefined;
  return (
    <article
      data-slot="reservation-card"
      data-status={status}
      data-perspective={perspective}
      className={cn(
        "@container relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground",
        href && "transition-[translate,box-shadow] motion-hover hover:-translate-y-0.5 hover:shadow-md has-[a[data-stretched]:active]:translate-y-0",
        status === "cancelled" && "opacity-80",
        className,
      )}
      {...props}
    >
      <div className="flex flex-col @md:flex-row">
        {image ? (
          <img src={image} alt={imageAlt} className="aspect-[16/9] w-full object-cover @md:aspect-square @md:w-40 @md:shrink-0" />
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col gap-3 p-4 @md:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-display text-heading-4 text-balance">
                {href ? (
                  <a
                    href={href}
                    data-stretched=""
                    className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
                  >
                    {title}
                  </a>
                ) : (
                  title
                )}
              </h3>
              {location ? <p className="truncate text-body-sm text-muted-foreground">{location}</p> : null}
            </div>
            <Badge variant={statusVariant[status]} data-slot="reservation-card-status">
              {labels.status[status]}
            </Badge>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-body-sm @lg:grid-cols-[auto_auto_1fr]">
            <div>
              <dt className="sr-only">{labels.dates}</dt>
              <dd className={cn("font-semibold tabular-nums", status === "cancelled" && "line-through decoration-foreground/40")}>
                <time dateTime={isValidDate(checkIn) ? checkIn.toISOString() : undefined}>{formatDateRange(checkIn, checkOut, ctx.locale, { day: "numeric", month: "short", timeZone }).replace(/\s/g, " ")}</time>
              </dd>
            </div>
            {guests ? (
              <div>
                <dt className="sr-only">{labels.guests}</dt>
                <dd>{guests}</dd>
              </div>
            ) : null}
            {code ? (
              <div className="col-span-2 @lg:col-span-1 @lg:justify-self-end">
                <dt className="sr-only">{labels.code}</dt>
                <dd className="font-mono text-caption text-muted-foreground">{code}</dd>
              </div>
            ) : null}
          </dl>
          {person || amount !== undefined ? (
            <div className="flex items-center justify-between gap-3">
              {person ? (
                <div className="flex min-w-0 items-center gap-2">
                  <Avatar size="sm">
                    {person.avatar ? <AvatarImage src={person.avatar} alt="" /> : null}
                    <AvatarFallback>{initialsOf(person.name)}</AvatarFallback>
                  </Avatar>
                  <span className="truncate text-body-sm">{perspective === "host" ? person.name : labels.hostedBy(person.name)}</span>
                </div>
              ) : (
                <span />
              )}
              {amount !== undefined ? (
                <p className="text-body-sm">
                  <span className="text-muted-foreground">{perspective === "host" ? labels.payout : labels.total} </span>
                  <span className="font-semibold tabular-nums">{formatCurrency(amount, currency, ctx.locale)}</span>
                </p>
              ) : null}
            </div>
          ) : null}
          {tracker ? <div data-slot="reservation-card-tracker" className="relative z-[1]">{tracker}</div> : null}
          {actions ? (
            <div data-slot="reservation-card-actions" className="relative z-[1] flex flex-wrap gap-2">
              {actions}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}
