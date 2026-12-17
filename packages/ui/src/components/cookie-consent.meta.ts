import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "CookieConsent",
  slug: "cookie-consent",
  kind: "core",
  group: "Marketing",
  summary: "A GDPR-friendly consent banner: Reject all as prominent as Accept all, nothing optional pre-ticked, per-category choices, remembered.",
  use: ["Asking for consent before non-essential cookies or trackers", "A privacy settings page (position=\"inline\")"],
  avoid: ["Cookie walls that block the page", "Dark patterns: a bright Accept beside a grey link to reject", "Banners for strictly necessary cookies only: you do not need consent"],
  parts: [
    { name: "CookieConsent", slot: "cookie-consent", description: "The labelled region with title, description, categories and actions." },
    { name: "(categories)", slot: "cookie-consent-categories", description: "Per-category switches; required ones are locked on." },
    { name: "(actions)", slot: "cookie-consent-actions", description: "Customise / Save choices, Reject all, Accept all." },
  ],
  variants: [{ name: "position", values: ["bottom", "corner", "inline"], default: "bottom" }],
  props: [
    { name: "labels", type: "Partial<CookieConsentLabels>", description: "Every string, for translation: title, description, the four buttons, the categories group name and Always on. title, description and the *Label props win. Defaults in defaultCookieConsentLabels." },
    { name: "categories", type: "{ id: string; label: string; description?: ReactNode; required?: boolean }[]", description: "Cookie categories." },
    { name: "onDecision", type: "(preferences: Record<string, boolean>, decision: \"accept-all\" | \"reject-all\" | \"custom\") => void", description: "Called once per decision." },
    { name: "open / defaultOpen / onOpenChange", type: "boolean", description: "Visibility; reopen it from a \"Cookie settings\" link." },
    { name: "storageKey", type: "string", description: "Persist the decision in localStorage and stay closed once decided." },
    { name: "version", type: "string", description: "Bump to ask again after the policy changes." },
    { name: "title / description", type: "ReactNode", description: "Plain-language explanation with a policy link." },
    { name: "acceptLabel / rejectLabel / customiseLabel / saveLabel", type: "string", description: "Button text." },
    { name: "readCookieConsent(storageKey)", type: "function", description: "Read the stored decision before loading scripts." },
  ],
  states: ["data-state=asking|customising", "data-position"],
  tokens: ["popover", "popover-foreground", "border", "muted-foreground", "secondary", "secondary-foreground", "input", "ring", "z-overlay"],
  motion: ["enter-content", "press"],
  accessibility: {
    role: "region labelled by its title and described by its explanation",
    keyboard: [
      { keys: "Tab", action: "Moves through Customise, Reject all and Accept all" },
      { keys: "Space", action: "Toggles a category switch" },
    ],
    notes: [
      "Does not trap or steal focus on arrival; it is not a dialog. Customise moves focus to the first switch.",
      "Accept and Reject share one variant and size, by design.",
      "Required categories show \"Always on\" and a disabled, checked switch.",
    ],
  },
  registryDependencies: ["utils", "button", "switch"],
  dependencies: ["radix-ui"],
  example: `<CookieConsent\n  storageKey="consent"\n  categories={[\n    { id: "necessary", label: "Necessary", required: true },\n    { id: "analytics", label: "Analytics", description: "Anonymous usage, to improve the site." },\n  ]}\n  onDecision={(prefs) => prefs.analytics && loadAnalytics()}\n/>`,
});
