import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "OTP Verification",
  slug: "otp-verification",
  kind: "core",
  group: "Account",
  summary: "A one-time code step: where it went, slots that submit when full, resend countdown, another-method escape, error and lockout.",
  use: [
    "Two-step sign-in, phone verification, guest checkout verification"
  ],
  avoid: [
    "A bare code field inside another form: use InputOTP"
  ],
  parts: [
    {
      "name": "OtpVerification",
      "slot": "otp-verification",
      "description": "The form."
    },
    {
      "name": "Destination",
      "slot": "otp-verification-destination",
      "description": "Where the code went."
    },
    {
      "name": "Resend",
      "slot": "otp-verification-resend",
      "description": "Resend with countdown."
    },
    {
      "name": "Locked",
      "slot": "otp-verification-locked",
      "description": "Lockout alert."
    }
  ],
  variants: [
    {
      "name": "channel",
      "values": [
        "sms",
        "email",
        "app"
      ],
      "default": "sms"
    }
  ],
  props: [
    { name: "labels", type: "Partial<OtpVerificationLabels>", description: "Every string, for translation: where the code went, lockout, tries left, resend countdown, verify and another-method buttons, announcements. Numbers and times arrive in the locale; label wins over labels.label. Defaults in defaultOtpVerificationLabels." },
    {
      "name": "destination",
      "type": "string",
      "description": "Masked target: maskEmail / maskPhoneTail."
    },
    {
      "name": "length",
      "type": "number",
      "description": "Code length.",
      "default": "6"
    },
    {
      "name": "onVerify",
      "type": "(code) => AuthResult | Promise",
      "description": "A string shows as the error and clears the code."
    },
    {
      "name": "autoSubmit",
      "type": "boolean",
      "description": "Submit when full.",
      "default": "true"
    },
    {
      "name": "onResend",
      "type": "() => void | Promise",
      "description": "Send a new code."
    },
    {
      "name": "cooldown",
      "type": "number",
      "description": "Seconds between resends.",
      "default": "30"
    },
    {
      "name": "onUseAnotherMethod",
      "type": "() => void",
      "description": "Recovery code, another phone."
    },
    {
      "name": "lockedUntil",
      "type": "Date | null",
      "description": "Too many tries."
    },
    {
      "name": "attemptsLeft",
      "type": "number",
      "description": "Shown after an error."
    },
    {
      "name": "autoFocus",
      "type": "boolean",
      "description": "Focus the first slot.",
      "default": "false"
    }
  ],
  states: [
    "data-state=\"idle|verifying|error|verified|locked\""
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
    "warning"
  ],
  motion: [
    "press"
  ],
  accessibility: {
    "role": "form",
    "keyboard": [
      {
        "keys": "0-9",
        "action": "Types a digit"
      },
      {
        "keys": "Backspace",
        "action": "Deletes"
      },
      {
        "keys": "Enter",
        "action": "Submits when autoSubmit is off"
      }
    ],
    "notes": [
      "One real input with autocomplete=\"one-time-code\": SMS autofill and paste work.",
      "Errors are assertive; success is polite.",
      "Lockout time uses the locale's 12/24 h clock."
    ]
  },
  registryDependencies: [
    "utils",
    "announce",
    "format",
    "alert",
    "button",
    "field",
    "input-otp",
    "locale-provider",
    "magic-link-sent"
  ],
  dependencies: [
    "input-otp"
  ],
  example: "<OtpVerification channel=\"sms\" destination={maskPhoneTail(\"+34 600 123 812\")} onVerify={check} onResend={resend} />",
});
