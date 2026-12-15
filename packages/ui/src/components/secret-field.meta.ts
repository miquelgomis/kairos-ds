import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "SecretField",
  slug: "secret-field",
  kind: "core",
  group: "Inputs",
  summary: "A masked API key, token or signing secret with reveal, copy, a \"shown only once\" state and regenerate. The secret is not in the DOM while masked.",
  use: ["API keys and tokens in developer settings", "Webhook signing secrets", "A newly created key shown once"],
  avoid: ["Entering a password: use PasswordInput", "Values that are not secret: use CopyField"],
  parts: [
    { name: "SecretField", slot: "secret-field", description: "Root; data-state is masked or revealed, data-once when shown once." },
    { name: "label", slot: "secret-field-label", description: "Visible label." },
    { name: "control", slot: "secret-field-control", description: "The field box with its buttons." },
    { name: "value", slot: "secret-field-value", description: "An <output> with the masked or full value." },
    { name: "once note", slot: "secret-field-once", description: "The store-it-now warning." },
  ],
  variants: [

  ],
  props: [
    { name: "labels", type: "Partial<SecretFieldLabels>", description: "Every string, for translation: show, hide, copy and hidden names (functions of label), the once message and Regenerate. onceMessage and regenerateLabel win. Defaults in defaultSecretFieldLabels." },
    { name: "value", type: "string", description: "The secret." },
    { name: "label", type: "string", description: "Visible label; also names the buttons." },
    { name: "prefix", type: "string | number", description: "Kept visible when masked: a known prefix (\"sk_live_\") or a count of leading characters." },
    { name: "visibleEnd", type: "number", default: "4", description: "Trailing characters kept visible." },
    { name: "revealed / defaultRevealed / onRevealedChange", type: "boolean / boolean / function", description: "Reveal state." },
    { name: "revealable", type: "boolean", default: "true", description: "Show the reveal toggle." },
    { name: "copyable", type: "boolean", default: "true", description: "Show a copy button; copies the full value even while masked." },
    { name: "once / onceMessage", type: "boolean / ReactNode", description: "Shown-only-once state: revealed, outlined, with a warning." },
    { name: "onRegenerate / regenerateLabel", type: "function / string", description: "Roll the secret." },
    { name: "description", type: "ReactNode", description: "Helper text." },
    { name: "maskSecret(value, options)", type: "function", description: "The masking helper." },
  ],
  states: ["data-state=masked|revealed", "data-once"],
  tokens: ["input", "card", "foreground", "muted-foreground", "accent", "ring"],
  motion: ["press", "snap-in"],
  accessibility: {
    role: "group",
    keyboard: [
      { keys: "Tab", action: "Moves between reveal, copy and regenerate" },
      { keys: "Enter / Space", action: "On the reveal toggle: shows or hides the value" },
    ],
    notes: ["The reveal toggle is a pressed/unpressed button named \"Show secret key\" / \"Hide secret key\".", "While masked the real value is not rendered, so it cannot leak through the DOM, screenshots of devtools, or translation tools.", "The value is translate=\"no\" and mono."],
  },
  registryDependencies: ["button", "copy-button", "icons", "icon"],
  dependencies: [],
  example: "<SecretField label=\"Secret key\" value={key} prefix=\"sk_live_\" onRegenerate={roll} />\n<SecretField label=\"Signing secret\" value={secret} once />",
});
