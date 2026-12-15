import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "PasswordInput",
  slug: "password-input",
  kind: "core",
  group: "Inputs",
  summary: "A password field with show/hide, a Caps Lock warning and an optional strength meter.",
  use: ["Sign-in and sign-up", "API secrets and tokens a person pastes (show/hide helps check them)"],
  avoid: ["One-time codes: use InputOTP"],
  parts: [
    { name: "PasswordInput", slot: "password-input", description: "Wrapper." },
    { name: "(internal)", slot: "password-input-toggle", description: "Show/hide button, named \"Show password\" or \"Hide password\"." },
    { name: "(internal)", slot: "password-input-status", description: "Strength and Caps Lock messages, referenced by aria-describedby." },
    { name: "(internal)", slot: "password-input-meter", description: "Four-segment strength ruler; data-score 0–4." },
  ],
  variants: [{ name: "size", values: ["sm", "md", "lg"], default: "md" }],
  props: [
    { name: "strength", type: "boolean | (password) => { score: 0–4; label; hint? }", description: "true for the built-in estimate (estimatePasswordStrength), or your own policy." },
    { name: "capsLockWarning", type: "boolean", default: "true", description: "Warn while Caps Lock is on." },
    { name: "autoComplete", type: "string", default: "\"new-password\" with strength, else \"current-password\"", description: "Helps password managers." },
    { name: "...input props", type: "ComponentProps<\"input\">", description: "value, onChange, name, required…" },
    { name: "labels", type: "Partial<PasswordInputLabels>", description: "Every string, for translation: Show/Hide, toggle names, Caps Lock warning and the built-in strength words and hints." },
  ],
  states: ["data-score (meter)", "aria-invalid"],
  tokens: ["input", "card", "ring", "muted-foreground", "foreground", "warning", "warning-foreground", "destructive", "success", "radius-lg", "radius-full"],
  motion: ["layout", "hover"],
  accessibility: {
    role: "textbox (password)",
    keyboard: [{ keys: "Tab", action: "From the field to the Show/Hide toggle" }, { keys: "Enter / Space (toggle)", action: "Show or hide the password" }],
    notes: [
      "The strength label, hint and Caps Lock warning join the field's aria-describedby, so they are read with it.",
      "The toggle is named \"Show password\" / \"Hide password\"; focus stays on it.",
      "The built-in estimate is a guide, not a policy: validate on the server.",
    ],
  },
  registryDependencies: ["utils", "input-group", "field"],
  dependencies: [],
  example: `<Field>\n  <FieldLabel>New password</FieldLabel>\n  <PasswordInput strength />\n</Field>`,
});
