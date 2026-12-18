"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Button } from "./button.tsx";

export interface SettingsSectionProps extends Omit<React.ComponentProps<"section">, "title"> {
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** "split": header on the left, content on the right once the section is 42rem wide (Stripe, Vercel). "stacked": header above. Default "split". */
  layout?: "split" | "stacked";
}

/**
 * The settings layout primitive: a titled section whose header sits beside
 * its content on wide screens and above it on phones.
 */
export function SettingsSection({ title, description, layout = "split", className, children, ...props }: SettingsSectionProps) {
  const id = React.useId();
  return (
    <section data-slot="settings-section" data-layout={layout} aria-labelledby={title ? id : undefined} className={cn("@container/section", className)} {...props}>
      <div className={cn("grid gap-4", layout === "split" && "@2xl/section:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] @2xl/section:gap-10")}>
        {title || description ? (
          <div data-slot="settings-section-header" className="grid content-start gap-1">
            {title ? <h2 id={id} className="font-display text-heading-4 text-balance">{title}</h2> : null}
            {description ? <p className="text-body-sm text-pretty text-muted-foreground">{description}</p> : null}
          </div>
        ) : null}
        <div data-slot="settings-section-body" className="grid min-w-0 content-start gap-4">{children}</div>
      </div>
    </section>
  );
}

export interface SettingsCardProps extends Omit<React.ComponentProps<"form">, "onSubmit"> {
  /** Something changed since the last save. Shows "Unsaved changes" and enables Save. */
  dirty?: boolean;
  /** Save is running. */
  saving?: boolean;
  /** Submitting the card's form. Without it the card is a plain panel with no footer. */
  onSave?: () => void | Promise<void>;
  /** Put the values back. */
  onDiscard?: () => void;
  /** Wins over labels.save. */
  saveLabel?: string;
  /** Helper text in the footer when nothing changed: "Used on your public profile". */
  hint?: React.ReactNode;
  /** Every string, for translation. Defaults in defaultSettingsCardLabels. */
  labels?: Partial<SettingsCardLabels>;
}

export interface SettingsCardLabels {
  unsaved: string;
  discard: string;
  saving: string;
  save: string;
  /** Shown when onSave rejects without an Error message of its own. */
  error: string;
}

export const defaultSettingsCardLabels: SettingsCardLabels = {
  unsaved: "Unsaved changes",
  discard: "Discard",
  saving: "Saving…",
  save: "Save",
  error: "Couldn't save. Try again.",
};

/** Calls save now and routes a throw or a rejection to onError instead of leaving it unhandled. */
function runSave(save: () => void | Promise<void>, onError: (cause: unknown) => void) {
  try {
    Promise.resolve(save()).catch(onError);
  } catch (cause) {
    onError(cause);
  }
}

/** The rejection's own message, else the fallback label. */
function saveErrorMessage(cause: unknown, fallback: string): string {
  return cause instanceof Error && cause.message ? cause.message : fallback;
}

/**
 * The panel inside a section. With onSave it is a form with its own Save:
 * the footer says "Unsaved changes" when dirty, and Enter submits.
 */
export function SettingsCard({ dirty = false, saving = false, onSave, onDiscard, saveLabel: saveLabelProp, hint, labels: labelsProp, className, children, ...props }: SettingsCardProps) {
  const l = { ...defaultSettingsCardLabels, ...labelsProp };
  const saveLabel = saveLabelProp ?? l.save;
  const [error, setError] = React.useState<string | null>(null);
  const body = <div data-slot="settings-card-content" className="grid gap-5 p-4 sm:p-5">{children}</div>;
  const surface = "overflow-hidden rounded-2xl border border-border bg-card";
  if (!onSave) {
    return (
      <div data-slot="settings-card" className={cn(surface, className)}>
        {body}
      </div>
    );
  }
  return (
    <form
      data-slot="settings-card"
      data-dirty={dirty || undefined}
      aria-busy={saving || undefined}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!dirty || saving) return;
        setError(null);
        // A rejected save stays dirty and says why in an alert, never an unhandled rejection.
        runSave(onSave, (cause) => setError(saveErrorMessage(cause, l.error)));
      }}
      className={cn(surface, className)}
      {...props}
    >
      {body}
      <div
        data-slot="settings-card-footer"
        className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-raised/50 px-4 py-3 sm:px-5"
      >
        <p className="min-w-0 text-body-sm text-muted-foreground" aria-live="polite">
          {dirty ? (
            <span className="inline-flex items-center gap-2 text-foreground">
              <span aria-hidden="true" className="size-2 animate-snap-in rounded-full bg-primary" />
              {l.unsaved}
            </span>
          ) : (
            hint
          )}
        </p>
        {error ? (
          <p role="alert" data-slot="settings-card-error" className="min-w-0 basis-full text-body-sm text-destructive">
            {error}
          </p>
        ) : null}
        <div className="flex gap-2">
          {dirty && onDiscard ? (
            <Button type="button" variant="ghost" size="sm" onClick={onDiscard} disabled={saving}>
              {l.discard}
            </Button>
          ) : null}
          <Button type="submit" size="sm" disabled={!dirty} pending={saving}>
            {saving ? l.saving : saveLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}

export interface UnsavedChangesBarProps extends React.ComponentProps<"div"> {
  /** Show the bar. */
  open: boolean;
  saving?: boolean;
  /** Save everything. A rejection is shown in an alert and the bar stays open. */
  onSave?: () => void | Promise<void>;
  onDiscard?: () => void;
  /** Wins over labels.message. */
  message?: React.ReactNode;
  /** Every string, for translation. Defaults in defaultUnsavedChangesBarLabels. */
  labels?: Partial<UnsavedChangesBarLabels>;
}

export interface UnsavedChangesBarLabels {
  message: string;
  /** Name of the region. */
  region: string;
  discard: string;
  save: string;
  /** Shown when onSave rejects without an Error message of its own. */
  error: string;
}

export const defaultUnsavedChangesBarLabels: UnsavedChangesBarLabels = {
  message: "You have unsaved changes",
  region: "Unsaved changes",
  discard: "Discard",
  save: "Save changes",
  error: "Couldn't save. Try again.",
};

/** A page-level bar pinned to the bottom while any section has unsaved changes. */
export function UnsavedChangesBar({ open, saving, onSave, onDiscard, message: messageProp, labels: labelsProp, className, ...props }: UnsavedChangesBarProps) {
  const l = { ...defaultUnsavedChangesBarLabels, ...labelsProp };
  const message = messageProp ?? l.message;
  const [error, setError] = React.useState<string | null>(null);
  if (!open) return null;
  const save = () => {
    if (!onSave) return;
    setError(null);
    runSave(onSave, (cause) => setError(saveErrorMessage(cause, l.error)));
  };
  return (
    <div
      data-slot="unsaved-changes-bar"
      role="region"
      aria-label={l.region}
      className={cn(
        "sticky bottom-4 z-header mx-auto flex w-full max-w-xl animate-snap-in flex-wrap items-center justify-between gap-3 rounded-full border border-border bg-popover py-2 ps-5 pe-2 text-popover-foreground shadow-lg",
        className,
      )}
      {...props}
    >
      <p className="text-body-sm">{message}</p>
      {error ? (
        <p role="alert" data-slot="unsaved-changes-bar-error" className="min-w-0 basis-full text-body-sm text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex gap-2">
        {onDiscard ? (
          <Button type="button" variant="ghost" size="sm" onClick={onDiscard} disabled={saving}>
            {l.discard}
          </Button>
        ) : null}
        {onSave ? (
          <Button type="button" size="sm" onClick={save} pending={saving}>
            {l.save}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
