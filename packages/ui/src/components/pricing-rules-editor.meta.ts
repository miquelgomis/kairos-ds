import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "PricingRulesEditor",
  "slug": "pricing-rules-editor",
  "kind": "core",
  "group": "Booking",
  "summary": "Host pricing: base and weekend price, weekly and monthly discounts, early-bird and last-minute rules, cleaning and extra-guest fees, with a live guest-pays / you-earn preview.",
  "use": [
    "Host or seller pricing settings",
    "Rentals, coworking, class pricing"
  ],
  "avoid": [
    "Simple single price: use CurrencyInput"
  ],
  "parts": [
    {
      "name": "PricingRulesEditor",
      "slot": "pricing-rules-editor",
      "description": "Form and preview grid."
    },
    {
      "name": "—",
      "slot": "pricing-rules-section",
      "description": "Fieldset."
    },
    {
      "name": "—",
      "slot": "pricing-rules-toggle",
      "description": "Switchable rule."
    },
    {
      "name": "—",
      "slot": "pricing-rules-preview",
      "description": "Live preview aside."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "value / onValueChange",
      "type": "PricingRules",
      "description": "{ basePrice, weekendPrice?, weeklyDiscount?, monthlyDiscount?, earlyBird?, lastMinute?, cleaningFee?, extraGuestFee?, extraGuestAfter? }."
    },
    {
      "name": "guestFeeRate / hostFeeRate",
      "type": "number",
      "default": "0.14 / 0.03",
      "description": "Platform fees."
    },
    {
      "name": "previewStays",
      "type": "PricingPreviewStay[]",
      "description": "Sample stays."
    },
    {
      "name": "currency / locale",
      "type": "string",
      "default": "LocaleProvider",
      "description": "Money formatting."
    },
    {
      "name": "labels",
      "type": "Partial<PricingRulesEditorLabels>",
      "description": "Every string, for translation: field labels and hints, preview lines, and the names of the default preview stays (stays). Defaults in defaultPricingLabels."
    }
  ],
  "states": [
    "toggle data-state=on|off"
  ],
  "tokens": [
    "card",
    "border",
    "raised",
    "foreground",
    "muted-foreground"
  ],
  "motion": [
    "hover"
  ],
  "accessibility": {
    "role": "form",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Fields, switches, preview stay"
      },
      {
        "keys": "Arrow keys",
        "action": "Step numbers; choose sample stay"
      }
    ],
    "notes": [
      "Every input has a visible label and description.",
      "The preview is a polite live region.",
      "previewPricing() is exported to compute the same numbers server-side."
    ]
  },
  "registryDependencies": [
    "currency-input",
    "percent-input",
    "number-field",
    "field",
    "switch",
    "segmented-control",
    "locale-provider"
  ],
  "dependencies": [],
  "example": "<PricingRulesEditor value={rules} onValueChange={setRules} currency=\"EUR\" />"
});
