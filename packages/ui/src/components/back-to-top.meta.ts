import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "BackToTop",
  slug: "back-to-top",
  kind: "core",
  group: "Navigation",
  summary: "Returns to the top of a long page; appears a screen down, shows reading progress as a ring, and moves focus to the top.",
  use: ["Long articles, documentation and listings"],
  avoid: ["Short pages", "Infinite feeds where the top changes: use a \"new items\" pill"],
  parts: [
    { name: "BackToTop", slot: "back-to-top", description: "The button." },
    { name: "(progress)", slot: "back-to-top-progress", description: "Ring drawn by how far the page has been read." },
  ],
  variants: [{ name: "position", values: ["fixed", "inline"], default: "fixed" }],
  props: [
    { name: "icon", type: "ReactNode", description: "Replace the arrow with an icon from any set." },
    { name: "threshold", type: "number", description: "Pixels scrolled before it appears. Default: one viewport." },
    { name: "scrollContainer", type: "RefObject<HTMLElement | null>", description: "Watch and scroll this element instead of the window." },
    { name: "showProgress", type: "boolean", default: "true", description: "Draw the reading-progress ring." },
    { name: "label", type: "string", default: "\"Back to top\"", description: "Accessible name." },
    { name: "focusTarget", type: "string", description: "Selector focused at the top; defaults to main, then body." },
  ],
  states: ["data-state=visible|hidden", "inert (when hidden)"],
  tokens: ["popover", "border", "foreground", "accent", "ring", "z-header"],
  motion: ["enter-popover", "press"],
  accessibility: {
    role: "button",
    keyboard: [{ keys: "Enter / Space", action: "Scrolls to the top and moves focus there" }],
    notes: [
      "Hidden means inert: out of the tab order and the accessibility tree.",
      "Smooth scrolling only when motion is allowed; instant under reduced or off motion.",
      "Focus follows the scroll, so the next Tab starts at the top of the page.",
    ],
  },
  registryDependencies: ["utils", "icons"],
  dependencies: [],
  example: `<BackToTop />`,
});
