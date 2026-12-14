import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "NewsletterForm",
  slug: "newsletter-form",
  kind: "core",
  group: "Marketing",
  summary: "An email field and a button with every state a real signup has: invalid, sending, failed with a reason, and done; with optional explicit consent.",
  use: ["Footer and blog signups", "Waitlists and launch notifications"],
  avoid: ["Multi-field forms: use Form and Field", "Pop-up signups that interrupt reading"],
  parts: [{ name: "NewsletterForm", slot: "newsletter-form", description: "The form (or, after success, the confirmation)." }],
  variants: [{ name: "layout", values: ["inline", "stacked"], default: "inline" }],
  props: [
    { name: "onSubscribe", type: "(email: string) => void | Promise<void>", description: "Resolve on success; throw an Error whose message is shown on failure." },
    { name: "label", type: "string", default: "\"Email\"", description: "Field label (visually hidden unless showLabel)." },
    { name: "showLabel", type: "boolean", default: "false", description: "Show the label." },
    { name: "placeholder", type: "string", default: "\"you@example.com\"", description: "Example address." },
    { name: "submitLabel", type: "ReactNode", default: "\"Subscribe\"", description: "Button text." },
    { name: "consent", type: "ReactNode", description: "What they get, how often, how to leave; linked to the field." },
    { name: "requireConsent", type: "boolean", default: "false", description: "Require a checkbox whose label is the consent text." },
    { name: "successMessage", type: "ReactNode", description: "Replaces the form after success." },
    { name: "status", type: "\"idle\" | \"submitting\" | \"success\" | \"error\"", description: "Controlled status." },
  ],
  states: ["data-status=idle|submitting|success|error", "data-layout", "aria-invalid", "aria-busy (button)"],
  tokens: ["input", "foreground", "muted-foreground", "destructive", "success", "primary", "primary-foreground", "ring"],
  motion: ["loading", "press"],
  accessibility: {
    role: "form; the confirmation is a status",
    keyboard: [
      { keys: "Enter", action: "Submits from the field" },
      { keys: "Space", action: "Ticks the consent checkbox" },
    ],
    notes: [
      "Errors are tied to the field with aria-describedby and announced (role=alert); focus returns to the field.",
      "The button stays focusable while sending (aria-busy), so focus is never lost mid-request.",
      "On success focus moves to the confirmation, which is read out.",
      "Nothing is pre-ticked.",
    ],
  },
  registryDependencies: ["utils", "icons", "button", "input", "checkbox"],
  dependencies: ["radix-ui"],
  example: `<NewsletterForm\n  onSubscribe={async (email) => { await api.subscribe(email); }}\n  consent="One email a month. Unsubscribe with one click."\n/>`,
});
