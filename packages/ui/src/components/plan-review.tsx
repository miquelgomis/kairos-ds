"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { StatusGlyph } from "../lib/status.tsx";
import { CloseIcon, GripIcon, PencilIcon, PlusIcon } from "../lib/icons.tsx";
import { Button } from "./button.tsx";
import { Step, StepDescription, StepList, StepTitle } from "./step-list.tsx";

export interface PlanStep {
  id: string;
  title: string;
  /** Optional mono line: files, tools, amounts. */
  detail?: string;
}

export type PlanStepOrigin = "agent" | "edited" | "added";
export interface ReviewedPlanStep extends PlanStep {
  /** Whether the person changed or added this step. */
  origin: PlanStepOrigin;
}

export type PlanReviewStatus = "reviewing" | "approved" | "rejected";

export interface PlanReviewProps extends Omit<React.ComponentProps<"section">, "onChange" | "title"> {
  /** The plan as the agent proposed it. */
  steps: readonly PlanStep[];
  status?: PlanReviewStatus;
  /** Heading. Default "Proposed plan". */
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Every edit, with each step's origin. */
  onChange?: (steps: ReviewedPlanStep[]) => void;
  onApprove?: (steps: ReviewedPlanStep[]) => void;
  /** Shows "Ask for a new plan" when set. */
  onReject?: () => void;
  approveLabel?: string;
  /** Who approved, for the record. Default "you". */
  decidedBy?: string;
}

const originTag: Record<PlanStepOrigin, string> = { agent: "", edited: "Edited", added: "Added by you" };

const iconButton =
  "inline-grid size-8 shrink-0 place-content-center rounded-full text-muted-foreground pressable hover:bg-accent hover:text-foreground focus-ring [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5";

/**
 * The agent proposes; the person edits. Steps can be reordered (by drag or
 * keyboard), rewritten, removed and added before the plan is approved, and
 * every change the person made stays marked.
 */
export function PlanReview({
  steps: proposal,
  status = "reviewing",
  title = "Proposed plan",
  description,
  onChange,
  onApprove,
  onReject,
  approveLabel = "Approve plan",
  decidedBy = "you",
  className,
  ...props
}: PlanReviewProps) {
  const id = React.useId();
  const [items, setItems] = React.useState<ReviewedPlanStep[]>(() => proposal.map((s) => ({ ...s, origin: "agent" })));
  const [removed, setRemoved] = React.useState<{ step: ReviewedPlanStep; index: number }[]>([]);
  const [editing, setEditing] = React.useState<string | null>(null);
  const [grabbed, setGrabbed] = React.useState<{ id: string; from: number; snapshot: ReviewedPlanStep[] } | null>(null);
  const [draft, setDraft] = React.useState("");
  const listRef = React.useRef<HTMLOListElement>(null);
  const focusTarget = React.useRef<string | null>(null);
  const dragging = React.useRef<string | null>(null);

  const commit = (next: ReviewedPlanStep[]) => {
    setItems(next);
    onChange?.(next);
  };

  React.useLayoutEffect(() => {
    if (!focusTarget.current) return;
    const el = listRef.current?.closest("[data-slot=plan-review]")?.querySelector<HTMLElement>(`[data-focus-key="${focusTarget.current}"]`);
    focusTarget.current = null;
    el?.focus();
  });

  const move = (stepId: string, to: number) => {
    const from = items.findIndex((s) => s.id === stepId);
    if (from < 0 || to < 0 || to >= items.length || to === from) return false;
    const next = [...items];
    const [step] = next.splice(from, 1);
    next.splice(to, 0, step!);
    focusTarget.current = `handle-${stepId}`;
    commit(next);
    return true;
  };

  const remove = (index: number) => {
    const step = items[index];
    if (!step) return;
    const next = items.filter((_, i) => i !== index);
    setRemoved((r) => [...r, { step, index }]);
    const neighbour = next[index] ?? next[index - 1];
    focusTarget.current = neighbour ? `handle-${neighbour.id}` : "add";
    commit(next);
    announce(`Removed step: ${step.title}. Undo is available.`);
  };

  const undo = () => {
    const last = removed.at(-1);
    if (!last) return;
    const next = [...items];
    next.splice(Math.min(last.index, next.length), 0, last.step);
    setRemoved((r) => r.slice(0, -1));
    focusTarget.current = `handle-${last.step.id}`;
    commit(next);
    announce(`Restored step: ${last.step.title}`);
  };

  const saveEdit = (stepId: string, text: string) => {
    const value = text.trim();
    setEditing(null);
    focusTarget.current = `edit-${stepId}`;
    const step = items.find((s) => s.id === stepId);
    if (!step || !value || value === step.title) return;
    commit(items.map((s) => (s.id === stepId ? { ...s, title: value, origin: s.origin === "added" ? "added" : "edited" } : s)));
  };

  const add = () => {
    const value = draft.trim();
    if (!value) return;
    commit([...items, { id: `added-${Date.now().toString(36)}-${items.length}`, title: value, origin: "added" }]);
    setDraft("");
    announce(`Added step ${items.length + 1}: ${value}`);
  };

  const agentOrder = items.filter((s) => s.origin !== "added").map((s) => s.id);
  const proposalOrder = proposal.map((s) => s.id).filter((pid) => agentOrder.includes(pid));
  const reordered = agentOrder.join() !== proposalOrder.join();
  const edited = items.filter((s) => s.origin === "edited").length;
  const added = items.filter((s) => s.origin === "added").length;
  const changes = [
    edited ? `${edited} edited` : "",
    added ? `${added} added` : "",
    removed.length ? `${removed.length} removed` : "",
    reordered ? "reordered" : "",
  ].filter(Boolean);

  const onHandleKey = (event: React.KeyboardEvent, step: ReviewedPlanStep, index: number) => {
    const n = items.length;
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (grabbed) {
        setGrabbed(null);
        announce(`Dropped ${step.title} at position ${index + 1} of ${n}.`);
      } else {
        setGrabbed({ id: step.id, from: index, snapshot: items });
        announce(`Picked up ${step.title}, position ${index + 1} of ${n}. Use the arrow keys to move, Space to drop, Escape to cancel.`);
      }
      return;
    }
    if (event.key === "Escape" && grabbed) {
      event.preventDefault();
      focusTarget.current = `handle-${step.id}`;
      commit(grabbed.snapshot);
      setGrabbed(null);
      announce(`Cancelled. ${step.title} is back at position ${grabbed.from + 1}.`);
      return;
    }
    const direct = event.altKey && !grabbed;
    if ((grabbed || direct) && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      event.preventDefault();
      const to = event.key === "ArrowUp" ? index - 1 : index + 1;
      if (move(step.id, to)) announce(`${step.title}, position ${to + 1} of ${n}.`);
    }
  };

  const titleId = `${id}-title`;
  const instructionsId = `${id}-instructions`;

  if (status !== "reviewing") {
    return (
      <section data-slot="plan-review" data-status={status} aria-labelledby={titleId} className={cn("grid gap-3", className)} {...props}>
        <h3 id={titleId} className="font-display text-heading-4">{title}</h3>
        <StepList>
          {items.map((s) => (
            <Step key={s.id} status={status === "approved" ? "pending" : "cancelled"} data-origin={s.origin}>
              <StepTitle>
                {s.title}
                {s.origin !== "agent" ? <span className="inline-flex h-5 items-center rounded-full bg-foreground/10 px-2 align-middle text-caption font-medium text-muted-foreground ml-2">{originTag[s.origin]}</span> : null}
              </StepTitle>
              {s.detail ? <StepDescription>{s.detail}</StepDescription> : null}
            </Step>
          ))}
        </StepList>
        <p data-slot="plan-review-record" className="flex flex-wrap items-center gap-x-1 text-caption text-muted-foreground animate-morph">
          <StatusGlyph status={status === "approved" ? "success" : "cancelled"} label="" className="mr-1" />
          <span className="text-foreground">{status === "approved" ? `Approved by ${decidedBy}` : "Sent back for a new plan"}</span>
          {changes.length ? ` · ${changes.join(" · ")}` : " · as proposed"}
        </p>
      </section>
    );
  }

  return (
    <section
      data-slot="plan-review"
      data-status={status}
      aria-labelledby={titleId}
      className={cn("grid gap-4 rounded-2xl border-2 border-moment-border bg-moment-muted p-4 shadow-sm animate-snap-in sm:p-5", className)}
      {...props}
    >
      <header data-slot="plan-review-header" className="grid gap-1">
        <p className="flex items-center gap-2 text-overline text-foreground">
          <StatusGlyph status="waiting" label="" />
          Review the plan
        </p>
        <h3 id={titleId} className="font-display text-heading-3 text-balance">{title}</h3>
        {description ? <p className="max-w-prose text-body-sm text-muted-foreground">{description}</p> : null}
      </header>
      <p id={instructionsId} className="sr-only">
        Press Space to pick up a step, the arrow keys to move it, Space to drop it and Escape to cancel. Alt plus an arrow key moves a step directly.
      </p>
      <ol
        ref={listRef}
        data-slot="plan-review-list"
        className="grid gap-1"
        onPointerMove={(event) => {
          if (!dragging.current) return;
          const rows = [...(listRef.current?.querySelectorAll<HTMLElement>("[data-slot=plan-review-step]") ?? [])];
          const to = rows.findIndex((row) => {
            const r = row.getBoundingClientRect();
            return event.clientY < r.top + r.height / 2;
          });
          move(dragging.current, to === -1 ? rows.length - 1 : to);
        }}
        onPointerUp={() => {
          if (dragging.current) setGrabbed(null);
          dragging.current = null;
        }}
      >
        {items.map((step, index) => {
          const isGrabbed = grabbed?.id === step.id;
          return (
            <li
              key={step.id}
              data-slot="plan-review-step"
              data-origin={step.origin}
              data-state={isGrabbed ? "grabbed" : undefined}
              className={cn(
                "grid grid-cols-[auto_1.5rem_minmax(0,1fr)_auto] items-center gap-x-2 rounded-xl border border-border bg-card py-1.5 pr-1 pl-1 transition-[background-color,box-shadow,translate] motion-layout",
                isGrabbed && "-translate-y-0.5 border-foreground shadow-md",
              )}
            >
              <button
                type="button"
                data-slot="plan-review-handle"
                data-focus-key={`handle-${step.id}`}
                aria-label={`Move step ${index + 1}: ${step.title}`}
                aria-describedby={instructionsId}
                aria-pressed={isGrabbed}
                onKeyDown={(event) => onHandleKey(event, step, index)}
                onBlur={(event) => {
                  // Tabbing away drops the step where it is. Reordering can blur with no related target: ignore that.
                  if (isGrabbed && !dragging.current && event.relatedTarget) setGrabbed(null);
                }}
                onPointerDown={(event) => {
                  if (event.button !== 0) return;
                  event.preventDefault();
                  event.currentTarget.setPointerCapture?.(event.pointerId);
                  dragging.current = step.id;
                  setGrabbed({ id: step.id, from: index, snapshot: items });
                }}
                className={cn(iconButton, "cursor-grab touch-none active:cursor-grabbing", isGrabbed && "bg-foreground text-background hover:bg-foreground hover:text-background")}
              >
                <GripIcon aria-hidden="true" />
              </button>
              <span aria-hidden="true" className="text-center font-mono text-caption tabular-nums text-muted-foreground">{index + 1}</span>
              {editing === step.id ? (
                <input
                  data-slot="plan-review-edit-input"
                  aria-label={`Edit step ${index + 1}`}
                  defaultValue={step.title}
                  autoFocus
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      saveEdit(step.id, event.currentTarget.value);
                    } else if (event.key === "Escape") {
                      event.preventDefault();
                      event.stopPropagation();
                      setEditing(null);
                      focusTarget.current = `edit-${step.id}`;
                    }
                  }}
                  onBlur={(event) => {
                    if (editing === step.id) saveEdit(step.id, event.currentTarget.value);
                  }}
                  className="h-9 w-full min-w-0 rounded-lg border border-ring bg-background px-3 text-body-sm outline-2 outline-offset-2 outline-ring"
                />
              ) : (
                <span className="grid min-w-0">
                  <span className="text-body-sm font-medium">
                    {step.title}
                    {step.origin !== "agent" ? (
                      <span data-slot="plan-review-origin" className="inline-flex h-5 items-center rounded-full bg-foreground/10 px-2 align-middle text-caption font-medium text-muted-foreground ml-2">{originTag[step.origin]}</span>
                    ) : null}
                  </span>
                  {step.detail ? <span className="truncate text-caption text-muted-foreground">{step.detail}</span> : null}
                </span>
              )}
              <span className="flex items-center">
                <button
                  type="button"
                  data-slot="plan-review-edit"
                  data-focus-key={`edit-${step.id}`}
                  aria-label={`Edit step ${index + 1}: ${step.title}`}
                  onClick={() => setEditing(step.id)}
                  className={iconButton}
                >
                  <PencilIcon aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-slot="plan-review-remove"
                  aria-label={`Remove step ${index + 1}: ${step.title}`}
                  onClick={() => remove(index)}
                  className={iconButton}
                >
                  <CloseIcon aria-hidden="true" />
                </button>
              </span>
            </li>
          );
        })}
      </ol>
      <form
        data-slot="plan-review-add"
        className="flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          add();
        }}
      >
        <PlusIcon aria-hidden="true" className="ml-3 size-4 shrink-0 text-muted-foreground" />
        <input
          data-focus-key="add"
          aria-label="Add a step"
          placeholder="Add a step"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          className="h-9 min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-3 text-body-sm placeholder:text-muted-foreground transition-[border-color] motion-hover hover:border-input focus-visible:border-ring focus-visible:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
        {draft.trim() ? <Button type="submit" size="sm" variant="outline">Add</Button> : null}
      </form>
      <footer data-slot="plan-review-footer" className="flex flex-wrap items-center gap-2 pt-1">
        <Button data-slot="plan-review-approve" onClick={() => onApprove?.(items)} disabled={items.length === 0}>
          {approveLabel}
        </Button>
        {onReject ? (
          <Button data-slot="plan-review-reject" variant="ghost" onClick={onReject}>
            Ask for a new plan
          </Button>
        ) : null}
        <p className="flex w-full flex-wrap items-center gap-2 text-caption text-muted-foreground sm:ml-auto sm:w-auto">
          {changes.length ? <span>Your changes: {changes.join(" · ")}</span> : <span>As proposed</span>}
          {removed.length ? (
            <button
              type="button"
              data-slot="plan-review-undo"
              onClick={undo}
              className="rounded-xs font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:decoration-[3px] focus-ring"
            >
              Undo remove
            </button>
          ) : null}
        </p>
      </footer>
    </section>
  );
}
