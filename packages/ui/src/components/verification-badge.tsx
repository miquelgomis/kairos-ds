"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatDate } from "../lib/format.ts";
import { BuildingIcon, ClockIcon, IdCardIcon, MailIcon, PhoneIcon, ShieldCheckIcon } from "../lib/icons.tsx";
import { useLocale } from "./locale-provider.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.tsx";

export type VerificationKind = "identity" | "email" | "phone" | "business" | "custom";
export type VerificationStatus = "verified" | "pending" | "unverified";

const defaults: Record<VerificationKind, { label: string; icon: React.ReactNode }> = {
  identity: { label: "Identity verified", icon: <IdCardIcon /> },
  email: { label: "Email confirmed", icon: <MailIcon /> },
  phone: { label: "Phone confirmed", icon: <PhoneIcon /> },
  business: { label: "Business", icon: <BuildingIcon /> },
  custom: { label: "Verified", icon: <ShieldCheckIcon /> },
};

const pendingLabel: Record<VerificationKind, string> = {
  identity: "Identity check pending",
  email: "Email not confirmed yet",
  phone: "Phone not confirmed yet",
  business: "Business check pending",
  custom: "Check pending",
};

export interface VerificationBadgeProps extends Omit<React.ComponentProps<"span">, "children"> {
  kind?: VerificationKind;
  status?: VerificationStatus;
  /** Override the text. */
  label?: string;
  icon?: React.ReactNode;
  /** What exactly was checked: "Government ID and a selfie, matched by Veriff". Opens in a popover. */
  details?: React.ReactNode;
  verifiedAt?: Date;
  size?: "sm" | "md";
}

/**
 * A small, honest trust mark: always a word, never colour alone, and a
 * popover that says what was checked and when.
 */
export function VerificationBadge({ kind = "identity", status = "verified", label, icon, details, verifiedAt, size = "md", className, ...props }: VerificationBadgeProps) {
  const { locale } = useLocale();
  const text = label ?? (status === "verified" ? defaults[kind].label : status === "pending" ? pendingLabel[kind] : `${defaults[kind].label.split(" ")[0]} not verified`);
  const glyph = status === "pending" ? <ClockIcon /> : (icon ?? defaults[kind].icon);
  const classes = cn(
    "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border whitespace-nowrap font-semibold",
    size === "sm" ? "h-6 px-2 text-caption [&_svg:not([class*='size-'])]:size-3.5" : "h-7 px-2.5 text-caption [&_svg:not([class*='size-'])]:size-4",
    "[&_svg]:shrink-0 [&_[data-icon]]:shrink-0",
    status === "verified" && "border-border bg-card text-foreground [&_svg]:text-success",
    status === "pending" && "border-dashed border-foreground/40 text-muted-foreground",
    status === "unverified" && "border-dashed border-foreground/25 text-muted-foreground",
  );
  const inner = (
    <>
      <span aria-hidden="true" className="grid place-items-center">{glyph}</span>
      {text}
    </>
  );

  if (!details && !verifiedAt) {
    return (
      <span data-slot="verification-badge" data-kind={kind} data-status={status} className={cn(classes, className)} {...props}>
        {inner}
      </span>
    );
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-slot="verification-badge"
          data-kind={kind}
          data-status={status}
          aria-label={`${text}: details`}
          className={cn(classes, "cursor-pointer pressable focus-ring hover:border-foreground", className)}
          {...(props as React.ComponentProps<"button">)}
        >
          {inner}
        </button>
      </PopoverTrigger>
      <PopoverContent data-slot="verification-badge-details" className="w-72 text-body-sm">
        <p className="font-semibold">{text}</p>
        {details ? <div className="mt-1 text-pretty text-muted-foreground">{details}</div> : null}
        {verifiedAt ? <p className="mt-2 text-caption text-muted-foreground">Checked {formatDate(verifiedAt, locale, { dateStyle: "long" })}</p> : null}
      </PopoverContent>
    </Popover>
  );
}
