import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Table",
  slug: "table",
  kind: "core",
  group: "Data display",
  summary: "Semantic table parts with a scroll wrapper, density, stripes, column rules, a sticky header and an optional stacked layout for narrow containers.",
  use: ["Small, static tabular data: a pricing grid, a comparison, an eval summary", "The building block under DataTable"],
  avoid: ["Sorting, filtering, selection or pagination: use DataTable", "Layout: use grid or flex", "Two-column key/value pairs: use DescriptionList"],
  parts: [
    { name: "Table", slot: "table", description: "The table element, inside a horizontally scrolling container (data-slot=\"table-container\")." },
    { name: "TableHeader", slot: "table-header", description: "thead." },
    { name: "TableBody", slot: "table-body", description: "tbody." },
    { name: "TableFooter", slot: "table-footer", description: "tfoot, for totals." },
    { name: "TableRow", slot: "table-row", description: "tr. data-state=\"selected\" highlights it." },
    { name: "TableHead", slot: "table-head", description: "th." },
    { name: "TableCell", slot: "table-cell", description: "td. label=\"…\" names the value in the stacked layout (data-label)." },
    { name: "TableCaption", slot: "table-caption", description: "caption: the table's visible name." },
  ],
  variants: [
    { name: "density", values: ["compact", "comfortable"], default: "comfortable" },
    { name: "responsive", values: ["scroll", "stack"], default: "scroll", description: "stack: each row becomes a card of label/value pairs below 40rem of container width." },
  ],
  props: [
    { name: "containerProps", type: "ComponentProps<\"div\">", description: "Props for the scroll container (max height, region role)." },
    { name: "density", type: "\"compact\" | \"comfortable\"", default: "\"comfortable\"", description: "Row height." },
    { name: "striped", type: "boolean", default: "false", description: "Alternate row tint." },
    { name: "bordered", type: "boolean", default: "false", description: "Rules between columns." },
    { name: "stickyHeader", type: "boolean", default: "false", description: "Header stays visible; give containerProps a max height." },
    { name: "responsive", type: "\"scroll\" | \"stack\"", default: "\"scroll\"", description: "How the table adapts to a narrow container." },
    { name: "label (TableCell)", type: "string", description: "Column name shown before the value in the stacked layout." },
  ],
  states: ["data-state=selected (TableRow)", "data-density", "data-striped", "data-bordered", "data-sticky-header", "data-responsive", "data-label (TableCell)"],
  tokens: ["background", "foreground", "muted", "muted-foreground", "border", "text-caption", "text-body-sm"],
  motion: ["hover"],
  accessibility: {
    role: "table",
    keyboard: [{ keys: "Tab", action: "Moves to interactive content inside cells" }],
    notes: [
      "Give every table a name: a TableCaption or aria-label.",
      "Use scope=\"col\" / scope=\"row\" on th when headers are not in the first row or column.",
      "Numbers align right (className=\"text-right\") and use tabular figures so digits line up.",
    ],
  },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<Table>\n  <TableCaption>Eval scores, last run</TableCaption>\n  <TableHeader>\n    <TableRow><TableHead>Suite</TableHead><TableHead className="text-right">Score</TableHead></TableRow>\n  </TableHeader>\n  <TableBody>\n    <TableRow><TableCell>Retrieval</TableCell><TableCell className="text-right">0.91</TableCell></TableRow>\n  </TableBody>\n</Table>`,
});
