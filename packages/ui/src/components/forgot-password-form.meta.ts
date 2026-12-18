import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Forgot Password Form",
  slug: "forgot-password-form",
  kind: "core",
  group: "Account",
  summary: "Request a reset link, then the same \"check your inbox\" answer whether or not the account exists.",
  use: [
    "The forgot-password screen"
  ],
  avoid: [
    "Changing a password while signed in: use a settings form with the current password"
  ],
  parts: [
    {
      "name": "ForgotPasswordForm",
      "slot": "forgot-password",
      "description": "data-state form|sent."
    },
    {
      "name": "Form",
      "slot": "forgot-password-form",
      "description": "The email form."
    }
  ],
  variants: [],
  props: [
    {
      "name": "onSubmit",
      "type": "(email) => AuthResult | Promise",
      "description": "Answer the same for unknown emails; strings only for real failures."
    },
    {
      "name": "sent",
      "type": "boolean",
      "description": "Control the sent state."
    },
    {
      "name": "back",
      "type": "ReactNode",
      "description": "\"Back to sign in\"."
    },
    {
      "name": "sentProps",
      "type": "Partial<MagicLinkSentProps>",
      "description": "Cooldown, apps, expiresIn."
    },
    {
      "name": "labels",
      "type": "Partial<ForgotPasswordFormLabels>",
      "description": "Every string of the form, for translation. The sent state takes sentProps.labels (MagicLinkSent)."
    }
  ],
  states: [
    "data-state=\"form|sent\""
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
    "loading",
    "snap-in"
  ],
  accessibility: {
    "role": "form",
    "keyboard": [
      {
        "keys": "Enter",
        "action": "Sends the link"
      }
    ],
    "notes": [
      "Never reveals whether an account exists.",
      "With `sent` controlled, \"Use a different email\" shows only when sentProps.onChangeEmail is given."
    ]
  },
  registryDependencies: [
    "utils",
    "announce",
    "alert",
    "button",
    "field",
    "input",
    "magic-link-sent",
    "sign-in-form"
  ],
  dependencies: [],
  example: "<ForgotPasswordForm onSubmit={requestReset} back={<a href=\"/sign-in\">Back to sign in</a>} />",
});
