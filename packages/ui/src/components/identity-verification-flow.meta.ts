import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Identity Verification Flow",
  slug: "identity-verification-flow",
  kind: "core",
  group: "Account",
  summary: "KYC as one guided flow: country and document, front and back by camera or upload, selfie, review, then pending, verified or rejected.",
  use: [
    "Host or seller verification, payouts, fintech onboarding"
  ],
  avoid: [
    "Liveness and OCR themselves: they stay with your provider (Stripe Identity, Onfido, Veriff); pass their widget as selfieSlot"
  ],
  parts: [
    {
      "name": "IdentityVerificationFlow",
      "slot": "identity-verification-flow",
      "description": "Wizard (data-step / data-status)."
    },
    {
      "name": "DocumentCapture",
      "slot": "document-capture",
      "description": "Camera or upload inside a framing guide."
    }
  ],
  variants: [],
  props: [
    { name: "labels", type: "IdentityVerificationFlowLabelsInput", description: "Every string, for translation: document names and hints, step titles and counter, result views, review, buttons, announcements; capture goes to each photo step (DocumentCapture takes Partial<DocumentCaptureLabels>, tips included). Defaults in defaultIdentityVerificationFlowLabels and defaultDocumentCaptureLabels." },
    {
      "name": "countries",
      "type": "string[]",
      "description": "ISO region codes, named with Intl.DisplayNames."
    },
    {
      "name": "documentTypes",
      "type": "IdDocumentType[]",
      "description": "passport, id-card, driving-licence, residence-permit."
    },
    {
      "name": "selfie / selfieSlot",
      "type": "boolean / ReactNode",
      "description": "Selfie step or your provider's widget."
    },
    {
      "name": "checkImage",
      "type": "(blob) => string[] | Promise",
      "description": "Blur or glare warnings."
    },
    {
      "name": "onSubmit",
      "type": "({ country, documentType, front, back?, selfie? }) => void | string | Promise",
      "description": "Send."
    },
    {
      "name": "status / rejectionReason / onRetry",
      "type": "\"pending\" | \"verified\" | \"rejected\"",
      "description": "Result."
    },
    {
      "name": "provider",
      "type": "string",
      "description": "Who checks the photos."
    }
  ],
  states: [
    "data-step=\"document|front|back|selfie|review\"",
    "data-status",
    "data-state (capture)"
  ],
  tokens: [
    "card",
    "border",
    "ink",
    "ink-foreground",
    "foreground",
    "muted-foreground",
    "primary",
    "success",
    "destructive",
    "warning"
  ],
  motion: [
    "snap-in",
    "layout",
    "press"
  ],
  accessibility: {
    "role": "region",
    "keyboard": [
      {
        "keys": "Arrow keys",
        "action": "Choose a document"
      },
      {
        "keys": "Enter",
        "action": "Continue"
      }
    ],
    "notes": [
      "Each step focuses its heading.",
      "Camera denial falls back to upload with an explanation.",
      "Captured photos have alt text."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "announce",
    "alert",
    "button",
    "field",
    "locale-provider",
    "select"
  ],
  dependencies: [],
  example: "<IdentityVerificationFlow provider=\"Veriff\" onSubmit={send} status={status} onRetry={retry} />",
});
