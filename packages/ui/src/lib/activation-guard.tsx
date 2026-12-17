"use client";

/**
 * The click blocker behind Button's pending state and asChild + disabled.
 *
 * It lives in its own client module so Button can stay a Server Component:
 * a server page renders <Button pending> and only this guard (no function
 * props) crosses the boundary; the handler is created here, on the client.
 */
import * as React from "react";
import { Slot as RadixSlot } from "radix-ui";

export interface ActivationGuardProps {
  /** The single element to guard (a <button>, or the element slotted by asChild). */
  children: React.ReactNode;
  /** Block activation now. When false the child renders untouched; the guard stays so the element keeps its identity (and focus) as this flips. */
  blocked: boolean;
  /**
   * Also stop the click before the element's own handlers run (capture phase).
   * Needed for asChild, where the slotted child brings its own onClick and href.
   */
  capture?: boolean;
}

const block = (event: React.SyntheticEvent) => event.preventDefault();
const blockAll = (event: React.SyntheticEvent) => {
  event.preventDefault();
  event.stopPropagation();
};

/** Ignores activation (mouse, Enter, Space, a form's implicit submit) of its child without removing it from the page. */
export function ActivationGuard({ children, blocked, capture = false }: ActivationGuardProps) {
  const handlers = !blocked ? {} : capture ? { onClickCapture: blockAll } : { onClick: block };
  return <RadixSlot.Root {...handlers}>{children}</RadixSlot.Root>;
}
