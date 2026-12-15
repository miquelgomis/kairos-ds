import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Reset Password Form",
  slug: "reset-password-form",
  kind: "core",
  group: "Account",
  summary: "Set a new password from a reset link: new and confirm, live rules, an expired-link state and a clear finish.",
  use: [
    "The page a reset email links to"
  ],
  avoid: [
    "Sign-up: use SignUpForm"
  ],
  parts: [
    {
      "name": "ResetPasswordForm",
      "slot": "reset-password",
      "description": "data-state form|expired|done."
    }
  ],
  variants: [],
  props: [
    {
      "name": "onSubmit",
      "type": "(password) => AuthResult | Promise",
      "description": "Save it."
    },
    {
      "name": "email",
      "type": "string",
      "description": "Hidden username for password managers."
    },
    {
      "name": "rules",
      "type": "PasswordRule[]",
      "description": "Policy.",
      "default": "defaultPasswordRules"
    },
    {
      "name": "expired",
      "type": "boolean",
      "description": "Show the expired state."
    },
    {
      "name": "onRequestNewLink",
      "type": "() => void",
      "description": "From the expired state."
    },
    {
      "name": "done",
      "type": "ReactNode",
      "description": "Shown after success."
    },
    {
      "name": "labels",
      "type": "Partial<ResetPasswordFormLabels>",
      "description": "Every string, for translation: fields, validation, expired and done states, passwordInput and requirements."
    }
  ],
  states: [
    "data-state=\"form|expired|done\""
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
    "ring",
    "success",
    "success-foreground"
  ],
  motion: [
    "press",
    "snap-in"
  ],
  accessibility: {
    "role": "form",
    "keyboard": [
      {
        "keys": "Enter",
        "action": "Saves"
      }
    ],
    "notes": [
      "autocomplete=new-password on both fields plus a hidden username, so managers update the right entry."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "announce",
    "alert",
    "button",
    "field",
    "password-input",
    "password-requirements",
    "sign-in-form"
  ],
  dependencies: [],
  example: "<ResetPasswordForm email=\"ines@example.com\" onSubmit={save} done={<Button asChild><a href=\"/sign-in\">Sign in</a></Button>} />",
});
