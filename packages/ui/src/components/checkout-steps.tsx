"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperSeparator,
  StepperText,
  StepperTitle,
  StepperTrigger,
  type StepStatus,
} from "./stepper.tsx";

export interface CheckoutStep {
  id: string;
  label: string;
  /** Short line under the label once the step is complete: "2 items", "Standard". */
  summary?: string;
}

export interface CheckoutStepsLabels {
  /** Name of the nav when no aria-label is given. */
  title: string;
  /** Name of the step list. */
  steps: string;
  /** Small screens: "Step 2 of 4". */
  position: (current: number, total: number) => string;
  /** Read before each step's title. */
  status: Partial<Record<StepStatus, string>>;
}

export const defaultCheckoutStepsLabels: CheckoutStepsLabels = {
  title: "Checkout progress",
  steps: "Steps",
  position: (current, total) => `Step ${current} of ${total}`,
  status: {},
};

export interface CheckoutStepsProps extends Omit<React.ComponentProps<"nav">, "onChange"> {
  steps: readonly CheckoutStep[];
  /** Id of the step the shopper is on. */
  current: string;
  /** Go back to a completed step. Steps ahead are never clickable: they have not been reached. */
  onStepChange?: (id: string) => void;
  /** Mark a step that needs attention (e.g. payment declined). */
  errorStep?: string;
  /** Every string, for translation. */
  labels?: Partial<CheckoutStepsLabels>;
}

/**
 * Where the shopper is in checkout. Completed steps are links back; the
 * current one carries aria-current="step"; steps ahead are plain text. On
 * small screens it collapses to "Step 2 of 4 · Shipping".
 */
export function CheckoutSteps({
  steps,
  current,
  onStepChange,
  errorStep,
  className,
  "aria-label": labelProp,
  labels: labelsProp,
  ...props
}: CheckoutStepsProps) {
  const labels = { ...defaultCheckoutStepsLabels, ...labelsProp };
  const label = labelProp ?? labels.title;
  // An id that matches no step marks none as current (and none complete) rather than claiming step 1.
  const currentIndex = steps.findIndex((s) => s.id === current);
  const currentStep = currentIndex >= 0 ? steps[currentIndex] : undefined;
  return (
    <nav data-slot="checkout-steps" aria-label={label} className={cn("w-full", className)} {...props}>
      {currentStep ? (
        <p data-slot="checkout-steps-compact" className="flex items-baseline gap-2 text-body-sm sm:hidden">
          <span className="text-caption text-muted-foreground tabular-nums">{labels.position(currentIndex + 1, steps.length)}</span>
          <span aria-hidden="true" className="text-muted-foreground">·</span>
          <span className="font-semibold">{currentStep.label}</span>
        </p>
      ) : null}
      <Stepper
        value={currentIndex + 1}
        onValueChange={onStepChange ? (step) => onStepChange(steps[step - 1]!.id) : undefined}
        aria-label={labels.steps}
        labels={{ status: labels.status }}
        className="max-sm:hidden"
      >
        {steps.map((step, i) => {
          const n = i + 1;
          const ahead = n > currentIndex + 1;
          return (
            <StepperItem
              key={step.id}
              step={n}
              disabled={ahead || n === currentIndex + 1}
              status={errorStep === step.id ? "error" : undefined}
              data-slot="checkout-step"
            >
              <StepperTrigger>
                <StepperIndicator />
                <StepperText>
                  <StepperTitle>{step.label}</StepperTitle>
                  {n <= currentIndex && step.summary ? (
                    <span className="block text-caption text-muted-foreground">{step.summary}</span>
                  ) : null}
                </StepperText>
              </StepperTrigger>
              <StepperSeparator />
            </StepperItem>
          );
        })}
      </Stepper>
    </nav>
  );
}
