import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "CsvImport",
  slug: "csv-import",
  kind: "core",
  group: "Back office",
  summary:
    "A four-step CSV import: upload, match columns to your fields (auto-matched by name), review every row with problems marked and fixable in place, then import the valid rows with progress and a result.",
  use: [
    "Bulk-adding contacts, customers or members",
    "Importing products, prices or stock into a store",
    "Loading listings, bookings or tickets from another tool",
    "Any back office table people fill from a spreadsheet",
  ],
  avoid: [
    "Attaching a file that is stored as is: use FileUpload or Dropzone",
    "Editing data that is already in the product: use DataTable with editable columns or EditableGrid",
    "Exporting: DataTable has CSV export built in",
  ],
  parts: [
    { name: "CsvImport", slot: "csv-import", description: "A section labelled by its title with a Stepper; data-step upload | map | review | import." },
    { name: "(upload)", slot: "csv-import-upload", description: "Dropzone, the template download and the columns we read." },
    { name: "(map)", slot: "csv-import-map", description: "One row per field (csv-import-mapping, data-state mapped | unmapped): a column picker, a sample value, Matched by name." },
    { name: "(review)", slot: "csv-import-review", description: "Counts (csv-import-summary), an All / With problems filter, the rows in a DataTable with editable cells, the problems download and the confirm button." },
    { name: "(result)", slot: "csv-import-result", description: "data-state running | done | failed | cancelled: progress with Cancel, then the result." },
  ],
  variants: [],
  props: [
    { name: "fields", type: "{ id, label, required?, type?, options?, aliases?, unique?, example?, validate? }[]", description: "Your columns. type: text, email, number, integer, date, url, phone, boolean, enum." },
    { name: "onImport", type: "(rows, { signal, onProgress }) => void | { imported?, message? } | Promise<…>", description: "Save the valid rows (values keyed by field id). Call onProgress(done) for the bar; respect signal for Cancel; throw to show the error." },
    { name: "title", type: "ReactNode", default: "Import from CSV", description: "Section heading." },
    { name: "noun", type: "[singular, plural]", default: "[\"row\", \"rows\"]", description: "Copy on buttons and results: Import 121 contacts." },
    { name: "maxSize", type: "number", default: "10 000 000 (10 MB)", description: "Largest file accepted, in bytes." },
    { name: "templateFilename", type: "string | null", default: "template.csv", description: "Template download (header and example row); null hides it." },
    { name: "errorsFilename", type: "string", default: "rows-with-problems.csv", description: "Download of rows with problems, with a Problems column." },
    { name: "defaultCsv / defaultFileName", type: "string", description: "Start from CSV text (pasted data) at the matching step." },
    { name: "onStepChange / onDone", type: "(step) => void / () => void", description: "Follow the step; Done on the result." },
    { name: "parseCsv(text, options)", type: "CsvParseResult", description: "The RFC 4180 reader (lib/csv): quotes, escaped quotes, line breaks in quotes, BOM, , ; tab | sniffed." },
    { name: "toCsv(rows, options)", type: "string", description: "Writer; escapes formulas (= + - @) by default." },
    { name: "autoMapColumns / validateCsvRows / validateCsvValue / csvErrorReport / csvTemplate", type: "functions", description: "Each step's logic on its own, for server-side checks or your own flow." },
  ],
  states: ["data-step", "data-state (result, mapping rows)"],
  tokens: ["card", "border", "foreground", "muted-foreground", "destructive", "success", "font-display", "font-mono", "radius-2xl"],
  motion: ["enter-content (steps)", "snap-in (result check)"],
  accessibility: {
    role: "region (section labelled by the title)",
    keyboard: [
      { keys: "Enter / Space (dropzone)", action: "Open the file picker; paste also works while it has focus" },
      { keys: "Enter (on an earlier step)", action: "Go back to it (Upload, Match columns, Review)" },
      { keys: "Arrows (review table)", action: "Move between cells; Enter edits a cell, Escape cancels" },
    ],
    notes: [
      "Each step's heading takes focus as it opens, so screen readers start at the top of the new step.",
      "Reading the file, the import and its result are announced (128 rows read. 5 of 6 columns matched.).",
      "Problems are words in the cell and in a Problems column, not colour alone; the mobile layout stacks each row as a card.",
      "Parsing happens in the browser; nothing is uploaded until onImport runs.",
      "The problems download escapes formulas so a spreadsheet never runs a cell.",
    ],
  },
  registryDependencies: ["utils", "icons", "announce", "format", "csv", "button", "data-table", "data-table-core", "dropzone", "locale-provider", "progress", "segmented-control", "select", "stepper"],
  dependencies: [],
  example: `<CsvImport\n  title="Import contacts"\n  noun={["contact", "contacts"]}\n  fields={[\n    { id: "name", label: "Name", required: true },\n    { id: "email", label: "Email", type: "email", required: true, unique: true, aliases: ["e-mail"] },\n    { id: "plan", label: "Plan", type: "enum", options: ["Free", "Pro", "Team"] },\n  ]}\n  onImport={async (rows, { onProgress }) => {\n    for (let i = 0; i < rows.length; i += 50) {\n      await saveContacts(rows.slice(i, i + 50));\n      onProgress(Math.min(rows.length, i + 50));\n    }\n  }}\n/>`,
});
