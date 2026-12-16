import type * as React from "react";

/**
 * onFocus for a horizontal scroller with a sticky start column (row headers, a room column).
 * The browser scrolls a focused cell into view but not out from under the sticky column,
 * which can cover it completely: this scrolls on by the part that is covered.
 * Cells inside the sticky column itself are left alone.
 */
export function revealPastStickyStart(event: React.FocusEvent<HTMLElement>): void {
  const scroller = event.currentTarget;
  const target = event.target as HTMLElement;
  if (target === scroller) return;
  const rtl = getComputedStyle(scroller).direction === "rtl";
  const box = scroller.getBoundingClientRect();
  const rect = target.getBoundingClientRect();
  let edge: number | null = null;
  for (const el of scroller.querySelectorAll<HTMLElement>("[class*='sticky']")) {
    if (getComputedStyle(el).position !== "sticky" || el.contains(target)) continue;
    const r = el.getBoundingClientRect();
    // a start column only, on the same rows as the focused element
    const atStart = rtl ? r.right >= box.right - 1 : r.left <= box.left + 1;
    if (!atStart || r.bottom <= rect.top || r.top >= rect.bottom) continue;
    edge = rtl ? Math.min(edge ?? r.left, r.left) : Math.max(edge ?? r.right, r.right);
  }
  if (edge === null) return;
  const covered = rtl ? rect.right - edge : edge - rect.left;
  if (covered > 0) scroller.scrollBy({ left: rtl ? covered + 4 : -(covered + 4) });
}
