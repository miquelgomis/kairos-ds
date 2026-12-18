import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Confetti",
  slug: "confetti",
  kind: "core",
  group: "Feedback",
  summary:
    "Confetti in the Kairos family shapes and theme colours, for the moment a person finishes something. Call it, use the hook, or render it.",
  use: [
    "Marking a real milestone: an order placed, a first project created, a goal reached, onboarding finished",
    "A small pop on a like or a favourite (preset pop)",
    "Celebrating inside one card or panel (container) instead of over the whole page",
  ],
  avoid: [
    "Routine saves and every form submit: use Toast or SaveStatus, confetti loses meaning when it is everywhere",
    "Telling a person something they must read: the canvas is decorative and hidden from assistive tech; pass announce, or show a Result",
    "Agent progress or background jobs finishing: celebrate the person's action, not the machine's",
  ],
  parts: [
    { name: "Confetti", slot: "confetti", description: "Invisible marker (hidden span). Theme colours and the motion tier are read from where it sits. data-state is idle or playing." },
    { name: "(canvas)", slot: "confetti-canvas", description: "One canvas per target, created on fire and removed when the last piece fades. aria-hidden, pointer-events none, never focusable." },
  ],
  variants: [
    {
      name: "preset",
      values: ["burst", "cannons", "shower", "fireworks", "pop"],
      default: "burst",
      description: "burst: layered cone from the origin. cannons: both bottom corners. shower: falls from the top. fireworks: five delayed shells. pop: a small ring from a point.",
    },
  ],
  props: [
    { name: "fire", type: "boolean | number | string | null", description: "<Confetti> only. Fires when it becomes truthy or changes to a new truthy value (use a counter). Truthy on mount fires on mount." },
    { name: "onComplete", type: "() => void", description: "<Confetti> only. Called when the last piece has faded, also when fire turned falsy while a full-screen burst played out (a contained burst stops and goes idle without it)." },
    { name: "origin", type: "{ x, y } | { clientX, clientY } | Element | RefObject", description: "Fractions of the target, a viewport point (pass the click event), or an element whose centre it bursts from. Ignored by cannons and shower." },
    { name: "particleCount", type: "number", description: "Pieces across every volley. Defaults per preset (burst 140–180, cannons 200, fireworks 260, pop 30), 30% fewer on phones. Capped at 500 live pieces per target. 0 draws nothing." },
    { name: "spread", type: "number", description: "Cone width in degrees." },
    { name: "angle", type: "number", default: "90", description: "Launch direction in degrees: 90 is up, 0 is right." },
    { name: "velocity", type: "number", description: "Launch speed in px per frame at 60fps, scaled to the target's size." },
    { name: "gravity", type: "number", default: "1", description: "Gravity multiplier over the preset's own." },
    { name: "decay", type: "number", description: "Velocity kept per frame (air drag), 0–1." },
    { name: "duration", type: "number", description: "Life of a piece in ms before it fades out (±20% per piece). NaN, 0 or negative uses the preset's default." },
    { name: "scalar", type: "number", default: "1", description: "Size multiplier." },
    { name: "shapes", type: "ConfettiShape[]", default: '["square", "circle", "half", "ribbon"] (weighted)', description: 'Built-in names, { path, size } for an SVG path in a square viewBox (default 24), or { text } for an emoji or glyph. A bare string starting with M is a path, any other is a glyph.' },
    { name: "colors", type: "string[]", default: "highlight, primary, sun, foreground, ink, ai", description: "Any CSS colour or a token name, read from the theme when it fires. Default tokens that vanish against the background are left out." },
    { name: "zIndex", type: "number", default: "var(--z-max)", description: "Stacking order of the full-screen canvas. By default the max layer, above toasts and dialogs." },
    { name: "container", type: "Element | RefObject", description: "Draw inside this element (clipped to its box and radius) instead of over the viewport." },
    { name: "announce", type: "string", description: 'Spoken once through the shared live region when it fires, e.g. "Order placed". Sent even when motion is off.' },
    { name: "motion", type: '"full" | "reduced" | "off"', description: "Override the tier read from data-motion and prefers-reduced-motion." },
    { name: "signal", type: "AbortSignal", description: "Stops this call and removes its pieces." },
  ],
  states: ["data-state=idle|playing (marker)", "data-motion=full|reduced|off (read from the closest ancestor)"],
  tokens: ["highlight", "primary", "sun", "foreground", "ink", "ai", "background", "z-max"],
  motion: [
    "full: gravity, air drag, flutter, 3D flip and spin on one canvas at 60fps, fading at the end of each piece's life",
    "reduced (data-motion or prefers-reduced-motion): seven stickers appear around the origin, hold and fade in about a second, no flight",
    "off: nothing is drawn; announce still speaks",
    "Pauses while the tab is hidden; the time step is clamped so nothing jumps on return",
  ],
  accessibility: {
    keyboard: [],
    notes: [
      "The canvas is aria-hidden, role presentation, pointer-events none and outside the tab order: it never blocks a click or takes focus.",
      "Confetti carries no information on its own. Pair it with visible text (a Result, a toast) and pass announce for screen readers.",
      "Respects data-motion on the closest ancestor (and the root), then prefers-reduced-motion; data-motion=\"full\" overrides the OS setting.",
      "Safe to import and call during server rendering: it does nothing until there is a DOM.",
    ],
  },
  registryDependencies: ["announce"],
  dependencies: [],
  example: `import { confetti, useConfetti, Confetti } from "@kairos-ds/ui";

// Imperative: resolves when the last piece fades
await confetti({ preset: "cannons", announce: "Order placed" });

// Custom shapes
confetti({ shapes: [{ path: heartPath }, { text: "🎉" }], colors: ["highlight", "primary"] });

// Hook with defaults
const fire = useConfetti({ preset: "fireworks" });

// From a click point
<button onClick={(e) => confetti({ preset: "pop", origin: e })}>Like</button>

// Declarative: fires on mount, inside one card
<Confetti fire preset="burst" container={cardRef} />`,
});
