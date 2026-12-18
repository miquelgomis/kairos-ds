import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Profile Completeness",
  slug: "profile-completeness",
  kind: "core",
  group: "Account",
  summary: "\"Your profile is 60% complete\": a meter and the missing steps, each with the one action that finishes it.",
  use: [
    "Onboarding nudges in an account area, seller setup, host setup"
  ],
  avoid: [
    "Multi-step forms: use Stepper"
  ],
  parts: [
    {
      "name": "ProfileCompleteness",
      "slot": "profile-completeness",
      "description": "Card (data-state)."
    },
    {
      "name": "Item",
      "slot": "profile-completeness-item",
      "description": "One step."
    }
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<ProfileCompletenessLabels>", description: "Every string, for translation: titles, steps left, the spoken meter value, done/to-do suffixes, the default action and Dismiss. title wins over labels.title. Defaults in defaultProfileCompletenessLabels." },
    {
      "name": "items",
      "type": "{ id, label: ReactNode, done, actionLabel?, doneActionLabel?, href?, onClick?, weight?, icon? }[]",
      "description": "Steps. A done item with doneActionLabel (\"Edit\", \"View\") keeps its href or onClick as a quiet button and is not struck through."
    },
    {
      "name": "title / description",
      "type": "string / ReactNode",
      "description": "Header."
    },
    {
      "name": "onDismiss",
      "type": "() => void",
      "description": "Hide the card."
    },
    {
      "name": "dismissible",
      "type": "boolean",
      "description": "Allow dismissing before 100%.",
      "default": "false"
    }
  ],
  states: [
    "data-state=\"complete|incomplete\"",
    "data-state=\"done|todo\" (items)"
  ],
  tokens: [
    "card",
    "border",
    "foreground",
    "muted-foreground",
    "success",
    "success-foreground"
  ],
  motion: [
    "layout",
    "press"
  ],
  accessibility: {
    "role": "meter",
    "keyboard": [],
    "notes": [
      "The meter has aria-valuetext \"60% complete\".",
      "Each step says done or to do in text."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "format",
    "button",
    "locale-provider"
  ],
  dependencies: [],
  example: "<ProfileCompleteness items={[{ id: \"photo\", label: \"Add a profile photo\", done: false, actionLabel: \"Add photo\", href: \"/profile/photo\" }]} />",
});
