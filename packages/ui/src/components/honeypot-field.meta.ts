import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Honeypot Field",
  slug: "honeypot-field",
  kind: "core",
  group: "Forms",
  summary: "A spam trap for forms: a field people never see or reach, that bots fill in.",
  use: ["Public forms without a captcha: sign in, sign up, contact, submit a listing"],
  avoid: ["The only defence on a form that costs money to abuse: add rate limits on the server too"],
  parts: [{ name: "HoneypotField", slot: "honeypot-field", description: "An off-screen wrapper, aria-hidden, with a labelled text input." }],
  variants: [],
  props: [
    { name: "name", type: "string", default: '"website"', description: "The field bots fill in." },
    { name: "label", type: "string", default: '"Website"', description: "Its label, read only by bots." },
  ],
  states: [],
  tokens: [],
  motion: [],
  accessibility: {
    keyboard: [],
    notes: ["Out of the tab order (tabIndex -1), hidden from assistive technology (aria-hidden) and from autofill (autocomplete off). On the server, a non-empty value means a bot: answer as if it went through."],
  },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<form action={signIn}>\n  <HoneypotField />\n  <Field>…</Field>\n</form>`,
});
