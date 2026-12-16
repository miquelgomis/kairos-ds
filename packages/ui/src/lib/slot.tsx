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

/**
 * The children of a Radix primitive that adds its own parts (icons, indicators)
 * around them. With asChild, Radix's Slot accepts one child element, so the
 * caller's element is marked Slottable and the parts land inside it.
 */
export function slottable(asChild: boolean | undefined, children: React.ReactNode): React.ReactNode {
  return asChild ? <RadixSlot.Slottable>{children}</RadixSlot.Slottable> : children;
}
