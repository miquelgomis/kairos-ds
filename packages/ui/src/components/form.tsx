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
  /**
   * Default true: the browser's own validation is off, so `required` or
   * `type="email"` alone stop nothing. Validate in onSubmit (or your schema),
   * or pass noValidate={false} for the browser's bubbles.
   */
  noValidate?: boolean;
  /**
   * When onSubmit throws or its promise rejects (a failed request). The form still leaves
   * the pending state and moves focus to the first invalid field. Default:
   * reportError, so the failure stays visible in the console without an
   * unhandled rejection.
   */
  onSubmitError?: (error: unknown) => void;
  /** Strings, for translation (uses `needAttention`). Defaults in defaultFormLabels. */
  labels?: Partial<FormLabels>;
}

export interface FormLabels {
  /** Announced on a submit that leaves invalid fields (Form). */
  needAttention: (count: number) => string;
  /** Default title of FormErrorSummary; its `title` prop wins. */
  problems: (count: number) => string;
}

export const defaultFormLabels: FormLabels = {
  needAttention: (count) => `${count} ${count === 1 ? "field needs" : "fields need"} attention.`,
  problems: (count) => `${count} ${count === 1 ? "problem" : "problems"} to fix`,
};

const defaultSubmitError = (error: unknown) => {
  if (typeof reportError === "function") reportError(error);
  else console.error(error);
};

/**
 * A native form with Kairos's validation behaviour, and nothing else:
 * no state, no schema, no library. Pair it with Field (which wires
 * aria-invalid and the error text) and any validation you like.
 *
 * While an async onSubmit or a function `action` (a server action) runs,
 * the form is busy (data-state="submitting", aria-busy) and ignores further
 * submits: a second click or Enter does not send it twice.
 */
export function Form({
  className,
  onSubmit,
  action,
  focusFirstInvalid = true,
  noValidate = true,
  onSubmitError = defaultSubmitError,
  labels,
  ...props
}: FormProps) {
  const needAttention = labels?.needAttention ?? defaultFormLabels.needAttention;
  const [submitting, setSubmitting] = React.useState(false);
  // An action runs inside a transition, where plain state would only show after it: optimistic state shows at once.
  const [acting, setActing] = React.useOptimistic(false);
  const busy = React.useRef(false);
  const pending = submitting || acting;
  const wrappedAction = React.useMemo(
    () =>
      typeof action === "function"
        ? async (data: FormData) => {
            busy.current = true;
            setActing(true);
            try {
              await action(data);
            } finally {
              busy.current = false;
            }
          }
        : action,
    [action, setActing],
  );
  return (
    <form
      data-slot="form"
      data-state={pending ? "submitting" : "idle"}
      noValidate={noValidate}
      aria-busy={pending || undefined}
      className={cn("grid gap-5", className)}
      action={wrappedAction}
      onSubmit={async (event) => {
        const form = event.currentTarget;
        // Already sending: drop this submit (and the action it would start).
        if (busy.current) {
          event.preventDefault();
          return;
        }
        if (!onSubmit) return;
        let result: unknown;
        try {
          result = onSubmit(event);
        } catch (error) {
          // A synchronous throw is the same failure as a rejected promise.
          event.preventDefault();
          onSubmitError(error);
        }
        if (result instanceof Promise) {
          busy.current = true;
          setSubmitting(true);
          try {
            await result;
          } catch (error) {
            onSubmitError(error);
          } finally {
            busy.current = false;
            setSubmitting(false);
          }
        }
        if (!focusFirstInvalid) return;
        // Let React commit the error state before reading it.
        requestAnimationFrame(() => {
          // A FormErrorSummary with autoFocus takes focus on each submit and is read as an alert.
          const summary = form.querySelector<HTMLElement>("[data-slot=form-error-summary][data-autofocus]");
          if (summary) {
            summary.focus({ preventScroll: true });
            summary.scrollIntoView?.({ block: "start" });
            return;
          }
          const invalid = form.querySelectorAll<HTMLElement>("[aria-invalid=true]");
          if (invalid.length === 0) return;
          // The first invalid control that can take focus: a disabled, hidden or inert one is skipped.
          Array.from(invalid).find(canFocus)?.focus();
          // One field can hold several invalid controls (a DateField's segments): count fields, not controls.
          const fields = new Set(
            Array.from(invalid, (el) => el.closest("[data-slot=field]") ?? el),
          );
          announce(needAttention(fields.size), "assertive");
        });
      }}
      {...props}
    />
  );
}

/** A control that can take focus now: not a hidden input, not disabled, not inside [hidden] or [inert], and rendered. */
function canFocus(el: HTMLElement): boolean {
  if (el.matches("input[type=hidden], :disabled") || el.closest("[hidden], [inert]")) return false;
  if (typeof el.checkVisibility === "function") return el.checkVisibility({ visibilityProperty: true });
  return true;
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
  /** The control's `name` (or id). Clicking the message focuses it. Names like `items[0].email` work. */
  target?: string;
  message: string;
  /** Where the field lives in a multi-step form (a step number or id), passed to onNavigate. */
  step?: string | number;
}

export interface FormErrorSummaryProps extends Omit<React.ComponentProps<"div">, "title"> {
  errors: readonly FormErrorSummaryItem[];
  title?: React.ReactNode;
  /**
   * Move focus to the summary whenever a new errors list arrives (each
   * submit), as GOV.UK does. Form then leaves focus alone. Default false.
   */
  autoFocus?: boolean;
  /**
   * Called before a link focuses its field: open the step, tab or section
   * that holds it. Focus follows once the field is in the page (a few frames
   * are allowed for it to render). Return false to handle focus yourself.
   */
  onNavigate?: (error: FormErrorSummaryItem) => void | boolean | Promise<void | boolean>;
  /** Heading level of the title. Default 2. */
  headingLevel?: 2 | 3 | 4;
  /** Strings, for translation (uses `problems`). title wins. Defaults in defaultFormLabels. */
  labels?: Partial<FormLabels>;
}

/** A string for the summary's content signature; never throws on odd values (a React node as message). */
function signaturePart(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? String(value) : value == null ? "" : typeof value;
}

function followHash(target: string) {
  window.location.hash = target;
}

function findControl(root: ParentNode, target: string): HTMLElement | null {
  const escaped = typeof CSS !== "undefined" && CSS.escape ? CSS.escape(target) : target.replace(/["\\]/g, "\\$&");
  return (
    root.querySelector<HTMLElement>(`[name="${escaped}"]:not([type=hidden])`) ??
    document.getElementById(target)
  );
}

/** Focus a control once it exists (a step may still be rendering), for up to ~10 frames. */
function focusWhenReady(root: ParentNode, target: string, tries = 10) {
  const el = findControl(root, target);
  if (el) {
    el.focus();
    el.scrollIntoView?.({ block: "center" });
    return;
  }
  if (tries > 0) requestAnimationFrame(() => focusWhenReady(root, target, tries - 1));
}

/**
 * Every error in one place, each a link to its field. Renders nothing while
 * there are no errors. Use for long forms, multi-step forms and server-side
 * errors. With autoFocus it takes focus on each submit so the list is read first.
 */
export function FormErrorSummary({
  className,
  errors,
  title,
  autoFocus = false,
  onNavigate,
  headingLevel = 2,
  labels,
  id,
  ...props
}: FormErrorSummaryProps) {
  const autoId = React.useId();
  const rootId = id ?? `${autoId}-summary`;
  const titleId = `${rootId}-title`;
  const ref = React.useRef<HTMLDivElement>(null);

  // What the list says, not the array's identity: an inline errors={[…]} is a new array on every
  // render (each keystroke in a sibling input) and must not pull focus each time. Form focuses the
  // summary itself on each submit, even when the list is unchanged.
  const signature = errors.map((e) => [e?.target, e?.message, e?.step].map(signaturePart).join("\u001f")).join("\u001e");
  React.useEffect(() => {
    if (!autoFocus || signature === "") return;
    const el = ref.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView?.({ block: "start" });
  }, [autoFocus, signature]);

  if (errors.length === 0) return null;
  const Heading = `h${headingLevel}` as const;

  const go = async (event: React.MouseEvent<HTMLAnchorElement>, error: FormErrorSummaryItem) => {
    const target = error.target!;
    const root: ParentNode = event.currentTarget.closest("form") ?? document;
    event.preventDefault();
    if (onNavigate) {
      let result: void | boolean;
      try {
        result = await onNavigate(error);
      } catch (failure) {
        // The step didn't open: still reach the field if it is in the page, else follow the #hash.
        if (typeof reportError === "function") reportError(failure);
        else console.error(failure);
        result = undefined;
        const el = findControl(root, target);
        if (!el) {
          followHash(target);
          return;
        }
      }
      if (result === false) return;
      requestAnimationFrame(() => focusWhenReady(root, target));
      return;
    }
    const el = findControl(root, target);
    if (!el) {
      // Nothing to focus: let the browser follow the #hash.
      followHash(target);
      return;
    }
    el.focus();
    el.scrollIntoView?.({ block: "center" });
  };

  return (
    <div
      ref={ref}
      id={rootId}
      data-slot="form-error-summary"
      data-autofocus={autoFocus || undefined}
      role="alert"
      aria-labelledby={titleId}
      tabIndex={-1}
      className={cn("grid gap-2 rounded-2xl border border-destructive bg-destructive/10 p-4 animate-snap-in focus-ring", className)}
      {...props}
    >
      <Heading id={titleId} data-slot="form-error-summary-title" className="flex items-center gap-2 text-label text-foreground">
        <OctagonAlertIcon aria-hidden className="size-4 shrink-0 text-destructive" />
        {title ?? (labels?.problems ?? defaultFormLabels.problems)(errors.length)}
      </Heading>
      <ul data-slot="form-error-summary-list" className="grid gap-1 ps-6 text-body-sm">
        {errors.map((error, i) => (
          <li key={`${error.target ?? ""}-${i}`} data-slot="form-error-summary-item">
            {error.target ? (
              <a
                href={`#${error.target}`}
                onClick={(event) => void go(event, error)}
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
