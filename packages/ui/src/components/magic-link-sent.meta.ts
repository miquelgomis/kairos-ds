import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Magic Link Sent",
  slug: "magic-link-sent",
  kind: "core",
  group: "Account",
  summary: "The \"check your inbox\" state: where the email went, webmail shortcuts, resend with a cooldown and a way to change the address.",
  use: [
    "After a magic link, email verification or password reset email"
  ],
  avoid: [
    "Codes typed on the page alone: use OtpVerification (or both, when the email carries a link and a code)"
  ],
  parts: [
    {
      "name": "MagicLinkSent",
      "slot": "magic-link-sent",
      "description": "The state."
    },
    {
      "name": "Title",
      "slot": "magic-link-sent-title",
      "description": "Heading."
    },
    {
      "name": "Email",
      "slot": "magic-link-sent-email",
      "description": "The address."
    },
    {
      "name": "Apps",
      "slot": "magic-link-sent-apps",
      "description": "Webmail buttons."
    },
    {
      "name": "Resend",
      "slot": "magic-link-sent-resend",
      "description": "Resend link with countdown."
    }
  ],
  variants: [
    {
      "name": "purpose",
      "values": [
        "sign-in",
        "verify",
        "reset"
      ],
      "default": "sign-in"
    }
  ],
  props: [
    {
      "name": "email",
      "type": "string",
      "description": "Where it went."
    },
    {
      "name": "onResend",
      "type": "() => void | string | Promise",
      "description": "Send again; a string shows as an error."
    },
    {
      "name": "cooldown",
      "type": "number",
      "description": "Seconds between resends.",
      "default": "30"
    },
    {
      "name": "onChangeEmail",
      "type": "() => void",
      "description": "\"Use a different email\"."
    },
    {
      "name": "mailApps",
      "type": "{ name, href, icon? }[]",
      "description": "Inbox shortcuts.",
      "default": "Gmail, Outlook"
    },
    {
      "name": "expiresIn",
      "type": "string",
      "description": "\"15 minutes\"."
    },
    {
      "name": "useResendCooldown(seconds)",
      "type": "hook",
      "description": "{ remaining, ready, start } for your own resend buttons."
    },
    {
      "name": "labels",
      "type": "Partial<MagicLinkSentLabels>",
      "description": "Every string, for translation: title and body per purpose, expires(expiresIn), open(app), resend and resendIn(seconds), sentAgain(email)."
    }
  ],
  states: [
    "data-purpose",
    "data-state=\"ready|cooling\" (resend)"
  ],
  tokens: [
    "foreground",
    "muted-foreground",
    "input",
    "primary",
    "destructive"
  ],
  motion: [
    "snap-in",
    "press"
  ],
  accessibility: {
    "role": "region",
    "keyboard": [
      {
        "keys": "Enter",
        "action": "Resend when ready"
      }
    ],
    "notes": [
      "Link and code in the same email (the usual pair): render MagicLinkSent, then OtpVerification channel=\"email\" with the same destination below it, and pass onResend only to MagicLinkSent so there is a single resend. Both finish the same sign-in.",
      "Resends are announced.",
      "Webmail links say they open in a new tab."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "announce",
    "button"
  ],
  dependencies: [],
  example: "<MagicLinkSent email=\"ines@example.com\" onResend={resend} onChangeEmail={() => setStep(\"email\")} />",
});
