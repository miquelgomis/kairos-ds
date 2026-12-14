/**
 * A single polite live region shared by every component. Regions that are
 * created and filled at the same moment are often skipped by screen readers;
 * this one exists before it speaks.
 */
let region: HTMLElement | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

function ensureRegion(politeness: "polite" | "assertive"): HTMLElement | null {
  if (typeof document === "undefined") return null;
  if (!region || !region.isConnected) {
    region = document.createElement("div");
    region.setAttribute("data-kairos-announcer", "");
    region.setAttribute("role", "status");
    Object.assign(region.style, {
      position: "absolute", width: "1px", height: "1px", margin: "-1px", padding: "0",
      overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: "0",
    });
    document.body.append(region);
  }
  region.setAttribute("aria-live", politeness);
  return region;
}

/** Speak a message once. Repeated identical messages are still spoken. */
export function announce(message: string, politeness: "polite" | "assertive" = "polite"): void {
  const el = ensureRegion(politeness);
  if (!el) return;
  clearTimeout(timer);
  el.textContent = "";
  timer = setTimeout(() => {
    el.textContent = message;
  }, 50);
}
