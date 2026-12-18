"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatNumber, formatPercent } from "../lib/format.ts";
import { CheckIcon, CloseIcon } from "../lib/icons.tsx";
import { sanitizeUrl } from "../lib/url.ts";
import { Button } from "./button.tsx";
import { useLocale } from "./locale-provider.tsx";

export interface CompletenessItem {
  id: string;
  /** Text, or text with inline markup. */
  label: React.ReactNode;
  done: boolean;
  /** "Add photo", "Verify". Pass href or onClick. */
  actionLabel?: string;
  /** "Edit", "View": the action a done item keeps (same href or onClick), as a quiet button. Without it a done item has none. */
  doneActionLabel?: string;
  href?: string;
  onClick?: () => void;
  /** Weight in the total. Default 1. */
  weight?: number;
  icon?: React.ReactNode;
}

export interface ProfileCompletenessProps extends React.ComponentProps<"section"> {
  items: readonly CompletenessItem[];
  /** Default labels.title, "Complete your profile". */
  title?: string;
  /** Why it matters: "Hosts accept complete profiles faster". */
  description?: React.ReactNode;
  /** Hide the card. Offered once everything is done, or always when `dismissible`. */
  onDismiss?: () => void;
  dismissible?: boolean;
  /** Every string, for translation. `title` wins over labels.title. Defaults in defaultProfileCompletenessLabels. */
  labels?: Partial<ProfileCompletenessLabels>;
}

export interface ProfileCompletenessLabels {
  title: string;
  completeTitle: string;
  dismiss: string;
  allSet: string;
  /** `count` arrives formatted in the locale. */
  stepsLeft: (n: number, count: string) => string;
  /** Spoken meter value; `percent` arrives formatted in the locale. */
  complete: (percent: string) => string;
  /** Read after each item. */
  done: string;
  todo: string;
  /** Action of an item without actionLabel. */
  add: string;
}

export const defaultProfileCompletenessLabels: ProfileCompletenessLabels = {
  title: "Complete your profile",
  completeTitle: "Your profile is complete",
  dismiss: "Dismiss",
  allSet: "All set",
  stepsLeft: (n, count) => `${count} ${n === 1 ? "step" : "steps"} left`,
  complete: (percent) => `${percent} complete`,
  done: "(done)",
  todo: "(to do)",
  add: "Add",
};

/**
 * "Your profile is 60% complete": a meter and the missing steps, each with
 * the one action that finishes it.
 */
export function ProfileCompleteness({ items, title: titleProp, description, onDismiss, dismissible = false, labels: labelsProp, className, ...props }: ProfileCompletenessProps) {
  const { locale } = useLocale();
  const l = { ...defaultProfileCompletenessLabels, ...labelsProp };
  const title = titleProp ?? l.title;
  const id = React.useId();
  const total = items.reduce((n, i) => n + (i.weight ?? 1), 0) || 1;
  const done = items.reduce((n, i) => n + (i.done ? (i.weight ?? 1) : 0), 0);
  const ratio = done / total;
  const complete = ratio >= 1;
  const missing = items.filter((i) => !i.done);

  return (
    <section data-slot="profile-completeness" data-state={complete ? "complete" : "incomplete"} aria-labelledby={id} className={cn("relative grid gap-4 rounded-2xl border border-border bg-card p-5", className)} {...props}>
      {onDismiss && (complete || dismissible) ? (
        <Button type="button" variant="ghost" size="icon" className="absolute end-3 top-3 size-8" aria-label={l.dismiss} onClick={onDismiss}>
          <CloseIcon />
        </Button>
      ) : null}
      <div className="grid gap-1 pe-8">
        <h2 id={id} className="font-display text-heading-4">{complete ? l.completeTitle : title}</h2>
        {description && !complete ? <p className="text-body-sm text-pretty text-muted-foreground">{description}</p> : null}
      </div>
      <div className="grid gap-1.5">
        <div className="flex items-baseline justify-between gap-3 text-body-sm">
          <span>{complete ? l.allSet : l.stepsLeft(missing.length, formatNumber(missing.length, locale))}</span>
          <span className="font-display text-heading-4 tabular-nums">{formatPercent(ratio, locale, { maximumFractionDigits: 0 })}</span>
        </div>
        <div
          role="meter"
          aria-labelledby={id}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(ratio * 100)}
          aria-valuetext={l.complete(formatPercent(ratio, locale, { maximumFractionDigits: 0 }))}
          className="h-2 overflow-hidden rounded-full bg-foreground/15"
        >
          <div className={cn("h-full rounded-full transition-[width] motion-layout", complete ? "bg-success" : "bg-foreground")} style={{ width: `${Math.round(ratio * 100)}%` }} />
        </div>
      </div>
      <ul className="grid gap-1">
        {items.map((item) => (
          <li key={item.id} data-slot="profile-completeness-item" data-state={item.done ? "done" : "todo"} className="flex min-h-10 items-center gap-3 text-body-sm">
            <span
              aria-hidden="true"
              className={cn(
                "grid size-5 shrink-0 place-items-center rounded-full",
                item.done ? "bg-success text-success-foreground" : "border border-dashed border-foreground/40",
              )}
            >
              {item.done ? <CheckIcon className="size-3.5" strokeWidth={2.25} /> : null}
            </span>
            <span className={cn("min-w-0 flex-1", item.done && "text-muted-foreground", item.done && !doneAction(item) && "line-through decoration-foreground/30")}>
              {item.label}
              <span className="sr-only">{` ${item.done ? l.done : l.todo}`}</span>
            </span>
            {item.done ? <ItemAction item={item} label={doneAction(item)} variant="ghost" /> : <ItemAction item={item} label={item.actionLabel ?? l.add} variant="secondary" />}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The done item's action label, when it has one and somewhere to go. */
function doneAction(item: CompletenessItem): string | undefined {
  const label = item.doneActionLabel?.trim();
  return label && (sanitizeUrl(item.href) || item.onClick) ? label : undefined;
}

/** A link or a button; nothing without a safe href or an onClick. A javascript:, data: or vbscript: href never becomes a link. */
function ItemAction({ item, label, variant }: { item: CompletenessItem; label: string | undefined; variant: "secondary" | "ghost" }) {
  const href = sanitizeUrl(item.href);
  if (!label || (!href && !item.onClick)) return null;
  // "Edit" alone is ambiguous in a list read aloud: a text label is added for screen readers.
  // Only on a done item's action: pending actions keep their 0.4.20 names ("Add photo" already says what).
  const named = variant === "ghost" && (typeof item.label === "string" || typeof item.label === "number") ? <span className="sr-only">{`: ${item.label}`}</span> : null;
  const content = (
    <>
      {variant === "secondary" ? item.icon : null}
      {label}
      {named}
    </>
  );
  return href ? (
    <Button asChild variant={variant} size="sm" className="shrink-0">
      <a href={href}>{content}</a>
    </Button>
  ) : (
    <Button type="button" variant={variant} size="sm" className="shrink-0" onClick={item.onClick}>
      {content}
    </Button>
  );
}
