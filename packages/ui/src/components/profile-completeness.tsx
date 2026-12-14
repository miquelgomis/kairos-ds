"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { formatPercent } from "../lib/format.ts";
import { CheckIcon, CloseIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { useLocale } from "./locale-provider.tsx";

export interface CompletenessItem {
  id: string;
  label: string;
  done: boolean;
  /** "Add photo", "Verify". Pass href or onClick. */
  actionLabel?: string;
  href?: string;
  onClick?: () => void;
  /** Weight in the total. Default 1. */
  weight?: number;
  icon?: React.ReactNode;
}

export interface ProfileCompletenessProps extends React.ComponentProps<"section"> {
  items: readonly CompletenessItem[];
  /** Default "Complete your profile". */
  title?: string;
  /** Why it matters: "Hosts accept complete profiles faster". */
  description?: React.ReactNode;
  /** Hide the card. Offered once everything is done, or always when `dismissible`. */
  onDismiss?: () => void;
  dismissible?: boolean;
}

/**
 * "Your profile is 60% complete": a meter and the missing steps, each with
 * the one action that finishes it.
 */
export function ProfileCompleteness({ items, title = "Complete your profile", description, onDismiss, dismissible = false, className, ...props }: ProfileCompletenessProps) {
  const { locale } = useLocale();
  const id = React.useId();
  const total = items.reduce((n, i) => n + (i.weight ?? 1), 0) || 1;
  const done = items.reduce((n, i) => n + (i.done ? (i.weight ?? 1) : 0), 0);
  const ratio = done / total;
  const complete = ratio >= 1;
  const missing = items.filter((i) => !i.done);

  return (
    <section data-slot="profile-completeness" data-state={complete ? "complete" : "incomplete"} aria-labelledby={id} className={cn("relative grid gap-4 rounded-2xl border border-border bg-card p-5", className)} {...props}>
      {onDismiss && (complete || dismissible) ? (
        <Button type="button" variant="ghost" size="icon" className="absolute end-3 top-3 size-8" aria-label="Dismiss" onClick={onDismiss}>
          <CloseIcon />
        </Button>
      ) : null}
      <div className="grid gap-1 pe-8">
        <h2 id={id} className="font-display text-heading-4">{complete ? "Your profile is complete" : title}</h2>
        {description && !complete ? <p className="text-body-sm text-pretty text-muted-foreground">{description}</p> : null}
      </div>
      <div className="grid gap-1.5">
        <div className="flex items-baseline justify-between gap-3 text-body-sm">
          <span>{complete ? "All set" : `${missing.length} ${missing.length === 1 ? "step" : "steps"} left`}</span>
          <span className="font-display text-heading-4 tabular-nums">{formatPercent(ratio, locale, { maximumFractionDigits: 0 })}</span>
        </div>
        <div
          role="meter"
          aria-labelledby={id}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(ratio * 100)}
          aria-valuetext={`${formatPercent(ratio, locale, { maximumFractionDigits: 0 })} complete`}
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
            <span className={cn("min-w-0 flex-1", item.done && "text-muted-foreground line-through decoration-foreground/30")}>
              {item.label}
              <span className="sr-only">{item.done ? " (done)" : " (to do)"}</span>
            </span>
            {!item.done && (item.href || item.onClick) ? (
              item.href ? (
                <Button asChild variant="secondary" size="sm">
                  <a href={item.href}>
                    {item.icon}
                    {item.actionLabel ?? "Add"}
                  </a>
                </Button>
              ) : (
                <Button type="button" variant="secondary" size="sm" onClick={item.onClick}>
                  {item.icon}
                  {item.actionLabel ?? "Add"}
                </Button>
              )
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
