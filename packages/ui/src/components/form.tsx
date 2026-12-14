"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { OctagonAlertIcon } from "../lib/icons.tsx";

export interface FormProps extends Omit<React.ComponentProps<"form">, "onSubmit"> {
  /**
   * Runs on submit. May return a promise (react-hook-form's handleSubmit
   * does). When it settles, if any control is aria-invalid the first one
   * takes focus and the count is announced.
   */
  onSubmit?: (event: React.FormEvent<HTMLFormElement>) => unknown;
  /** Turn off the focus-first-error behaviour. */
  focusFirstInvalid?: boolean;
}

/**
 * A native form with Kairos's validation behaviour, and nothing else:
 * no state, no schema, no library. Pair it with Field (which wires
 * aria-invalid and the error text) and any validation you like.
 */
export function Form({ className, onSubmit, focusFirstInvalid = true, noValidate = true, ...props }: FormProps) {
  const [pending, setPending] = React.useState(false);
  return (
    <form
      data-slot="form"
      data-state={pending ? "submitting" : "idle"}
      noValidate={noValidate}
      aria-busy={pending || undefined}
      className={cn("grid gap-5", className)}
      onSubmit={async (event) => {
        const form = event.currentTarget;
        if (!onSubmit) return;
        const result = onSubmit(event);
        if (result instanceof Promise) {
          setPending(true);
          try {
            await result;
          } finally {
            setPending(false);
          }
        }
        if (!focusFirstInvalid) return;
        // Let React commit the error state before reading it.
        requestAnimationFrame(() => {
          const invalid = form.querySelectorAll<HTMLElement>("[aria-invalid=true]");
          const first = invalid[0];
          if (!first) return;
          first.focus();
          announce(`${invalid.length} ${invalid.length === 1 ? "field needs" : "fields need"} attention.`, "assertive");
        });
      }}
      {...props}
    />
  );
}

export interface FormSectionProps extends React.ComponentProps<"fieldset"> {
  /** Section heading, rendered as the fieldset legend. */
  legend?: React.ReactNode;
  description?: React.ReactNode;
}

/** A titled group of fields: a fieldset, so the legend names the group for assistive tech. */
export function FormSection({ className, legend, description, children, ...props }: FormSectionProps) {
  const id = React.useId();
  return (
    <fieldset
      data-slot="form-section"
      aria-describedby={description ? `${id}-description` : undefined}
      className={cn("grid min-w-0 gap-4 disabled:opacity-60", className)}
      {...props}
    >
      {legend && <legend data-slot="form-section-legend" className="mb-1 font-display text-heading-4 text-balance">{legend}</legend>}
      {description && (
        <p id={`${id}-description`} data-slot="form-section-description" className="text-body-sm text-pretty text-muted-foreground">
          {description}
        </p>
      )}
      {children}
    </fieldset>
  );
}

/** The row of actions at the end of a form. Primary action last. */
export function FormActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="form-actions"
      className={cn("flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end", className)}
      {...props}
    />
  );
}

export interface FormErrorSummaryItem {
  /** The control's `name` (or id). Clicking the message focuses it. */
  target?: string;
  message: string;
}

export interface FormErrorSummaryProps extends Omit<React.ComponentProps<"div">, "title"> {
  errors: readonly FormErrorSummaryItem[];
  title?: React.ReactNode;
}

/**
 * Every error in one place, each a link to its field. Renders nothing while
 * there are no errors. Use for long forms and server-side errors.
 */
export function FormErrorSummary({ className, errors, title, ...props }: FormErrorSummaryProps) {
  if (errors.length === 0) return null;
  const focusTarget = (event: React.MouseEvent<HTMLAnchorElement>, target: string) => {
    const root = event.currentTarget.closest("form") ?? document;
    const el =
      root.querySelector<HTMLElement>(`[name="${target}"]:not([type=hidden])`) ??
      document.getElementById(target);
    if (!el) return;
    event.preventDefault();
    el.focus();
    el.scrollIntoView({ block: "center" });
  };
  return (
    <div
      data-slot="form-error-summary"
      role="alert"
      className={cn("grid gap-2 rounded-2xl border border-destructive bg-destructive/10 p-4 animate-snap-in", className)}
      {...props}
    >
      <p className="flex items-center gap-2 text-label text-foreground">
        <OctagonAlertIcon aria-hidden className="size-4 shrink-0 text-destructive" />
        {title ?? `${errors.length} ${errors.length === 1 ? "problem" : "problems"} to fix`}
      </p>
      <ul className="grid gap-1 ps-6 text-body-sm">
        {errors.map((error, i) => (
          <li key={`${error.target ?? ""}-${i}`}>
            {error.target ? (
              <a
                href={`#${error.target}`}
                onClick={(event) => focusTarget(event, error.target!)}
                className="rounded-xs text-foreground underline decoration-destructive/60 decoration-2 underline-offset-4 transition-[text-decoration-color] motion-hover hover:decoration-destructive focus-ring"
              >
                {error.message}
              </a>
            ) : (
              error.message
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
