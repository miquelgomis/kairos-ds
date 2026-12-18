"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatList } from "../lib/format.ts";
import { CalendarIcon, GlobeIcon, MessageCircleIcon } from "../lib/icons.tsx";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.tsx";
import { initialsOf } from "../lib/initials.ts";
import { Button } from "./button.tsx";
import { useLocale } from "./locale-provider.tsx";

export interface ProfileStat {
  label: string;
  value: React.ReactNode;
}

/** A number that isn't finite (NaN, Infinity) is a broken figure, not a fact: it prints "—". */
function statValue(value: React.ReactNode): React.ReactNode {
  return typeof value === "number" && !Number.isFinite(value) ? "—" : value;
}

export interface ProfileCardProps extends Omit<React.ComponentProps<"article">, "title" | "about"> {
  name: string;
  avatarSrc?: string;
  /** Under the name: "Superhost", "Pro seller". */
  title?: React.ReactNode;
  /** VerificationBadges. */
  badges?: React.ReactNode;
  /** Figures: reviews, rating, years hosting. Two or three read best. */
  stats?: readonly ProfileStat[];
  location?: string;
  /** Language names, already localised: ["English", "Spanish"]. */
  languages?: readonly string[];
  /** "Joined in 2019", or any line you want. */
  joined?: React.ReactNode;
  about?: React.ReactNode;
  /** Message, Follow, View profile. */
  actions?: React.ReactNode;
  /** Shows "Report this profile". */
  onReport?: () => void;
  /** "card": Airbnb's meet-your-host card. "header": a full-width header for the profile page. */
  variant?: "card" | "header";
  /** Every string, for translation. Defaults in defaultProfileCardLabels. */
  labels?: Partial<ProfileCardLabels>;
}

export interface ProfileCardLabels {
  livesIn: (location: string) => string;
  /** `languages` arrives as a locale list ("English and Spanish"). */
  speaks: (languages: string) => string;
  report: string;
}

export const defaultProfileCardLabels: ProfileCardLabels = {
  livesIn: (location) => `Lives in ${location}`,
  speaks: (languages) => `Speaks ${languages}`,
  report: "Report this profile",
};

/**
 * A person's public profile: who they are, what has been verified, the
 * numbers that earn trust, and how to reach them.
 */
export function ProfileCard({
  name,
  avatarSrc,
  title,
  badges,
  stats,
  location,
  languages,
  joined,
  about,
  actions,
  onReport,
  variant = "card",
  labels: labelsProp,
  className,
  ...props
}: ProfileCardProps) {
  const { locale } = useLocale();
  const l = { ...defaultProfileCardLabels, ...labelsProp };
  const id = React.useId();
  const facts = [
    location ? { key: "location", icon: <GlobeIcon />, node: l.livesIn(location) } : null,
    languages?.length ? { key: "languages", icon: <MessageCircleIcon />, node: l.speaks(formatList(languages, locale)) } : null,
    joined ? { key: "joined", icon: <CalendarIcon />, node: joined } : null,
  ].filter(Boolean) as { key: string; icon: React.ReactNode; node: React.ReactNode }[];

  return (
    <article
      data-slot="profile-card"
      data-variant={variant}
      aria-labelledby={id}
      className={cn("grid gap-6", variant === "card" ? "rounded-3xl border border-border bg-card p-5 sm:p-6" : "", className)}
      {...props}
    >
      <div className={cn("grid gap-5", variant === "card" ? "sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center" : "sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center")}>
        <div className={cn("flex items-center gap-4", variant === "card" && "sm:flex-col sm:text-center")}>
          <Avatar className={cn("shrink-0", variant === "card" ? "size-20 text-heading-4" : "size-24 text-heading-3")}>
            {avatarSrc ? <AvatarImage src={avatarSrc} alt="" /> : null}
            <AvatarFallback>{initialsOf(name)}</AvatarFallback>
          </Avatar>
          <div className={cn("grid min-w-0 gap-1", variant === "card" && "sm:justify-items-center")}>
            <h3 id={id} className={cn("font-display text-balance", variant === "card" ? "text-heading-3" : "text-heading-2")}>{name}</h3>
            {title ? <p className="text-body-sm text-muted-foreground">{title}</p> : null}
          </div>
        </div>
        {stats?.length && variant === "card" ? (
          <dl data-slot="profile-card-stats" className="grid grid-cols-3 gap-4 sm:grid-cols-1 sm:gap-0 sm:divide-y sm:divide-border">
            {stats.map((s) => (
              <div key={s.label} className="grid gap-0.5 sm:py-2.5 sm:first:pt-0 sm:last:pb-0">
                <dd className="font-display text-heading-4 tabular-nums">{statValue(s.value)}</dd>
                <dt className="text-caption text-muted-foreground">{s.label}</dt>
              </div>
            ))}
          </dl>
        ) : null}
        {variant === "header" && (badges || stats?.length) ? (
          <div className="grid gap-3 sm:col-start-2">
            {badges ? <div className="flex flex-wrap gap-2">{badges}</div> : null}
            {stats?.length ? (
              <dl data-slot="profile-card-stats" className="flex flex-wrap gap-x-8 gap-y-2">
                {stats.map((s) => (
                  <div key={s.label} className="grid gap-0.5">
                    <dd className="font-display text-heading-4 tabular-nums">{statValue(s.value)}</dd>
                    <dt className="text-caption text-muted-foreground">{s.label}</dt>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
        ) : null}
      </div>
      {variant === "card" && badges ? <div data-slot="profile-card-badges" className="flex flex-wrap gap-2">{badges}</div> : null}
      {facts.length ? (
        <ul data-slot="profile-card-facts" className="grid gap-1.5 text-body-sm">
          {facts.map((f) => (
            <li key={f.key} className="flex items-center gap-2 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground">
              {f.icon}
              {f.node}
            </li>
          ))}
        </ul>
      ) : null}
      {about ? <div data-slot="profile-card-about" className="max-w-prose text-body text-pretty">{about}</div> : null}
      {actions || onReport ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">{actions}</div>
          {onReport ? (
            <Button type="button" variant="link" className="text-body-sm text-muted-foreground" onClick={onReport}>
              {l.report}
            </Button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
