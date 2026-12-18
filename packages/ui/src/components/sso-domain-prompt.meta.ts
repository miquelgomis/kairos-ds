import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "SSO Domain Prompt",
  slug: "sso-domain-prompt",
  kind: "core",
  group: "Account",
  summary: "\"Sign in with SSO\": a work email or org slug, identity-provider lookup and a redirect state that names where you're going.",
  use: [
    "B2B sign-in through Okta, Entra ID, Google Workspace"
  ],
  avoid: [
    "Consumer sign-in: use SocialLoginButtons"
  ],
  parts: [
    {
      "name": "SsoDomainPrompt",
      "slot": "sso-domain-prompt",
      "description": "Form, then the redirect state."
    }
  ],
  variants: [
    {
      "name": "mode",
      "values": [
        "email",
        "slug"
      ],
      "default": "email"
    }
  ],
  props: [
    { name: "labels", type: "Partial<SsoDomainPromptLabels>", description: "Every string, for translation: fields, placeholders, validation, redirect state, buttons, announcements. Defaults in defaultSsoDomainPromptLabels." },
    {
      "name": "onSubmit",
      "type": "(value) => SsoDetection | string | void | Promise",
      "description": "Return { provider, redirectUrl } to redirect, or an error string."
    },
    {
      "name": "slugSuffix",
      "type": "string",
      "description": "Text after the slug: \".kairos.app\"."
    },
    {
      "name": "redirect",
      "type": "boolean",
      "description": "Follow redirectUrl.",
      "default": "true"
    },
    {
      "name": "back",
      "type": "ReactNode",
      "description": "Back link."
    }
  ],
  states: [
    "data-state=\"idle|detecting|redirecting|error\""
  ],
  tokens: [
    "card",
    "card-foreground",
    "border",
    "input",
    "muted-foreground",
    "destructive",
    "primary",
    "primary-foreground",
    "ring"
  ],
  motion: [
    "press",
    "loading"
  ],
  accessibility: {
    "role": "form",
    "keyboard": [
      {
        "keys": "Enter",
        "action": "Looks up the provider"
      }
    ],
    "notes": [
      "The redirect is announced with the provider's name.",
      "A manual link is offered if the redirect stalls, only for a safe URL.",
      "One lookup at a time: Enter while it runs is ignored."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "announce",
    "alert",
    "button",
    "field",
    "input",
    "input-group",
    "sign-in-form"
  ],
  dependencies: [],
  example: "<SsoDomainPrompt onSubmit={async (email) => lookup(email) ?? \"No SSO is set up for that domain.\"} />",
});
