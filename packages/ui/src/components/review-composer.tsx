"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { formatNumber } from "../lib/format.ts";
import { CircleCheckIcon, ExternalLinkIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { Field, FieldDescription, FieldError, FieldLabel, Label } from "./field.tsx";
import { ImageUpload, type ImageUploadItem } from "./image-upload.tsx";
import { Input } from "./input.tsx";
import { useLocale } from "./locale-provider.tsx";
import { RadioGroup, RadioGroupItem } from "./radio-group.tsx";
import { Rating } from "./rating.tsx";
import { Switch } from "./switch.tsx";
import { Textarea } from "./textarea.tsx";

export interface ReviewComposerValues {
  /** Overall rating, 1 to 5 (or the top of `scale`). 0 means not given. */
  rating: number;
  /** Category ratings by category id. */
  categories: Record<string, number>;
  title: string;
  body: string;
  photos: ImageUploadItem[];
  /** "Would you recommend it?" answer; null when not answered. */
  recommend: boolean | null;
  anonymous: boolean;
}

export type ReviewComposerStatus = "editing" | "saving-draft" | "draft-saved" | "submitting" | "submitted" | "error";

export interface ReviewComposerProps extends Omit<React.ComponentProps<"form">, "onSubmit" | "defaultValue"> {
  /** What is being reviewed, shown at the top: the product, the stay, the place. */
  subject?: { title: React.ReactNode; subtitle?: React.ReactNode; image?: string };
  /** Start values, e.g. the rating tapped in ReviewRequest or a saved draft. */
  defaultValues?: Partial<ReviewComposerValues>;
  /** Optional per-category ratings: Cleanliness, Accuracy, Communication… */
  categories?: readonly { id: string; label: string; description?: string }[];
  /** Words for each star, lowest first. Read aloud and shown. */
  ratingLabels?: readonly string[];
  /** Ask for a title. "optional" (default), "required" or false. */
  titleField?: "optional" | "required" | false;
  /** Fewest characters in the text. Default 50. */
  minLength?: number;
  /** Most characters. Default 2000. */
  maxLength?: number;
  /** Prompts shown above the text box: "What stood out?", "Who is it for?". */
  prompts?: readonly string[];
  /** Placeholder of the text box. */
  bodyPlaceholder?: string;
  /** Allow photos (uses ImageUpload). Default 6; 0 hides it. */
  maxPhotos?: number;
  /** Ask "Would you recommend it?". Default true. */
  recommend?: boolean | string;
  /** Offer posting without the name. Default true. */
  anonymous?: boolean;
  /** Review guidelines link. */
  guidelines?: { href: string; label?: string };
  /** Send the review. Return a promise for the busy state; a rejection shows its message and keeps the text. */
  onSubmit: (values: ReviewComposerValues) => void | Promise<void>;
  /** Save a draft. Shown as a secondary button when given. */
  onSaveDraft?: (values: ReviewComposerValues) => void | Promise<void>;
  /** Called on every change, e.g. to autosave. */
  onValuesChange?: (values: ReviewComposerValues) => void;
  /** Status from outside, when you manage submission yourself. */
  status?: ReviewComposerStatus;
  /** What happens after sending. Default: reviews are checked before they go live. */
  moderationNote?: React.ReactNode;
  /** Shown instead of the form once sent. Default: a thank-you with the moderation note. */
  submittedContent?: React.ReactNode;
  submitLabel?: string;
}

const blank: ReviewComposerValues = { rating: 0, categories: {}, title: "", body: "", photos: [], recommend: null, anonymous: false };

/**
 * Write a review: overall stars (required), optional category stars, a
 * title, the text with prompts and a minimum length, photos, "would you
 * recommend it", posting anonymously, draft and send, and the "waiting
 * for moderation" confirmation.
 */
export function ReviewComposer({
  subject,
  defaultValues,
  categories,
  ratingLabels = ["Terrible", "Poor", "Okay", "Good", "Excellent"],
  titleField = "optional",
  minLength = 50,
  maxLength = 2000,
  prompts,
  bodyPlaceholder = "What did you like, what could be better, and who would enjoy it?",
  maxPhotos = 6,
  recommend = true,
  anonymous = true,
  guidelines,
  onSubmit,
  onSaveDraft,
  onValuesChange,
  status: statusProp,
  moderationNote = "Reviews are checked before they go live, usually within 2 days. We'll email you when yours is published.",
  submittedContent,
  submitLabel = "Submit review",
  className,
  ...props
}: ReviewComposerProps) {
  const { locale } = useLocale();
  const [values, setValues] = React.useState<ReviewComposerValues>({ ...blank, ...defaultValues, categories: { ...defaultValues?.categories } });
  const [internalStatus, setInternalStatus] = React.useState<ReviewComposerStatus>("editing");
  const status = statusProp ?? internalStatus;
  const [tried, setTried] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const ratingRef = React.useRef<HTMLDivElement>(null);
  const bodyRef = React.useRef<HTMLTextAreaElement>(null);
  const titleRef = React.useRef<HTMLInputElement>(null);
  const doneRef = React.useRef<HTMLDivElement>(null);
  const recommendId = React.useId();

  const update = <K extends keyof ReviewComposerValues>(key: K, v: ReviewComposerValues[K]) => {
    setValues((prev) => {
      const next = { ...prev, [key]: v };
      onValuesChange?.(next);
      return next;
    });
    if (status === "draft-saved" && statusProp === undefined) setInternalStatus("editing");
  };

  const length = values.body.trim().length;
  const errors = {
    rating: values.rating <= 0 ? "Choose a star rating." : null,
    title: titleField === "required" && !values.title.trim() ? "Add a title." : null,
    body: length < minLength ? `Write at least ${formatNumber(minLength, locale)} characters (${formatNumber(minLength - length, locale)} to go).` : values.body.length > maxLength ? `Keep it under ${formatNumber(maxLength, locale)} characters.` : null,
  };
  const busy = status === "submitting" || status === "saving-draft";

  const run = async (kind: "submit" | "draft", fn: (v: ReviewComposerValues) => void | Promise<void>) => {
    setError(null);
    if (statusProp === undefined) setInternalStatus(kind === "submit" ? "submitting" : "saving-draft");
    try {
      await fn(values);
      if (statusProp === undefined) setInternalStatus(kind === "submit" ? "submitted" : "draft-saved");
      announce(kind === "submit" ? "Review sent. It will appear once it is checked." : "Draft saved.");
    } catch (err) {
      if (statusProp === undefined) setInternalStatus("error");
      setError(err instanceof Error ? err.message : kind === "submit" ? "Your review was not sent. Your text is still here; try again." : "The draft was not saved.");
    }
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (errors.rating) return (ratingRef.current?.querySelector<HTMLElement>("[role=slider]") ?? ratingRef.current)?.focus();
    if (errors.title) return titleRef.current?.focus();
    if (errors.body) return bodyRef.current?.focus();
    void run("submit", onSubmit);
  };

  React.useEffect(() => {
    if (status === "submitted") doneRef.current?.focus();
  }, [status]);

  if (status === "submitted") {
    return (
      <div
        ref={doneRef}
        tabIndex={-1}
        data-slot="review-composer"
        data-status="submitted"
        className={cn("grid justify-items-start gap-3 rounded-2xl border border-border bg-card p-6 text-card-foreground outline-none", className)}
      >
        {submittedContent ?? (
          <>
            <span aria-hidden="true" className="grid size-12 place-items-center rounded-full bg-success text-success-foreground animate-snap-in [&_svg]:size-6">
              <CircleCheckIcon />
            </span>
            <h2 className="font-display text-heading-3">Thanks for your review</h2>
            <p className="inline-flex h-6 items-center gap-1.5 rounded-full border border-dashed border-foreground/40 px-2.5 text-caption font-semibold">
              Waiting for moderation
            </p>
            <p className="max-w-prose text-body-sm text-muted-foreground text-pretty">{moderationNote}</p>
          </>
        )}
      </div>
    );
  }

  const counter =
    length < minLength
      ? `${formatNumber(minLength - length, locale)} more ${minLength - length === 1 ? "character" : "characters"} needed`
      : `${formatNumber(values.body.length, locale)}/${formatNumber(maxLength, locale)}`;

  return (
    <form
      data-slot="review-composer"
      data-status={status}
      noValidate
      onSubmit={submit}
      aria-busy={busy || undefined}
      className={cn("grid min-w-0 gap-6", className)}
      {...props}
    >
      {subject ? (
        <div data-slot="review-composer-subject" className="flex items-center gap-3">
          {subject.image ? <img src={subject.image} alt="" className="size-14 shrink-0 rounded-lg border border-border object-cover" /> : null}
          <div className="grid min-w-0">
            <p className="truncate font-display text-heading-4">{subject.title}</p>
            {subject.subtitle ? <p className="truncate text-caption text-muted-foreground">{subject.subtitle}</p> : null}
          </div>
        </div>
      ) : null}

      <Field invalid={tried && !!errors.rating}>
        <FieldLabel>Overall rating</FieldLabel>
        <div ref={ratingRef}>
          <Rating
            value={values.rating}
            onValueChange={(v) => update("rating", v)}
            size="xl"
            labels={ratingLabels}
            showLabel
            required
            disabled={busy}
          />
        </div>
        <FieldError>{tried ? errors.rating : null}</FieldError>
      </Field>

      {categories?.length ? (
        <fieldset data-slot="review-composer-categories" className="grid gap-3">
          <legend className="mb-3 text-label">
            Rate the details <span className="font-normal text-muted-foreground">(optional)</span>
          </legend>
          <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {categories.map((c) => (
              <Field key={c.id} className="flex items-center justify-between gap-3">
                <div className="grid min-w-0">
                  <FieldLabel className="font-normal">{c.label}</FieldLabel>
                  {c.description ? <FieldDescription className="text-caption">{c.description}</FieldDescription> : null}
                </div>
                <Rating
                  value={values.categories[c.id] ?? 0}
                  onValueChange={(v) => update("categories", { ...values.categories, [c.id]: v })}
                  size="md"
                  labels={ratingLabels}
                  disabled={busy}
                />
              </Field>
            ))}
          </div>
        </fieldset>
      ) : null}

      {titleField ? (
        <Field invalid={tried && !!errors.title}>
          <FieldLabel>
            Title {titleField === "optional" ? <span className="font-normal text-muted-foreground">(optional)</span> : null}
          </FieldLabel>
          <Input ref={titleRef} value={values.title} maxLength={120} onChange={(e) => update("title", e.target.value)} placeholder="Quiet, bright and close to the tram" disabled={busy} />
          <FieldError>{tried ? errors.title : null}</FieldError>
        </Field>
      ) : null}

      <Field invalid={tried && !!errors.body}>
        <FieldLabel>Your review</FieldLabel>
        {prompts?.length ? (
          <FieldDescription className="grid gap-1">
            <span>Some ideas: {prompts.join(" · ")}</span>
          </FieldDescription>
        ) : null}
        <Textarea
          ref={bodyRef}
          value={values.body}
          onChange={(e) => update("body", e.target.value)}
          placeholder={bodyPlaceholder}
          rows={6}
          className="min-h-36"
          disabled={busy}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-caption">
          <span aria-live="polite" className={cn("font-mono tabular-nums", values.body.length > maxLength ? "font-semibold text-destructive" : "text-muted-foreground")}>
            {counter}
          </span>
          {guidelines ? (
            <a
              href={guidelines.href}
              target="_blank"
              rel="noreferrer"
              className="focus-ring inline-flex items-center gap-1 rounded-xs text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground [&_svg]:size-3.5"
            >
              {guidelines.label ?? "Review guidelines"}
              <ExternalLinkIcon aria-hidden="true" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          ) : null}
        </div>
        <FieldError>{tried ? errors.body : null}</FieldError>
      </Field>

      {maxPhotos > 0 ? (
        <div className="grid gap-2">
          <p className="text-label">
            Photos <span className="font-normal text-muted-foreground">(optional, up to {formatNumber(maxPhotos, locale)})</span>
          </p>
          <ImageUpload value={values.photos} onChange={(photos) => update("photos", photos)} maxFiles={maxPhotos} coverLabel="First" minItemWidth="7rem" disabled={busy} />
        </div>
      ) : null}

      {recommend ? (
        <Field>
          <span id={recommendId} className="text-label">
            {typeof recommend === "string" ? recommend : "Would you recommend it?"}
          </span>
          <RadioGroup
            aria-labelledby={recommendId}
            value={values.recommend === null ? "" : values.recommend ? "yes" : "no"}
            onValueChange={(v) => update("recommend", v === "yes")}
            className="flex gap-5"
            disabled={busy}
          >
            {(["yes", "no"] as const).map((v) => (
              <Label key={v} className="cursor-pointer font-normal">
                <RadioGroupItem value={v} />
                {v === "yes" ? "Yes" : "No"}
              </Label>
            ))}
          </RadioGroup>
        </Field>
      ) : null}

      {anonymous ? (
        <Field className="flex items-start justify-between gap-4">
          <div className="grid gap-0.5">
            <FieldLabel>Post without my name</FieldLabel>
            <FieldDescription className="text-caption">Shown as &quot;Anonymous&quot;. We still know it&apos;s you, so we can contact you about it.</FieldDescription>
          </div>
          <Switch checked={values.anonymous} onCheckedChange={(v) => update("anonymous", v)} disabled={busy} />
        </Field>
      ) : null}

      <p className="text-caption text-muted-foreground text-pretty">{moderationNote}</p>

      {error ? (
        <p role="alert" className="text-body-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
        {status === "draft-saved" ? <span className="text-caption text-muted-foreground sm:me-auto">Draft saved</span> : null}
        {onSaveDraft ? (
          <Button type="button" variant="secondary" pending={status === "saving-draft"} disabled={status === "submitting"} onClick={() => void run("draft", onSaveDraft)}>
            Save draft
          </Button>
        ) : null}
        <Button type="submit" pending={status === "submitting"} disabled={status === "saving-draft"}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
