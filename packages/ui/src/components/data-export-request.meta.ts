import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Data Export Request",
  slug: "data-export-request",
  kind: "core",
  group: "Account",
  summary: "\"Download your data\": request an archive, see it being prepared, download before it expires, and earlier requests.",
  use: [
    "GDPR right of access in privacy settings"
  ],
  avoid: [
    "Exporting a table view: use a data table action"
  ],
  parts: [
    {
      "name": "DataExportRequest",
      "slot": "data-export-request",
      "description": "Status card and history (data-status)."
    },
    {
      "name": "Item",
      "slot": "data-export-item",
      "description": "One earlier export."
    }
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<DataExportRequestLabels>", description: "Every string, for translation: titles per state, archive and estimate lines, download and request buttons, history badges, announcement. Sizes and dates arrive in the locale; estimate wins over labels.estimate. Defaults in defaultDataExportRequestLabels." },
    {
      "name": "current",
      "type": "DataExport | null",
      "description": "{ id, requestedAt, status, size?, expiresAt?, href? }."
    },
    {
      "name": "history",
      "type": "DataExport[]",
      "description": "Earlier exports."
    },
    {
      "name": "onRequest",
      "type": "() => void | Promise",
      "description": "Start one."
    },
    {
      "name": "onDownload",
      "type": "(id) => void",
      "description": "When there's no href."
    },
    {
      "name": "estimate",
      "type": "string",
      "description": "Timing line."
    },
    {
      "name": "contents",
      "type": "string",
      "description": "What the archive holds."
    }
  ],
  states: [
    "data-status=\"idle|preparing|ready|expired|failed\""
  ],
  tokens: [
    "card",
    "border",
    "foreground",
    "muted-foreground",
    "success",
    "destructive",
    "primary"
  ],
  motion: [
    "loading",
    "press"
  ],
  accessibility: {
    "role": "region",
    "keyboard": [],
    "notes": [
      "Status text is a polite live region.",
      "Dates and sizes go through the locale.",
      "A failed request shows its message; a javascript: or data: href becomes no link."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "announce",
    "format",
    "badge",
    "button",
    "locale-provider"
  ],
  dependencies: [],
  example: "<DataExportRequest current={{ id: \"1\", status: \"preparing\", requestedAt: new Date() }} onRequest={request} />",
});
