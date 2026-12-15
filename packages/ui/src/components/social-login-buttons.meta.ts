import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Social Login Buttons",
  slug: "social-login-buttons",
  kind: "core",
  group: "Account",
  summary: "Provider buttons from data (Google, Apple, GitHub, Microsoft…) with monochrome marks, a \"Last used\" note and per-button busy state.",
  use: [
    "Continue with Google, Apple, GitHub, Microsoft, any OIDC provider",
    "Provider marks elsewhere, through ProviderMark"
  ],
  avoid: [
    "Linking providers to an existing account: use ConnectedAccounts"
  ],
  parts: [
    {
      "name": "SocialLoginButtons",
      "slot": "social-login-buttons",
      "description": "The group."
    },
    {
      "name": "Button",
      "slot": "social-login-button",
      "description": "One provider (data-provider)."
    },
    {
      "name": "Last used",
      "slot": "social-login-last-used",
      "description": "Pink note on the provider used last."
    },
    {
      "name": "ProviderMark",
      "slot": "provider-mark",
      "description": "Built-in monochrome mark, or the initial."
    }
  ],
  variants: [
    {
      "name": "layout",
      "values": [
        "stack",
        "grid",
        "row"
      ],
      "default": "stack"
    },
    {
      "name": "size",
      "values": [
        "md",
        "lg"
      ],
      "default": "lg"
    }
  ],
  props: [
    { name: "labels", type: "Partial<SocialLoginButtonsLabels>", description: "Every string, for translation: group name, Continue with {name}, Last used and the icon-only last-used name. label and aria-label win. Defaults in defaultSocialLoginButtonsLabels." },
    {
      "name": "providers",
      "type": "{ id, name, icon?, lastUsed?, disabled? }[]",
      "description": "The list. Built-in marks: google, apple, github, microsoft, facebook, linkedin, x, sso, email."
    },
    {
      "name": "onSelect",
      "type": "(id) => void | Promise",
      "description": "Start the flow; a promise keeps the button busy."
    },
    {
      "name": "pendingId",
      "type": "string | null",
      "description": "Control the busy button yourself."
    },
    {
      "name": "label",
      "type": "(provider) => string",
      "description": "Button text.",
      "default": "\"Continue with {name}\""
    }
  ],
  states: [
    "data-provider",
    "data-last-used",
    "aria-busy"
  ],
  tokens: [
    "input",
    "accent",
    "accent-foreground",
    "highlight",
    "highlight-foreground",
    "foreground",
    "ring"
  ],
  motion: [
    "press",
    "loading"
  ],
  accessibility: {
    "role": "group",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Moves between providers"
      },
      {
        "keys": "Enter / Space",
        "action": "Starts that provider"
      }
    ],
    "notes": [
      "Icon-only row buttons carry \"Continue with X\" as their name.",
      "Marks are aria-hidden.",
      "Brand rules: pass the official colour mark through icon when your provider contract requires it."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "button"
  ],
  dependencies: [],
  example: "<SocialLoginButtons\n  providers={[{ id: \"google\", name: \"Google\", lastUsed: true }, { id: \"apple\", name: \"Apple\" }]}\n  onSelect={(id) => signIn(id)}\n/>",
});
