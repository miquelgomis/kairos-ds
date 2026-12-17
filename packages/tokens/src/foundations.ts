/**
 * Non-colour foundations: typography, radius, elevation, blur, layers,
 * density, intensity and motion. Every value here is emitted to CSS and DTCG.
 */
import { compileSpring, springs, type SpringName } from "./spring.ts";

/* -------------------------------------------------------------------------- */
/* Typography                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Three faces (see docs/DESIGN-LANGUAGE.md):
 *   display — Funnel Display: headlines, big numbers, section and card titles.
 *   sans    — Funnel Sans: the interface and reading text.
 *   mono    — DM Mono: code, commands, keys, IDs and tabular figures. Never for labels.
 * `serif` is kept as an alias of display so old `font-serif` classes do not break: Kairos has no serif.
 * Consumers load the faces (e.g. with next/font) and set the --font-kairos-* variables.
 */
export const fontFamilies = {
  sans: ["var(--font-kairos-sans)", "Funnel Sans", "ui-sans-serif", "system-ui", "sans-serif"],
  display: ["var(--font-kairos-display)", "Funnel Display", "var(--font-kairos-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
  mono: ["var(--font-kairos-mono)", "DM Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
  serif: ["var(--font-kairos-display)", "Funnel Display", "var(--font-kairos-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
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

/**
 * Semantic type scale. Use `text-heading-1` etc. with the matching family
 * class (`font-display` for display, statement, headings and figure).
 * Sentence case everywhere: no uppercase, no letter-spaced labels.
 */
export const typeScale = {
  display: { family: "display", size: 4, lineHeight: 0.95, weight: 700, tracking: -0.045, description: "Hero headlines. One per page. font-display." },
  statement: { family: "display", size: 1.625, lineHeight: 1.2, weight: 600, tracking: -0.02, description: "The question at a moment of decision; lead statements. font-display." },
  "heading-1": { family: "display", size: 2.5, lineHeight: 1, weight: 700, tracking: -0.04, description: "Page titles. font-display." },
  "heading-2": { family: "display", size: 2, lineHeight: 1.05, weight: 700, tracking: -0.035, description: "Section titles. font-display." },
  "heading-3": { family: "display", size: 1.375, lineHeight: 1.2, weight: 700, tracking: -0.025, description: "Sub-section, dialog and card titles. font-display." },
  "heading-4": { family: "display", size: 1.125, lineHeight: 1.3, weight: 600, tracking: -0.015, description: "Small group titles. font-display." },
  "body-lg": { family: "sans", size: 1.125, lineHeight: 1.6, weight: 400, tracking: 0, description: "Lead paragraphs." },
  body: { family: "sans", size: 1, lineHeight: 1.6, weight: 400, tracking: 0, description: "Default reading text and chat messages." },
  "body-sm": { family: "sans", size: 0.875, lineHeight: 1.5, weight: 400, tracking: 0, description: "Dense UI text: tables, forms, menus." },
  label: { family: "sans", size: 0.875, lineHeight: 1.25, weight: 600, tracking: 0, description: "Form labels, buttons, tabs." },
  caption: { family: "sans", size: 0.75, lineHeight: 1.4, weight: 500, tracking: 0, description: "Metadata, timestamps, helper text." },
  overline: { family: "sans", size: 0.75, lineHeight: 1.3, weight: 600, tracking: 0, description: "Small sentence-case tag above a title or inside a header (\"Decision needed\"). Never uppercase, never letter-spaced." },
  code: { family: "mono", size: 0.8125, lineHeight: 1.65, weight: 400, tracking: 0, description: "Inline code, code blocks, logs, tool-call payloads." },
  figure: { family: "display", size: 2.5, lineHeight: 1, weight: 700, tracking: -0.04, description: "Big numbers: counts, prices, stats. font-display with tabular-nums." },
} as const satisfies Record<string, TypeStyle>;

/* -------------------------------------------------------------------------- */
/* Shape, elevation, blur, layers                                              */
/* -------------------------------------------------------------------------- */

/** Friendly, chunky corners. The scale: xs 0.3 · sm 0.45 · md 0.6 · lg 0.75 · xl 1.05 · 2xl 1.5 · 3xl 1.95 rem; pills use rounded-full. */
export const baseRadius = 0.75;

export function createRadius(base = baseRadius) {
  const r = (m: number) => +(base * m).toFixed(4);
  return { xs: r(0.4), sm: r(0.6), md: r(0.8), lg: r(1), xl: r(1.4), "2xl": r(2), "3xl": r(2.6) } as const;
}

export interface ShadowLayer {
  x: number;
  y: number;
  blur: number;
  spread: number;
  /** Black at this alpha, pine ink ("shade") at this alpha, the glow colour scaled by intensity, or a white edge light scaled by intensity. */
  alpha: number;
  color: "black" | "white" | "shade" | "primary" | "ai";
  /** Inner shadow. Used for the edge light: a hairline of light on the top edge of raised surfaces. */
  inset?: boolean;
}

/** The lit top edge of a raised surface. Scaled by --kairos-edge (0 under calm). */
const edge = (alpha: number): ShadowLayer => ({ x: 0, y: 1, blur: 0, spread: 0, alpha, color: "white", inset: true });

/**
 * Printed shadows: a hard offset with no blur, like a sticker lifted off the
 * page, plus (from md up) a short soft cast so floating layers read as floating.
 * Tinted with the darkest neutral, never grey-black.
 */
const print = (y: number, alpha: number): ShadowLayer => ({ x: 0, y, blur: 0, spread: 0, alpha, color: "shade" });

export const shadows: Record<string, { layers: ShadowLayer[]; description: string }> = {
  xs: { description: "1px printed edge: inputs at rest, chips, keycaps.", layers: [print(1, 0.16)] },
  sm: { description: "2px printed edge: raised buttons, selected pills, segmented thumbs, a pending Approval.", layers: [print(2, 0.18)] },
  md: {
    description: "4px printed edge plus a short cast: popovers, menus, hovered cards.",
    layers: [print(4, 0.16), { x: 0, y: 12, blur: 24, spread: -12, alpha: 0.28, color: "shade" }],
  },
  lg: {
    description: "6px printed edge plus a long cast: dialogs, sheets, toasts.",
    layers: [print(6, 0.16), { x: 0, y: 24, blur: 48, spread: -16, alpha: 0.4, color: "shade" }],
  },
  edge: {
    description: "Deprecated (no edge light in this language). Kept as an empty shadow so old classes do nothing.",
    layers: [{ x: 0, y: 0, blur: 0, spread: 0, alpha: 0, color: "shade" }],
  },
  glow: {
    description: "Legacy. Zero unless intensity is expressive; Kairos itself does not use glows.",
    layers: [
      { x: 0, y: 0, blur: 24, spread: -4, alpha: 0.6, color: "primary" },
      { x: 0, y: 0, blur: 4, spread: 0, alpha: 0.4, color: "primary" },
    ],
  },
  "glow-ai": {
    description: "Legacy. Zero unless intensity is expressive.",
    layers: [{ x: 0, y: 0, blur: 24, spread: -4, alpha: 0.6, color: "ai" }],
  },
};

export const blur = { "glass-sm": 8, glass: 16, "glass-lg": 24 } as const;

/**
 * Stacking layers, lowest first. Use the utilities (`z-sticky`, `z-modal`, `z-popover`…) or `var(--z-modal)`.
 * The numbers sit on Tailwind's z-0…z-50 steps, so an app's own `z-40` or `z-50` lands where it expects:
 * sticky content under the header, the header under any overlay. Overlay and modal share a step: whatever
 * opens later (a dialog from a sheet) is later in the DOM and wins. Floating surfaces sit above modals, so a
 * select inside a dialog opens on top; toasts sit above everything but the skip link.
 */
export const zIndex = {
  base: 0, raised: 10, sticky: 30, header: 40, sidebar: 40, overlay: 50,
  modal: 50, popover: 60, tooltip: 70, toast: 80, max: 100,
} as const;

/** What each stacking layer is for. */
export const zIndexDescriptions: Record<keyof typeof zIndex, string> = {
  base: "The page itself.",
  raised: "Lifted above neighbours on the same plane: a selected tab, a pinned column.",
  sticky: "Content that sticks while the page scrolls: Sticky, a sticky aside, a bulk-action bar.",
  header: "Docked app chrome: AppShell and SiteHeader headers, floating action buttons, save bars.",
  sidebar: "Docked side navigation. Same step as the header.",
  overlay: "Scrims behind modal surfaces.",
  modal: "Dialogs, alert dialogs, sheets, drawers, the lightbox, full-screen takeovers.",
  popover: "Popovers, menus, selects, comboboxes, hover cards: above modals, so they open on top of a dialog.",
  tooltip: "Tooltips, above the popover they explain.",
  toast: "Toasts and global status (loading bar, offline notice): visible even over an open dialog.",
  max: "The skip link and full-screen effects such as confetti.",
};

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
  calm: {
    glow: 0, ambient: "paused", glassAlpha: 1, glassBlur: 0, edge: 0, reveal: 0, stagger: 0,
    description: "Production-sober: state changes and feedback only. No choreography: no staggers, no wobble, no drawn strokes.",
  },
  subtle: {
    glow: 0, ambient: "paused", glassAlpha: 1, glassBlur: 0, edge: 1, reveal: 1, stagger: 40,
    description: "Default. Everything meaningful moves: pressables lift and sink, popovers snap in, checks draw themselves, arrivals stagger. No glow, no glass, no loops.",
  },
  expressive: {
    glow: 0.7, ambient: "running", glassAlpha: 0.76, glassBlur: 20, edge: 1.6, reveal: 1, stagger: 70,
    description: "Showcase surfaces: wider, bouncier choreography and pausable ambient motion on running work. Kairos components never rely on it.",
  },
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
  release: { easing: { spring: "snappy" }, category: "feedback", description: "Pressed controls springing back to rest; the focus ring locking on." },
  hover: { duration: 150, easing: "standard", category: "feedback", description: "Hover and focus colour changes." },
  "enter-popover": { easing: { spring: "snappy" }, category: "enter", description: "Menus, popovers, tooltips, selects appearing." },
  "exit-popover": { duration: 120, easing: "accelerate", category: "exit", description: "Menus, popovers, tooltips, selects closing." },
  "enter-overlay": { easing: { spring: "gentle" }, category: "enter", description: "Dialogs, sheets and drawers appearing." },
  "exit-overlay": { duration: 180, easing: "accelerate", category: "exit", description: "Dialogs, sheets and drawers closing." },
  "enter-toast": { easing: { spring: "bouncy" }, category: "enter", description: "Toasts and inline confirmations appearing." },
  "exit-toast": { duration: 180, easing: "accelerate", category: "exit", description: "Toasts dismissing." },
  "enter-content": { duration: 400, easing: "decelerate", category: "enter", description: "Content revealed in place: sections, streamed blocks, tool results." },
  layout: { duration: 300, easing: "emphasized", category: "layout", description: "Size and position changes: accordions, reordering, resizing." },
  morph: { easing: { spring: "gentle" }, category: "layout", description: "A component changing state in place: pending to decided, running to done, a thumb crossing its track." },
  reveal: { duration: 560, easing: "decelerate", category: "enter", description: "Hairlines, rails and ticks drawing in; checkmarks writing themselves; meters filling." },
  stream: { duration: 200, easing: "decelerate", category: "enter", description: "Each streamed chunk fading in." },
  "page-transition": { duration: 400, easing: "emphasized", category: "layout", description: "View Transitions between routes." },
  loading: { duration: 1200, easing: "linear", category: "loading", description: "One cycle of a loading indicator (dots, progress, shimmer)." },
  tick: { duration: 2400, easing: "linear", category: "loading", description: "One revolution of the running dial: twelve ticks, like a chronometer's hand." },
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
