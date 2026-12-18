"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { CheckIcon } from "../lib/icons.tsx";

export type StepStatus = "complete" | "current" | "upcoming" | "error";

export interface StepperLabels {
  /** Accessible name of the list when no aria-label is given. */
  title: string;
  /** Read before each step's title: "Completed:". */
  status: Record<StepStatus, string>;
}

export const defaultStepperLabels: StepperLabels = {
  title: "Progress",
  status: {
    complete: "Completed",
    current: "Current step",
    upcoming: "Not started",
    error: "Needs attention",
  },
};

type StepperContextValue = {
  value: number;
  orientation: "horizontal" | "vertical";
  onValueChange?: (step: number) => void;
  status: Record<StepStatus, string>;
};
const StepperContext = React.createContext<StepperContextValue>({ value: 1, orientation: "horizontal", status: defaultStepperLabels.status });

type StepperItemContextValue = { step: number; status: StepStatus; disabled: boolean; clickable: boolean };
const StepperItemContext = React.createContext<StepperItemContextValue>({
  step: 1,
  status: "upcoming",
  disabled: false,
  clickable: false,
});

export function useStepperItem(): StepperItemContextValue {
  return React.useContext(StepperItemContext);
}

export interface StepperProps extends Omit<React.ComponentProps<"ol">, "onChange"> {
  /** The current step, 1-based. Steps before it are complete; after it, upcoming. */
  value?: number;
  defaultValue?: number;
  /** Pass it to let people jump between steps; triggers become buttons. */
  onValueChange?: (step: number) => void;
  orientation?: "horizontal" | "vertical";
  /** Every string, for translation. */
  labels?: { title?: string; status?: Partial<Record<StepStatus, string>> };
}

/** Progress through a known sequence of steps: checkouts, onboarding, setup wizards. */
export function Stepper({
  value: valueProp,
  defaultValue = 1,
  onValueChange,
  orientation = "horizontal",
  className,
  "aria-label": labelProp,
  labels: labelsProp,
  ...props
}: StepperProps) {
  const label = labelProp ?? labelsProp?.title ?? defaultStepperLabels.title;
  const { complete, current, upcoming, error } = { ...defaultStepperLabels.status, ...labelsProp?.status };
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const value = valueProp ?? uncontrolled;
  const change = React.useMemo(
    () =>
      onValueChange
        ? (step: number) => {
            if (valueProp === undefined) setUncontrolled(step);
            onValueChange(step);
          }
        : undefined,
    [onValueChange, valueProp],
  );
  const ctx = React.useMemo(
    () => ({ value, orientation, onValueChange: change, status: { complete, current, upcoming, error } }),
    [value, orientation, change, complete, current, upcoming, error],
  );
  return (
    <StepperContext.Provider value={ctx}>
      <ol
        data-slot="stepper"
        data-orientation={orientation}
        aria-label={label}
        className={cn(
          "group/stepper flex w-full",
          orientation === "horizontal" ? "flex-row items-start" : "flex-col",
          className,
        )}
        {...props}
      />
    </StepperContext.Provider>
  );
}

export interface StepperItemProps extends React.ComponentProps<"li"> {
  /** 1-based position. */
  step: number;
  /** Override the derived status, e.g. "error" for a step that failed validation. */
  status?: StepStatus;
  disabled?: boolean;
}

export function StepperItem({ step, status: statusProp, disabled = false, className, ...props }: StepperItemProps) {
  const { value, orientation, onValueChange } = React.useContext(StepperContext);
  const status: StepStatus = statusProp ?? (step < value ? "complete" : step === value ? "current" : "upcoming");
  const ctx = React.useMemo(
    () => ({ step, status, disabled, clickable: Boolean(onValueChange) && !disabled }),
    [step, status, disabled, onValueChange],
  );
  return (
    <StepperItemContext.Provider value={ctx}>
      <li
        data-slot="stepper-item"
        data-status={status}
        data-disabled={disabled || undefined}
        aria-current={step === value ? "step" : undefined}
        className={cn(
          "group/step relative",
          orientation === "horizontal"
            ? "flex min-w-0 flex-1 items-start gap-2"
            : "grid grid-cols-[2rem_1fr] gap-x-3 pb-6 last:pb-0",
          className,
        )}
        {...props}
      />
    </StepperItemContext.Provider>
  );
}

/** Wraps indicator and text. A button when the stepper is navigable, otherwise inert. */
export function StepperTrigger({ className, children, onClick, ...props }: React.ComponentProps<"button">) {
  const { onValueChange, orientation } = React.useContext(StepperContext);
  const { step, clickable, disabled } = React.useContext(StepperItemContext);
  const classes = cn(
    "flex items-start gap-3 rounded-xl text-start outline-none",
    orientation === "horizontal" ? "flex-col items-center text-center sm:flex-row sm:items-start sm:text-start" : "col-span-2 grid grid-cols-[2rem_1fr] gap-x-3 gap-y-0",
    className,
  );
  if (!clickable) {
    return (
      <div data-slot="stepper-trigger" data-disabled={disabled || undefined} className={classes}>
        {children}
      </div>
    );
  }
  return (
    <button
      data-slot="stepper-trigger"
      type="button"
      className={cn(
        classes,
        "group/trigger cursor-pointer focus-ring",
      )}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) onValueChange?.(step);
      }}
      {...props}
    >
      {children}
    </button>
  );
}

export interface StepperIndicatorProps extends React.ComponentProps<"span"> {
  /** Replaces the number for upcoming and current steps. Complete shows a check; error shows "!". */
  icon?: React.ReactNode;
}

export function StepperIndicator({ className, icon, children, ...props }: StepperIndicatorProps) {
  const { step, status } = React.useContext(StepperItemContext);
  const statusText = React.useContext(StepperContext).status;
  let glyph: React.ReactNode = children ?? icon ?? step;
  if (status === "complete") glyph = <CheckIcon className="size-4 animate-snap-in" />;
  if (status === "error") glyph = <span aria-hidden="true">!</span>;
  return (
    <span
      data-slot="stepper-indicator"
      data-status={status}
      className={cn(
        "relative z-10 grid size-8 shrink-0 place-content-center rounded-full border-2 bg-card text-caption font-semibold tabular-nums",
        "transition-[background-color,border-color,color] motion-layout",
        // icons from any source: svg, or an icon font / img wrapped in [data-icon]
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_[data-icon]:not([class*='size-'])]:size-4",
        "data-[status=upcoming]:border-foreground/25 data-[status=upcoming]:text-muted-foreground",
        // where the person is now: the pink selected fill
        "data-[status=current]:border-highlight data-[status=current]:bg-highlight data-[status=current]:text-highlight-foreground",
        "data-[status=complete]:border-foreground data-[status=complete]:bg-foreground data-[status=complete]:text-background",
        "data-[status=error]:border-destructive data-[status=error]:bg-destructive data-[status=error]:text-destructive-foreground",
        "group-hover/trigger:data-[status=upcoming]:border-foreground/60 group-hover/trigger:data-[status=upcoming]:text-foreground",
        className,
      )}
      {...props}
    >
      {glyph}
      <span className="sr-only">{`${statusText[status]}:`}</span>
    </span>
  );
}

export function StepperTitle({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="stepper-title"
      className={cn(
        "block text-label text-balance text-foreground group-data-[status=upcoming]/step:text-muted-foreground",
        "group-data-[status=error]/step:text-destructive",
        className,
      )}
      {...props}
    />
  );
}

export function StepperDescription({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="stepper-description" className={cn("block text-caption text-muted-foreground", className)} {...props} />;
}

/** Text column: title and description stacked. */
export function StepperText({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="stepper-text" className={cn("grid gap-0.5 pt-1.5", className)} {...props} />;
}

/** The connecting track. It fills in foreground once the step before it is complete. */
export function StepperSeparator({ className, ...props }: React.ComponentProps<"span">) {
  const { orientation } = React.useContext(StepperContext);
  return (
    <span
      data-slot="stepper-separator"
      aria-hidden="true"
      className={cn(
        "rounded-full bg-foreground/15 transition-colors motion-layout group-data-[status=complete]/step:bg-foreground group-last/step:hidden",
        orientation === "horizontal"
          ? "mt-[0.9375rem] h-0.5 min-w-4 flex-1"
          : "absolute top-10 bottom-2 left-[0.9375rem] w-0.5",
        className,
      )}
      {...props}
    />
  );
}

/** Vertical steppers: content under the step. Rendered only for the step at `value` unless forceMount. */
export function StepperContent({ className, forceMount = false, ...props }: React.ComponentProps<"div"> & { forceMount?: boolean }) {
  const { step } = React.useContext(StepperItemContext);
  const { value } = React.useContext(StepperContext);
  if (!forceMount && step !== value) return null;
  return (
    <div
      data-slot="stepper-content"
      className={cn("col-start-2 pt-3 text-body-sm animate-enter-content", className)}
      {...props}
    />
  );
}
