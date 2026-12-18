"use client";

import * as React from "react";
import { Collapsible as CollapsiblePrimitive } from "radix-ui";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { Slot } from "../lib/slot.tsx";
import { iconHostSm } from "./icon.tsx";
import { ChevronDownIcon } from "../lib/icons.tsx";
import { StatusGlyph } from "../lib/status.tsx";
import { formatTime } from "../lib/format.ts";
import { formatDuration } from "../lib/time.ts";
import { Button, type ButtonProps } from "./button.tsx";
import { Elapsed } from "./elapsed.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydrationSafeTimeZone } from "./relative-time.tsx";

export type ApprovalStatus = "pending" | "approved" | "rejected" | "expired";

/** Every string of Approval and its parts. Children and part props still win. */
export interface ApprovalLabels {
  /** Announced when the request appears; `title` is undefined without an ApprovalTitle. */
  announce: (title: string | undefined) => string;
  decisionNeeded: string;
  decision: string;
  /** Before the waiting timer. */
  waiting: string;
  showDetails: string;
  hideDetails: string;
  outcome: Record<Exclude<ApprovalStatus, "pending">, string>;
  /** After the outcome: " by you". */
  by: (who: string) => string;
  /** "after 8 s". Default formats with formatDuration. */
  after: (ms: number) => string;
  approve: string;
  reject: string;
}

export const defaultApprovalLabels: ApprovalLabels = {
  announce: (title) => (title ? `Decision needed: ${title}` : "Decision needed"),
  decisionNeeded: "Decision needed",
  decision: "Decision",
  waiting: "waiting",
  showDetails: "Show details",
  hideDetails: "Hide details",
  outcome: { approved: "Approved", rejected: "Declined", expired: "Expired without an answer" },
  by: (who) => ` by ${who}`,
  after: (ms) => `after ${formatDuration(ms)}`,
  approve: "Approve",
  reject: "Not now",
};

interface ApprovalContextValue {
  status: ApprovalStatus;
  requestedAt?: number;
  decidedAt?: number;
  decidedBy?: string;
  titleId: string;
  descriptionId: string;
  /** ApprovalDescription registers itself, so aria-describedby never points at a missing node. */
  setHasDescription: (has: boolean) => void;
  decide: (decision: "approved" | "rejected") => void;
  labels: ApprovalLabels;
}

const ApprovalContext = React.createContext<ApprovalContextValue | null>(null);

function useApproval(part: string) {
  const ctx = React.useContext(ApprovalContext);
  if (!ctx) throw new Error(`<${part}> must be used inside <Approval>`);
  return ctx;
}

// An invalid date (NaN, new Date("x")) counts as no date: it never reaches toISOString() or the record.
const toMs = (d?: Date | number) => {
  const ms = d === undefined ? undefined : typeof d === "number" ? d : d.getTime();
  return ms !== undefined && Number.isFinite(ms) ? ms : undefined;
};

export interface ApprovalProps extends Omit<React.ComponentProps<"section">, "onChange"> {
  /** Controlled state. While "pending" the block is the pink moment; afterwards it collapses to a record. */
  status: ApprovalStatus;
  /** Called by ApprovalApprove and ApprovalReject. */
  onDecision?: (decision: "approved" | "rejected") => void;
  /** When the agent asked. Drives the waiting timer. */
  requestedAt?: Date | number;
  /** When the person answered. Shown in the record. */
  decidedAt?: Date | number;
  /** Who answered, e.g. "you" or a name. */
  decidedBy?: string;
  /** Announce the request to screen readers when it appears. Default true. */
  announceRequest?: boolean;
  /** Every string of the parts, for translation. Defaults in defaultApprovalLabels. */
  labels?: Partial<Omit<ApprovalLabels, "outcome">> & { outcome?: Partial<ApprovalLabels["outcome"]> };
}

/**
 * The human moment: an agent stops and a person decides. It appears inline,
 * where the context is, and never steals focus.
 */
export function Approval({
  status,
  onDecision,
  requestedAt,
  decidedAt,
  decidedBy,
  announceRequest = true,
  labels: labelsProp,
  className,
  children,
  ...props
}: ApprovalProps) {
  const labels = React.useMemo(
    () => ({ ...defaultApprovalLabels, ...labelsProp, outcome: { ...defaultApprovalLabels.outcome, ...labelsProp?.outcome } }),
    [labelsProp],
  );
  const wording = React.useRef(labels);
  // Read by effects and callbacks; updated after render, never during it.
  React.useLayoutEffect(() => {
    wording.current = labels;
  });
  const id = React.useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;
  const ref = React.useRef<HTMLElement>(null);
  const [hasDescription, setHasDescription] = React.useState(false);

  React.useEffect(() => {
    if (status !== "pending" || !announceRequest) return;
    const title = ref.current?.querySelector(`[id="${titleId}"]`)?.textContent;
    announce(wording.current.announce(title ?? undefined));
  }, [status, announceRequest, titleId]);

  const value = React.useMemo<ApprovalContextValue>(
    () => ({
      status,
      requestedAt: toMs(requestedAt),
      decidedAt: toMs(decidedAt),
      decidedBy,
      titleId,
      descriptionId,
      setHasDescription,
      decide: (decision) => onDecision?.(decision),
      labels,
    }),
    [status, requestedAt, decidedAt, decidedBy, titleId, descriptionId, onDecision, labels],
  );

  return (
    <ApprovalContext value={value}>
      <section
        ref={ref}
        data-slot="approval"
        data-status={status}
        aria-labelledby={titleId}
        // Only while the description is mounted and shown: it is hidden once decided.
        aria-describedby={hasDescription && status === "pending" ? descriptionId : undefined}
        className={cn(
          "group/approval relative grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 rounded-2xl border",
          "transition-[background-color,border-color,box-shadow,padding] motion-morph",
          // pending: a pink-framed card that snaps into place; decided: it shrinks to a quiet record
          status === "pending"
            ? "border-2 border-moment-border bg-moment-muted p-5 shadow-sm animate-snap-in"
            : "border-border bg-transparent px-4 py-3",
          className,
        )}
        {...props}
      >
        {children}
      </section>
    </ApprovalContext>
  );
}

/** The tag line: "Decision needed" and how long it has waited. */
export function ApprovalHeader({ className, children, ...props }: React.ComponentProps<"div">) {
  const { status, requestedAt, labels } = useApproval("ApprovalHeader");
  return (
    <div
      data-slot="approval-header"
      className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-overline text-muted-foreground", iconHostSm, className)}
      {...props}
    >
      {status === "pending" ? <StatusGlyph status="waiting" label="" /> : null}
      <span className={cn(status === "pending" && "text-foreground")}>{children ?? (status === "pending" ? labels.decisionNeeded : labels.decision)}</span>
      {status === "pending" && requestedAt !== undefined ? (
        <>
          <span className="ms-auto font-normal whitespace-nowrap">
            {labels.waiting} <Elapsed since={requestedAt} className="text-inherit text-foreground" />
          </span>
        </>
      ) : null}
    </div>
  );
}

/** The question, in the human voice. Phrase it so "Approve" is a complete answer. */
export interface ApprovalTitleProps extends React.ComponentProps<"h3"> {
  /** Render your own heading level with `asChild` (an h2 at the top of a page, an h4 under an h3). Default h3. */
  asChild?: boolean;
}

export function ApprovalTitle({ asChild = false, className, ...props }: ApprovalTitleProps) {
  const { titleId, status } = useApproval("ApprovalTitle");
  const Comp = asChild ? Slot : "h3";
  return (
    <Comp
      data-slot="approval-title"
      id={titleId}
      className={cn(
        "font-display text-heading-3 text-balance transition-[color] motion-morph",
        status !== "pending" && "text-body font-sans font-medium text-muted-foreground animate-morph",
        className,
      )}
      {...props}
    />
  );
}

/** What happens on approve, and what happens on reject. */
export function ApprovalDescription({ className, ...props }: React.ComponentProps<"p">) {
  const { descriptionId, status, setHasDescription } = useApproval("ApprovalDescription");
  React.useLayoutEffect(() => {
    setHasDescription(true);
    return () => setHasDescription(false);
  }, [setHasDescription]);
  return (
    <p
      data-slot="approval-description"
      id={descriptionId}
      hidden={status !== "pending"}
      className={cn("max-w-prose text-body-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export interface ApprovalDetailsProps extends React.ComponentProps<typeof CollapsiblePrimitive.Root> {
  /** Trigger label when closed. */
  label?: string;
  /** Trigger label when open. */
  openLabel?: string;
}

/** Evidence the person can inspect before deciding: a diff, a command, a payload. */
export function ApprovalDetails({
  label: labelProp,
  openLabel: openLabelProp,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  className,
  children,
  ...props
}: ApprovalDetailsProps) {
  const labels = React.useContext(ApprovalContext)?.labels ?? defaultApprovalLabels;
  const label = labelProp ?? labels.showDetails;
  const openLabel = openLabelProp ?? labels.hideDetails;
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  return (
    <CollapsiblePrimitive.Root
      data-slot="approval-details"
      open={open}
      onOpenChange={(next) => {
        setUncontrolled(next);
        onOpenChange?.(next);
      }}
      className={cn("grid gap-2", className)}
      {...props}
    >
      <CollapsiblePrimitive.Trigger
        className={cn(
          "inline-flex w-fit items-center gap-1 rounded-full text-label text-muted-foreground",
          "pressable hover:text-foreground focus-ring",
        )}
      >
        {open ? openLabel : label}
        <ChevronDownIcon className={cn("size-3.5 transition-[rotate] motion-release", open && "rotate-180")} />
      </CollapsiblePrimitive.Trigger>
      <CollapsiblePrimitive.Content className="data-[state=open]:animate-enter-content">{children}</CollapsiblePrimitive.Content>
    </CollapsiblePrimitive.Root>
  );
}


/**
 * The buttons while pending; a one-line record once decided
 * ("Approved by you · 12:04:31 · after 8 s").
 */
export function ApprovalActions({ className, children, ...props }: React.ComponentProps<"div">) {
  const { status, decidedAt, decidedBy, requestedAt, labels } = useApproval("ApprovalActions");
  const { locale } = useLocale();
  const timeZone = useHydrationSafeTimeZone();
  if (status !== "pending") {
    const waited = decidedAt !== undefined && requestedAt !== undefined ? decidedAt - requestedAt : undefined;
    return (
      <p data-slot="approval-record" className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-muted-foreground animate-morph", className)}>
        <StatusGlyph status={status === "approved" ? "success" : status === "rejected" ? "cancelled" : "error"} label="" />
        <span className="text-foreground">
          {labels.outcome[status]}
          {decidedBy && status !== "expired" ? labels.by(decidedBy) : ""}
        </span>
        {decidedAt !== undefined ? (
          <time dateTime={new Date(decidedAt).toISOString()} suppressHydrationWarning className="font-mono tabular-nums before:mr-2 before:font-sans before:content-['·']">
            {formatTime(decidedAt, locale, { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone })}
          </time>
        ) : null}
        {waited !== undefined ? <span className="before:mr-2 before:content-['·']">{labels.after(waited)}</span> : null}
      </p>
    );
  }
  return (
    <div data-slot="approval-actions" className={cn("flex flex-wrap items-center gap-2 pt-1 stagger [&>*]:animate-enter-content", className)} {...props}>
      {children}
    </div>
  );
}

export function ApprovalApprove({ onClick, children, ...props }: ButtonProps) {
  const { decide, labels } = useApproval("ApprovalApprove");
  return (
    <Button
      data-slot="approval-approve"
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) decide("approved");
      }}
      {...props}
    >
      {children ?? labels.approve}
    </Button>
  );
}

export function ApprovalReject({ onClick, variant = "ghost", children, ...props }: ButtonProps) {
  const { decide, labels } = useApproval("ApprovalReject");
  return (
    <Button
      data-slot="approval-reject"
      variant={variant}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) decide("rejected");
      }}
      {...props}
    >
      {children ?? labels.reject}
    </Button>
  );
}
