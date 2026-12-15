"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { CircleCheckIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { Checkbox } from "./checkbox.tsx";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "./dialog.tsx";
import { Field, FieldDescription, FieldError, FieldLabel, Label } from "./field.tsx";
import { RadioGroup, RadioGroupItem } from "./radio-group.tsx";
import { Textarea } from "./textarea.tsx";

export interface ReportReason {
  value: string;
  label: string;
  description?: string;
}

export type DefaultReportReason = "spam" | "offensive" | "fake" | "conflict" | "private" | "off-topic" | "other";

export interface ReportContentDialogLabels {
  /** Words of the default reasons (ignored when `reasons` is given). */
  reasons: Record<DefaultReportReason, { label: string; description?: string }>;
  /** What is reported, when `subject` is not given. */
  subject: string;
  title: (subject: string) => string;
  description: string;
  reason: string;
  reasonMissing: string;
  details: string;
  detailsOptional: string;
  detailsHint: string;
  detailsMissing: string;
  alsoBlock: (name: string) => string;
  /** Under the reasons and on the confirmation, when `nextSteps` is not given. */
  nextSteps: string;
  cancel: string;
  submit: string;
  sent: string;
  failed: string;
  doneTitle: string;
  /** After blocking: "You won't see posts from Ana any more." */
  blocked: (name: string) => React.ReactNode;
  done: string;
}

export const defaultReportContentDialogLabels: ReportContentDialogLabels = {
  reasons: {
    spam: { label: "Spam or advertising", description: "Links, promotions or the same text posted many times." },
    offensive: { label: "Offensive or hateful", description: "Insults, threats, harassment or discrimination." },
    fake: { label: "Fake or paid", description: "Not a real experience, or written in exchange for something." },
    conflict: { label: "Conflict of interest", description: "Written by the owner, staff or a competitor." },
    private: { label: "Private information", description: "Names, phone numbers, addresses or booking details." },
    "off-topic": { label: "Not about this", description: "About something else, or not an experience at all." },
    other: { label: "Something else" },
  },
  subject: "review",
  title: (subject) => `Report this ${subject}`,
  description: "Tell us what is wrong. Disagreeing with an opinion is not a reason to remove it.",
  reason: "Reason",
  reasonMissing: "Pick a reason.",
  details: "Details",
  detailsOptional: "Details (optional)",
  detailsHint: "Quote the part that breaks the rules, or say what you know.",
  detailsMissing: "Tell us what is wrong.",
  alsoBlock: (name) => `Also block ${name}`,
  nextSteps:
    "We check reports within 24 hours. If it breaks our rules we remove it and email you the decision. Reporting is anonymous: the author is not told who reported.",
  cancel: "Cancel",
  submit: "Send report",
  sent: "Report sent.",
  failed: "The report was not sent. Try again.",
  doneTitle: "Thanks, we got your report",
  blocked: (name) => `You won't see posts from ${name} any more.`,
  done: "Done",
};

const reasonsFrom = (words: ReportContentDialogLabels["reasons"]): ReportReason[] =>
  (Object.keys(words) as DefaultReportReason[]).map((value) => ({ value, ...words[value] }));

export const defaultReportReasons: readonly ReportReason[] = reasonsFrom(defaultReportContentDialogLabels.reasons);

export type ReportContentDialogLabelsInput = Partial<Omit<ReportContentDialogLabels, "reasons">> & {
  reasons?: Partial<ReportContentDialogLabels["reasons"]>;
};

export interface ReportSubmission {
  reason: string;
  details: string;
  block: boolean;
}

export interface ReportContentDialogProps {
  /** The element that opens the dialog (rendered as the trigger, asChild). */
  trigger?: React.ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** What is being reported: "review", "comment", "listing", "profile". Used in the copy. Default "review". */
  subject?: string;
  reasons?: readonly ReportReason[];
  /** Reasons that need written details. Default ["other"]. */
  detailsRequiredFor?: readonly string[];
  /** Offer "Also block {name}". */
  blockAuthor?: string;
  /** Send the report. Return a promise for the busy state; a rejection shows its message. */
  onSubmit: (report: ReportSubmission) => void | Promise<void>;
  /** What happens after reporting. Shown under the reasons and on the confirmation. */
  nextSteps?: React.ReactNode;
  /** Every string, for translation. Defaults in defaultReportContentDialogLabels. */
  labels?: ReportContentDialogLabelsInput;
}

/**
 * Report a review, a comment or any post: pick a reason, add details,
 * optionally block the author, and learn what happens next. The person-side
 * end of a moderation queue (DSA notice and action).
 */
export function ReportContentDialog({
  trigger,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  subject: subjectProp,
  reasons: reasonsProp,
  detailsRequiredFor = ["other"],
  blockAuthor,
  onSubmit,
  nextSteps: nextStepsProp,
  labels: labelsProp,
}: ReportContentDialogProps) {
  const l = { ...defaultReportContentDialogLabels, ...labelsProp };
  const reasons = reasonsProp ?? (labelsProp?.reasons ? reasonsFrom({ ...defaultReportContentDialogLabels.reasons, ...labelsProp.reasons }) : defaultReportReasons);
  const subject = subjectProp ?? l.subject;
  const nextSteps = nextStepsProp ?? l.nextSteps;
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen);
  const open = openProp ?? internalOpen;
  const [reason, setReason] = React.useState("");
  const [details, setDetails] = React.useState("");
  const [block, setBlock] = React.useState(false);
  const [step, setStep] = React.useState<"form" | "submitting" | "done">("form");
  const [tried, setTried] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const reasonsId = React.useId();

  const setOpen = (next: boolean) => {
    if (openProp === undefined) setInternalOpen(next);
    onOpenChange?.(next);
    if (!next) {
      // reset after the exit animation
      setTimeout(() => {
        setReason("");
        setDetails("");
        setBlock(false);
        setStep("form");
        setTried(false);
        setError(null);
      }, 200);
    }
  };

  const needsDetails = detailsRequiredFor.includes(reason);
  const reasonMissing = tried && !reason;
  const detailsMissing = tried && needsDetails && details.trim().length === 0;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (!reason || (needsDetails && !details.trim())) return;
    setError(null);
    setStep("submitting");
    try {
      await onSubmit({ reason, details: details.trim(), block });
      setStep("done");
      announce(l.sent);
    } catch (err) {
      setStep("form");
      setError(err instanceof Error ? err.message : l.failed);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent data-slot="report-content-dialog" data-state-step={step} className="max-w-md">
        {step === "done" ? (
          <div data-slot="report-content-dialog-done" className="grid gap-4">
            <span aria-hidden="true" className="grid size-12 place-items-center rounded-full bg-success text-success-foreground animate-snap-in [&_svg]:size-6">
              <CircleCheckIcon />
            </span>
            <DialogHeader>
              <DialogTitle>{l.doneTitle}</DialogTitle>
              <DialogDescription>{nextSteps}</DialogDescription>
            </DialogHeader>
            {block && blockAuthor ? <p className="text-body-sm">{l.blocked(blockAuthor)}</p> : null}
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="secondary">{l.done}</Button>
              </DialogClose>
            </DialogFooter>
          </div>
        ) : (
          <form noValidate onSubmit={submit} className="grid gap-5" aria-busy={step === "submitting" || undefined}>
            <DialogHeader>
              <DialogTitle>{l.title(subject)}</DialogTitle>
              <DialogDescription>{l.description}</DialogDescription>
            </DialogHeader>
            <Field invalid={reasonMissing}>
              <span id={reasonsId} className="text-label">
                {l.reason}
              </span>
              <RadioGroup value={reason} onValueChange={setReason} aria-labelledby={reasonsId} aria-invalid={reasonMissing || undefined} className="gap-1.5">
                {reasons.map((r) => {
                  const id = `${reasonsId}-${r.value}`;
                  return (
                    <Label
                      key={r.value}
                      htmlFor={id}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 font-normal transition-colors motion-hover hover:border-foreground/50",
                        reason === r.value && "border-foreground",
                      )}
                    >
                      <RadioGroupItem id={id} value={r.value} className="mt-0.5" />
                      <span className="grid gap-0.5">
                        <span className="text-label">{r.label}</span>
                        {r.description ? <span className="text-caption text-muted-foreground">{r.description}</span> : null}
                      </span>
                    </Label>
                  );
                })}
              </RadioGroup>
              <FieldError>{reasonMissing ? l.reasonMissing : null}</FieldError>
            </Field>
            <Field invalid={detailsMissing}>
              <FieldLabel>{needsDetails ? l.details : l.detailsOptional}</FieldLabel>
              <Textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={3} maxLength={1000} />
              <FieldDescription>{l.detailsHint}</FieldDescription>
              <FieldError>{detailsMissing ? l.detailsMissing : null}</FieldError>
            </Field>
            {blockAuthor ? (
              <Label className="items-start font-normal">
                <Checkbox checked={block} onCheckedChange={(v) => setBlock(v === true)} className="mt-0.5" />
                <span className="text-body-sm">{l.alsoBlock(blockAuthor)}</span>
              </Label>
            ) : null}
            <p className="text-caption text-muted-foreground text-pretty">{nextSteps}</p>
            {error ? (
              <p role="alert" className="text-body-sm font-medium text-destructive">
                {error}
              </p>
            ) : null}
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="ghost">
                  {l.cancel}
                </Button>
              </DialogClose>
              <Button type="submit" pending={step === "submitting"}>
                {l.submit}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
