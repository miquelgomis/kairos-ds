import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "StepList",
  slug: "step-list",
  kind: "agent",
  group: "Execution",
  summary: "An agent's plan as an ordered list whose steps change state as the work moves.",
  use: ["Showing a plan before and during execution", "Multi-step tasks where people want to know what is next"],
  avoid: ["Wizard navigation for a person: use a form with sections", "Single actions: use ToolCall"],
  parts: [
    { name: "StepList", slot: "step-list", description: "Ordered list." },
    { name: "Step", slot: "step", description: "One step, with its glyph and rail." },
    { name: "StepTitle", slot: "step-title", description: "What the step does." },
    { name: "StepDescription", slot: "step-description", description: "Detail or result." },
  ],
  variants: [{ name: "status", values: ["pending", "running", "success", "error", "cancelled", "waiting"], default: "pending", description: "On Step." }],
  props: [],
  states: ["data-status", "aria-current=step"],
  tokens: ["foreground", "muted-foreground", "border", "rule", "ai", "success", "destructive", "primary"],
  motion: ["stream", "reveal", "morph", "tick", "loading"],
  accessibility: {
    role: "list",
    keyboard: [],
    notes: ["The running or waiting step has aria-current=\"step\".", "Each glyph has a text status for screen readers."],
  },
  registryDependencies: ["utils", "status", "icon"],
  dependencies: [],
  example: `<StepList>\n  <Step status="success"><StepTitle>Read the auth module</StepTitle></Step>\n  <Step status="running"><StepTitle>Write the migration</StepTitle></Step>\n  <Step status="pending"><StepTitle>Run tests</StepTitle></Step>\n</StepList>`,
});
