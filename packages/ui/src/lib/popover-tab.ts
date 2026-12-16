import type * as React from "react";

const TABBABLE =
  'a[href],area[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),iframe,summary,[contenteditable="true"],[tabindex]';

function tabbables(root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (el) => el.tabIndex >= 0 && !el.closest("[inert],[hidden],[aria-hidden='true']") && (el.checkVisibility?.() ?? true),
  );
}

/**
 * Radix popovers loop Tab inside their content even when they are not modal. For a
 * non-modal surface, Tab past the last control continues to whatever follows the
 * trigger and Shift+Tab before the first goes back to the trigger; leaving the
 * content dismisses it as any outside focus does. Attach as `onKeyDownCapture` on
 * the content so it runs before Radix's own loop. Without a trigger (anchored
 * surfaces) or with nothing after it, Radix keeps the focus inside.
 */
export function exitNonModalOnTab(event: React.KeyboardEvent<HTMLElement>) {
  if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
  const content = event.currentTarget;
  const inside = tabbables(content);
  const active = content.ownerDocument.activeElement;
  const atEdge = event.shiftKey
    ? active === content || active === inside[0]
    : inside.length === 0 || active === inside[inside.length - 1];
  if (!atEdge || !content.id) return;
  const trigger = content.ownerDocument.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(content.id)}"]`);
  if (!trigger) return;
  let target: HTMLElement | undefined = trigger;
  if (!event.shiftKey) {
    const all = tabbables(content.ownerDocument).filter((el) => !content.contains(el));
    const index = all.indexOf(trigger);
    target = index >= 0 ? all[index + 1] : undefined;
  }
  if (!target) return;
  event.preventDefault();
  target.focus();
}
