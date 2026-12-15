import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "KeyValueTable",
  "slug": "key-value-table",
  "kind": "core",
  "group": "Data display",
  "summary": "A two-column facts table (run metadata, order details, env vars) with row-header keys, copy buttons and a stacked layout on narrow containers.",
  "use": [
    "Details panels and side sheets",
    "Metadata where values are copied (ids, hashes, URLs)"
  ],
  "avoid": [
    "Many records: use DataTable",
    "Prose-like term definitions: use DescriptionList"
  ],
  "parts": [
    {
      "name": "KeyValueTable",
      "slot": "key-value-table",
      "description": "Root; @container/kv."
    },
    {
      "name": "(row)",
      "slot": "key-value-table-row",
      "description": "One pair."
    },
    {
      "name": "(copy)",
      "slot": "key-value-table-copy",
      "description": "Copy button."
    }
  ],
  "variants": [
    {
      "name": "density",
      "values": [
        "compact",
        "default"
      ],
      "default": "default"
    },
    {
      "name": "stack",
      "values": [
        "auto",
        "always",
        "never"
      ],
      "default": "auto"
    }
  ],
  "props": [
    {
      "name": "entries",
      "type": "KeyValueEntry[]",
      "description": "{ id, key, value, copyValue, mono, hint }."
    },
    {
      "name": "caption / showCaption",
      "type": "ReactNode / boolean",
      "description": "Name."
    },
    {
      "name": "keyWidth",
      "type": "string",
      "description": "default \"12rem\"."
    },
    {
      "name": "striped",
      "type": "boolean",
      "description": "Alternate row backgrounds."
    },
    {
      "name": "labels",
      "type": "Partial<KeyValueTableLabels>",
      "description": "Every string, for translation: copy buttons and their Copied / Could not copy announcements. Defaults in defaultKeyValueTableLabels."
    }
  ],
  "states": [
    "data-stack",
    "data-state=copied|idle (copy)"
  ],
  "tokens": [
    "foreground",
    "raised",
    "muted-foreground",
    "border",
    "ring",
    "text-body-sm",
    "text-caption",
    "text-code"
  ],
  "motion": [
    "hover"
  ],
  "accessibility": {
    "role": "table",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Moves to the copy buttons"
      },
      {
        "keys": "Enter / Space",
        "action": "Copies the value"
      }
    ],
    "notes": [
      "Keys are th scope=row.",
      "Copying is announced; copy buttons stay visible on touch and when focused."
    ]
  },
  "registryDependencies": [
    "utils",
    "icons",
    "announce"
  ],
  "dependencies": [],
  "example": "<KeyValueTable caption=\"Run\" entries={[{ key: \"Run id\", value: \"run_8f2c\", copyValue: \"run_8f2c\", mono: true }, { key: \"Model\", value: \"large-2\" }]} />"
});
