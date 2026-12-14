/**
 * Kairos's polymorphism primitive. Components accept `asChild` and render
 * through this Slot, so the underlying library (Radix today) can change
 * without changing any component API.
 */
import * as React from "react";
import { Slot as RadixSlot } from "radix-ui";

export type SlotProps = React.HTMLAttributes<HTMLElement> & { children?: React.ReactNode; ref?: React.Ref<HTMLElement> };

/** Merges its props, classes, handlers and ref onto its single child element. */
export function Slot(props: SlotProps) {
  return <RadixSlot.Root {...props} />;
}
