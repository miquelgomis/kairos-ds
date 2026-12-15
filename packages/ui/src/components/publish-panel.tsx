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
}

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

const visibilityCopy: Record<
  PublishVisibility,
  { label: string; description: string; icon: React.ReactNode; reach: string }
> = {
  public: {
    label: "Everyone",
    description: "Anyone on the web can read it.",
    icon: <Globe aria-hidden strokeWidth={1.75} />,
    reach: "everyone",
  },
  members: {
    label: "Members",
    description: "Free and paid members who are signed in.",
    icon: <Users aria-hidden strokeWidth={1.75} />,
    reach: "signed-in members",
  },
  paid: {
    label: "Paid members",
    description: "Only subscribers on a paid plan.",
    icon: <Lock aria-hidden strokeWidth={1.75} />,
    reach: "paid members",
  },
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
  className,
  ...props
}: PublishPanelProps) {
  const { locale } = useLocale(localeProp);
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
  const scheduleMissing = value.when === "schedule" && !value.scheduledAt;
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
      ? "now"
      : value.scheduledAt
      ? `on ${formatDateTime(value.scheduledAt, locale, {
          dateStyle: "full",
          timeStyle: "short",
          timeZone,
        })}`
      : "";

  const action = isUpdate
    ? "Update"
    : value.when === "schedule"
    ? "Schedule"
    : emailing
    ? "Publish and send"
    : "Publish";

  const confirm = async () => {
    setPending(true);
    setError(null);
    try {
      await onPublish(value);
      setStep("done");
      announce(
        isUpdate
          ? "Post updated"
          : value.when === "schedule"
          ? "Post scheduled"
          : "Post published"
      );
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Something went wrong. Nothing was published."
      );
      announce("Publishing failed", "assertive");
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
            {isUpdate ? "Update post" : "Ready to publish?"}
          </h2>

          {!isUpdate ? (
            <Field>
              <FieldLabel>When</FieldLabel>
              <SegmentedControl
                value={value.when}
                onValueChange={(v) =>
                  set({ when: v as PublishSettings["when"] })
                }
                fullWidth
              >
                <SegmentedControlItem value="now">
                  <Send aria-hidden strokeWidth={1.75} />
                  Right now
                </SegmentedControlItem>
                <SegmentedControlItem value="schedule">
                  <CalendarClock aria-hidden strokeWidth={1.75} />
                  Schedule
                </SegmentedControlItem>
              </SegmentedControl>
            </Field>
          ) : null}
          {value.when === "schedule" && !isUpdate ? (
            <Field invalid={scheduleInPast}>
              <FieldLabel>Date and time</FieldLabel>
              <DateTimePicker
                aria-label="Date and time"
                value={value.scheduledAt}
                // Today is known after hydration: the server render reads no clock (Next.js cannot prerender one that does).
                minValue={now === null ? undefined : new Date(new Date(now).setHours(0, 0, 0, 0))}
                onValueChange={(d) => set({ scheduledAt: d })}
              />
              <FieldError>
                {scheduleInPast ? "Pick a time in the future." : null}
              </FieldError>
            </Field>
          ) : null}

          <Field>
            <FieldLabel id={`${titleId}-vis`}>Who can read it</FieldLabel>
            <RadioGroup
              aria-labelledby={`${titleId}-vis`}
              value={value.visibility}
              onValueChange={(v) => set({ visibility: v as PublishVisibility })}
              className="gap-2"
            >
              {(Object.keys(visibilityCopy) as PublishVisibility[]).map((v) => {
                const c = visibilityCopy[v];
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
                        {c.icon}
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
                  <span className="text-label">Send by email</span>
                  <span className="text-body-sm text-muted-foreground">
                    Emails cannot be unsent.
                  </span>
                </span>
                <Switch
                  checked={value.email}
                  onCheckedChange={(email) => set({ email })}
                  aria-label="Send by email"
                />
              </label>
              {value.email ? (
                <Select
                  value={value.segment}
                  onValueChange={(s) => set({ segment: s })}
                >
                  <SelectTrigger
                    aria-label="Email recipients"
                    className="w-full"
                  >
                    <SelectValue placeholder="Choose recipients" />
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
            <FieldLabel>Address</FieldLabel>
            <div className="flex min-w-0 items-center rounded-lg border border-input bg-card shadow-xs has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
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
              {slugMissing ? "Give the post an address." : null}
            </FieldError>
          </Field>

          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
            {previewUrl ? (
              <Button asChild variant="ghost" size="sm" className="-ms-2">
                <a href={previewUrl} target="_blank" rel="noopener noreferrer">
                  <Eye aria-hidden strokeWidth={1.75} />
                  Preview
                </a>
              </Button>
            ) : null}
            <span className="flex-1" />
            {onCancel ? (
              <Button type="button" variant="ghost" onClick={onCancel}>
                Cancel
              </Button>
            ) : null}
            <Button
              type="button"
              disabled={scheduleMissing || scheduleInPast || slugMissing}
              onClick={() => setStep("review")}
            >
              Continue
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
              ? "Update the live post?"
              : value.when === "schedule"
              ? "Schedule this post?"
              : "Publish this post?"}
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
                {postTitle ? <>“{postTitle}” </> : "It "}
                {isUpdate
                  ? "will change on the live site "
                  : `goes live ${whenText} `}
                at{" "}
                <span className="font-mono text-body-sm break-all">
                  {address}
                </span>
                .
              </span>
            </li>
            <li className="flex gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 [&_svg]:size-4 [&_svg]:text-muted-foreground"
              >
                {visibilityCopy[value.visibility].icon}
              </span>
              <span>Readable by {visibilityCopy[value.visibility].reach}.</span>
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
                  {emailing && segment ? (
                    <>
                      Emailed to{" "}
                      <strong className="font-semibold tabular-nums">
                        {formatNumber(segment.count, locale)}
                      </strong>{" "}
                      {segment.count === 1 ? "subscriber" : "subscribers"} (
                      {segment.label}). This cannot be undone.
                    </>
                  ) : (
                    "Not sent by email."
                  )}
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
              Back
            </Button>
            <span className="flex-1" />
            <Button
              type="button"
              pending={pending}
              onClick={() => void confirm()}
            >
              {pending
                ? value.when === "schedule"
                  ? "Scheduling…"
                  : "Publishing…"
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
                ? "Updated"
                : value.when === "schedule"
                ? "Scheduled"
                : "Published"}
            </h2>
            <p className="text-body text-pretty text-muted-foreground">
              {value.when === "schedule" && !isUpdate
                ? `It goes live ${whenText}.`
                : "It is live."}
              {emailing && segment && value.when === "now"
                ? ` The email is on its way to ${formatNumber(
                    segment.count,
                    locale
                  )} subscribers.`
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
              onClick={() => {
                void navigator.clipboard?.writeText(`https://${address}`);
                setCopied(true);
                announce("Link copied");
              }}
            >
              {copied ? (
                <Check aria-hidden strokeWidth={2} />
              ) : (
                <Copy aria-hidden strokeWidth={1.75} />
              )}
              {copied ? "Copied" : "Copy link"}
            </Button>
          </div>
          {onCancel ? (
            <div className="flex justify-end">
              <Button type="button" variant="outline" onClick={onCancel}>
                Close
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
