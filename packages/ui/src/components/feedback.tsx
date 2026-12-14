"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { ThumbsDownIcon, ThumbsUpIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { controlClasses } from "./input.tsx";

export type FeedbackValue = "up" | "down" | null;

export interface FeedbackDetail {
  value: Exclude<FeedbackValue, null>;
  reasons: string[];
  comment: string;
}

export interface FeedbackProps extends Omit<React.ComponentProps<"div">, "onSubmit" | "defaultValue"> {
  value?: FeedbackValue;
  defaultValue?: FeedbackValue;
  /** Called on every rating change, including clearing it. */
  onValueChange?: (value: FeedbackValue) => void;
  /** Called when the person sends the optional reason form. */
  onSubmit?: (detail: FeedbackDetail) => void;
  /** Reasons offered after a thumbs-down. Pass [] to skip the form. */
  reasons?: readonly string[];
  /** Reasons offered after a thumbs-up. Default none: praise needs no form. */
  positiveReasons?: readonly string[];
  /** What the rated thing is called in labels. Default "response". */
  subject?: string;
  /** Replaces the thumbs-up glyph. Any icon source (SVG, `data-icon` span, `<img>`). */
  upIcon?: React.ReactNode;
  /** Replaces the thumbs-down glyph. Any icon source. */
  downIcon?: React.ReactNode;
}

const defaultReasons = ["Incorrect", "Didn't follow instructions", "Too long", "Unsafe or harmful", "Something else"];

/**
 * Rate a response. One press records it; a thumbs-down then offers an
 * optional, skippable form with reasons and a note. Every step is spoken,
 * and nothing steals focus: the form follows the buttons in reading order.
 */
export function Feedback({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  onSubmit,
  reasons = defaultReasons,
  positiveReasons = [],
  subject = "response",
  upIcon,
  downIcon,
  className,
  ...props
}: FeedbackProps) {
  const [uncontrolled, setUncontrolled] = React.useState<FeedbackValue>(defaultValue);
  const value = valueProp !== undefined ? valueProp : uncontrolled;
  const [stage, setStage] = React.useState<"rating" | "form" | "sent">("rating");
  const [chosen, setChosen] = React.useState<string[]>([]);
  const [comment, setComment] = React.useState("");
  const formId = React.useId();
  const offered = value === "down" ? reasons : value === "up" ? positiveReasons : [];

  const rate = (next: Exclude<FeedbackValue, null>) => {
    const result = value === next ? null : next;
    setUncontrolled(result);
    onValueChange?.(result);
    setChosen([]);
    setComment("");
    const hasForm = result !== null && (result === "down" ? reasons : positiveReasons).length > 0;
    setStage(hasForm ? "form" : "rating");
    announce(
      result === null
        ? "Rating removed"
        : `Marked as ${result === "up" ? "good" : "bad"}.${hasForm ? " You can add a reason below, or skip it." : ""}`,
    );
  };

  return (
    <div
      data-slot="feedback"
      data-value={value ?? undefined}
      data-state={stage}
      className={cn("grid justify-items-start gap-2", className)}
      {...props}
    >
      <div role="group" aria-label={`Rate this ${subject}`} className="flex items-center gap-0.5">
        <FeedbackButton pressed={value === "up"} label={`Good ${subject}`} onClick={() => rate("up")}>
          {upIcon ?? <ThumbsUpIcon />}
        </FeedbackButton>
        <FeedbackButton pressed={value === "down"} label={`Bad ${subject}`} onClick={() => rate("down")} aria-controls={stage === "form" ? formId : undefined}>
          {downIcon ?? <ThumbsDownIcon />}
        </FeedbackButton>
        {stage === "sent" ? (
          <span data-slot="feedback-thanks" className="ml-2 text-body-sm text-muted-foreground animate-fade-in">
            Thanks, noted.
          </span>
        ) : null}
      </div>
      {stage === "form" && value ? (
        <form
          id={formId}
          data-slot="feedback-form"
          aria-label={value === "down" ? "What went wrong?" : "What went well?"}
          className="grid w-full max-w-md gap-4 rounded-2xl border border-border bg-card p-4 animate-enter-content"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit?.({ value, reasons: chosen, comment: comment.trim() });
            setStage("sent");
            announce("Feedback sent. Thank you.");
          }}
        >
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-label text-foreground">{value === "down" ? "What went wrong?" : "What went well?"}</legend>
            <div className="flex flex-wrap gap-2">
              {offered.map((reason) => {
                const on = chosen.includes(reason);
                return (
                  <button
                    key={reason}
                    type="button"
                    data-slot="feedback-reason"
                    aria-pressed={on}
                    onClick={() => setChosen((c) => (on ? c.filter((r) => r !== reason) : [...c, reason]))}
                    className={cn(
                      "inline-flex h-8 items-center rounded-full border px-3 text-body-sm pressable focus-ring",
                      // a chosen reason is the person's selection: the highlight pill
                      on ? "border-transparent bg-highlight font-medium text-highlight-foreground" : "border-input text-foreground hover:border-foreground hover:bg-accent",
                    )}
                  >
                    {reason}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <label className="grid gap-1.5">
            <span className="text-label text-foreground">
              Add a note <span className="font-normal text-muted-foreground">(optional)</span>
            </span>
            <textarea
              data-slot="feedback-comment"
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className={cn(controlClasses, "field-sizing-content max-h-40 min-h-16 resize-none px-3 py-2")}
            />
          </label>
          <div className="flex items-center gap-2">
            <Button type="submit" size="sm" variant="secondary" disabled={!chosen.length && !comment.trim()}>
              Send feedback
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setStage("rating");
                announce("Rating kept without a reason");
              }}
            >
              Skip
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}

interface FeedbackButtonProps extends React.ComponentProps<"button"> {
  pressed: boolean;
  label: string;
}

function FeedbackButton({ pressed, label, className, ...props }: FeedbackButtonProps) {
  return (
    <button
      type="button"
      data-slot="feedback-button"
      aria-pressed={pressed}
      aria-label={label}
      title={label}
      className={cn(
        "grid size-8 place-content-center rounded-full text-muted-foreground pressable focus-ring",
        "hover:bg-accent hover:text-foreground aria-pressed:bg-accent aria-pressed:text-foreground aria-pressed:[&_svg]:fill-current/15",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]]:shrink-0 [&_[data-icon]:not([class*='size-'])]:size-4 [&_img]:size-4",
        className,
      )}
      {...props}
    />
  );
}
