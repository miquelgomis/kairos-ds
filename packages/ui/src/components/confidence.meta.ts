import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Confidence",
  slug: "confidence",
  kind: "agent",
  group: "Trust & control",
  summary: "How sure the agent is, said honestly: low, medium or high with a reason, and a number only when it was calibrated against real outcomes.",
  use: [
    "Next to an answer, extraction or recommendation a person may act on",
    "Flagging low-confidence output for review",
  ],
  avoid: [
    "Raw model log-probabilities or made-up percentages: the API requires a calibration basis for any number",
    "Decoration on every message: show it where it changes what the person does",
  ],
  parts: [
    { name: "Confidence", slot: "confidence", description: "Root; data-level and data-variant." },
    { name: "Confidence (part)", slot: "confidence-meter", description: "Three bars, decorative (aria-hidden)." },
    { name: "Confidence (part)", slot: "confidence-reason", description: "Why." },
    { name: "Confidence (part)", slot: "confidence-calibration", description: "\"91% calibrated on 1,204 past answers\" (block only)." },
  ],
  variants: [
    { name: "level", values: ["low", "medium", "high"], default: "medium" },
    { name: "variant", values: ["inline", "block"], default: "inline" },
  ],
  props: [
    { name: "labels", type: "Partial<ConfidenceLabels>", description: "Every string, for translation: level words (the label prop still wins), percent(p) and the calibrated word. Defaults in defaultConfidenceLabels." },
    { name: "level", type: "\"low\" | \"medium\" | \"high\"", description: "Required." },
    { name: "reason", type: "ReactNode", description: "Why. Always give one for low." },
    { name: "calibrated", type: "{ probability: number; basis: string }", description: "A measured probability and how it was calibrated." },
    { name: "variant", type: "\"inline\" | \"block\"", default: "\"inline\"", description: "Inline in a row, or a block that explains itself." },
    { name: "label", type: "ReactNode", description: "Override \"Low confidence\" etc." },
  ],
  states: ["data-level=low|medium|high", "data-variant=inline|block"],
  tokens: ["foreground", "muted-foreground", "card", "border", "warning", "font-mono", "text-caption", "text-label"],
  motion: ["layout"],
  accessibility: {
    keyboard: [],
    notes: [
      "A calibrated probability that is not a finite number shows no percentage, never \"NaN%\".",
      "The level is text; the bars are decorative.",
      "Low uses the warning tone, never pink: it informs, it does not demand a decision.",
    ],
  },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<Confidence level="low" reason="Only one supplier lists this price; it may be out of date." />`,
});
