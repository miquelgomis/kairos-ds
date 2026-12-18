import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "SecretCode",
  slug: "easter-egg",
  kind: "core",
  group: "Feedback",
  summary:
    "An easter egg: a secret key sequence (the Konami code by default, or a word like \"kairos\") that plays confetti, a party, emoji rain, a full-screen reveal with a promo code, or anything you render. Also as useKeySequence and partyMode.",
  use: [
    "A reward for curious people: a hidden promo code, a launch-week surprise, a team joke",
    "Unlocking a hidden tool for your own team: a debug panel, feature flags, a theme preview (effect \"custom\")",
    "On-brand fun on marketing sites, 404 pages and docs",
  ],
  avoid: [
    "Anything a person needs to find to use the product: hidden means most people never see it",
    "Real shortcuts: use useHotkey and list them in KeyboardShortcuts",
    "Gating security or paid features: a key sequence is not a secret, it ships in your JavaScript",
  ],
  parts: [
    { name: "SecretCode", slot: "secret-code", description: "A display: contents wrapper. data-state idle|unlocked, data-progress the steps matched. Wraps your children or the render-prop output." },
    { name: "SecretCodeHint", slot: "secret-code-hint", description: "Optional dots that fill (highlight) as the code is typed; unfilled dots are foreground/25. aria-hidden. Each dot is secret-code-dot with data-state on|off." },
    { name: "(takeover)", slot: "secret-code-takeover", description: "The full-screen ink slab dialog of the takeover effect: eyebrow, Funnel Display title, description, the code ticket (secret-code-ticket) with a copy button, your action and a close button. Sun and highlight family shapes as decoration (secret-code-marks, aria-hidden)." },
  ],
  variants: [
    {
      name: "effect",
      values: ["celebration", "party", "rain", "takeover", "custom"],
      default: "celebration",
      description:
        "celebration: confetti cannons, then fireworks. party: the primary, highlight and sun tokens rotate through a palette, buttons, badges, cards and headings wiggle, and small confetti pops go off, then everything is restored. rain: emoji or your shapes fall from the top. takeover: a full-screen ink slab dialog with a big message and a promo code. custom: no visuals of its own, use onMatch or the render prop. Pass an array to combine them.",
    },
  ],
  props: [
    { name: "sequence", type: "string | string[]", default: "KONAMI (↑ ↑ ↓ ↓ ← → ← → B A)", description: "Keys by event.key. An array, keys separated by spaces (\"ArrowUp ArrowUp b a\"), or a word typed letter by letter (\"kairos\"). Arrows can be written ↑ ↓ ← → or up/down/left/right; letters ignore case." },
    { name: "effect", type: "SecretCodeEffect | SecretCodeEffect[]", default: "\"celebration\"", description: "What plays when the code matches." },
    { name: "scope", type: "\"document\" | \"self\"", default: "\"document\"", description: "Hear keys anywhere, or only while focus is inside the wrapper. Party mode paints the same scope." },
    { name: "duration", type: "number", default: "6000 party, 4000 rain", description: "How long party and rain last, in ms." },
    { name: "colors", type: "string[]", default: "highlight, sun, ai, primary (party); the confetti defaults otherwise", description: "Token names or CSS colours for confetti, rain and the party palette. Raw colours get ink or paper text, whichever reads." },
    { name: "shapes", type: "ConfettiShape[]", default: "🎉 ✨ 💖 ⭐ for rain", description: "Confetti shapes for celebration and rain: built-in names, { path } or { text }." },
    { name: "message", type: "string", default: "\"Secret code unlocked\"", description: "Spoken through the shared live region on unlock, in every motion tier." },
    { name: "takeover", type: "{ eyebrow?, title?, description?, code?, codeLabel?, action?, closeLabel?, copyLabel?, closeHint? }", default: "title \"You found it\"", description: "Content of the takeover effect, every string translatable. code shows a ticket with a copy button; action is your call to action." },
    { name: "sound", type: "string | () => void", description: "Off by default. A URL played with Audio, or your own function, called from the key press (a user gesture)." },
    { name: "onMatch", type: "({ source, count }) => void", description: "source is keyboard, touch, feed or trigger." },
    { name: "onProgress", type: "(step, total) => void", description: "Called when the matched steps change, including back to 0." },
    { name: "hint", type: "boolean", default: "false", description: "Show the progress dots." },
    { name: "timeout", type: "number", default: "1500", description: "Longest pause between steps, in ms, before it starts over. 0 for none." },
    { name: "allowInInputs", type: "boolean", default: "false", description: "Count keys typed into fields and contenteditable." },
    { name: "once", type: "boolean", default: "false", description: "Stop listening after the first match." },
    { name: "touch", type: "boolean | SwipeStep[]", default: "false", description: "Also listen for swipes and taps. true derives them from the keys (arrows become swipes, other keys taps): the Konami code becomes swipe ↑ ↑ ↓ ↓ ← → ← → then tap tap." },
    { name: "enabled", type: "boolean", default: "true", description: "" },
    { name: "motion", type: "\"full\" | \"reduced\" | \"off\"", description: "Override the tier read from data-motion and prefers-reduced-motion." },
    { name: "children", type: "ReactNode | (state) => ReactNode", description: "state: { unlocked, count, progress, total, feed(key), trigger(), reset() }. feed lets on-screen buttons enter the code. reset() forgets the steps typed and the progress shown, and closes the takeover." },
    { name: "useKeySequence(sequence, onMatch, options)", type: "hook", description: "Detection only. Options: enabled, timeout, allowInInputs, once, target (element or ref), touch, onProgress. Returns { progress, total, count, feed, reset }." },
    { name: "partyMode({ target, duration, colors, pops, motion, signal })", type: "function", description: "The party effect on its own. Resolves when the page is restored; abort the signal to stop early." },
    { name: "KONAMI / KONAMI_TOUCH / parseSequence / swipesFor", type: "constants and helpers", description: "" },
    { name: "KonamiCode", type: "alias", description: "Same component as SecretCode." },
    { name: "createSequenceMatcher(steps, matches, { timeout })", type: "function (keyboard-shortcuts)", description: "The DOM-free matcher behind useKeySequence and useHotkey: keeps the longest typed tail that still starts the sequence." },
  ],
  states: [
    "data-state=idle|unlocked (wrapper)",
    "data-progress=<steps matched> (wrapper)",
    "data-state=on|off (hint dots)",
    "data-party=full|reduced on the party target while a party runs: style your own extras with [data-party]",
    "[data-party-ignore] on an element keeps it and its children still; [data-party-wiggle] opts an element into the wiggle",
  ],
  tokens: ["highlight", "highlight-foreground", "primary", "primary-foreground", "sun", "sun-foreground", "ai", "ring", "ink", "ink-foreground", "foreground"],
  motion: [
    "full: celebration is cannons then fireworks; party rotates the palette every 560ms, wiggles up to 48 visible elements with the spring-bouncy easing (rotate and a 3px hop, smaller for big elements) and pops confetti; rain falls in waves; the takeover slab opens from the middle and its parts snap in",
    "reduced (data-motion or prefers-reduced-motion): confetti shows still stickers, party swaps the palette once and holds it without movement, the takeover appears without the reveal",
    "off: no confetti, no party, no rain; onMatch, the takeover dialog (it carries content) and the announcement still happen",
    "Everything is undone when it ends, on abort and on unmount: CSS variables are restored to their exact previous inline values, animations cancelled, timers cleared",
  ],
  accessibility: {
    role: "dialog (takeover)",
    keyboard: [
      { keys: "↑ ↑ ↓ ↓ ← → ← → B A", action: "The default code (any sequence you set)" },
      { keys: "Escape", action: "Closes the takeover" },
      { keys: "Tab", action: "Moves inside the takeover: copy, your action, close" },
    ],
    notes: [
      "Plain keys are ignored while typing in inputs, textareas, selects and contenteditable, and keys held with ⌘, Ctrl or Alt never count, so shortcuts and forms are untouched. Key repeats are ignored.",
      "Enter and Space pressed on a focused button are presses of that button, not steps (unless the code uses them), and taps on controls are not touch steps, so an on-screen pad that calls feed() works with keyboard and touch.",
      "The unlock is announced through the shared live region. Only the takeover moves focus: it is a modal dialog with a focus trap that returns focus where it was.",
      "The takeover closes with Escape, its close buttons, or a click anywhere outside the code ticket and buttons.",
      "The hint dots are decorative and hidden from assistive tech; never rely on the code for anything a person must be able to reach.",
      "Offer another way in for mouse, touch and switch users when the egg matters (feed() from on-screen buttons, or touch).",
      "Safe during server rendering: it does nothing until there is a DOM.",
    ],
  },
  registryDependencies: ["confetti", "keyboard-shortcuts", "dialog", "button", "copy-button", "announce"],
  dependencies: [],
  example: `import { SecretCode, useKeySequence, KONAMI } from "@kairos-ds/ui";

// Just the detection
useKeySequence(KONAMI, () => setUnlocked(true), { once: true });

// The Konami code, confetti and a party
<SecretCode effect={["celebration", "party"]} touch />

// A word, emoji rain
<SecretCode sequence="kairos" effect="rain" shapes={[{ text: "🌸" }, { text: "✨" }]} />

// A promo code reveal
<SecretCode
  effect="takeover"
  takeover={{ title: "You found it", description: "30% off your first order.", code: "KONAMI30" }}
/>

// Custom: unlock a debug panel
<SecretCode sequence="debug" effect="custom" once>
  {({ unlocked }) => (unlocked ? <DebugPanel /> : null)}
</SecretCode>`,
});
