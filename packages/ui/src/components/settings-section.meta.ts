import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Settings Section",
  slug: "settings-section",
  kind: "core",
  group: "Account",
  summary: "The settings layout primitive: section header beside its content, a card with its own Save and unsaved state, and a page-level unsaved bar.",
  use: [
    "Every settings page: profile, workspace, billing, notifications"
  ],
  avoid: [
    "Single-field inline edits: use EditableFieldRow inside a section"
  ],
  parts: [
    {
      "name": "SettingsSection",
      "slot": "settings-section",
      "description": "Header and body (data-layout)."
    },
    {
      "name": "Header",
      "slot": "settings-section-header",
      "description": "Title and description."
    },
    {
      "name": "Body",
      "slot": "settings-section-body",
      "description": "Content."
    },
    {
      "name": "SettingsCard",
      "slot": "settings-card",
      "description": "Panel; a form with Save when onSave is set."
    },
    {
      "name": "Footer",
      "slot": "settings-card-footer",
      "description": "Unsaved note, Discard, Save."
    },
    {
      "name": "UnsavedChangesBar",
      "slot": "unsaved-changes-bar",
      "description": "Sticky page bar."
    }
  ],
  variants: [
    {
      "name": "layout",
      "values": [
        "split",
        "stacked"
      ],
      "default": "split"
    }
  ],
  props: [
    { name: "labels", type: "Partial<SettingsCardLabels>", description: "On SettingsCard, every string, for translation: Unsaved changes, Discard, Saving\u2026, Save (saveLabel wins). UnsavedChangesBar takes Partial<UnsavedChangesBarLabels> (message, region name, Discard, Save changes; message wins). Defaults in defaultSettingsCardLabels and defaultUnsavedChangesBarLabels." },
    {
      "name": "title / description",
      "type": "ReactNode",
      "description": "Section header."
    },
    {
      "name": "SettingsCard.dirty",
      "type": "boolean",
      "description": "Changes since the last save."
    },
    {
      "name": "SettingsCard.onSave / onDiscard / saving",
      "type": "() => void | Promise / () => void / boolean",
      "description": "Save flow."
    },
    {
      "name": "SettingsCard.hint",
      "type": "ReactNode",
      "description": "Footer text when nothing changed."
    },
    {
      "name": "UnsavedChangesBar.open",
      "type": "boolean",
      "description": "Show the bar."
    }
  ],
  states: [
    "data-layout",
    "data-dirty",
    "aria-busy"
  ],
  tokens: [
    "card",
    "border",
    "raised",
    "popover",
    "foreground",
    "muted-foreground",
    "primary",
    "z-header",
  ],
  motion: [
    "snap-in",
    "press",
    "loading"
  ],
  accessibility: {
    "role": "region (section labelled by its title)",
    "keyboard": [
      {
        "keys": "Enter",
        "action": "Saves the card from any field"
      }
    ],
    "notes": [
      "\"Unsaved changes\" is a polite live region.",
      "Save stays disabled until something changes."
    ]
  },
  registryDependencies: [
    "utils",
    "button"
  ],
  dependencies: [],
  example: "<SettingsSection title=\"Profile\" description=\"Shown on your public page.\">\n  <SettingsCard dirty={dirty} onSave={save} onDiscard={reset}>…</SettingsCard>\n</SettingsSection>",
});
