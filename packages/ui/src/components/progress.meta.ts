import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Progress",
  slug: "progress",
  kind: "core",
  group: "Feedback",
  summary: "How much of a known amount of work is done, with a label and an honest, rounded ETA.",
  use: ["Uploads, indexing, batch evals, exports: anything with a known total", "Replacing a spinner whenever the total is known"],
  avoid: [
    "Consumption against a limit (context, budget): use UsageMeter",
    "Unknown duration: show Elapsed; use value={null} only when even elapsed time is meaningless",
    "Step-by-step agent plans: use StepList",
  ],
  parts: [
    { name: "Progress", slot: "progress-field", description: "Wrapper with label, value and ETA." },
    { name: "(label)", slot: "progress-label", description: "What is progressing; names the bar." },
    { name: "(value)", slot: "progress-value", description: "Percentage or valueText, and ETA." },
    { name: "(track)", slot: "progress", description: "The progressbar." },
    { name: "(indicator)", slot: "progress-indicator", description: "The filled part." },
  ],
  variants: [{ name: "size", values: ["sm", "md"], default: "md" }],
  props: [
    { name: "value", type: "number | null", description: "0–max. null means indeterminate: use only when the amount is truly unknown." },
    { name: "max", type: "number", default: "100", description: "Total." },
    { name: "label", type: "ReactNode", description: "Visible label and accessible name." },
    { name: "tone", type: '"default" | "success" | "warning" | "destructive" | "critical"', default: '"default"', description: "Bar colour, for a value that is a grade (a health or completeness score): critical is the darkest red. Colour adds to the printed value, never replaces it." },
    { name: "eta", type: "number", description: "ms remaining; shown rounded (\"About 2 min left\"). NaN, Infinity or negative shows no ETA." },
    { name: "valueText", type: "string", description: "Replaces the percentage, e.g. \"1,204 of 3,800 files\"." },
    { name: "showValue", type: "boolean", default: "true when determinate", description: "Show the printed value." },
  ],
  states: ["data-state=loading|complete|indeterminate", "data-size"],
  tokens: ["raised", "foreground", "muted-foreground", "success", "text-caption"],
  motion: ["layout", "loading"],
  accessibility: {
    role: "progressbar",
    keyboard: [],
    notes: [
      "aria-valuetext reads the value and the ETA together.",
      "Under reduced motion the indeterminate bar stops moving; the label still says what is happening.",
      "Progress is not announced on every change; announce completion yourself if it matters.",
    ],
  },
  registryDependencies: ["utils", "time"],
  dependencies: ["radix-ui"],
  example: `<Progress label="Indexing repository" value={1204} max={3800} valueText="1,204 of 3,800 files" eta={95_000} />`,
});
