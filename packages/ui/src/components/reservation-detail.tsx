"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatCurrency, formatDate, formatTime } from "../lib/format.ts";
import { CheckIcon, CopyIcon, ExternalLinkIcon, EyeOffIcon } from "../lib/icons.tsx";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.tsx";
import { initialsOf } from "../lib/initials.ts";
import { Badge } from "./badge.tsx";
import { Button } from "./button.tsx";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "./dialog.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydrationSafeTimeZone } from "./relative-time.tsx";
import { defaultReservationLabels, type ReservationStatus } from "./reservation-card.tsx";

/** The detail page of one booking. Compose the parts in the order your product needs. */
export function ReservationDetail({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="reservation-detail" className={cn("flex flex-col gap-8", className)} {...props} />;
}

/* -------------------------------------------------------------------------------------------------
 * Header with code
 * -----------------------------------------------------------------------------------------------*/

export interface ReservationDetailHeaderProps extends Omit<React.ComponentProps<"header">, "title"> {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  status?: ReservationStatus;
  statusLabel?: string;
  /** Confirmation code with a copy button. */
  code?: string;
  labels?: { code?: string; copy?: string; copied?: string };
  /** Element for the title. Default "h1" (the reservation is the page); "h2" under another h1. */
  headingAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
}

const statusVariant = { upcoming: "success", in_progress: "outline", completed: "neutral", cancelled: "danger", pending: "warning", request: "moment" } as const;

export function ReservationDetailHeader({ title, subtitle, status, statusLabel, code, labels, headingAs: Heading = "h1", className, children, ...props }: ReservationDetailHeaderProps) {
  const l = { code: "Confirmation code", copy: "Copy confirmation code", copied: "Copied", ...labels };
  const [copied, setCopied] = React.useState(false);
  return (
    <header data-slot="reservation-detail-header" className={cn("flex flex-col gap-3", className)} {...props}>
      <div className="flex flex-wrap items-center gap-2">
        {status ? <Badge variant={statusVariant[status]}>{statusLabel ?? defaultReservationLabels.status[status]}</Badge> : null}
      </div>
      <Heading className="font-display text-heading-1 text-balance">{title}</Heading>
      {subtitle ? <p className="text-body text-muted-foreground">{subtitle}</p> : null}
      {code ? (
        <div className="flex flex-wrap items-center gap-2 text-body-sm">
          <span className="text-muted-foreground">{l.code}</span>
          <code className="rounded-xs bg-raised px-1.5 py-0.5 font-mono text-code">{code}</code>
          <button
            type="button"
            aria-label={l.copy}
            onClick={async () => {
              try {
                await navigator.clipboard?.writeText(code);
              } catch {
                /* clipboard blocked: the code stays visible to copy by hand */
              }
              setCopied(true);
              announce(l.copied);
              setTimeout(() => setCopied(false), 1600);
            }}
            className="pressable focus-ring grid size-8 place-content-center rounded-full bg-highlight text-highlight-foreground"
          >
            {copied ? <CheckIcon className="size-4 animate-snap-in" /> : <CopyIcon className="size-4" />}
          </button>
        </div>
      ) : null}
      {children}
    </header>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Itinerary
 * -----------------------------------------------------------------------------------------------*/

export interface ReservationDetailItineraryProps extends React.ComponentProps<"div"> {
  checkIn: Date;
  checkOut: Date;
  labels?: { checkIn?: string; checkOut?: string; after?: (t: string) => string; before?: (t: string) => string };
  locale?: string;
}

/** Check-in and checkout side by side, with the day and the time window. */
export function ReservationDetailItinerary({ checkIn, checkOut, labels, locale, className, ...props }: ReservationDetailItineraryProps) {
  const l = { checkIn: "Check-in", checkOut: "Checkout", after: (t: string) => `After ${t}`, before: (t: string) => `Before ${t}`, ...labels };
  const loc = useLocale(locale).locale;
  // Check-in and checkout times are instants: the provider's zone, or UTC until hydration.
  const timeZone = useHydrationSafeTimeZone();
  const block = (label: string, d: Date, time: string) => (
    <div className="flex flex-col gap-0.5 p-4">
      <p className="text-caption font-semibold text-muted-foreground">{label}</p>
      <p className="font-display text-heading-4">
        <time dateTime={d.toISOString()}>{formatDate(d, loc, { weekday: "short", day: "numeric", month: "short", timeZone })}</time>
      </p>
      <p className="text-body-sm tabular-nums">{time}</p>
    </div>
  );
  return (
    <div data-slot="reservation-detail-itinerary" className={cn("grid grid-cols-2 divide-x divide-border rounded-2xl border border-border bg-card rtl:divide-x-reverse", className)} {...props}>
      {block(l.checkIn, checkIn, l.after(formatTime(checkIn, loc, { hour: "numeric", minute: "2-digit", timeZone })))}
      {block(l.checkOut, checkOut, l.before(formatTime(checkOut, loc, { hour: "numeric", minute: "2-digit", timeZone })))}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Sections
 * -----------------------------------------------------------------------------------------------*/

export interface ReservationDetailSectionProps extends Omit<React.ComponentProps<"section">, "title"> {
  title: React.ReactNode;
  /** Any icon element beside the title. */
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

/** A titled block: house rules, cancellation policy, what's included. */
export function ReservationDetailSection({ title, icon, action, className, children, ...props }: ReservationDetailSectionProps) {
  const id = React.useId();
  return (
    <section data-slot="reservation-detail-section" aria-labelledby={id} className={cn("flex flex-col gap-3", className)} {...props}>
      <div className="flex items-center justify-between gap-3">
        <h2 id={id} className="flex items-center gap-2 font-display text-heading-3 [&_svg]:size-5 [&_[data-icon]]:size-5">
          {icon ? <span aria-hidden="true">{icon}</span> : null}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export interface ReservationDetailHostProps extends React.ComponentProps<"div"> {
  person: { name: string; avatar?: string };
  /** "Superhost · 6 years hosting", "Responds within an hour". */
  meta?: React.ReactNode;
  /** Message, call. */
  actions?: React.ReactNode;
}

export function ReservationDetailHost({ person, meta, actions, className, ...props }: ReservationDetailHostProps) {
  return (
    <div data-slot="reservation-detail-host" className={cn("flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-card p-4", className)} {...props}>
      <Avatar size="lg">
        {person.avatar ? <AvatarImage src={person.avatar} alt="" /> : null}
        <AvatarFallback>{initialsOf(person.name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="text-label">{person.name}</p>
        {meta ? <p className="text-caption text-muted-foreground">{meta}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export interface ReservationDetailAddressProps extends React.ComponentProps<"div"> {
  address: React.ReactNode;
  /** false hides the exact address until it unlocks. Default true. */
  revealed?: boolean;
  /** "Shown 48 hours before check-in." */
  hiddenHint?: React.ReactNode;
  /** Open in maps link. */
  mapsHref?: string;
  /** A map: LocationMap or any element. */
  map?: React.ReactNode;
  labels?: { openInMaps?: string; hidden?: string };
}

/** The address, or a note on when it unlocks, with a map and an "Open in maps" link. */
export function ReservationDetailAddress({ address, revealed = true, hiddenHint, mapsHref, map, labels, className, ...props }: ReservationDetailAddressProps) {
  const l = { openInMaps: "Open in maps", hidden: "Exact address hidden", ...labels };
  return (
    <div data-slot="reservation-detail-address" data-state={revealed ? "revealed" : "hidden"} className={cn("flex flex-col gap-3", className)} {...props}>
      {map}
      {revealed ? (
        <address className="text-body not-italic">{address}</address>
      ) : (
        <p className="flex items-start gap-2 text-body-sm">
          <EyeOffIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <span>
            <span className="font-semibold">{l.hidden}.</span> <span className="text-muted-foreground">{hiddenHint}</span>
          </span>
        </p>
      )}
      {revealed && mapsHref ? (
        <Button asChild variant="outline" size="sm" className="self-start">
          <a href={mapsHref} target="_blank" rel="noreferrer">
            {l.openInMaps}
            <ExternalLinkIcon />
          </a>
        </Button>
      ) : null}
    </div>
  );
}

export interface CheckInStep {
  id: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Any icon element; default the step number. */
  icon?: React.ReactNode;
  /** A door code or lockbox photo; shown in a well. */
  detail?: React.ReactNode;
}

/** Numbered check-in steps: arrive, find the key box, open the door. */
export function ReservationDetailInstructions({ steps, className, ...props }: React.ComponentProps<"ol"> & { steps: readonly CheckInStep[] }) {
  return (
    <ol data-slot="reservation-detail-instructions" className={cn("flex flex-col gap-4", className)} {...props}>
      {steps.map((s, i) => (
        <li key={s.id} className="grid grid-cols-[2rem_1fr] gap-3">
          <span
            aria-hidden={s.icon ? true : undefined}
            className="grid size-8 place-content-center rounded-full bg-raised text-label tabular-nums [&_svg]:size-4 [&_[data-icon]]:size-4"
          >
            {s.icon ?? i + 1}
          </span>
          <div className="min-w-0 pt-1">
            <p className="text-label">{s.title}</p>
            {s.description ? <div className="text-body-sm text-pretty text-muted-foreground">{s.description}</div> : null}
            {s.detail ? <div className="mt-2 rounded-lg border border-border bg-background p-3 text-body-sm">{s.detail}</div> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

export interface ReceiptLine {
  id: string;
  label: React.ReactNode;
  amount: number;
  kind?: "fee" | "tax" | "discount" | "refund";
}

export interface ReservationDetailReceiptProps extends React.ComponentProps<"div"> {
  lines: readonly ReceiptLine[];
  currency?: string;
  /** "Paid with Visa •••• 4242 on 2 May". */
  paidWith?: React.ReactNode;
  receiptHref?: string;
  labels?: { total?: string; receipt?: string };
  locale?: string;
}

/** What was paid, line by line, with a link to the full receipt. */
export function ReservationDetailReceipt({ lines, currency: currencyProp, paidWith, receiptHref, labels, locale, className, ...props }: ReservationDetailReceiptProps) {
  const l = { total: "Total paid", receipt: "Get receipt", ...labels };
  const ctx = useLocale(locale);
  const currency = currencyProp ?? ctx.currency;
  const total = lines.reduce((s, x) => s + (x.kind === "discount" || x.kind === "refund" ? -x.amount : x.amount), 0);
  const money = (n: number) => formatCurrency(n, currency, ctx.locale);
  return (
    <div data-slot="reservation-detail-receipt" className={cn("flex flex-col gap-3", className)} {...props}>
      <dl className="flex flex-col gap-2 text-body-sm">
        {lines.map((x) => (
          <div key={x.id} data-kind={x.kind ?? "fee"} className="flex justify-between gap-4">
            <dt>{x.label}</dt>
            <dd className="tabular-nums">{x.kind === "discount" || x.kind === "refund" ? `−${money(x.amount)}` : money(x.amount)}</dd>
          </div>
        ))}
        <div className="mt-1 flex justify-between gap-4 border-t border-border pt-3">
          <dt className="text-label">{l.total}</dt>
          <dd className="font-display text-heading-4 tabular-nums">{money(total)}</dd>
        </div>
      </dl>
      {paidWith ? <p className="text-caption text-muted-foreground">{paidWith}</p> : null}
      {receiptHref ? (
        <Button asChild variant="link" size="sm" className="self-start px-0">
          <a href={receiptHref}>{l.receipt}</a>
        </Button>
      ) : null}
    </div>
  );
}

/** Change or cancel, message the host: a row of buttons. */
export function ReservationDetailActions({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="reservation-detail-actions" className={cn("flex flex-wrap gap-2", className)} {...props} />;
}

export interface ReservationCancelDialogProps {
  /** The button that opens the dialog. */
  trigger: React.ReactNode;
  total: number;
  refund: number;
  currency?: string;
  /** "Free cancellation ends 12 May at 15:00." */
  policyNote?: React.ReactNode;
  onConfirm: () => void | Promise<void>;
  labels?: Partial<ReservationCancelDialogLabels>;
  locale?: string;
}

export interface ReservationCancelDialogLabels {
  title: string;
  description: string;
  refund: string;
  paid: string;
  keep: string;
  /** The confirm button: the refund formatted as money, and whether there is any. */
  confirm: (amount: string, refunds: boolean) => string;
}

export const defaultReservationCancelDialogLabels: ReservationCancelDialogLabels = {
  title: "Cancel this reservation?",
  description: "The host is told right away and the dates open to other guests.",
  refund: "You get back",
  paid: "You paid",
  keep: "Keep reservation",
  confirm: (a, refunds) => (refunds ? `Cancel and refund ${a}` : "Cancel without refund"),
};

/** Cancel with the refund shown before the decision, not after. */
export function ReservationCancelDialog({ trigger, total, refund, currency: currencyProp, policyNote, onConfirm, labels, locale }: ReservationCancelDialogProps) {
  const ctx = useLocale(locale);
  const currency = currencyProp ?? ctx.currency;
  const money = (n: number) => formatCurrency(n, currency, ctx.locale);
  const l = { ...defaultReservationCancelDialogLabels, ...labels };
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent data-slot="reservation-cancel-dialog" className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-heading-3">{l.title}</DialogTitle>
          <DialogDescription>{l.description}</DialogDescription>
        </DialogHeader>
        <dl className="flex flex-col gap-2 rounded-xl bg-raised p-4 text-body-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">{l.paid}</dt>
            <dd className="tabular-nums">{money(total)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-label">{l.refund}</dt>
            <dd className="font-display text-heading-4 tabular-nums">{money(refund)}</dd>
          </div>
          {policyNote ? <p className="text-caption text-muted-foreground">{policyNote}</p> : null}
        </dl>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{l.keep}</Button>
          </DialogClose>
          <Button
            variant="destructive"
            pending={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
                setOpen(false);
              } finally {
                setBusy(false);
              }
            }}
          >
            {l.confirm(money(refund), refund > 0)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
