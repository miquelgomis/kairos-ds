"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { sanitizeUrl } from "../lib/url.ts";
import { formatDate, formatNumber, isValidDate } from "../lib/format.ts";
import { BuildingIcon, CircleCheckIcon, ClockIcon, ExternalLinkIcon, IdCardIcon, MailIcon, MinusIcon, PhoneIcon, ShieldCheckIcon } from "../lib/icons.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydratedNow, useHydrationSafeTimeZone } from "./relative-time.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";

export type VerificationKind = "identity" | "email" | "phone" | "business" | "custom";
/** "expired" is derived from `expiresAt` too: a verified badge past its expiry says so. */
export type VerificationStatus = "verified" | "pending" | "unverified" | "expired";

const kindIcon: Record<VerificationKind, React.ReactNode> = {
  identity: <IdCardIcon />,
  email: <MailIcon />,
  phone: <PhoneIcon />,
  business: <BuildingIcon />,
  custom: <ShieldCheckIcon />,
};

export interface VerificationBadgeLabels {
  /** Badge text per kind and status. */
  verified: Record<VerificationKind, string>;
  pending: Record<VerificationKind, string>;
  unverified: Record<VerificationKind, string>;
  expired: Record<VerificationKind, string>;
  /** "Level 2 of 3"; numbers arrive formatted in the locale. */
  level: (reached: string, of: string) => string;
  /** Read after a named level: ", level 2 of 3". */
  srLevel: (reached: string, of: string) => string;
  tieredPending: string;
  tieredUnverified: string;
  /** `levelName` or undefined. */
  tieredExpired: (levelName: string | undefined) => string;
  /** Name of the badge button that opens the details. */
  details: (text: string) => string;
  methodology: string;
  notCheckedYet: string;
  /** Dates arrive formatted in the locale. */
  checked: (date: string) => string;
  expiredOn: (date: string) => string;
  validUntil: (date: string) => string;
}

export type VerificationBadgeLabelsInput = Partial<Omit<VerificationBadgeLabels, "verified" | "pending" | "unverified" | "expired">> & {
  verified?: Partial<Record<VerificationKind, string>>;
  pending?: Partial<Record<VerificationKind, string>>;
  unverified?: Partial<Record<VerificationKind, string>>;
  expired?: Partial<Record<VerificationKind, string>>;
};

export const defaultVerificationBadgeLabels: VerificationBadgeLabels = {
  verified: { identity: "Identity verified", email: "Email confirmed", phone: "Phone confirmed", business: "Business", custom: "Verified" },
  pending: {
    identity: "Identity check pending",
    email: "Email not confirmed yet",
    phone: "Phone not confirmed yet",
    business: "Business check pending",
    custom: "Check pending",
  },
  unverified: {
    identity: "Identity not verified",
    email: "Email not verified",
    phone: "Phone not verified",
    business: "Business not verified",
    custom: "Not verified",
  },
  expired: { identity: "Identity expired", email: "Email expired", phone: "Phone expired", business: "Business expired", custom: "Verified expired" },
  level: (reached, of) => `Level ${reached} of ${of}`,
  srLevel: (reached, of) => `, level ${reached} of ${of}`,
  tieredPending: "Verification pending",
  tieredUnverified: "Not verified",
  tieredExpired: (levelName) => `${levelName ?? "Verification"} expired`,
  details: (text) => `${text}: details`,
  methodology: "How verification works",
  notCheckedYet: "Not checked yet",
  checked: (date) => `Checked ${date}`,
  expiredOn: (date) => `Expired ${date}`,
  validUntil: (date) => `Valid until ${date}`,
};

export interface VerificationLevelPipsProps extends React.ComponentProps<"span"> {
  /** Filled pips. */
  level: number;
  /** Total tiers. */
  of: number;
  /** Faded fill, for an expired level. */
  faded?: boolean;
}

/** n of N pips. Decorative: the badge text says the level in words. */
export function VerificationLevelPips({ level, of, faded = false, className, ...props }: VerificationLevelPipsProps) {
  return (
    <span data-slot="verification-level-pips" aria-hidden="true" className={cn("inline-flex items-center gap-0.5", className)} {...props}>
      {Array.from({ length: of }, (_, i) => (
        <span
          key={i}
          data-state={i < level ? "filled" : "empty"}
          className={cn(
            "h-2.5 w-1.5 rounded-full",
            i < level ? (faded ? "bg-foreground/50" : "bg-success") : "bg-foreground/15",
          )}
        />
      ))}
    </span>
  );
}

export interface VerificationBadgeProps extends Omit<React.ComponentProps<"span">, "children"> {
  kind?: VerificationKind;
  status?: VerificationStatus;
  /** Override the text. */
  label?: string;
  icon?: React.ReactNode;
  /** What exactly was checked: "Government ID and a selfie, matched by Veriff". Opens in a popover. */
  details?: React.ReactNode;
  verifiedAt?: Date;
  /** sm 24px, md 28px, lg 36px (a seal on a detail page). */
  size?: "sm" | "md" | "lg";
  /** Tiered trust: the level reached (0 = none). Shows n-of-N pips. */
  level?: number;
  /** Number of tiers. Required for pips. */
  of?: number;
  /** Name of the level reached: "Business checked". Default "Level 2 of 3". */
  levelName?: string;
  /** When the check stops counting. Past it, the badge says "expired" by itself. */
  expiresAt?: Date;
  /** Link to how verification works. Shown in the details. */
  methodologyHref?: string;
  methodologyLabel?: string;
  /** What is not checked yet, said plainly in the details ("Company registry", "Data hosting"). */
  missing?: readonly React.ReactNode[];
  /** What the shown information rests on when it is not verified: "Information given by the vendor." */
  basis?: React.ReactNode;
  /** Reference time for expiry. Default: now. */
  now?: Date;
  /** Every string, for translation, by kind where it varies. label, levelName and methodologyLabel win. Defaults in defaultVerificationBadgeLabels. */
  labels?: VerificationBadgeLabelsInput;
}

/**
 * A small, honest trust mark: always a word, never colour alone, and a
 * popover that says what was checked, when, until when, and what was not.
 * With `level` and `of` it becomes a tiered seal with n-of-N pips.
 */
export function VerificationBadge({
  kind = "identity",
  status: statusProp = "verified",
  label,
  icon,
  details,
  verifiedAt,
  size = "md",
  level,
  of,
  levelName,
  expiresAt,
  methodologyHref: methodologyHrefProp,
  methodologyLabel: methodologyLabelProp,
  missing,
  basis,
  now,
  labels: labelsProp,
  className,
  ...props
}: VerificationBadgeProps) {
  const { locale } = useLocale();
  const d = defaultVerificationBadgeLabels;
  const l: VerificationBadgeLabels = {
    ...d,
    ...labelsProp,
    verified: { ...d.verified, ...labelsProp?.verified },
    pending: { ...d.pending, ...labelsProp?.pending },
    unverified: { ...d.unverified, ...labelsProp?.unverified },
    expired: { ...d.expired, ...labelsProp?.expired },
  };
  const methodologyLabel = methodologyLabelProp ?? l.methodology;
  // An unsafe scheme (javascript:, data:) drops the methodology link.
  const methodologyHref = sanitizeUrl(methodologyHrefProp) ?? undefined;
  const timeZone = useHydrationSafeTimeZone();
  // Expiry is checked against the clock after hydration (the server render reads none, which
  // Next.js needs to prerender it); until then a verified badge shows as verified.
  const reference = useHydratedNow({ fixed: now });
  const status: VerificationStatus =
    statusProp === "verified" && expiresAt && reference !== null && expiresAt.getTime() < reference ? "expired" : statusProp;
  const tiered = of !== undefined && of > 0;
  const reached = Math.max(0, Math.min(level ?? 0, of ?? 0));
  const tierText = tiered ? l.level(formatNumber(reached, locale), formatNumber(of, locale)) : undefined;
  const baseLabel = tiered ? (levelName ?? tierText!) : l.verified[kind];
  const text =
    label ??
    (status === "verified"
      ? baseLabel
      : status === "pending"
        ? tiered ? l.tieredPending : l.pending[kind]
        : status === "expired"
          ? tiered ? l.tieredExpired(levelName) : l.expired[kind]
          : tiered ? l.tieredUnverified : l.unverified[kind]);
  const srTier = tiered && status === "verified" && levelName && !label ? l.srLevel(formatNumber(reached, locale), formatNumber(of, locale)) : "";
  const glyph = status === "pending" ? <ClockIcon /> : (icon ?? (tiered ? <ShieldCheckIcon /> : kindIcon[kind]));
  const classes = cn(
    "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border whitespace-nowrap font-semibold",
    size === "sm" && "h-6 px-2 text-caption [&_svg:not([class*='size-'])]:size-3.5",
    size === "md" && "h-7 px-2.5 text-caption [&_svg:not([class*='size-'])]:size-4",
    size === "lg" && "h-9 gap-2 px-3.5 text-label [&_svg:not([class*='size-'])]:size-4",
    "[&_svg]:shrink-0 [&_[data-icon]]:shrink-0",
    status === "verified" && "border-border bg-card text-foreground [&_[data-slot=verification-badge-glyph]_svg]:text-success",
    status === "pending" && "border-dashed border-foreground/40 text-muted-foreground",
    (status === "unverified" || status === "expired") && "border-dashed border-foreground/25 text-muted-foreground",
  );
  const inner = (
    <>
      <span data-slot="verification-badge-glyph" aria-hidden="true" className="grid place-items-center">{glyph}</span>
      {tiered ? <VerificationLevelPips level={status === "verified" || status === "expired" ? reached : 0} of={of!} faded={status === "expired"} /> : null}
      {text}
      {srTier ? <span className="sr-only">{srTier}</span> : null}
    </>
  );

  const hasDetails = details || verifiedAt || expiresAt || methodologyHref || basis || (missing && missing.length > 0);
  if (!hasDetails) {
    return (
      <span data-slot="verification-badge" data-kind={kind} data-status={status} data-level={tiered ? reached : undefined} className={cn(classes, className)} {...props}>
        {inner}
      </span>
    );
  }

  const date = (d: Date) => formatDate(d, locale, { dateStyle: "long", timeZone });
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-slot="verification-badge"
          data-kind={kind}
          data-status={status}
          data-level={tiered ? reached : undefined}
          aria-label={l.details(`${text}${srTier}`)}
          className={cn(classes, "cursor-pointer pressable focus-ring hover:border-foreground", className)}
          {...(props as React.ComponentProps<"button">)}
        >
          {inner}
        </button>
      </PopoverTrigger>
      <PopoverContent data-slot="verification-badge-details" className="w-72 text-body-sm">
        <p className="font-semibold">{text}</p>
        {tiered && levelName && status === "verified" ? <p className="text-caption text-muted-foreground">{tierText}</p> : null}
        {details ? <div className="mt-1 text-pretty text-muted-foreground">{details}</div> : null}
        {basis ? <div className="mt-1 text-pretty text-muted-foreground">{basis}</div> : null}
        {missing && missing.length > 0 ? (
          <div data-slot="verification-badge-missing" className="mt-3">
            <p className="text-caption font-semibold">{l.notCheckedYet}</p>
            <ul className="mt-1 grid gap-1 text-muted-foreground">
              {missing.map((item, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <MinusIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {verifiedAt || expiresAt ? (
          <p className="mt-3 text-caption text-muted-foreground">
            {verifiedAt ? l.checked(date(verifiedAt)) : null}
            {verifiedAt && expiresAt ? " · " : null}
            {expiresAt ? (status === "expired" ? l.expiredOn(date(expiresAt)) : l.validUntil(date(expiresAt))) : null}
          </p>
        ) : null}
        {methodologyHref ? (
          <a
            data-slot="verification-badge-methodology"
            href={methodologyHref}
            className="mt-3 inline-flex items-center gap-1 rounded-xs text-caption font-semibold underline decoration-primary decoration-2 underline-offset-4 focus-ring"
          >
            {methodologyLabel}
            <ExternalLinkIcon aria-hidden="true" className="size-3" />
          </a>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

export type VerificationCriterionStatus = "met" | "not-met" | "pending" | "unchecked";

export interface VerificationCriterion {
  id?: string;
  /** Tier this criterion belongs to, 1-based. */
  level: number;
  criterion: React.ReactNode;
  status: VerificationCriterionStatus;
  checkedAt?: Date;
  /** Source or remark: "Checked against the commercial register". */
  note?: React.ReactNode;
}

export interface VerificationCriteriaProps extends React.ComponentProps<"div"> {
  criteria: readonly VerificationCriterion[];
  /** Accessible name of the table. */
  caption: React.ReactNode;
  showCaption?: boolean;
  /** Level names by tier, 1-based order: ["Listed", "Company checked", "Hosting checked"]. */
  levels?: readonly string[];
  /** Every string, for translation. Defaults in defaultVerificationCriteriaLabels. */
  labels?: Partial<Omit<VerificationCriteriaLabels, "status">> & { status?: Partial<VerificationCriteriaLabels["status"]> };
}

export interface VerificationCriteriaLabels {
  /** Column headings. */
  level: string;
  criterion: string;
  statusHeading: string;
  checked: string;
  /** A tier without a name in `levels`; `n` arrives formatted in the locale. */
  levelN: (n: string) => string;
  /** Status words; `unchecked` is also read for an empty date. */
  status: Record<VerificationCriterionStatus, string>;
}

export const defaultVerificationCriteriaLabels: VerificationCriteriaLabels = {
  level: "Level",
  criterion: "Criterion",
  statusHeading: "Status",
  checked: "Checked",
  levelN: (n) => `Level ${n}`,
  status: { met: "Met", "not-met": "Not met", pending: "Checking", unchecked: "Not checked" },
};

const criterionStatus: Record<VerificationCriterionStatus, { icon: React.ReactNode; className: string }> = {
  met: { icon: <CircleCheckIcon />, className: "text-foreground [&_svg]:text-success" },
  "not-met": { icon: <MinusIcon />, className: "text-muted-foreground" },
  pending: { icon: <ClockIcon />, className: "text-muted-foreground" },
  unchecked: { icon: <MinusIcon />, className: "text-muted-foreground" },
};

/**
 * What each tier requires and where each criterion stands: level ×
 * criterion × status and date. A table on wide containers, one card per
 * criterion on narrow ones.
 */
export function VerificationCriteria({ criteria, caption, showCaption = false, levels, labels: labelsProp, className, ...props }: VerificationCriteriaProps) {
  const { locale } = useLocale();
  const l = { ...defaultVerificationCriteriaLabels, ...labelsProp, status: { ...defaultVerificationCriteriaLabels.status, ...labelsProp?.status } };
  const timeZone = useHydrationSafeTimeZone();
  const of = Math.max(levels?.length ?? 0, ...criteria.map((c) => c.level));
  return (
    <div data-slot="verification-criteria" className={cn("@container/vc min-w-0", className)} {...props}>
      <table className="w-full border-collapse text-body-sm">
        <caption className={cn(showCaption ? "caption-top pb-3 text-start font-display text-heading-4 text-balance" : "sr-only")}>{caption}</caption>
        <thead className="@max-[34rem]/vc:sr-only">
          <tr className="border-b border-border text-start text-caption text-muted-foreground">
            <th scope="col" className="py-2 pe-4 text-start font-medium">{l.level}</th>
            <th scope="col" className="py-2 pe-4 text-start font-medium">{l.criterion}</th>
            <th scope="col" className="py-2 pe-4 text-start font-medium">{l.statusHeading}</th>
            <th scope="col" className="py-2 text-start font-medium">{l.checked}</th>
          </tr>
        </thead>
        <tbody>
          {criteria.map((c, i) => {
            const s = criterionStatus[c.status];
            const name = levels?.[c.level - 1];
            return (
              <tr
                key={c.id ?? i}
                data-slot="verification-criteria-row"
                data-status={c.status}
                className={cn(
                  "border-b border-border last:border-b-0 align-top",
                  "@max-[34rem]/vc:grid @max-[34rem]/vc:grid-cols-[1fr_auto] @max-[34rem]/vc:gap-x-3 @max-[34rem]/vc:gap-y-1 @max-[34rem]/vc:py-3",
                )}
              >
                <td className={cn("py-3 pe-4", "@max-[34rem]/vc:col-start-1 @max-[34rem]/vc:row-start-1 @max-[34rem]/vc:p-0")}>
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-caption font-semibold">
                    <VerificationLevelPips level={c.level} of={of} faded />
                    {name ?? l.levelN(formatNumber(c.level, locale))}
                  </span>
                </td>
                <th scope="row" className={cn("py-3 pe-4 text-start font-normal", "@max-[34rem]/vc:col-span-2 @max-[34rem]/vc:row-start-2 @max-[34rem]/vc:p-0")}>
                  <span className="text-foreground">{c.criterion}</span>
                  {c.note ? <span className="block text-caption text-muted-foreground">{c.note}</span> : null}
                </th>
                <td className={cn("py-3 pe-4", "@max-[34rem]/vc:col-start-2 @max-[34rem]/vc:row-start-1 @max-[34rem]/vc:p-0")}>
                  <span
                    data-slot="verification-criteria-status"
                    className={cn("inline-flex items-center gap-1.5 whitespace-nowrap font-medium [&_svg]:size-4 [&_svg]:shrink-0", s.className)}
                  >
                    <span aria-hidden="true" className="inline-flex">{s.icon}</span>
                    {l.status[c.status]}
                  </span>
                </td>
                <td className={cn("py-3 whitespace-nowrap text-muted-foreground tabular-nums", "@max-[34rem]/vc:col-span-2 @max-[34rem]/vc:row-start-3 @max-[34rem]/vc:p-0 @max-[34rem]/vc:text-caption")}>
                  {/* An Invalid Date has no day to show: treated as not checked instead of throwing. */}
                  {c.checkedAt && isValidDate(c.checkedAt) ? (
                    <time dateTime={c.checkedAt.toISOString()}>{formatDate(c.checkedAt, locale, { dateStyle: "medium", timeZone })}</time>
                  ) : (
                    <><span aria-hidden="true">—</span><span className="sr-only">{l.status.unchecked}</span></>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
