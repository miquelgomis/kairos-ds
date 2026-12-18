"use client";

import * as React from "react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { StatusGlyph } from "../lib/status.tsx";
import { formatTime } from "../lib/format.ts";
import { formatDuration } from "../lib/time.ts";
import {
  Approval,
  ApprovalApprove,
  ApprovalDescription,
  ApprovalDetails,
  ApprovalHeader,
  ApprovalReject,
  ApprovalTitle,
  type ApprovalDetailsProps,
} from "./approval.tsx";
import type { ButtonProps } from "./button.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydrationSafeTimeZone } from "./relative-time.tsx";

export type PermissionGrant = "once" | "session" | "always";
export type PermissionStatus = "pending" | "allowed" | "denied" | "expired";

export interface PermissionDecision {
  allowed: boolean;
  /** How long the grant lasts. Undefined when denied. */
  grant?: PermissionGrant;
}

interface PermissionContextValue {
  status: PermissionStatus;
  /** The grant Allow gives: always one of `grants`, undefined when none is offered. */
  grant: PermissionGrant | undefined;
  /** The grant the record shows once decided. */
  recordedGrant: PermissionGrant | undefined;
  setGrant: (grant: PermissionGrant) => void;
  grants: readonly PermissionGrant[];
  requestedAt?: number;
  decidedAt?: number;
  decidedBy?: string;
  labels: PermissionRequestLabels;
}

const PermissionContext = React.createContext<PermissionContextValue | null>(null);

function usePermission(part: string) {
  const ctx = React.useContext(PermissionContext);
  if (!ctx) throw new Error(`<${part}> must be used inside <PermissionRequest>`);
  return ctx;
}

// An invalid date (NaN, new Date("x")) counts as no date: it never reaches toISOString() or the record.
const toMs = (d?: Date | number) => {
  const ms = d === undefined ? undefined : typeof d === "number" ? d : d.getTime();
  return ms !== undefined && Number.isFinite(ms) ? ms : undefined;
};

export const permissionGrantLabel: Record<PermissionGrant, string> = {
  once: "Just this once",
  session: "For this session",
  always: "Always",
};

export interface PermissionRequestLabels {
  /** Header while pending, and after. */
  needed: string;
  permission: string;
  allowFor: string;
  /** Duration options; PermissionDuration's own labels win. */
  grants: Record<PermissionGrant, string>;
  alwaysHint: string;
  /** The record after the decision. `allowed` is used when no grant is known. */
  outcome: Record<"once" | "session" | "always" | "allowed" | "denied" | "expired", string>;
  by: (who: string) => string;
  /** Receives the formatted wait ("8 s"). */
  after: (duration: string) => string;
  allow: string;
  deny: string;
}

export const defaultPermissionRequestLabels: PermissionRequestLabels = {
  needed: "Permission needed",
  permission: "Permission",
  allowFor: "Allow for",
  grants: permissionGrantLabel,
  alwaysHint: "The agent will not ask again. You can revoke this in settings.",
  outcome: {
    once: "Allowed once",
    session: "Allowed for this session",
    always: "Always allowed",
    allowed: "Allowed",
    denied: "Denied",
    expired: "Expired without an answer",
  },
  by: (who) => ` by ${who}`,
  after: (duration) => `after ${duration}`,
  allow: "Allow",
  deny: "Deny",
};

export interface PermissionRequestProps extends Omit<React.ComponentProps<"section">, "onChange"> {
  status: PermissionStatus;
  onDecision?: (decision: PermissionDecision) => void;
  /** Durations the person may choose from. Spending and deleting should offer only "once". Default all three. With none, Allow is disabled. */
  grants?: readonly PermissionGrant[];
  /** Controlled grant. */
  grant?: PermissionGrant;
  defaultGrant?: PermissionGrant;
  onGrantChange?: (grant: PermissionGrant) => void;
  requestedAt?: Date | number;
  decidedAt?: Date | number;
  decidedBy?: string;
  announceRequest?: boolean;
  /** Every string of the parts inside, for translation. */
  labels?: Partial<Omit<PermissionRequestLabels, "grants" | "outcome">> & {
    grants?: Partial<PermissionRequestLabels["grants"]>;
    outcome?: Partial<PermissionRequestLabels["outcome"]>;
  };
}

/**
 * An agent asks for a capability: read a folder, reach a domain, spend
 * money. The scope is spelled out, the person picks how long the grant
 * lasts, and the answer is kept as a record. Built on Approval.
 */
export function PermissionRequest({
  status,
  onDecision,
  grants = ["once", "session", "always"],
  grant: grantProp,
  defaultGrant,
  onGrantChange,
  requestedAt,
  decidedAt,
  decidedBy,
  labels: labelsProp,
  className,
  children,
  ...props
}: PermissionRequestProps) {
  const labels = React.useMemo<PermissionRequestLabels>(
    () => ({
      ...defaultPermissionRequestLabels,
      ...labelsProp,
      grants: { ...defaultPermissionRequestLabels.grants, ...labelsProp?.grants },
      outcome: { ...defaultPermissionRequestLabels.outcome, ...labelsProp?.outcome },
    }),
    [labelsProp],
  );
  // Allow only ever gives a grant that was offered: a default or controlled grant outside `grants` falls back to the first.
  const offered = (g: PermissionGrant | undefined) => (g !== undefined && grants.includes(g) ? g : undefined);
  const [uncontrolled, setUncontrolled] = React.useState<PermissionGrant | undefined>(() => offered(defaultGrant) ?? grants[0]);
  const grant = offered(grantProp) ?? offered(uncontrolled) ?? grants[0];
  const recordedGrant = grantProp ?? grant;
  const value = React.useMemo<PermissionContextValue>(
    () => ({
      status,
      grant,
      recordedGrant,
      grants,
      setGrant: (g) => {
        setUncontrolled(g);
        onGrantChange?.(g);
      },
      requestedAt: toMs(requestedAt),
      decidedAt: toMs(decidedAt),
      decidedBy,
      labels,
    }),
    [status, grant, recordedGrant, grants, onGrantChange, requestedAt, decidedAt, decidedBy, labels],
  );
  const approvalStatus = status === "allowed" ? "approved" : status === "denied" ? "rejected" : status;
  return (
    <PermissionContext value={value}>
      <Approval
        data-slot="permission-request"
        data-permission-status={status}
        data-grant={status === "allowed" ? recordedGrant : undefined}
        status={approvalStatus}
        requestedAt={requestedAt}
        decidedAt={decidedAt}
        decidedBy={decidedBy}
        onDecision={(d) => {
          // No grant offered: nothing to allow (Allow is disabled too).
          if (d === "approved" && grant === undefined) return;
          onDecision?.(d === "approved" ? { allowed: true, grant } : { allowed: false });
        }}
        className={className}
        {...props}
      >
        {children}
      </Approval>
    </PermissionContext>
  );
}

export function PermissionRequestHeader({ children, ...props }: React.ComponentProps<typeof ApprovalHeader>) {
  const { status, labels } = usePermission("PermissionRequestHeader");
  return (
    <ApprovalHeader data-slot="permission-request-header" {...props}>
      {children ?? (status === "pending" ? labels.needed : labels.permission)}
    </ApprovalHeader>
  );
}

export function PermissionRequestTitle(props: React.ComponentProps<typeof ApprovalTitle>) {
  return <ApprovalTitle data-slot="permission-request-title" {...props} />;
}

export function PermissionRequestDescription(props: React.ComponentProps<typeof ApprovalDescription>) {
  return <ApprovalDescription data-slot="permission-request-description" {...props} />;
}

export function PermissionRequestDetails(props: ApprovalDetailsProps) {
  return <ApprovalDetails data-slot="permission-request-details" {...props} />;
}

/** Exactly what is being granted, as label/value rows. Stays visible after the decision. */
export function PermissionScope({ className, ...props }: React.ComponentProps<"dl">) {
  return (
    <dl
      data-slot="permission-scope"
      className={cn("grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 rounded-xl border border-border bg-card px-4 py-3 text-body-sm", className)}
      {...props}
    />
  );
}

export interface PermissionScopeItemProps extends Omit<React.ComponentProps<"div">, "children"> {
  label: React.ReactNode;
  children: React.ReactNode;
}

export function PermissionScopeItem({ label, children, className, ...props }: PermissionScopeItemProps) {
  return (
    <div data-slot="permission-scope-item" className={cn("contents", className)} {...props}>
      <dt className="text-caption leading-5 font-semibold text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

export interface PermissionDurationProps extends React.ComponentProps<"div"> {
  /** Override option labels, e.g. { session: "Until I close this tab" }. */
  labels?: Partial<Record<PermissionGrant, string>>;
}

/** How long the grant lasts. Hidden once decided, and when only one duration is offered. */
export function PermissionDuration({ labels, className, ...props }: PermissionDurationProps) {
  const { status, grant, setGrant, grants, labels: text } = usePermission("PermissionDuration");
  const id = React.useId();
  if (status !== "pending" || grants.length < 2) return null;
  return (
    <div data-slot="permission-duration" className={cn("@container grid gap-1.5", className)} {...props}>
      <span id={id} className="text-label text-foreground">{text.allowFor}</span>
      <RadioGroupPrimitive.Root
        aria-labelledby={id}
        value={grant}
        onValueChange={(v) => setGrant(v as PermissionGrant)}
        orientation="horizontal"
        className="grid w-full gap-0.5 rounded-2xl bg-foreground/10 p-1 @sm:w-fit @sm:grid-flow-col @sm:gap-0 @sm:rounded-full"
      >
        {grants.map((g) => (
          <RadioGroupPrimitive.Item
            key={g}
            value={g}
            data-slot="permission-duration-option"
            className={cn(
              "h-8 rounded-xl px-3.5 text-left text-body-sm whitespace-nowrap text-muted-foreground pressable @sm:rounded-full @sm:text-center",
              "hover:text-foreground focus-ring",
              // the segmented thumb: a raised pill, so the pink stays on Allow
              "data-[state=checked]:bg-card data-[state=checked]:font-semibold data-[state=checked]:text-foreground data-[state=checked]:shadow-sm",
            )}
          >
            {labels?.[g] ?? text.grants[g]}
          </RadioGroupPrimitive.Item>
        ))}
      </RadioGroupPrimitive.Root>
      {grant === "always" ? (
        <p className="text-caption text-muted-foreground">{text.alwaysHint}</p>
      ) : null}
    </div>
  );
}

const outcome = (status: PermissionStatus, grant: PermissionGrant | undefined, labels: PermissionRequestLabels) =>
  status === "allowed" ? labels.outcome[grant ?? "allowed"] : status === "denied" ? labels.outcome.denied : labels.outcome.expired;

export interface PermissionRequestActionsProps extends React.ComponentProps<"div"> {
  allowLabel?: React.ReactNode;
  denyLabel?: React.ReactNode;
  allowProps?: ButtonProps;
  denyProps?: ButtonProps;
}

/** Allow and Deny while pending; the record ("Allowed for this session by you · 12:04 · after 8 s") afterwards. */
export function PermissionRequestActions({
  allowLabel,
  denyLabel,
  allowProps,
  denyProps,
  className,
  ...props
}: PermissionRequestActionsProps) {
  const { status, grant, recordedGrant, decidedAt, decidedBy, requestedAt, labels } = usePermission("PermissionRequestActions");
  const { locale } = useLocale();
  const timeZone = useHydrationSafeTimeZone();
  if (status !== "pending") {
    const waited = decidedAt !== undefined && requestedAt !== undefined ? decidedAt - requestedAt : undefined;
    return (
      <p data-slot="permission-request-record" className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-muted-foreground animate-morph", className)}>
        <StatusGlyph status={status === "allowed" ? "success" : status === "denied" ? "cancelled" : "error"} label="" />
        <span className="text-foreground">
          {outcome(status, recordedGrant, labels)}
          {decidedBy && status !== "expired" ? labels.by(decidedBy) : ""}
        </span>
        {decidedAt !== undefined ? (
          <time dateTime={new Date(decidedAt).toISOString()} suppressHydrationWarning className="font-mono tabular-nums before:mr-2 before:font-sans before:content-['·']">
            {formatTime(decidedAt, locale, { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone })}
          </time>
        ) : null}
        {waited !== undefined ? <span className="before:mr-2 before:content-['·']">{labels.after(formatDuration(waited))}</span> : null}
      </p>
    );
  }
  return (
    <div data-slot="permission-request-actions" className={cn("flex flex-wrap items-center gap-2 pt-1 stagger [&>*]:animate-enter-content", className)} {...props}>
      <ApprovalApprove {...allowProps} disabled={grant === undefined || allowProps?.disabled}>
        {allowLabel ?? labels.allow}
      </ApprovalApprove>
      <ApprovalReject {...denyProps}>{denyLabel ?? labels.deny}</ApprovalReject>
    </div>
  );
}
