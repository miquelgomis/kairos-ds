"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { useFormReset } from "../lib/form-reset.ts";
import { TriangleAlertIcon } from "../lib/icons.tsx";
import { useFieldControl } from "./field.tsx";
import { InputGroup, InputGroupAddon, InputGroupButton } from "./input-group.tsx";

export interface PasswordStrength {
  /** 0 (empty or very weak) to 4 (strong). */
  score: 0 | 1 | 2 | 3 | 4;
  /** Short word shown and read: "Weak", "Strong". */
  label: string;
  /** What would make it stronger. */
  hint?: string;
}

export interface PasswordInputLabels {
  show: string;
  hide: string;
  /** Accessible name of the toggle while hidden. */
  showPassword: string;
  hidePassword: string;
  /** Read before the strength word: "Strength: ". */
  strength: string;
  capsLock: string;
  /** Strength of an empty field (never shown by PasswordInput). */
  empty: string;
  /** Strength words for scores 0 to 4. */
  levels: readonly [string, string, string, string, string];
  hintCommon: string;
  hintLength: string;
  hintMix: string;
}

export const defaultPasswordInputLabels: PasswordInputLabels = {
  show: "Show",
  hide: "Hide",
  showPassword: "Show password",
  hidePassword: "Hide password",
  strength: "Strength: ",
  capsLock: "Caps Lock is on.",
  empty: "Empty",
  levels: ["Very weak", "Weak", "Fair", "Good", "Strong"],
  hintCommon: "Avoid common words and repeated characters.",
  hintLength: "Use 12 or more characters.",
  hintMix: "Mix in capitals, digits or symbols.",
};

/**
 * A small, dependency-free estimate: length first, then variety, minus
 * obvious patterns. Swap in zxcvbn or your policy through `strength`.
 */
export function estimatePasswordStrength(password: string, labels: Partial<PasswordInputLabels> = {}): PasswordStrength {
  const l = { ...defaultPasswordInputLabels, ...labels };
  if (!password) return { score: 0, label: l.empty };
  let points = 0;
  if (password.length >= 8) points++;
  if (password.length >= 12) points++;
  if (password.length >= 16) points++;
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(password)).length;
  if (classes >= 3) points++;
  if (/^(.)\1+$/.test(password) || /^(?:password|123456|qwerty|letmein)/i.test(password)) {
    return { score: 0, label: l.levels[0], hint: l.hintCommon };
  }
  const score = Math.max(password.length >= 6 ? 1 : 0, Math.min(4, points)) as PasswordStrength["score"];
  const hint = score >= 4 ? undefined : password.length < 12 ? l.hintLength : l.hintMix;
  return { score, label: l.levels[score], hint };
}

export interface PasswordInputProps extends Omit<React.ComponentProps<"input">, "type" | "size"> {
  /** Show a strength meter: true for the built-in estimate, or your own function. */
  strength?: boolean | ((password: string) => PasswordStrength);
  /** Warn when Caps Lock is on. Default true. */
  capsLockWarning?: boolean;
  size?: "sm" | "md" | "lg";
  /** Class for the outer wrapper. */
  groupClassName?: string;
  /** Every string, including the built-in strength words, for translation. */
  labels?: Partial<PasswordInputLabels>;
}

/** A password field with a show/hide toggle, a Caps Lock warning and an optional strength meter. */
export function PasswordInput({
  strength,
  capsLockWarning = true,
  size = "md",
  className,
  groupClassName,
  labels: labelsProp,
  autoComplete,
  onKeyDown,
  onKeyUp,
  onBlur,
  onChange,
  value,
  defaultValue,
  disabled,
  ...props
}: PasswordInputProps) {
  const statusId = React.useId();
  const [visible, setVisible] = React.useState(false);
  const [capsLock, setCapsLock] = React.useState(false);
  const [text, setText] = React.useState(String(value ?? defaultValue ?? ""));
  const current = value !== undefined ? String(value) : text;
  // The input is native and resets itself; the meter and hint read this copy, so it resets with it.
  const resetRef = useFormReset(() => setText(String(defaultValue ?? "")));
  const labels = { ...defaultPasswordInputLabels, ...labelsProp };
  const estimate = strength ? (typeof strength === "function" ? strength(current) : estimatePasswordStrength(current, labels)) : undefined;
  const showStatus = (estimate && current) || capsLock;
  const field = useFieldControl({
    ...props,
    "aria-describedby": [props["aria-describedby"], showStatus ? statusId : undefined].filter(Boolean).join(" ") || undefined,
  });
  const readCaps = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (capsLockWarning && typeof event.getModifierState === "function") setCapsLock(event.getModifierState("CapsLock"));
  };

  return (
    <div ref={resetRef} data-slot="password-input" className={cn("grid gap-1.5", groupClassName)}>
      <InputGroup size={size}>
        <input
          data-slot="input-group-control"
          type={visible ? "text" : "password"}
          autoComplete={autoComplete ?? (strength ? "new-password" : "current-password")}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          value={value}
          defaultValue={defaultValue}
          disabled={disabled}
          onChange={(event) => {
            setText(event.target.value);
            onChange?.(event);
          }}
          onKeyDown={(event) => {
            readCaps(event);
            onKeyDown?.(event);
          }}
          onKeyUp={(event) => {
            readCaps(event);
            onKeyUp?.(event);
          }}
          onBlur={(event) => {
            setCapsLock(false);
            onBlur?.(event);
          }}
          className={cn(
            "h-full w-full min-w-0 flex-1 bg-transparent ps-3 pe-0 text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed",
            className,
          )}
          {...props}
          {...field}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            data-slot="password-input-toggle"
            aria-label={visible ? labels.hidePassword : labels.showPassword}
            disabled={disabled}
            onClick={() => setVisible((v) => !v)}
            className="min-w-12"
          >
            {visible ? labels.hide : labels.show}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {(estimate || capsLock) && (
        <div id={statusId} data-slot="password-input-status" className="grid gap-1.5">
          {estimate && current && (
            <div className="flex items-center gap-3">
              <div
                data-slot="password-input-meter"
                data-score={estimate.score}
                aria-hidden="true"
                className="grid flex-1 grid-cols-4 gap-1"
              >
                {[1, 2, 3, 4].map((step) => (
                  <span
                    key={step}
                    className={cn(
                      "h-1.5 rounded-full bg-foreground/15 transition-colors motion-layout",
                      step <= estimate.score &&
                        (estimate.score <= 1 ? "bg-destructive" : estimate.score === 2 ? "bg-warning" : estimate.score === 3 ? "bg-foreground" : "bg-success"),
                    )}
                  />
                ))}
              </div>
              <span className="text-caption font-semibold whitespace-nowrap text-foreground">
                <span className="sr-only">{labels.strength}</span>
                {estimate.label}
              </span>
            </div>
          )}
          {estimate?.hint && current && <p className="text-body-sm text-muted-foreground">{estimate.hint}</p>}
          {capsLock && (
            <p className="flex items-center gap-2 text-body-sm text-foreground">
              {/* warning is a fill: the glyph sits on a warning pill, the text stays foreground */}
              <span aria-hidden className="grid size-5 place-content-center rounded-full bg-warning text-warning-foreground">
                <TriangleAlertIcon className="size-3" />
              </span>
              {labels.capsLock}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
