/**
 * Shared bits for sticky layouts: the header-height variable a sticky
 * SiteHeader or AppShell header publishes, and a reduced-motion check that
 * honours both the OS setting and Kairos's data-motion attribute.
 */

/** The CSS variable a sticky SiteHeader or AppShell header writes its height to. */
export const HEADER_HEIGHT_VAR = "--kairos-header-height";

/**
 * True when a data-motion="reduced|off" ancestor is set, or when the OS asks
 * for reduced motion and no data-motion="full" ancestor overrides it.
 */
export function prefersReducedMotion(el?: Element | null): boolean {
  if (typeof window === "undefined") return false;
  const scoped = el?.closest("[data-motion]")?.getAttribute("data-motion") ?? document.documentElement.getAttribute("data-motion");
  if (scoped === "reduced" || scoped === "off") return true;
  if (scoped === "full") return false;
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Publish an element's height as --kairos-header-height on a scroll root
 * (the document element by default) while `enabled`. Returns a cleanup.
 */
export function publishHeaderHeight(el: HTMLElement, root: HTMLElement, read: () => string): () => void {
  const write = () => root.style.setProperty(HEADER_HEIGHT_VAR, read());
  write();
  const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(write);
  observer?.observe(el);
  return () => {
    observer?.disconnect();
    root.style.removeProperty(HEADER_HEIGHT_VAR);
  };
}
