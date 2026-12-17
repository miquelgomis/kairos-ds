"use client";

import * as React from "react";
import { OTPInput, OTPInputContext } from "input-otp";
import { cn } from "../lib/cn.ts";
import { useFormReset } from "../lib/form-reset.ts";
import { MinusIcon } from "../lib/icons.tsx";
import { useFieldControl } from "./field.tsx";

export { REGEXP_ONLY_CHARS, REGEXP_ONLY_DIGITS, REGEXP_ONLY_DIGITS_AND_CHARS } from "input-otp";

export type InputOTPProps = React.ComponentProps<typeof OTPInput>;

/**
 * Codes are often pasted with the spacing they were sent with ("123 456", "123-456", " 123456 "):
 * spaces and dashes go before the pattern is checked. Pass `pasteTransformer` to replace this.
 */
const stripCodeSeparators = (pasted: string) => pasted.replace(/[\s\-‐‑‒–—―−]/gu, "");

/**
 * A one-time code split into slots. One real input sits underneath, so paste,
 * autofill (autocomplete="one-time-code") and screen readers behave natively.
 */
export function InputOTP({ className, containerClassName, value: valueProp, defaultValue, onChange, ref, pasteTransformer = stripCodeSeparators, ...props }: InputOTPProps) {
  const field = useFieldControl(props);
  const initial = defaultValue === undefined ? "" : String(defaultValue);
  // Uncontrolled, the code lives here so a form reset can bring it back to defaultValue, as native inputs do.
  const [internal, setInternal] = React.useState(initial);
  const controlled = valueProp !== undefined;
  const resetRef = useFormReset(() => {
    if (!controlled) setInternal(initial);
  });
  const setRef = React.useCallback(
    (node: HTMLInputElement | null) => {
      resetRef(node);
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as React.RefObject<HTMLInputElement | null>).current = node;
    },
    [resetRef, ref],
  );
  return (
    <OTPInput
      ref={setRef}
      value={controlled ? valueProp : internal}
      onChange={(next: string) => {
        if (!controlled) setInternal(next);
        return onChange?.(next);
      }}
      data-slot="input-otp"
      containerClassName={cn(
        "group/otp flex items-center gap-2 has-disabled:opacity-50",
        containerClassName,
      )}
      className={cn("disabled:cursor-not-allowed", className)}
      autoComplete="one-time-code"
      spellCheck={false}
      pasteTransformer={pasteTransformer}
      {...props}
      {...field}
    />
  );
}

export function InputOTPGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="input-otp-group" className={cn("flex min-w-0 items-center gap-1.5", className)} {...props} />;
}

export interface InputOTPSlotProps extends React.ComponentProps<"div"> {
  /** Position of the character this slot shows, from 0. */
  index: number;
}

export function InputOTPSlot({ index, className, ...props }: InputOTPSlotProps) {
  const context = React.useContext(OTPInputContext);
  const slot = context.slots[index];
  const char = slot?.char ?? null;
  const active = slot?.isActive ?? false;
  return (
    <div
      data-slot="input-otp-slot"
      data-active={active || undefined}
      data-filled={char !== null || undefined}
      className={cn(
        // shrinks to 2rem a cell when six or more don't fit (narrow phones, large text)
        "relative flex h-11 w-10 min-w-8 shrink items-center justify-center rounded-lg border border-input bg-card font-mono text-body-lg text-foreground tabular-nums shadow-xs",
        "transition-[border-color,box-shadow,scale] motion-release",
        "group-has-aria-invalid/otp:border-destructive",
        "data-filled:border-foreground",
        "data-active:z-10 data-active:border-ring data-active:outline-2 data-active:outline-offset-2 data-active:outline-ring",
        "group-has-aria-invalid/otp:data-active:outline-destructive",
        className,
      )}
      {...props}
    >
      {char ?? <span className="text-muted-foreground/60">{slot?.placeholderChar}</span>}
      {slot?.hasFakeCaret && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="h-5 w-0.5 rounded-full animate-caret bg-foreground" />
        </span>
      )}
    </div>
  );
}

export function InputOTPSeparator({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="input-otp-separator" role="separator" className={cn("shrink-0 text-muted-foreground", className)} {...props}>
      <MinusIcon aria-hidden className="size-4" />
    </div>
  );
}
