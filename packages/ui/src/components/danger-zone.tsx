"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatDate } from "../lib/format.ts";
import { ClockIcon } from "../lib/icons.tsx";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "./alert-dialog.tsx";
import { Button } from "./button.tsx";
import { Field, FieldLabel } from "./field.tsx";
import { Input } from "./input.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydrationSafeTimeZone } from "./relative-time.tsx";

export interface DangerZoneProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** Default labels.title, "Danger zone". */
  title?: React.ReactNode;
  /** Every string, for translation. `title` wins. Defaults in defaultDangerZoneLabels. */
  labels?: Partial<DangerZoneLabels>;
}

export interface DangerZoneLabels {
  title: string;
}

export const defaultDangerZoneLabels: DangerZoneLabels = { title: "Danger zone" };

/** The destructive block at the end of settings: a framed list of irreversible actions. */
export function DangerZone({ title: titleProp, labels: labelsProp, className, children, ...props }: DangerZoneProps) {
  const title = titleProp ?? labelsProp?.title ?? defaultDangerZoneLabels.title;
  const id = React.useId();
  return (
    <section data-slot="danger-zone" aria-labelledby={id} className={cn("grid gap-3", className)} {...props}>
      <h2 id={id} className="font-display text-heading-4">{title}</h2>
      <div className="divide-y divide-border rounded-2xl border border-destructive/50 bg-card">{children}</div>
    </section>
  );
}

export interface DangerZoneItemProps extends Omit<React.ComponentProps<"div">, "title"> {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** The button, usually a DangerConfirm. */
  action?: React.ReactNode;
}

export function DangerZoneItem({ title, description, action, className, children, ...props }: DangerZoneItemProps) {
  return (
    <div data-slot="danger-zone-item" className={cn("flex flex-wrap items-center gap-x-6 gap-y-3 p-4 sm:p-5", className)} {...props}>
      <div className="grid min-w-0 flex-1 basis-64 gap-0.5">
        <p className="text-label">{title}</p>
        {description ? <p className="text-body-sm text-pretty text-muted-foreground">{description}</p> : null}
        {children}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export interface DangerConfirmProps {
  /** Trigger button text: "Delete account". */
  label: string;
  /** Dialog title: "Delete your account?". */
  title: string;
  description?: React.ReactNode;
  /** What will happen, one line each. */
  consequences?: readonly string[];
  /** Type this to enable the button: the account email, the workspace slug, "DELETE". */
  confirmText?: string;
  /** Button inside the dialog. Default = label. */
  confirmLabel?: string;
  /** Shown above the consequences, e.g. a "Download your data first" link. */
  before?: React.ReactNode;
  onConfirm?: () => void | Promise<void>;
  /** "destructive" (delete) or "outline" (deactivate, transfer). Default "destructive". */
  variant?: "destructive" | "outline";
  /** Your own trigger element. */
  trigger?: React.ReactNode;
  disabled?: boolean;
  /** Every string, for translation. Defaults in defaultDangerConfirmLabels. */
  labels?: Partial<DangerConfirmLabels>;
}

export interface DangerConfirmLabels {
  /** Announced after onConfirm; `action` is the confirm label. */
  done: (action: string) => string;
  /** `text` is the styled word to type. */
  typeToConfirm: (text: React.ReactNode) => React.ReactNode;
  cancel: string;
  /** Shown when onConfirm throws without a message. */
  error: string;
}

export const defaultDangerConfirmLabels: DangerConfirmLabels = {
  done: (action) => `${action}: done.`,
  typeToConfirm: (text) => <>Type {text} to confirm</>,
  cancel: "Cancel",
  error: "Something went wrong. Try again.",
};

/**
 * A destructive action behind a dialog that lists the consequences and,
 * for the worst ones, asks the person to type a word before the button
 * works.
 */
export function DangerConfirm({
  label,
  title,
  description,
  consequences,
  confirmText,
  confirmLabel = label,
  before,
  onConfirm,
  variant = "destructive",
  trigger,
  disabled,
  labels: labelsProp,
}: DangerConfirmProps) {
  const l = { ...defaultDangerConfirmLabels, ...labelsProp };
  const [open, setOpen] = React.useState(false);
  const [typed, setTyped] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const matches = !confirmText || typed.trim() === confirmText;

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        setOpen(next);
        setError(null);
        if (!next) setTyped("");
      }}
    >
      <AlertDialogTrigger asChild>
        {trigger ?? (
          <Button type="button" variant="outline" disabled={disabled} className={cn(variant === "destructive" && "border-destructive/60 text-destructive hover:border-destructive hover:bg-destructive hover:text-destructive-foreground")}>
            {label}
          </Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent data-slot="danger-confirm">
        <form
          className="grid gap-5"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!matches || pending) return;
            setPending(true);
            setError(null);
            try {
              await onConfirm?.();
              announce(l.done(confirmLabel));
              setOpen(false);
              setTyped("");
            } catch (cause) {
              // The dialog stays open and says why: never "done" after a failure.
              setError(cause instanceof Error && cause.message ? cause.message : l.error);
            } finally {
              setPending(false);
            }
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            {description ? <AlertDialogDescription>{description}</AlertDialogDescription> : null}
          </AlertDialogHeader>
          {before}
          {consequences?.length ? (
            <ul data-slot="danger-confirm-consequences" className="grid gap-1.5 text-body-sm">
              {consequences.map((c) => (
                <li key={c} className="flex gap-2.5">
                  <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-destructive" />
                  <span className="text-pretty">{c}</span>
                </li>
              ))}
            </ul>
          ) : null}
          {confirmText ? (
            <Field>
              <FieldLabel className="block font-normal text-body-sm">
                {l.typeToConfirm(<strong className="font-mono font-semibold break-all select-all">{confirmText}</strong>)}
              </FieldLabel>
              <Input autoComplete="off" autoCapitalize="none" spellCheck={false} value={typed} onChange={(e) => setTyped(e.target.value)} />
            </Field>
          ) : null}
          {error ? (
            <p role="alert" data-slot="danger-confirm-error" className="text-body-sm text-destructive">
              {error}
            </p>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>{l.cancel}</AlertDialogCancel>
            <Button type="submit" variant={variant === "destructive" ? "destructive" : "primary"} disabled={!matches} pending={pending}>
              {confirmLabel}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export interface PendingDeletionProps extends React.ComponentProps<"div"> {
  /** When the deletion happens. */
  date: Date;
  onCancel?: () => void | Promise<void>;
  /** What is being deleted. Default labels.subject, "Your account". */
  subject?: string;
  /** Every string, for translation. Defaults in defaultPendingDeletionLabels. */
  labels?: Partial<PendingDeletionLabels>;
}

export interface PendingDeletionLabels {
  subject: string;
  /** `date` arrives formatted in the locale. */
  willBeDeleted: (subject: string, date: string) => string;
  changeMind: string;
  cancel: string;
  cancelled: string;
  /** Shown when onCancel throws without a message. */
  error: string;
}

export const defaultPendingDeletionLabels: PendingDeletionLabels = {
  subject: "Your account",
  willBeDeleted: (subject, date) => `${subject} will be deleted on ${date}.`,
  changeMind: "Until then you can change your mind and keep everything.",
  cancel: "Cancel deletion",
  cancelled: "Deletion cancelled.",
  error: "Something went wrong. Try again.",
};

/** The grace period: "Your account will be deleted on 14 Jan 2027 · Cancel deletion". */
export function PendingDeletion({ date, onCancel, subject: subjectProp, labels: labelsProp, className, ...props }: PendingDeletionProps) {
  const { locale } = useLocale();
  const l = { ...defaultPendingDeletionLabels, ...labelsProp };
  const subject = subjectProp ?? l.subject;
  const timeZone = useHydrationSafeTimeZone();
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  return (
    <div data-slot="pending-deletion" role="status" className={cn("flex flex-wrap items-center gap-3 rounded-2xl border border-destructive/50 bg-card p-4", className)} {...props}>
      <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-destructive text-destructive-foreground"><ClockIcon /></span>
      <p className="min-w-0 flex-1 basis-56 text-body-sm text-pretty">
        <strong className="font-semibold">{l.willBeDeleted(subject, formatDate(date, locale, { dateStyle: "long", timeZone }))}</strong>{" "}
        <span className="text-muted-foreground">{l.changeMind}</span>
      </p>
      {onCancel ? (
        <Button
          type="button"
          variant="outline"
          pending={pending}
          onClick={async () => {
            setPending(true);
            setError(null);
            try {
              await onCancel();
              announce(l.cancelled);
            } catch (cause) {
              setError(cause instanceof Error && cause.message ? cause.message : l.error);
            } finally {
              setPending(false);
            }
          }}
        >
          {l.cancel}
        </Button>
      ) : null}
      {error ? (
        <p role="alert" data-slot="pending-deletion-error" className="basis-full text-body-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
