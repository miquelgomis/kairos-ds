import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Password Requirements",
  slug: "password-requirements",
  kind: "core",
  group: "Inputs",
  summary: "A live checklist of password rules that ticks as you type, with an optional breach check, announced politely.",
  use: [
    "Under a new-password field: sign-up, reset, change password"
  ],
  avoid: [
    "Current-password fields: never show rules there"
  ],
  parts: [
    {
      "name": "PasswordRequirements",
      "slot": "password-requirements",
      "description": "The list."
    },
    {
      "name": "Rule",
      "slot": "password-requirement",
      "description": "One rule with data-state."
    }
  ],
  variants: [],
  props: [
    {
      "name": "password",
      "type": "string",
      "description": "The current value."
    },
    {
      "name": "rules",
      "type": "{ id, label, test }[]",
      "description": "Policy.",
      "default": "defaultPasswordRules (12+ chars, mixed case, number or symbol)"
    },
    {
      "name": "breached",
      "type": "boolean | \"checking\"",
      "description": "Breach check result (e.g. HIBP range API)."
    },
    {
      "name": "announceChanges",
      "type": "boolean",
      "description": "Speak rules as they're met.",
      "default": "true"
    },
    {
      "name": "checkPassword(password, rules)",
      "type": "function",
      "description": "{ met, valid } for your own validation."
    },
    {
      "name": "labels",
      "type": "Partial<PasswordRequirementsLabels>",
      "description": "Every string, for translation: list name, met/not met, breach rows, done(rules); rules holds the words of the default rules by id (length, case, number), rule(rule) overrides any rule's text. Defaults in defaultPasswordRequirementsLabels."
    }
  ],
  states: [
    "data-state=\"met|unmet|checking|failed\""
  ],
  tokens: [
    "foreground",
    "muted-foreground",
    "success",
    "success-foreground",
    "destructive",
    "destructive-foreground"
  ],
  motion: [
    "snap-in",
    "hover"
  ],
  accessibility: {
    "role": "list",
    "keyboard": [],
    "notes": [
      "Each rule has a text state (met / not met yet), not colour alone.",
      "Newly met rules are announced once, politely."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "announce"
  ],
  dependencies: [],
  example: "<PasswordRequirements password={password} breached={pwned} />",
});
