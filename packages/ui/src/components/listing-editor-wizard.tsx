"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { Button } from "./button.tsx";

export interface WizardStep {
  id: string;
  /** Read by screen readers on arrival and shown in the step heading. */
  title: string;
  /** Steps sharing a phase fill one segment of the progress bar ("About your place", "Make it stand out", "Finish"). */
  phase?: string;
  /** Return an error message to block Next, or null when the step is complete. */
  validate?: () => string | null;
}

export interface ListingEditorWizardLabels {
  back: string;
  next: string;
  finish: string;
  saveExit: string;
  saved: string;
  /** Shown and announced when onSaveExit rejects: the person stays in the wizard. */
  saveFailed: string;
  /** Shown and announced when onFinish rejects. */
  finishFailed: string;
  progress: (step: number, total: number) => string;
}

export const defaultWizardLabels: ListingEditorWizardLabels = {
  back: "Back",
  next: "Next",
  finish: "Publish",
  saveExit: "Save & exit",
  saved: "Saved",
  saveFailed: "Couldn't save your draft. Try again.",
  finishFailed: "Couldn't publish. Try again.",
  progress: (s, t) => `Step ${s} of ${t}`,
};

interface WizardContextValue {
  currentId: string;
  stepIndex: number;
  steps: readonly WizardStep[];
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}

const WizardContext = React.createContext<WizardContextValue | null>(null);

export interface ListingEditorWizardProps extends Omit<React.ComponentProps<"div">, "onChange"> {
  steps: readonly WizardStep[];
  /** Controlled current step id. Resume where the person left by passing the saved one. */
  step?: string;
  defaultStep?: string;
  onStepChange?: (id: string) => void;
  /** Persist the draft and leave. The button shows "Saved" while you resolve. */
  onSaveExit?: () => void | Promise<void>;
  onFinish?: () => void | Promise<void>;
  /** Brand or logo at the start of the header. */
  brand?: React.ReactNode;
  /** Extra header actions ("Questions?"). */
  headerActions?: React.ReactNode;
  /** "fullscreen" fills the viewport (the real flow); "contained" fits a parent (previews). Default "fullscreen". */
  layout?: "fullscreen" | "contained";
  labels?: Partial<ListingEditorWizardLabels>;
}

/**
 * The shell of a long creation flow: a header with save-and-exit, one step
 * at a time, and a footer with a phased progress bar and Back / Next. Steps
 * validate before moving on; the step heading takes focus on arrival.
 */
export function ListingEditorWizard({
  steps,
  step: stepProp,
  defaultStep,
  onStepChange,
  onSaveExit,
  onFinish,
  brand,
  headerActions,
  layout = "fullscreen",
  labels: labelsProp,
  className,
  children,
  ...props
}: ListingEditorWizardProps) {
  const labels = { ...defaultWizardLabels, ...labelsProp };
  const [internal, setInternal] = React.useState(defaultStep ?? steps[0]?.id ?? "");
  const current = stepProp ?? internal;
  const stepIndex = Math.max(0, steps.findIndex((s) => s.id === current));
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState<"save" | "finish" | null>(null);
  const headingRef = React.useRef<HTMLHeadingElement | null>(null);
  const moved = React.useRef(false);
  const errorId = React.useId();

  const go = (index: number) => {
    const target = steps[index];
    if (!target) return;
    setError(null);
    moved.current = true;
    if (stepProp === undefined) setInternal(target.id);
    onStepChange?.(target.id);
  };

  // Focus and speak only when the step changes; the wording is read live.
  const stepText = React.useRef("");
  React.useLayoutEffect(() => {
    stepText.current = `${labels.progress(stepIndex + 1, steps.length)}: ${steps[stepIndex]?.title ?? ""}`;
  });
  React.useEffect(() => {
    if (!moved.current) return;
    headingRef.current?.focus();
    announce(stepText.current);
  }, [current]);

  const next = async () => {
    const problem = steps[stepIndex]?.validate?.() ?? null;
    if (problem) {
      setError(problem);
      announce(problem, "assertive");
      return;
    }
    if (stepIndex === steps.length - 1) {
      setBusy("finish");
      try {
        await onFinish?.();
      } catch {
        setError(labels.finishFailed);
        announce(labels.finishFailed, "assertive");
      } finally {
        setBusy(null);
      }
      return;
    }
    go(stepIndex + 1);
  };

  // Phases: each one fills a segment in proportion to its steps done.
  const phases = React.useMemo(() => {
    const list: { name: string; total: number; first: number }[] = [];
    steps.forEach((s, i) => {
      const name = s.phase ?? "";
      const last = list[list.length - 1];
      if (last && last.name === name) last.total++;
      else list.push({ name, total: 1, first: i });
    });
    return list;
  }, [steps]);

  return (
    <WizardContext value={{ currentId: current, stepIndex, steps, headingRef }}>
      <div
        data-slot="listing-editor-wizard"
        data-step={current}
        className={cn("flex flex-col bg-background text-foreground", layout === "fullscreen" ? "fixed inset-0 z-modal" : "relative min-h-[32rem]", className)}
        {...props}
      >
        <header data-slot="listing-editor-wizard-header" className="flex h-16 shrink-0 items-center justify-between gap-3 px-5 sm:px-8">
          <div className="min-w-0">{brand}</div>
          <div className="flex items-center gap-2">
            {headerActions}
            {onSaveExit ? (
              <Button
                variant="outline"
                size="sm"
                pending={busy === "save"}
                onClick={async () => {
                  setBusy("save");
                  try {
                    await onSaveExit();
                    announce(labels.saved);
                  } catch {
                    // A rejected save never reads as saved: say so and stay on the step.
                    setError(labels.saveFailed);
                    announce(labels.saveFailed, "assertive");
                  } finally {
                    setBusy(null);
                  }
                }}
              >
                {labels.saveExit}
              </Button>
            ) : null}
          </div>
        </header>

        <div data-slot="listing-editor-wizard-body" className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-10">
          <div className="mx-auto w-full max-w-2xl">{children}</div>
        </div>

        <footer data-slot="listing-editor-wizard-footer" className="shrink-0 bg-background">
          <div
            role="progressbar"
            aria-label={labels.progress(stepIndex + 1, steps.length)}
            aria-valuemin={1}
            aria-valuemax={steps.length}
            aria-valuenow={stepIndex + 1}
            aria-valuetext={labels.progress(stepIndex + 1, steps.length)}
            className="flex h-1.5 gap-1.5"
          >
            {phases.map((p) => {
              const done = Math.min(p.total, Math.max(0, stepIndex - p.first + 1));
              return (
                <span key={`${p.name}-${p.first}`} data-slot="listing-editor-wizard-phase" title={p.name || undefined} className="relative h-full flex-1 overflow-hidden bg-foreground/15">
                  <span className="absolute inset-y-0 start-0 bg-foreground transition-[width] motion-layout" style={{ width: `${(done / p.total) * 100}%` }} />
                </span>
              );
            })}
          </div>
          <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-8">
            <Button variant="link" disabled={stepIndex === 0} onClick={() => go(stepIndex - 1)} className={cn(stepIndex === 0 && "invisible")}>
              {labels.back}
            </Button>
            {error ? (
              <p id={errorId} className="min-w-0 flex-1 truncate text-center text-body-sm text-destructive">
                {error}
              </p>
            ) : (
              <span className="hidden text-caption text-muted-foreground tabular-nums sm:block">{labels.progress(stepIndex + 1, steps.length)}</span>
            )}
            <Button size="lg" onClick={next} pending={busy === "finish"} aria-describedby={error ? errorId : undefined}>
              {stepIndex === steps.length - 1 ? labels.finish : labels.next}
            </Button>
          </div>
        </footer>
      </div>
    </WizardContext>
  );
}

export interface ListingEditorWizardStepProps extends Omit<React.ComponentProps<"section">, "title"> {
  /** Matches a WizardStep id. Only the current step renders. */
  id: string;
  /** Visible heading. Default: the step's title. */
  title?: React.ReactNode;
  description?: React.ReactNode;
}

/** One step's content. Its heading takes focus when the step arrives. */
export function ListingEditorWizardStep({ id, title, description, className, children, ...props }: ListingEditorWizardStepProps) {
  const ctx = React.useContext(WizardContext);
  if (!ctx || ctx.currentId !== id) return null;
  const { headingRef } = ctx;
  const step = ctx.steps.find((s) => s.id === id);
  return (
    <section data-slot="listing-editor-wizard-step" data-step={id} className={cn("flex animate-fade-in flex-col gap-6", className)} {...props}>
      <div className="flex flex-col gap-2">
        <h2 ref={headingRef} tabIndex={-1} className="font-display text-heading-2 text-balance outline-none">
          {title ?? step?.title}
        </h2>
        {description ? <p className="max-w-[60ch] text-body text-pretty text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}
