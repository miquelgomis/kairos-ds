import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Sign Up Form",
  slug: "sign-up-form",
  kind: "core",
  group: "Account",
  summary: "Create an account: name, email, a new password with live rules, terms consent never pre-ticked, and a way back when the email exists.",
  use: [
    "Account creation for SaaS, stores and marketplaces"
  ],
  avoid: [
    "Invite acceptance where the email is known: prefill and hide it",
    "Newsletter sign-up: use NewsletterForm"
  ],
  parts: [
    {
      "name": "SignUpForm",
      "slot": "sign-up",
      "description": "Wrapper with the social slot."
    },
    {
      "name": "SignUpForm (form)",
      "slot": "sign-up-form",
      "description": "The form."
    },
    {
      "name": "Exists notice",
      "slot": "sign-up-exists",
      "description": "Shown when onSubmit returns EMAIL_EXISTS."
    },
    {
      "name": "Error",
      "slot": "sign-up-error",
      "description": "Other errors."
    }
  ],
  variants: [],
  props: [
    {
      "name": "onSubmit",
      "type": "(values: { name, email, password, marketing }) => AuthResult | Promise<AuthResult>",
      "description": "Return an error string, or EMAIL_EXISTS."
    },
    {
      "name": "withName",
      "type": "boolean",
      "description": "Ask for a name.",
      "default": "true"
    },
    {
      "name": "rules",
      "type": "PasswordRule[]",
      "description": "Password policy.",
      "default": "defaultPasswordRules"
    },
    {
      "name": "terms",
      "type": "ReactNode",
      "description": "Consent text; makes the box required."
    },
    {
      "name": "marketing",
      "type": "ReactNode",
      "description": "Optional, separate marketing consent."
    },
    {
      "name": "signIn / forgotPassword",
      "type": "ReactNode",
      "description": "Links offered when the email exists."
    },
    {
      "name": "social",
      "type": "ReactNode",
      "description": "Provider buttons above."
    },
    {
      "name": "labels",
      "type": "Partial<SignUpFormLabels>",
      "description": "Every string, for translation: field labels, validation messages, existsTitle and existsBody(email), submit and pending, passwordInput and requirements (the live rules list)."
    }
  ],
  states: [
    "aria-busy",
    "data-invalid (fields)"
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
    "success"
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
        "action": "Submits"
      },
      {
        "keys": "Space",
        "action": "Ticks the consent boxes"
      }
    ],
    "notes": [
      "autocomplete name, email and new-password so password managers generate and save.",
      "The rules list is live and polite.",
      "The terms box is never pre-ticked (GDPR)."
    ]
  },
  registryDependencies: [
    "utils",
    "announce",
    "alert",
    "button",
    "checkbox",
    "divider-with-label",
    "field",
    "input",
    "password-input",
    "password-requirements",
    "sign-in-form"
  ],
  dependencies: [],
  example: "<SignUpForm\n  terms={<>I agree to the <a href=\"/terms\">terms</a></>}\n  signIn={<a href=\"/sign-in\">Sign in</a>}\n  onSubmit={async (v) => (await exists(v.email)) ? EMAIL_EXISTS : undefined}\n/>",
});
