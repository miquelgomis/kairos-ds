"use client";

import { sanitizeUrl } from "../lib/url.ts";
import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { ArrowRightIcon, KeyIcon } from "../lib/icons.tsx";
import { Alert, AlertDescription } from "./alert.tsx";
import { Button } from "./button.tsx";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.tsx";
import { Input } from "./input.tsx";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "./input-group.tsx";
import { isEmail } from "./sign-in-form.tsx";

export interface SsoDetection {
  /** Identity provider shown while redirecting: "Okta", "Microsoft Entra ID". */
  provider: string;
  /** Where to send the browser. Leave empty if you redirect yourself. */
  redirectUrl?: string;
}

export interface SsoDomainPromptProps extends Omit<React.ComponentProps<"form">, "onSubmit" | "children"> {
  /** "email": a work email. "slug": the organisation's short name. */
  mode?: "email" | "slug";
  /** Text after the slug, e.g. ".kairos.app". */
  slugSuffix?: string;
  /**
   * Look up the identity provider. Return the detection to redirect, a
   * string to show as an error ("No SSO is set up for acme.com"), or nothing.
   */
  onSubmit?: (value: string) => SsoDetection | string | void | Promise<SsoDetection | string | void>;
  /** Follow redirectUrl automatically. Default true. */
  redirect?: boolean;
  /** "Back to other sign-in options". */
  back?: React.ReactNode;
  /** Every string, for translation. Defaults in defaultSsoDomainPromptLabels. */
  labels?: Partial<SsoDomainPromptLabels>;
}

export interface SsoDomainPromptLabels {
  emptyEmail: string;
  emptySlug: string;
  invalidEmail: string;
  takingYouTo: (provider: string) => string;
  comeBack: string;
  notMoving: (provider: string) => string;
  redirecting: (provider: string) => string;
  unreachable: string;
  workEmail: string;
  organisation: string;
  emailPlaceholder: string;
  slugPlaceholder: string;
  hint: string;
  finding: string;
  continue: string;
}

export const defaultSsoDomainPromptLabels: SsoDomainPromptLabels = {
  emptyEmail: "Enter your work email.",
  emptySlug: "Enter your organisation's name.",
  invalidEmail: "Enter an email address like name@company.com.",
  takingYouTo: (provider) => `Taking you to ${provider}`,
  comeBack: "Sign in there and you'll come straight back.",
  notMoving: (provider) => `Not moving? Continue to ${provider}`,
  redirecting: (provider) => `Redirecting to ${provider}.`,
  unreachable: "We couldn't reach your identity provider. Try again.",
  workEmail: "Work email",
  organisation: "Organisation",
  emailPlaceholder: "ines@acme.com",
  slugPlaceholder: "acme",
  hint: "We'll send you to your company's sign-in page.",
  finding: "Finding your company…",
  continue: "Continue with SSO",
};

/**
 * "Sign in with SSO": a work email or org slug, an identity-provider lookup
 * and an honest redirect state that names where the person is going.
 */
export function SsoDomainPrompt({ mode = "email", slugSuffix, onSubmit, redirect = true, back, labels: labelsProp, className, ...props }: SsoDomainPromptProps) {
  const l = { ...defaultSsoDomainPromptLabels, ...labelsProp };
  const [value, setValue] = React.useState("");
  const [state, setState] = React.useState<"idle" | "detecting" | "redirecting" | "error">("idle");
  const [error, setError] = React.useState<string | null>(null);
  const [touched, setTouched] = React.useState(false);
  const [detection, setDetection] = React.useState<SsoDetection | null>(null);
  const detecting = React.useRef(false);
  const problem = !value.trim()
    ? mode === "email" ? l.emptyEmail : l.emptySlug
    : mode === "email" && !isEmail(value) ? l.invalidEmail : null;

  if (state === "redirecting" && detection) {
    const manualHref = sanitizeUrl(detection.redirectUrl);
    return (
      <div data-slot="sso-domain-prompt" data-state="redirecting" role="status" className={cn("grid justify-items-center gap-4 text-center", className)}>
        <span aria-hidden="true" className="grid size-14 place-items-center rounded-2xl bg-foreground/10 [&_svg]:size-6"><KeyIcon /></span>
        <div className="grid gap-1.5">
          <p className="font-display text-heading-3">{l.takingYouTo(detection.provider)}</p>
          <p className="text-body-sm text-muted-foreground">{l.comeBack}</p>
        </div>
        <div aria-hidden="true" className="relative h-1 w-40 overflow-hidden rounded-full bg-foreground/15">
          <span className="absolute inset-y-0 left-0 w-1/3 animate-progress rounded-full bg-foreground" />
        </div>
        {manualHref ? (
          <a href={manualHref} className="rounded-xs text-body-sm underline decoration-primary decoration-2 underline-offset-4 focus-ring">
            {l.notMoving(detection.provider)}
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <form
      data-slot="sso-domain-prompt"
      data-state={state}
      noValidate
      aria-busy={state === "detecting" || undefined}
      onSubmit={async (event) => {
        event.preventDefault();
        setTouched(true);
        if (problem) {
          announce(problem, "assertive");
          return;
        }
        // Enter submits the form even while the button is busy: one lookup at a time.
        if (detecting.current) return;
        detecting.current = true;
        setState("detecting");
        setError(null);
        try {
          const result = await onSubmit?.(value.trim());
          if (typeof result === "string") {
            setError(result);
            setState("error");
            announce(result, "assertive");
          } else if (result) {
            setDetection(result);
            setState("redirecting");
            announce(l.redirecting(result.provider));
            if (redirect && typeof window !== "undefined") {
              // Never follow a javascript: or data: URL, whatever the lookup returned.
              const target = sanitizeUrl(result.redirectUrl);
              if (target) window.location.assign(target);
            }
          } else {
            setState("idle");
          }
        } catch {
          setError(l.unreachable);
          setState("error");
          announce(l.unreachable, "assertive");
        } finally {
          detecting.current = false;
        }
      }}
      className={cn("grid gap-4", className)}
      {...props}
    >
      {error ? (
        <Alert variant="danger">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <Field invalid={touched && !!problem}>
        <FieldLabel>{mode === "email" ? l.workEmail : l.organisation}</FieldLabel>
        {mode === "slug" && slugSuffix ? (
          <InputGroup size="lg">
            <InputGroupInput
              name="organization"
              autoComplete="organization"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={l.slugPlaceholder}
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupText className="font-mono">{slugSuffix}</InputGroupText>
            </InputGroupAddon>
          </InputGroup>
        ) : (
          <Input
            name={mode === "email" ? "email" : "organization"}
            type={mode === "email" ? "email" : "text"}
            inputMode={mode === "email" ? "email" : "text"}
            autoComplete={mode === "email" ? "username" : "organization"}
            autoCapitalize="none"
            spellCheck={false}
            placeholder={mode === "email" ? l.emailPlaceholder : l.slugPlaceholder}
            className="h-11"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        )}
        <FieldDescription>{l.hint}</FieldDescription>
        <FieldError>{problem}</FieldError>
      </Field>
      <Button type="submit" size="lg" pending={state === "detecting"} className="w-full">
        {state === "detecting" ? l.finding : l.continue}
        {state !== "detecting" ? <ArrowRightIcon className="rtl:-scale-x-100" /> : null}
      </Button>
      {back ? <div className="text-center text-body-sm">{back}</div> : null}
    </form>
  );
}
