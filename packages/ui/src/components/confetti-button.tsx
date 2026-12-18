"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { Button, type ButtonProps } from "./button.tsx";
import { confetti, type ConfettiOptions } from "./confetti.tsx";

export interface ConfettiButtonLabels {
  /** Spoken (assertively) when the promise returned by onClick rejects. */
  failed: string;
}

export const defaultConfettiButtonLabels: ConfettiButtonLabels = {
  failed: "That didn't work. Try again.",
};

export interface ConfettiButtonProps extends Omit<ButtonProps, "onClick" | "asChild" | "onError"> {
  /**
   * Runs on click. Return a promise and the button shows pending until it
   * settles, and celebrates only if it resolves: a failed payment gets no
   * confetti.
   */
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => unknown;
  /** Options for the burst. The origin defaults to the button itself. */
  confetti?: ConfettiOptions;
  /** Celebrate only when this returns true (checked after onClick). */
  shouldFire?: () => boolean;
  /** Called when the last piece has faded. */
  onConfettiComplete?: () => void;
  /** Called with the reason when the promise returned by onClick rejects (no confetti, labels.failed is spoken). */
  onError?: (error: unknown) => void;
  /** Every string, for translation. Defaults in defaultConfettiButtonLabels. */
  labels?: Partial<ConfettiButtonLabels>;
}

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return typeof value === "object" && value !== null && typeof (value as PromiseLike<unknown>).then === "function";
}

/**
 * A Button that bursts confetti from itself. Use it for the click that
 * completes something worth marking: placing an order, publishing, finishing
 * onboarding. Focus stays on the button.
 */
export function ConfettiButton({ onClick, confetti: options, shouldFire, onConfettiComplete, onError, labels: labelsProp, pending, ref, ...props }: ConfettiButtonProps) {
  const labels = { ...defaultConfettiButtonLabels, ...labelsProp };
  const own = React.useRef<HTMLButtonElement>(null);
  const [working, setWorking] = React.useState(false);
  const [state, setState] = React.useState<"idle" | "pending" | "celebrating">("idle");
  const mounted = React.useRef(true);
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const setRefs = React.useCallback(
    (node: HTMLButtonElement | null) => {
      own.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as React.RefObject<HTMLButtonElement | null>).current = node;
    },
    [ref],
  );

  const celebrate = () => {
    if (shouldFire && !shouldFire()) return;
    const node = own.current;
    setState("celebrating");
    void confetti({ origin: node ?? undefined, preset: "burst", ...options }).then(() => {
      if (mounted.current) setState("idle");
      onConfettiComplete?.();
    });
  };

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    const result = onClick?.(event);
    if (event.defaultPrevented) return;
    if (isThenable(result)) {
      setWorking(true);
      setState("pending");
      Promise.resolve(result).then(
        () => {
          if (mounted.current) setWorking(false);
          celebrate();
        },
        (error: unknown) => {
          if (mounted.current) {
            setWorking(false);
            setState("idle");
          }
          // A failure is never silent: it is spoken, and handed to onError.
          announce(labels.failed, "assertive");
          onError?.(error);
        },
      );
      return;
    }
    celebrate();
  };

  return (
    <Button
      ref={setRefs}
      data-slot="confetti-button"
      data-state={state}
      pending={pending || working}
      onClick={handleClick}
      {...props}
    />
  );
}
