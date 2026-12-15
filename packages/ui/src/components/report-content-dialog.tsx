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

export const defaultReportReasons: readonly ReportReason[] = [
  { value: "spam", label: "Spam or advertising", description: "Links, promotions or the same text posted many times." },
  { value: "offensive", label: "Offensive or hateful", description: "Insults, threats, harassment or discrimination." },
  { value: "fake", label: "Fake or paid", description: "Not a real experience, or written in exchange for something." },
  { value: "conflict", label: "Conflict of interest", description: "Written by the owner, staff or a competitor." },
  { value: "private", label: "Private information", description: "Names, phone numbers, addresses or booking details." },
  { value: "off-topic", label: "Not about this", description: "About something else, or not an experience at all." },
  { value: "other", label: "Something else" },
];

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
  subject = "review",
  reasons = defaultReportReasons,
  detailsRequiredFor = ["other"],
  blockAuthor,
  onSubmit,
  nextSteps = "We check reports within 24 hours. If it breaks our rules we remove it and email you the decision. Reporting is anonymous: the author is not told who reported.",
}: ReportContentDialogProps) {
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
      announce("Report sent.");
    } catch (err) {
      setStep("form");
      setError(err instanceof Error ? err.message : "The report was not sent. Try again.");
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
              <DialogTitle>Thanks, we got your report</DialogTitle>
              <DialogDescription>{nextSteps}</DialogDescription>
            </DialogHeader>
            {block && blockAuthor ? <p className="text-body-sm">You won&apos;t see posts from {blockAuthor} any more.</p> : null}
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="secondary">Done</Button>
              </DialogClose>
            </DialogFooter>
          </div>
        ) : (
          <form noValidate onSubmit={submit} className="grid gap-5" aria-busy={step === "submitting" || undefined}>
            <DialogHeader>
              <DialogTitle>{`Report this ${subject}`}</DialogTitle>
              <DialogDescription>Tell us what is wrong. Disagreeing with an opinion is not a reason to remove it.</DialogDescription>
            </DialogHeader>
            <Field invalid={reasonMissing}>
              <span id={reasonsId} className="text-label">
                Reason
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
              <FieldError>{reasonMissing ? "Pick a reason." : null}</FieldError>
            </Field>
            <Field invalid={detailsMissing}>
              <FieldLabel>{needsDetails ? "Details" : "Details (optional)"}</FieldLabel>
              <Textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={3} maxLength={1000} />
              <FieldDescription>Quote the part that breaks the rules, or say what you know.</FieldDescription>
              <FieldError>{detailsMissing ? "Tell us what is wrong." : null}</FieldError>
            </Field>
            {blockAuthor ? (
              <Label className="items-start font-normal">
                <Checkbox checked={block} onCheckedChange={(v) => setBlock(v === true)} className="mt-0.5" />
                <span className="text-body-sm">{`Also block ${blockAuthor}`}</span>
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
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" pending={step === "submitting"}>
                Send report
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
