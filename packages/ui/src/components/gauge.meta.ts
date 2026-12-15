import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Gauge",
  slug: "gauge",
  kind: "core",
  group: "Data display",
  summary: "A semicircle meter for one value against a range, with threshold bands on the edge and the value's status printed with an icon.",
  use: ["CPU, memory, budget used", "Latency against an SLO", "A score with good, warning and critical bands"],
  avoid: ["Progress toward completion: use ProgressRing or Progress", "Several values: use RadialBarChart or BarList"],
  parts: [
    { name: "Gauge", slot: "gauge", description: "The meter (role=meter)." },
    { name: "Gauge value arc", slot: "gauge-value", description: "The filled arc, in the colour of the current band." },
    { name: "Gauge band", slot: "gauge-band", description: "One threshold band on the outer edge." },
    { name: "Gauge figure / label / status", slot: "gauge-figure", description: "The value, what it measures and the band's status (gauge-label, gauge-status)." },
  ],
  variants: [{ name: "size", values: ["sm", "md", "lg"], default: "md" }],
  props: [
    { name: "value", type: "number", description: "Current value." },
    { name: "min / max", type: "number", default: "0 / 100", description: "Range." },
    { name: "label", type: "string", description: "What it measures; the meter's accessible name." },
    { name: "thresholds", type: "{ from: number; status: \"good\" | \"warning\" | \"critical\"; label? }[]", description: "Bands from min to max; the value's band colours the arc and names its status." },
    { name: "valueFormatter / format", type: "function / preset", description: "Formats the value and the range ends." },
    { name: "showRange", type: "boolean", default: "true", description: "Print min and max at the ends." },
  ],
  states: ["data-status=good|warning|critical"],
  tokens: ["muted", "chart-2", "success", "warning", "destructive", "foreground", "muted-foreground", "card"],
  motion: ["animate-draw-stroke"],
  accessibility: {
    role: "meter",
    keyboard: [],
    notes: [
      "role=meter with aria-valuenow, min, max and a valuetext that includes the status: \"82%, Warning\".",
      "Status is shape and words first (icon and label); colour only repeats it. A single value needs no data table.",
    ],
  },
  registryDependencies: ["utils", "chart-core", "icons", "locale-provider"],
  dependencies: [],
  example: `<Gauge\n  label="Monthly budget used"\n  value={0.82}\n  max={1}\n  format="percent"\n  thresholds={[{ from: 0, status: "good" }, { from: 0.75, status: "warning" }, { from: 0.95, status: "critical", label: "Over budget soon" }]}\n/>`,
});
