import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Two-Factor Setup",
  slug: "two-factor-setup",
  kind: "core",
  group: "Account",
  summary: "Two-step verification enrolment (method, QR and key, first code, recovery codes) and the manage view once it's on.",
  use: [
    "Turning on 2FA",
    "Managing methods and recovery codes"
  ],
  avoid: [
    "Asking for a code at sign-in: use OtpVerification"
  ],
  parts: [
    {
      "name": "TwoFactorSetup",
      "slot": "two-factor-setup",
      "description": "The wizard (data-step)."
    },
    {
      "name": "Title",
      "slot": "two-factor-setup-title",
      "description": "Focused on each step."
    },
    {
      "name": "QR",
      "slot": "two-factor-setup-qr",
      "description": "Always-light tile for the code."
    },
    {
      "name": "Secret",
      "slot": "two-factor-setup-secret",
      "description": "Key in groups of four with copy."
    },
    {
      "name": "RecoveryCodes",
      "slot": "recovery-codes",
      "description": "Codes with copy, download and print."
    },
    {
      "name": "TwoFactorManage",
      "slot": "two-factor-manage",
      "description": "Methods list and actions."
    },
    {
      "name": "Method",
      "slot": "two-factor-method",
      "description": "One method row."
    }
  ],
  variants: [],
  props: [
    { name: "labels", type: "TwoFactorSetupLabelsInput", description: "Every string, for translation: step titles and counter, the built-in method words (applied to defaultTwoFactorMethods), copy, buttons, announcements; recoveryCodes and otp go to those parts. RecoveryCodes takes Partial<RecoveryCodesLabels> and TwoFactorManage Partial<TwoFactorManageLabels>. Numbers and dates arrive in the locale. Defaults in defaultTwoFactorSetupLabels, defaultRecoveryCodesLabels, defaultTwoFactorManageLabels." },
    {
      "name": "secret",
      "type": "string",
      "description": "Base32 secret."
    },
    {
      "name": "qr",
      "type": "ReactNode",
      "description": "QR for the otpauth:// URI (your SVG, <img> or QR component)."
    },
    {
      "name": "methods",
      "type": "TwoFactorMethodOption[]",
      "description": "Offer a choice first.",
      "default": "authenticator app only"
    },
    {
      "name": "onMethodSelect",
      "type": "(id) => void",
      "description": "Non-app methods run their own flow."
    },
    {
      "name": "onVerify",
      "type": "(code) => AuthResult | Promise",
      "description": "Check the first code."
    },
    {
      "name": "recoveryCodes",
      "type": "string[]",
      "description": "Shown once behind an \"I saved them\" gate."
    },
    {
      "name": "onComplete / onCancel",
      "type": "() => void",
      "description": "Finish or leave."
    },
    {
      "name": "TwoFactorManage.methods",
      "type": "TwoFactorMethod[]",
      "description": "Enrolled methods."
    },
    {
      "name": "TwoFactorManage.recoveryCodesLeft",
      "type": "number",
      "description": "Warns at 3 or fewer."
    },
    {
      "name": "TwoFactorManage.onDisable",
      "type": "() => void",
      "description": "Wrap in ReauthDialog."
    }
  ],
  states: [
    "data-step=\"method|scan|verify|codes|done\"",
    "data-state (recovery code used)"
  ],
  tokens: [
    "card",
    "border",
    "foreground",
    "muted-foreground",
    "ink",
    "ink-foreground",
    "success",
    "warning",
    "primary",
    "ring"
  ],
  motion: [
    "snap-in",
    "press",
    "layout"
  ],
  accessibility: {
    "role": "region",
    "keyboard": [
      {
        "keys": "Arrow keys",
        "action": "Move between methods"
      },
      {
        "keys": "Enter",
        "action": "Next step"
      }
    ],
    "notes": [
      "Each step moves focus to its heading.",
      "Copy, download and print are announced.",
      "The QR tile stays light in dark mode so phones can scan it."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "announce",
    "format",
    "alert",
    "badge",
    "button",
    "checkbox",
    "field",
    "locale-provider",
    "otp-verification"
  ],
  dependencies: [],
  example: "<TwoFactorSetup secret=\"JBSWY3DPEHPK3PXP\" qr={<QrSvg value={uri} />} recoveryCodes={codes} onVerify={verify} />",
});
