"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { BellIcon, MailIcon, MessageCircleIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { CheckboxMatrix, type CheckboxMatrixValue, type MatrixColumn } from "./checkbox-matrix.tsx";

export interface NotificationTopic {
  id: string;
  label: string;
  description?: React.ReactNode;
  /** Can't be turned off on these channels (security, receipts). True = every channel it has. */
  required?: boolean | readonly string[];
  /** Why it's required: "We always email you about sign-ins from new devices". */
  requiredReason?: string;
  /** The channels this topic can use. Default: all. */
  channels?: readonly string[];
  /** Marketing topics are switched off by "Unsubscribe from marketing". */
  marketing?: boolean;
  icon?: React.ReactNode;
}

export interface NotificationGroup {
  id: string;
  label: string;
  description?: React.ReactNode;
  topics: readonly NotificationTopic[];
}

export const defaultNotificationChannels: readonly MatrixColumn[] = [
  { id: "email", label: "Email", icon: <MailIcon /> },
  { id: "push", label: "Push", icon: <BellIcon /> },
  { id: "sms", label: "SMS", icon: <MessageCircleIcon /> },
];

export interface NotificationPreferencesProps extends Omit<React.ComponentProps<"div">, "defaultValue"> {
  groups: readonly NotificationGroup[];
  channels?: readonly MatrixColumn[];
  value?: CheckboxMatrixValue;
  defaultValue?: CheckboxMatrixValue;
  onValueChange?: (value: CheckboxMatrixValue) => void;
  /** Show "Unsubscribe from marketing". Default true when any topic is marketing. */
  unsubscribeAll?: boolean;
}

/**
 * Which messages arrive on which channel: topics in groups × email, push and
 * SMS, with required topics locked and explained, a toggle per group, and a
 * one-click opt-out of marketing.
 */
export function NotificationPreferences({
  groups,
  channels = defaultNotificationChannels,
  value: valueProp,
  defaultValue = {},
  onValueChange,
  unsubscribeAll,
  className,
  ...props
}: NotificationPreferencesProps) {
  const [internal, setInternal] = React.useState<CheckboxMatrixValue>(defaultValue);
  const value = valueProp ?? internal;
  const topics = React.useMemo(() => new Map(groups.flatMap((g) => g.topics.map((t) => [t.id, t] as const))), [groups]);
  const marketing = [...topics.values()].filter((t) => t.marketing);
  const showUnsubscribe = unsubscribeAll ?? marketing.length > 0;
  const marketingOn = marketing.some((t) => (value[t.id]?.length ?? 0) > 0);

  const commit = (next: CheckboxMatrixValue) => {
    if (valueProp === undefined) setInternal(next);
    onValueChange?.(next);
  };

  const isRequired = (t: NotificationTopic, channel: string) => t.required === true || (Array.isArray(t.required) && t.required.includes(channel));

  // Required cells are always on, whatever the stored value says.
  const effective = React.useMemo(() => {
    const out: Record<string, string[]> = {};
    for (const t of topics.values()) {
      const on = new Set(value[t.id] ?? []);
      for (const c of channels) if (isRequired(t, c.id) && (!t.channels || t.channels.includes(c.id))) on.add(c.id);
      out[t.id] = [...on];
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, topics, channels]);

  return (
    <div data-slot="notification-preferences" className={cn("grid gap-5", className)} {...props}>
      <CheckboxMatrix
        caption="Notification preferences"
        cornerLabel="Notify me about"
        columns={channels}
        groups={groups.map((g) => ({ id: g.id, label: g.label, description: g.description, rows: g.topics.map((t) => ({ id: t.id, label: t.label, description: t.description, icon: t.icon })) }))}
        value={effective}
        onValueChange={commit}
        getCell={(row, col) => {
          const t = topics.get(row);
          if (!t) return undefined;
          if (t.channels && !t.channels.includes(col)) return { hidden: true };
          if (isRequired(t, col)) return { locked: true, reason: t.requiredReason ?? "Required for your account" };
          return undefined;
        }}
      />
      {showUnsubscribe ? (
        <div data-slot="notification-preferences-unsubscribe" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border p-4">
          <div className="grid min-w-0 flex-1 basis-60 gap-0.5">
            <p className="text-label">Marketing emails and messages</p>
            <p className="text-body-sm text-pretty text-muted-foreground">
              {marketingOn
                ? "Turn off every promotion, tip and newsletter at once. You'll still get messages about your account and bookings."
                : "You're unsubscribed from marketing. Account and booking messages still arrive."}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={!marketingOn}
            onClick={() => {
              const next: Record<string, readonly string[]> = { ...value };
              for (const t of marketing) next[t.id] = channels.filter((c) => isRequired(t, c.id)).map((c) => c.id);
              commit(next);
              announce("Unsubscribed from all marketing.");
            }}
          >
            {marketingOn ? "Unsubscribe from marketing" : "Unsubscribed"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
