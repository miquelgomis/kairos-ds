/**
 * Non-colour foundations: typography, radius, elevation, blur, layers,
 * density, intensity and motion. Every value here is emitted to CSS and DTCG.
 */
import { compileSpring, springs, type SpringName } from "./spring.ts";

/* -------------------------------------------------------------------------- */
/* Typography                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Three voices (see docs/VISION.md):
 *   sans  — the interface. Schibsted Grotesk.
 *   mono  — the machine: logs, timecodes, tool calls. Martian Mono.
 *   serif — the human moment and editorial statements. Newsreader. Use sparingly.
 * Consumers load the faces (e.g. with next/font) and set the --font-kairos-* variables.
 */
export const fontFamilies = {
  sans: ["var(--font-kairos-sans)", "Schibsted Grotesk", "ui-sans-serif", "system-ui", "sans-serif"],
  mono: ["var(--font-kairos-mono)", "Martian Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
  serif: ["var(--font-kairos-serif)", "Newsreader", "ui-serif", "Georgia", "serif"],
} as const;

export interface TypeStyle {
  family: keyof typeof fontFamilies;
  /** rem */
  size: number;
  lineHeight: number;
  weight: number;
  /** em */
  tracking: number;
  description: string;
}

/** Semantic type scale. Use `text-heading-1` etc. Tailwind's own `text-sm…9xl` stay available. */
export const typeScale = {
  display: { family: "serif", size: 4, lineHeight: 1, weight: 400, tracking: -0.025, description: "Editorial headlines in the human voice. One per page." },
  statement: { family: "serif", size: 1.625, lineHeight: 1.3, weight: 400, tracking: -0.01, description: "The question at a moment of decision; pull quotes." },
  "heading-1": { family: "sans", size: 2.25, lineHeight: 1.1, weight: 600, tracking: -0.03, description: "Page titles." },
  "heading-2": { family: "sans", size: 1.75, lineHeight: 1.2, weight: 600, tracking: -0.02, description: "Section titles." },
  "heading-3": { family: "sans", size: 1.375, lineHeight: 1.3, weight: 600, tracking: -0.015, description: "Sub-section and card titles." },
  "heading-4": { family: "sans", size: 1.125, lineHeight: 1.4, weight: 600, tracking: -0.01, description: "Small group titles." },
  "body-lg": { family: "sans", size: 1.125, lineHeight: 1.6, weight: 400, tracking: 0, description: "Lead paragraphs." },
  body: { family: "sans", size: 1, lineHeight: 1.6, weight: 400, tracking: 0, description: "Default reading text and chat messages." },
  "body-sm": { family: "sans", size: 0.875, lineHeight: 1.5, weight: 400, tracking: 0, description: "Dense UI text: tables, forms, menus." },
  label: { family: "sans", size: 0.875, lineHeight: 1.25, weight: 500, tracking: 0, description: "Form labels and buttons." },
  caption: { family: "sans", size: 0.75, lineHeight: 1.4, weight: 500, tracking: 0.01, description: "Metadata, timestamps, helper text." },
  overline: { family: "mono", size: 0.6875, lineHeight: 1.3, weight: 400, tracking: 0.04, description: "Uppercase machine labels: section markers, system tags, timecodes." },
  code: { family: "mono", size: 0.8125, lineHeight: 1.65, weight: 400, tracking: 0, description: "Inline code, code blocks, logs, tool-call payloads." },
} as const satisfies Record<string, TypeStyle>;

/* -------------------------------------------------------------------------- */
/* Shape, elevation, blur, layers                                              */
/* -------------------------------------------------------------------------- */

/** Small radii: precision instruments and printed matter, not bubbles. */
export const baseRadius = 0.375;

export function createRadius(base = baseRadius) {
  const r = (m: number) => +(base * m).toFixed(4);
  return { xs: r(0.4), sm: r(0.6), md: r(0.8), lg: r(1), xl: r(1.4), "2xl": r(2), "3xl": r(2.6) } as const;
}

export interface ShadowLayer {
  x: number;
  y: number;
  blur: number;
  spread: number;
  /** Black at this alpha, or the glow colour scaled by intensity. */
  alpha: number;
  color: "black" | "primary" | "ai";
}

export const shadows: Record<string, { layers: ShadowLayer[]; description: string }> = {
  xs: { description: "Hairline lift: inputs, chips.", layers: [{ x: 0, y: 1, blur: 2, spread: 0, alpha: 0.18, color: "black" }] },
  sm: {
    description: "Resting cards.",
    layers: [
      { x: 0, y: 1, blur: 3, spread: 0, alpha: 0.22, color: "black" },
      { x: 0, y: 1, blur: 2, spread: -1, alpha: 0.22, color: "black" },
    ],
  },
  md: {
    description: "Popovers, menus.",
    layers: [
      { x: 0, y: 4, blur: 12, spread: -2, alpha: 0.32, color: "black" },
      { x: 0, y: 2, blur: 4, spread: -2, alpha: 0.22, color: "black" },
    ],
  },
  lg: {
    description: "Dialogs, sheets.",
    layers: [
      { x: 0, y: 12, blur: 32, spread: -8, alpha: 0.42, color: "black" },
      { x: 0, y: 4, blur: 8, spread: -4, alpha: 0.28, color: "black" },
    ],
  },
  glow: {
    description: "Brand glow for the primary action. Strength follows the intensity setting.",
    layers: [
      { x: 0, y: 0, blur: 24, spread: -4, alpha: 0.6, color: "primary" },
      { x: 0, y: 0, blur: 4, spread: 0, alpha: 0.4, color: "primary" },
    ],
  },
  "glow-ai": {
    description: "AI activity glow: thinking, streaming, awaiting approval.",
    layers: [{ x: 0, y: 0, blur: 24, spread: -4, alpha: 0.6, color: "ai" }],
  },
};

export const blur = { "glass-sm": 8, glass: 16, "glass-lg": 24 } as const;

/** Stacking layers. Use `z-(--z-modal)` in Tailwind. */
export const zIndex = {
  base: 0, raised: 10, sticky: 100, header: 200, sidebar: 300, overlay: 1000,
  modal: 1100, popover: 1200, toast: 1300, tooltip: 1400,
} as const;

export const opacity = { disabled: 0.5, scrim: 0.6, "glass-min": 0.85 } as const;

export const breakpoints = { sm: 40, md: 48, lg: 64, xl: 80, "2xl": 96 } as const;

/** Density scales Tailwind's spacing unit. Set `data-density` on any element. */
export const density = { compact: 0.2, comfortable: 0.25, spacious: 0.3 } as const;
export type Density = keyof typeof density;

/* -------------------------------------------------------------------------- */
/* Intensity: how "futuristic" the UI feels. Set `data-intensity` on any      */
/* element; it is inherited. Default: subtle.                                  */
/* -------------------------------------------------------------------------- */

export const intensity = {
  calm: { glow: 0, ambient: "paused", glassAlpha: 1, glassBlur: 0, description: "Production-sober: no glow, no ambient motion, opaque surfaces." },
  subtle: { glow: 0, ambient: "paused", glassAlpha: 1, glassBlur: 0, description: "Default. All meaningful motion; no glow, no glass, no ambient loops." },
  expressive: { glow: 0.7, ambient: "running", glassAlpha: 0.76, glassBlur: 20, description: "Marketing and showcase surfaces: full glow, glass and ambient motion." },
} as const;
export type Intensity = keyof typeof intensity;

/* -------------------------------------------------------------------------- */
/* Motion                                                                      */
/* -------------------------------------------------------------------------- */

export const durationScale = [0, 50, 100, 150, 200, 250, 300, 400, 500, 700, 1200, 2400, 4000, 8000, 16000] as const;

export const easings = {
  standard: [0.2, 0, 0, 1],
  emphasized: [0.3, 0, 0, 1],
  decelerate: [0.05, 0.7, 0.1, 1],
  accelerate: [0.3, 0, 0.8, 0.15],
  linear: [0, 0, 1, 1],
} as const satisfies Record<string, readonly [number, number, number, number]>;
export type EasingName = keyof typeof easings;

export const cubicBezier = (v: readonly number[]) => `cubic-bezier(${v.join(", ")})`;

export interface MotionToken {
  /** ms. Ignored for springs, whose duration is their settle time. */
  duration?: number;
  easing: EasingName | { spring: SpringName };
  description: string;
  /** Under the "reduced" tier: opacity-only, short. Under "off": instant. */
  category: "feedback" | "enter" | "exit" | "layout" | "loading" | "ambient";
}

/**
 * Semantic motion tokens. Components only use these, never raw durations.
 * Each becomes `--motion-<name>-duration` / `--motion-<name>-easing` in CSS,
 * a `motion-<name>` transition utility, and a DTCG `transition` token.
 */
export const motion = {
  press: { duration: 100, easing: "standard", category: "feedback", description: "Press and release of buttons and toggles." },
  hover: { duration: 150, easing: "standard", category: "feedback", description: "Hover and focus colour changes." },
  "enter-popover": { easing: { spring: "snappy" }, category: "enter", description: "Menus, popovers, tooltips, selects appearing." },
  "exit-popover": { duration: 120, easing: "accelerate", category: "exit", description: "Menus, popovers, tooltips, selects closing." },
  "enter-overlay": { easing: { spring: "gentle" }, category: "enter", description: "Dialogs, sheets and drawers appearing." },
  "exit-overlay": { duration: 180, easing: "accelerate", category: "exit", description: "Dialogs, sheets and drawers closing." },
  "enter-toast": { easing: { spring: "bouncy" }, category: "enter", description: "Toasts and inline confirmations appearing." },
  "exit-toast": { duration: 180, easing: "accelerate", category: "exit", description: "Toasts dismissing." },
  "enter-content": { duration: 400, easing: "decelerate", category: "enter", description: "Content revealed in place: sections, streamed blocks, tool results." },
  layout: { duration: 300, easing: "emphasized", category: "layout", description: "Size and position changes: accordions, reordering, resizing." },
  stream: { duration: 200, easing: "decelerate", category: "enter", description: "Each streamed chunk fading in." },
  "page-transition": { duration: 400, easing: "emphasized", category: "layout", description: "View Transitions between routes." },
  loading: { duration: 1200, easing: "linear", category: "loading", description: "One cycle of a loading indicator (dots, progress, shimmer)." },
  ambient: { duration: 8000, easing: "standard", category: "ambient", description: "Decorative loops: aurora, beams. Paused unless intensity is expressive." },
} as const satisfies Record<string, MotionToken>;
export type MotionName = keyof typeof motion;

export interface ResolvedMotion {
  duration: number;
  easing: string;
  easingSource: EasingName | SpringName;
  isSpring: boolean;
}

export function resolveMotion(token: MotionToken): ResolvedMotion {
  if (typeof token.easing === "object") {
    const compiled = compileSpring(springs[token.easing.spring]);
    return { duration: compiled.duration, easing: compiled.easing, easingSource: token.easing.spring, isSpring: true };
  }
  return { duration: token.duration ?? 200, easing: cubicBezier(easings[token.easing]), easingSource: token.easing, isSpring: false };
}

export const motionTiers = {
  full: "Everything as designed.",
  reduced: "Default when the OS asks for reduced motion. Opacity-only transitions up to 150ms; no scale, blur, travel or loops.",
  off: "Instant state changes. For agents, tests and screenshots. animationend still fires.",
} as const;
export type MotionTier = keyof typeof motionTiers;
