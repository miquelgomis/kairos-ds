/**
 * The arrow key as the text reads: in a right-to-left element ArrowLeft moves
 * forward, so it comes back as ArrowRight (and the other way round). Other keys
 * come back unchanged. Read on the element that has the handler.
 */
export function logicalKey(event: { key: string; currentTarget: EventTarget | null }): string {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return event.key;
  const el = event.currentTarget;
  if (!(el instanceof Element) || getComputedStyle(el).direction !== "rtl") return event.key;
  return event.key === "ArrowLeft" ? "ArrowRight" : "ArrowLeft";
}

/** Whether an element lays out right to left. */
export function isRtl(el: Element | null | undefined): boolean {
  return !!el && getComputedStyle(el).direction === "rtl";
}
