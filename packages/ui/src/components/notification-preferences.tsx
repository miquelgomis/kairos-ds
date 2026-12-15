"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { BellIcon, MailIcon, MessageCircleIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { CheckboxMatrix, type CheckboxMatrixLabels, type CheckboxMatrixValue, type MatrixColumn } from "./checkbox-matrix.tsx";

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

/** English names of the default channels; translate them with labels.channels. */
export const defaultNotificationChannelLabels = { email: "Email", push: "Push", sms: "SMS" } as const;

export const defaultNotificationChannels: readonly MatrixColumn[] = [
  { id: "email", label: defaultNotificationChannelLabels.email, icon: <MailIcon /> },
  { id: "push", label: defaultNotificationChannelLabels.push, icon: <BellIcon /> },
  { id: "sms", label: defaultNotificationChannelLabels.sms, icon: <MessageCircleIcon /> },
];

export interface NotificationPreferencesLabels {
  /** Name of the table. */
  caption: string;
  /** Header over the topics. */
  corner: string;
  /** Names of the default channels, by id. */
  channels: Partial<Record<string, string>>;
  /** Why a locked cell is on, when the topic gives no requiredReason. */
  required: string;
  marketingTitle: string;
  marketingOn: string;
  marketingOff: string;
  unsubscribe: string;
  unsubscribed: string;
  /** Announced after unsubscribing. */
  unsubscribedAll: string;
  /** Passed to the CheckboxMatrix (select-all names, locked, inherited). */
  matrix: Partial<CheckboxMatrixLabels>;
}

export const defaultNotificationPreferencesLabels: NotificationPreferencesLabels = {
  caption: "Notification preferences",
  corner: "Notify me about",
  channels: {},
  required: "Required for your account",
  marketingTitle: "Marketing emails and messages",
  marketingOn: "Turn off every promotion, tip and newsletter at once. You'll still get messages about your account and bookings.",
  marketingOff: "You're unsubscribed from marketing. Account and booking messages still arrive.",
  unsubscribe: "Unsubscribe from marketing",
  unsubscribed: "Unsubscribed",
  unsubscribedAll: "Unsubscribed from all marketing.",
  matrix: {},
};

export interface NotificationPreferencesProps extends Omit<React.ComponentProps<"div">, "defaultValue"> {
  groups: readonly NotificationGroup[];
  channels?: readonly MatrixColumn[];
  value?: CheckboxMatrixValue;
  defaultValue?: CheckboxMatrixValue;
  onValueChange?: (value: CheckboxMatrixValue) => void;
  /** Show "Unsubscribe from marketing". Default true when any topic is marketing. */
  unsubscribeAll?: boolean;
  /** Every string, for translation; labels.channels renames the channels by id. */
  labels?: Partial<NotificationPreferencesLabels>;
}

const isRequired = (t: NotificationTopic, channel: string) => t.required === true || (Array.isArray(t.required) && t.required.includes(channel));

/**
 * Which messages arrive on which channel: topics in groups × email, push and
 * SMS, with required topics locked and explained, a toggle per group, and a
 * one-click opt-out of marketing.
 */
export function NotificationPreferences({
  groups,
  channels: channelsProp = defaultNotificationChannels,
  value: valueProp,
  defaultValue = {},
  onValueChange,
  unsubscribeAll,
  labels: labelsProp,
  className,
  ...props
}: NotificationPreferencesProps) {
  const labels = { ...defaultNotificationPreferencesLabels, ...labelsProp };
  const channelNames = labels.channels;
  // A handful of channels: renamed on every render, no memo (labels objects are usually inline).
  const channels = channelsProp.map((c) => (channelNames[c.id] ? { ...c, label: channelNames[c.id]! } : c));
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


  // Required cells are always on, whatever the stored value says.
  const effective = React.useMemo(() => {
    const out: Record<string, string[]> = {};
    for (const t of topics.values()) {
      const on = new Set(value[t.id] ?? []);
      for (const c of channels) if (isRequired(t, c.id) && (!t.channels || t.channels.includes(c.id))) on.add(c.id);
      out[t.id] = [...on];
    }
    return out;
  }, [value, topics, channels]);

  return (
    <div data-slot="notification-preferences" className={cn("grid gap-5", className)} {...props}>
      <CheckboxMatrix
        caption={labels.caption}
        cornerLabel={labels.corner}
        labels={labels.matrix}
        columns={channels}
        groups={groups.map((g) => ({ id: g.id, label: g.label, description: g.description, rows: g.topics.map((t) => ({ id: t.id, label: t.label, description: t.description, icon: t.icon })) }))}
        value={effective}
        onValueChange={commit}
        getCell={(row, col) => {
          const t = topics.get(row);
          if (!t) return undefined;
          if (t.channels && !t.channels.includes(col)) return { hidden: true };
          if (isRequired(t, col)) return { locked: true, reason: t.requiredReason ?? labels.required };
          return undefined;
        }}
      />
      {showUnsubscribe ? (
        <div data-slot="notification-preferences-unsubscribe" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border p-4">
          <div className="grid min-w-0 flex-1 basis-60 gap-0.5">
            <p className="text-label">{labels.marketingTitle}</p>
            <p className="text-body-sm text-pretty text-muted-foreground">
              {marketingOn ? labels.marketingOn : labels.marketingOff}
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
              announce(labels.unsubscribedAll);
            }}
          >
            {marketingOn ? labels.unsubscribe : labels.unsubscribed}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
