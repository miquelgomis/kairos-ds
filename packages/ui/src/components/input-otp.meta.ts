import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "InputOTP",
  slug: "input-otp",
  kind: "core",
  group: "Inputs",
  summary: "A one-time code split into slots, backed by a single real input so paste and autofill work.",
  use: ["Verification codes from email or SMS", "Pairing codes for a CLI or device", "Short fixed-length tokens"],
  avoid: ["Passwords: use PasswordInput", "Variable-length text: use Input"],
  parts: [
    { name: "InputOTP", slot: "input-otp", description: "The hidden-but-real input and its container." },
    { name: "InputOTPGroup", slot: "input-otp-group", description: "Attached run of slots." },
    { name: "InputOTPSlot", slot: "input-otp-slot", description: "One character cell; data-active marks the caret position." },
    { name: "InputOTPSeparator", slot: "input-otp-separator", description: "A visual break between groups." },
  ],
  variants: [],
  props: [
    { name: "maxLength", type: "number", description: "Code length (required)." },
    { name: "value / onChange", type: "string / (value: string) => void", description: "Controlled value." },
    { name: "defaultValue", type: "string", description: "Uncontrolled starting code; a form reset brings it back, as native inputs do." },
    { name: "onComplete", type: "(value: string) => void", description: "Called when every slot is filled: verify here." },
    { name: "pattern", type: "string", description: "Allowed characters, e.g. REGEXP_ONLY_DIGITS (re-exported)." },
    { name: "pasteTransformer", type: "(pasted: string) => string", default: "strips spaces and dashes", description: "Cleans pasted text before the pattern is checked, so \"123 456\" and \"123-456\" fill the slots." },
    { name: "index (InputOTPSlot)", type: "number", description: "Which character the slot shows." },
  ],
  states: ["data-active", "data-filled", "aria-invalid", "disabled"],
  tokens: ["input", "card", "ring", "foreground", "muted-foreground", "destructive", "shadow-xs", "radius-lg"],
  motion: ["hover", "caret (animate-caret, off with reduced motion)"],
  accessibility: {
    role: "textbox",
    keyboard: [
      { keys: "0–9 / characters", action: "Fill the next slot" },
      { keys: "Backspace", action: "Clear the previous slot" },
      { keys: "ArrowLeft / ArrowRight", action: "Move the caret" },
      { keys: "Cmd/Ctrl + V", action: "Paste the whole code" },
    ],
    notes: [
      "One input, not one per slot: screen readers read the code as a single value.",
      "autocomplete=\"one-time-code\" is set, so iOS and Android offer the code from SMS.",
      "Inside a Field the input gets the label, description and error automatically.",
    ],
  },
  registryDependencies: ["utils", "icons", "field"],
  dependencies: ["input-otp"],
  example: `<InputOTP maxLength={6} pattern={REGEXP_ONLY_DIGITS}>\n  <InputOTPGroup>\n    <InputOTPSlot index={0} />\n    <InputOTPSlot index={1} />\n    <InputOTPSlot index={2} />\n  </InputOTPGroup>\n  <InputOTPSeparator />\n  <InputOTPGroup>\n    <InputOTPSlot index={3} />\n    <InputOTPSlot index={4} />\n    <InputOTPSlot index={5} />\n  </InputOTPGroup>\n</InputOTP>`,
});
