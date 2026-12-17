import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Tour",
  slug: "tour",
  kind: "core",
  group: "Overlays",
  summary: "An onboarding tour: step popovers anchored to elements with \"2 of 5\", a spotlight on the target, Back / Next / Done and Skip, remembered once finished.",
  use: ["A first-run walkthrough of a few key places"],
  avoid: ["Explaining one control: use a Tooltip or a Popover", "Long tutorials: use docs"],
  parts: [
    { name: "spotlight", slot: "tour-spotlight", description: "Dims the page with a cut-out." },
    { name: "target ring", slot: "tour-target-ring", description: "Focus-ring outline around the target." },
    { name: "step", slot: "tour-step", description: "The step popover (role=dialog)." },
    { name: "progress", slot: "tour-progress", description: "\"2 of 5\"." },
    { name: "title / content", slot: "tour-title / tour-content", description: "" },
    { name: "skip", slot: "tour-skip", description: "Closes the tour." },
  ],
  variants: [

  ],
  props: [
    { name: "steps", type: "TourStep[]", description: "target (selector, element or function), title, content, side, align." },
    { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / function", description: "" },
    { name: "step / defaultStep / onStepChange", type: "number / number / function", description: "" },
    { name: "onFinish", type: "() => void", description: "" },
    { name: "storageKey", type: "string", description: "Remember completion in localStorage." },
    { name: "spotlight", type: "boolean", default: "true", description: "" },
    { name: "labels", type: "Partial<TourLabels>", description: "Every string, for translation: next, back, done, skip, progress(current, total, fmt) with numbers in the locale. Defaults in defaultTourLabels." },
  ],
  states: ["data-state", "data-side"],
  tokens: ["popover", "border", "ink", "ring", "foreground", "z-overlay", "z-modal", "z-popover"],
  motion: ["enter-popover", "scrim-in", "layout"],
  accessibility: {
    role: "dialog",
    keyboard: [
      { keys: "Tab", action: "Moves through the step's buttons" },
      { keys: "Escape", action: "Ends the tour (counts as skipped)" },
    ],
    notes: ["Each step moves focus to its title; ending the tour returns focus to where it was.", "Not modal: the page stays reachable, nothing is trapped.", "Steps without a target are centred."],
  },
  registryDependencies: ["button", "icons", "surface"],
  dependencies: ["radix-ui"],
  example: "const steps = [\n  { target: \"#new-project\", title: \"Start a project\", content: \"Everything lives in a project.\" },\n  { target: \"[data-tour=search]\", title: \"Find anything\", content: \"Press ⌘K from anywhere.\" },\n];\n<Tour steps={steps} defaultOpen storageKey=\"onboarding-v1\" />",
});
