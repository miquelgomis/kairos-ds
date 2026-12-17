"use client";

import * as React from "react";
import {
  CalendarClock,
  Check,
  Copy,
  Eye,
  Globe,
  Lock,
  Mail,
  Send,
  Users,
} from "lucide-react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatDateTime, formatNumber } from "../lib/format.ts";
import { Button } from "./button.tsx";
import { DateTimePicker } from "./date-time-picker.tsx";
import { Field, FieldError, FieldLabel } from "./field.tsx";
import { Input } from "./input.tsx";
import { useLocale } from "./locale-provider.tsx";
import { useHydratedNow, useHydrationSafeTimeZone } from "./relative-time.tsx";
import { RadioGroup, RadioGroupItem } from "./radio-group.tsx";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "./segmented-control.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select.tsx";
import { Switch } from "./switch.tsx";

export type PublishVisibility = "public" | "members" | "paid";

export interface PublishSettings {
  when: "now" | "schedule";
  scheduledAt: Date | null;
  visibility: PublishVisibility;
  /** Send the post as an email. */
  email: boolean;
  /** Which subscribers get it (a segment value). */
  segment: string;
  slug: string;
}

export interface PublishSegment {
  value: string;
  label: string;
  /** Subscribers in the segment. */
  count: number;
}

export interface PublishPanelProps
  extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: PublishSettings;
  defaultValue?: Partial<PublishSettings>;
  onValueChange?: (value: PublishSettings) => void;
  /** Do the publishing. Reject with an Error to show its message. */
  onPublish: (value: PublishSettings) => Promise<void> | void;
  onCancel?: () => void;
  /** "https://paper.blog/" or "paper.blog/": shown before the slug and in the summary. */
  siteUrl: string;
  /** Preview link opened in a new tab. */
  previewUrl?: string;
  /** Email segments. Without them the email option is hidden. */
  segments?: readonly PublishSegment[];
  /** "published" changes the copy to "Update". */
  status?: "draft" | "scheduled" | "published";
  /** Post title, used in the summary. */
  postTitle?: string;
  locale?: string;
  /** Every string, for translation. Visibility words go under their value: `{ visibility: { paid: { label } } }`. */
  labels?: PublishPanelLabelsInput;
}

export interface PublishPanelLabels {
  visibility: Record<PublishVisibility, { label: string; description: string; reach: string }>;
  updateHeading: string;
  readyHeading: string;
  when: string;
  rightNow: string;
  schedule: string;
  dateTime: string;
  pastTime: string;
  whoCanRead: string;
  sendByEmail: string;
  sendByEmailHint: string;
  emailRecipients: string;
  chooseRecipients: string;
  address: string;
  addressMissing: string;
  preview: string;
  cancel: string;
  continue: string;
  reviewUpdate: string;
  reviewSchedule: string;
  reviewPublish: string;
  /** The "when" of the summary: "now". */
  whenNow: string;
  /** The "when" of the summary with the formatted date: "on Monday, 5 May 2026 at 10:00". */
  whenOn: (date: string) => string;
  /** Summary line of an update; `address` is the styled address. */
  summaryUpdate: (title: string | undefined, address: React.ReactNode) => React.ReactNode;
  /** Summary line of a publish; `when` comes from whenNow or whenOn. */
  summaryGoesLive: (title: string | undefined, when: string, address: React.ReactNode) => React.ReactNode;
  /** `reach` is the visibility's reach word. */
  readableBy: (reach: string) => string;
  /** `count` is the styled, formatted number; `n` the raw one. */
  emailedTo: (count: React.ReactNode, n: number, segment: string) => React.ReactNode;
  notEmailed: string;
  back: string;
  scheduling: string;
  publishing: string;
  update: string;
  publishAndSend: string;
  publish: string;
  announceUpdated: string;
  announceScheduled: string;
  announcePublished: string;
  announceFailed: string;
  /** Shown when onPublish rejects without an Error. */
  failed: string;
  updated: string;
  scheduled: string;
  published: string;
  doneGoesLive: (when: string) => string;
  doneLive: string;
  /** `count` arrives formatted in the locale. */
  doneEmail: (count: string, n: number) => string;
  linkCopied: string;
  copied: string;
  /** Announced when the clipboard refuses the link (no permission, insecure page). */
  copyFailed: string;
  copyLink: string;
  close: string;
}

export type PublishPanelLabelsInput = Partial<Omit<PublishPanelLabels, "visibility">> & {
  visibility?: Partial<Record<PublishVisibility, Partial<PublishPanelLabels["visibility"][PublishVisibility]>>>;
};

export const defaultPublishPanelLabels: PublishPanelLabels = {
  visibility: {
    public: { label: "Everyone", description: "Anyone on the web can read it.", reach: "everyone" },
    members: { label: "Members", description: "Free and paid members who are signed in.", reach: "signed-in members" },
    paid: { label: "Paid members", description: "Only subscribers on a paid plan.", reach: "paid members" },
  },
  updateHeading: "Update post",
  readyHeading: "Ready to publish?",
  when: "When",
  rightNow: "Right now",
  schedule: "Schedule",
  dateTime: "Date and time",
  pastTime: "Pick a time in the future.",
  whoCanRead: "Who can read it",
  sendByEmail: "Send by email",
  sendByEmailHint: "Emails cannot be unsent.",
  emailRecipients: "Email recipients",
  chooseRecipients: "Choose recipients",
  address: "Address",
  addressMissing: "Give the post an address.",
  preview: "Preview",
  cancel: "Cancel",
  continue: "Continue",
  reviewUpdate: "Update the live post?",
  reviewSchedule: "Schedule this post?",
  reviewPublish: "Publish this post?",
  whenNow: "now",
  whenOn: (date) => `on ${date}`,
  summaryUpdate: (title, address) => (
    <>
      {title ? <>“{title}” </> : "It "}will change on the live site at {address}.
    </>
  ),
  summaryGoesLive: (title, when, address) => (
    <>
      {title ? <>“{title}” </> : "It "}goes live {when} at {address}.
    </>
  ),
  readableBy: (reach) => `Readable by ${reach}.`,
  emailedTo: (count, n, segment) => (
    <>
      Emailed to {count} {n === 1 ? "subscriber" : "subscribers"} ({segment}). This cannot be undone.
    </>
  ),
  notEmailed: "Not sent by email.",
  back: "Back",
  scheduling: "Scheduling…",
  publishing: "Publishing…",
  update: "Update",
  publishAndSend: "Publish and send",
  publish: "Publish",
  announceUpdated: "Post updated",
  announceScheduled: "Post scheduled",
  announcePublished: "Post published",
  announceFailed: "Publishing failed",
  failed: "Something went wrong. Nothing was published.",
  updated: "Updated",
  scheduled: "Scheduled",
  published: "Published",
  doneGoesLive: (when) => `It goes live ${when}.`,
  doneLive: "It is live.",
  doneEmail: (count) => `The email is on its way to ${count} subscribers.`,
  linkCopied: "Link copied",
  copied: "Copied",
  copyFailed: "Couldn't copy the link. Select it and copy it by hand.",
  copyLink: "Copy link",
  close: "Close",
};

/** Lowercase, ASCII, hyphenated: "Qué es un café?" → "que-es-un-cafe". */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const visibilityIcons: Record<PublishVisibility, React.ReactNode> = {
  public: <Globe aria-hidden strokeWidth={1.75} />,
  members: <Users aria-hidden strokeWidth={1.75} />,
  paid: <Lock aria-hidden strokeWidth={1.75} />,
};

const host = (site: string) =>
  site.replace(/^https?:\/\//, "").replace(/\/?$/, "/");

/** The clock for "is the schedule in the past": read after hydration, then every 30 s while scheduling. */
function useScheduleClock(enabled: boolean): number | null {
  const hydratedNow = useHydratedNow();
  const [tickNow, setTickNow] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => setTickNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [enabled]);
  return hydratedNow === null ? null : Math.max(hydratedNow, tickNow ?? hydratedNow);
}

/**
 * The publish flow of a post: now or on a date, who can read it, whether it
 * goes out by email and to whom, and its address. A review step spells out
 * every consequence before the one irreversible click.
 */
export function PublishPanel({
  value: valueProp,
  defaultValue,
  onValueChange,
  onPublish,
  onCancel,
  siteUrl,
  previewUrl,
  segments,
  status = "draft",
  postTitle,
  locale: localeProp,
  labels: labelsProp,
  className,
  ...props
}: PublishPanelProps) {
  const { locale } = useLocale(localeProp);
  const d = defaultPublishPanelLabels;
  const l: PublishPanelLabels = {
    ...d,
    ...labelsProp,
    visibility: {
      public: { ...d.visibility.public, ...labelsProp?.visibility?.public },
      members: { ...d.visibility.members, ...labelsProp?.visibility?.members },
      paid: { ...d.visibility.paid, ...labelsProp?.visibility?.paid },
    },
  };
  const timeZone = useHydrationSafeTimeZone();
  const [internal, setInternal] = React.useState<PublishSettings>(() => ({
    when: "now",
    scheduledAt: null,
    visibility: "public",
    email: Boolean(segments?.length),
    segment: segments?.[0]?.value ?? "",
    slug: "",
    ...defaultValue,
  }));
  const value = valueProp ?? internal;
  const set = (patch: Partial<PublishSettings>) => {
    const next = { ...value, ...patch };
    if (!valueProp) setInternal(next);
    onValueChange?.(next);
  };
  const [step, setStep] = React.useState<"settings" | "review" | "done">(
    "settings"
  );
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const titleId = React.useId();

  React.useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  const isUpdate = status === "published";
  const segment = segments?.find((s) => s.value === value.segment);
  const emailing = value.email && !isUpdate && Boolean(segment);
  // An Invalid Date counts as no date: it can't be scheduled or shown.
  const scheduleMissing =
    value.when === "schedule" && !(value.scheduledAt && Number.isFinite(value.scheduledAt.valueOf()));
  const now = useScheduleClock(value.when === "schedule");
  const scheduleInPast =
    value.when === "schedule" &&
    value.scheduledAt !== null &&
    now !== null &&
    value.scheduledAt.valueOf() < now;
  const slugMissing = !value.slug;
  const address = `${host(siteUrl)}${value.slug}`;
  const whenText =
    value.when === "now"
      ? l.whenNow
      : value.scheduledAt && Number.isFinite(value.scheduledAt.valueOf())
      ? l.whenOn(formatDateTime(value.scheduledAt, locale, {
          dateStyle: "full",
          timeStyle: "short",
          timeZone,
        }))
      : "";

  const action = isUpdate
    ? l.update
    : value.when === "schedule"
    ? l.schedule
    : emailing
    ? l.publishAndSend
    : l.publish;

  const confirm = async () => {
    // The time may have passed while the summary was open: send them back to pick another.
    if (
      value.when === "schedule" &&
      (scheduleMissing || (value.scheduledAt && value.scheduledAt.valueOf() < Date.now()))
    ) {
      setStep("settings");
      return;
    }
    setPending(true);
    setError(null);
    try {
      // The payload says what the summary said: no email when the segment is gone or it's an update.
      await onPublish({ ...value, email: emailing });
      setStep("done");
      announce(
        isUpdate
          ? l.announceUpdated
          : value.when === "schedule"
          ? l.announceScheduled
          : l.announcePublished
      );
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : l.failed
      );
      announce(l.announceFailed, "assertive");
    } finally {
      setPending(false);
    }
  };

  return (
    <div
      data-slot="publish-panel"
      data-step={step}
      aria-labelledby={titleId}
      role="region"
      className={cn("grid min-w-0 gap-5", className)}
      {...props}
    >
      {step === "settings" ? (
        <>
          <h2
            id={titleId}
            ref={headingRef}
            tabIndex={-1}
            className="font-display text-heading-3 outline-none"
          >
            {isUpdate ? l.updateHeading : l.readyHeading}
          </h2>

          {!isUpdate ? (
            <Field>
              <FieldLabel>{l.when}</FieldLabel>
              <SegmentedControl
                value={value.when}
                onValueChange={(v) =>
                  set({ when: v as PublishSettings["when"] })
                }
                fullWidth
              >
                <SegmentedControlItem value="now">
                  <Send aria-hidden strokeWidth={1.75} />
                  {l.rightNow}
                </SegmentedControlItem>
                <SegmentedControlItem value="schedule">
                  <CalendarClock aria-hidden strokeWidth={1.75} />
                  {l.schedule}
                </SegmentedControlItem>
              </SegmentedControl>
            </Field>
          ) : null}
          {value.when === "schedule" && !isUpdate ? (
            <Field invalid={scheduleInPast}>
              <FieldLabel>{l.dateTime}</FieldLabel>
              <DateTimePicker
                aria-label={l.dateTime}
                value={value.scheduledAt}
                // Today is known after hydration: the server render reads no clock (Next.js cannot prerender one that does).
                minValue={now === null ? undefined : new Date(new Date(now).setHours(0, 0, 0, 0))}
                onValueChange={(d) => set({ scheduledAt: d })}
              />
              <FieldError>
                {scheduleInPast ? l.pastTime : null}
              </FieldError>
            </Field>
          ) : null}

          <Field>
            <FieldLabel id={`${titleId}-vis`}>{l.whoCanRead}</FieldLabel>
            <RadioGroup
              aria-labelledby={`${titleId}-vis`}
              value={value.visibility}
              onValueChange={(v) => set({ visibility: v as PublishVisibility })}
              className="gap-2"
            >
              {(Object.keys(visibilityIcons) as PublishVisibility[]).map((v) => {
                const c = l.visibility[v];
                return (
                  <label
                    key={v}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 transition-colors motion-hover hover:border-foreground/40",
                      "has-data-[state=checked]:border-foreground"
                    )}
                  >
                    <RadioGroupItem value={v} className="mt-0.5" />
                    <span className="grid min-w-0 flex-1 gap-0.5">
                      <span className="flex items-center gap-2 text-label [&_svg]:size-4 [&_svg]:text-muted-foreground">
                        {visibilityIcons[v]}
                        {c.label}
                      </span>
                      <span className="text-body-sm text-muted-foreground">
                        {c.description}
                      </span>
                    </span>
                  </label>
                );
              })}
            </RadioGroup>
          </Field>

          {segments?.length && !isUpdate ? (
            <div className="grid gap-3 rounded-lg border border-border p-3">
              <label className="flex items-center gap-3">
                <Mail
                  aria-hidden
                  strokeWidth={1.75}
                  className="size-4 shrink-0 text-muted-foreground"
                />
                <span className="grid flex-1 gap-0.5">
                  <span className="text-label">{l.sendByEmail}</span>
                  <span className="text-body-sm text-muted-foreground">
                    {l.sendByEmailHint}
                  </span>
                </span>
                <Switch
                  checked={value.email}
                  onCheckedChange={(email) => set({ email })}
                  aria-label={l.sendByEmail}
                />
              </label>
              {value.email ? (
                <Select
                  value={value.segment}
                  onValueChange={(s) => set({ segment: s })}
                >
                  <SelectTrigger
                    aria-label={l.emailRecipients}
                    className="w-full"
                  >
                    <SelectValue placeholder={l.chooseRecipients} />
                  </SelectTrigger>
                  <SelectContent>
                    {segments.map((s) => (
                      <SelectItem
                        key={s.value}
                        value={s.value}
                        endIcon={
                          <span className="text-caption text-muted-foreground tabular-nums">
                            {formatNumber(s.count, locale)}
                          </span>
                        }
                      >
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}
            </div>
          ) : null}

          <Field invalid={slugMissing}>
            <FieldLabel>{l.address}</FieldLabel>
            <div className="flex min-w-0 items-center rounded-lg border border-input bg-card shadow-xs has-focus-visible:outline-2 has-focus-visible:outline-solid has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
              <span
                className="max-w-[45%] shrink-0 truncate ps-3 text-body-sm text-muted-foreground"
                title={host(siteUrl)}
              >
                {host(siteUrl)}
              </span>
              <Input
                value={value.slug}
                spellCheck={false}
                onChange={(event) =>
                  set({
                    slug: event.target.value.toLowerCase().replace(/\s+/g, "-"),
                  })
                }
                onBlur={(event) => set({ slug: slugify(event.target.value) })}
                className="border-0 bg-transparent ps-0.5 font-mono shadow-none focus-visible:outline-none"
              />
            </div>
            <FieldError>
              {slugMissing ? l.addressMissing : null}
            </FieldError>
          </Field>

          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
            {previewUrl ? (
              <Button asChild variant="ghost" size="sm" className="-ms-2">
                <a href={previewUrl} target="_blank" rel="noopener noreferrer">
                  <Eye aria-hidden strokeWidth={1.75} />
                  {l.preview}
                </a>
              </Button>
            ) : null}
            <span className="flex-1" />
            {onCancel ? (
              <Button type="button" variant="ghost" onClick={onCancel}>
                {l.cancel}
              </Button>
            ) : null}
            <Button
              type="button"
              disabled={scheduleMissing || scheduleInPast || slugMissing}
              onClick={() => setStep("review")}
            >
              {l.continue}
            </Button>
          </div>
        </>
      ) : step === "review" ? (
        <>
          <h2
            id={titleId}
            ref={headingRef}
            tabIndex={-1}
            className="font-display text-heading-3 outline-none"
          >
            {isUpdate
              ? l.reviewUpdate
              : value.when === "schedule"
              ? l.reviewSchedule
              : l.reviewPublish}
          </h2>
          <ul
            data-slot="publish-panel-summary"
            className="grid gap-3 text-body text-pretty"
          >
            <li className="flex gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 [&_svg]:size-4 [&_svg]:text-muted-foreground"
              >
                {value.when === "schedule" ? (
                  <CalendarClock strokeWidth={1.75} />
                ) : (
                  <Send strokeWidth={1.75} />
                )}
              </span>
              <span>
                {(() => {
                  const styled = (
                    <span className="font-mono text-body-sm break-all">
                      {address}
                    </span>
                  );
                  return isUpdate
                    ? l.summaryUpdate(postTitle, styled)
                    : l.summaryGoesLive(postTitle, whenText, styled);
                })()}
              </span>
            </li>
            <li className="flex gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 [&_svg]:size-4 [&_svg]:text-muted-foreground"
              >
                {visibilityIcons[value.visibility]}
              </span>
              <span>{l.readableBy(l.visibility[value.visibility].reach)}</span>
            </li>
            {segments?.length && !isUpdate ? (
              <li className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="mt-0.5 [&_svg]:size-4 [&_svg]:text-muted-foreground"
                >
                  <Mail strokeWidth={1.75} />
                </span>
                <span>
                  {emailing && segment
                    ? l.emailedTo(
                        <strong className="font-semibold tabular-nums">
                          {formatNumber(segment.count, locale)}
                        </strong>,
                        segment.count,
                        segment.label
                      )
                    : l.notEmailed}
                </span>
              </li>
            ) : null}
          </ul>
          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-body-sm text-destructive"
            >
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => setStep("settings")}
              className="-ms-2"
            >
              {l.back}
            </Button>
            <span className="flex-1" />
            <Button
              type="button"
              pending={pending}
              onClick={() => void confirm()}
            >
              {pending
                ? value.when === "schedule"
                  ? l.scheduling
                  : l.publishing
                : action}
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="grid justify-items-start gap-3">
            <span
              aria-hidden="true"
              className="grid size-10 place-items-center rounded-full bg-success text-success-foreground animate-snap-in [&_svg]:size-5"
            >
              <Check strokeWidth={2} />
            </span>
            <h2
              id={titleId}
              ref={headingRef}
              tabIndex={-1}
              className="font-display text-heading-3 outline-none"
            >
              {isUpdate
                ? l.updated
                : value.when === "schedule"
                ? l.scheduled
                : l.published}
            </h2>
            <p className="text-body text-pretty text-muted-foreground">
              {value.when === "schedule" && !isUpdate
                ? l.doneGoesLive(whenText)
                : l.doneLive}
              {emailing && segment && value.when === "now"
                ? ` ${l.doneEmail(formatNumber(segment.count, locale), segment.count)}`
                : ""}
            </p>
          </div>
          <div className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-background p-1.5 ps-3">
            <span className="min-w-0 flex-1 truncate font-mono text-body-sm">
              {address}
            </span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={async () => {
                // "Copied" only once the clipboard took it: a refusal says so instead.
                try {
                  if (!navigator.clipboard) throw new Error("no clipboard");
                  await navigator.clipboard.writeText(`https://${address}`);
                  setCopied(true);
                  announce(l.linkCopied);
                } catch {
                  setCopied(false);
                  announce(l.copyFailed);
                }
              }}
            >
              {copied ? (
                <Check aria-hidden strokeWidth={2} />
              ) : (
                <Copy aria-hidden strokeWidth={1.75} />
              )}
              {copied ? l.copied : l.copyLink}
            </Button>
          </div>
          {onCancel ? (
            <div className="flex justify-end">
              <Button type="button" variant="outline" onClick={onCancel}>
                {l.close}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
