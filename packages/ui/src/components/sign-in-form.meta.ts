import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Sign In Form",
  slug: "sign-in-form",
  kind: "core",
  group: "Account",
  summary: "Email and password sign-in with correct autocomplete tokens, a vague-on-purpose error, a busy submit and slots for social and passwordless options.",
  use: [
    "The sign-in screen of any product with accounts"
  ],
  avoid: [
    "Passwordless-only products: use MagicLinkSent or PasskeyButton alone",
    "Re-confirming identity inside the app: use ReauthDialog"
  ],
  parts: [
    {
      "name": "SignInForm",
      "slot": "sign-in",
      "description": "Wrapper with the social slot and divider."
    },
    {
      "name": "SignInForm (form)",
      "slot": "sign-in-form",
      "description": "The form."
    },
    {
      "name": "Error",
      "slot": "sign-in-error",
      "description": "Alert with the returned error."
    },
    {
      "name": "Forgot link",
      "slot": "sign-in-forgot",
      "description": "Slot beside the password label."
    },
    {
      "name": "Alternatives",
      "slot": "sign-in-alternatives",
      "description": "Magic link, passkey, SSO buttons."
    }
  ],
  variants: [],
  props: [
    {
      "name": "onSubmit",
      "type": "(values: { email, password, remember }) => AuthResult | Promise<AuthResult>",
      "description": "Return a string to show it as the error."
    },
    {
      "name": "error",
      "type": "string | null",
      "description": "An error from outside (rate limit, locked)."
    },
    {
      "name": "identifier",
      "type": "\"email\" | \"username\"",
      "description": "Label, type and keyboard of the first field.",
      "default": "\"email\""
    },
    {
      "name": "forgotPassword",
      "type": "ReactNode",
      "description": "Link next to the password label."
    },
    {
      "name": "remember",
      "type": "boolean",
      "description": "Show \"Keep me signed in\".",
      "default": "true"
    },
    {
      "name": "social",
      "type": "ReactNode",
      "description": "SocialLoginButtons, shown above with an \"or\" divider."
    },
    {
      "name": "alternatives",
      "type": "ReactNode",
      "description": "Options under the submit button."
    },
    {
      "name": "submitLabel",
      "type": "string",
      "description": "Button text.",
      "default": "\"Sign in\""
    },
    {
      "name": "useAuthSubmit(handler)",
      "type": "hook",
      "description": "Busy flag + spoken error for your own auth forms."
    },
    {
      "name": "isEmail(value)",
      "type": "function",
      "description": "Loose email check used by the account forms."
    },
    {
      "name": "labels",
      "type": "Partial<SignInFormLabels>",
      "description": "Every string, for translation: field labels, placeholder, remember, or, submit and pending, validation messages, the fallback error and passwordInput (Show/Hide)."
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
        "action": "Submits from any field"
      },
      {
        "keys": "Tab",
        "action": "Email, forgot link, password, show toggle, remember, submit"
      }
    ],
    "notes": [
      "autocomplete=\"username webauthn\" lets browsers offer passkeys from the email field.",
      "Validation errors are spoken and focus moves to the first wrong field.",
      "The server error never says which field was wrong.",
      "A second submit while one is pending (Enter in a field) is ignored."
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
    "password-input"
  ],
  dependencies: [],
  example: "<SignInForm\n  forgotPassword={<a href=\"/forgot\">Forgot password?</a>}\n  onSubmit={async (v) => (await signIn(v)) ? undefined : \"That email and password don't match.\"}\n/>",
});
