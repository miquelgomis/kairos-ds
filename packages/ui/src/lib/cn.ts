import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * Kairos's own utility names, so tailwind-merge resolves conflicts correctly.
 * Without this, `text-body-sm text-muted-foreground` would be read as two
 * colours and one would be dropped. Kept in sync with @kairos-ds/tokens by a test.
 */
export const kairosTheme = {
  text: [
    "display", "statement", "heading-1", "heading-2", "heading-3", "heading-4",
    "body-lg", "body", "body-sm", "label", "caption", "overline", "code", "figure",
  ],
  shadow: ["glow", "glow-ai", "edge"],
  font: ["sans", "display", "mono", "serif"],
  blur: ["glass-sm", "glass", "glass-lg"],
  z: ["base", "raised", "sticky", "header", "sidebar", "overlay", "modal", "popover", "tooltip", "toast", "max"],
  ease: ["standard", "emphasized", "decelerate", "accelerate", "linear", "spring-snappy", "spring-gentle", "spring-bouncy"],
  animate: [
    "enter-popover", "exit-popover", "enter-overlay", "exit-overlay", "enter-toast", "exit-toast",
    "enter-content", "fade-in", "fade-out", "scrim-in", "scrim-out", "stream", "shimmer", "dot",
    "caret", "progress", "ping", "spin", "aurora", "beam", "glow-pulse",
    "morph", "draw-x", "draw-y", "draw-stroke", "focus", "tick", "scan", "snap-in", "wobble",
  ],
  motion: [
    "press", "hover", "enter-popover", "exit-popover", "enter-overlay", "exit-overlay", "enter-toast",
    "exit-toast", "enter-content", "layout", "stream", "page-transition", "loading", "ambient",
    "release", "morph", "reveal", "tick",
  ],
} as const;

const twMerge = extendTailwindMerge<"kairos-motion">({
  extend: {
    theme: {
      text: [...kairosTheme.text],
      shadow: [...kairosTheme.shadow],
      font: [...kairosTheme.font],
      blur: [...kairosTheme.blur],
      ease: [...kairosTheme.ease],
      animate: [...kairosTheme.animate],
    },
    classGroups: {
      z: [{ z: [...kairosTheme.z] }],
      "kairos-motion": [{ motion: [...kairosTheme.motion] }],
    },
  },
});

/** Compose class names; later classes win over earlier conflicting ones. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
