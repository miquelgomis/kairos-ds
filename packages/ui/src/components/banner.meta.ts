import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Banner",
  slug: "banner",
  kind: "core",
  group: "Feedback",
  summary: "A page-level announcement across the top of the app, optionally dismissible.",
  use: ["Maintenance windows, a degraded provider, a plan limit reached", "A pending decision that spans the app (variant \"moment\")", "Marketing announcements on a site"],
  avoid: ["Problems tied to one place: use Alert", "Transient confirmations: use Toast", "More than one at a time"],
  parts: [
    { name: "Banner", slot: "banner", description: "A labelled region; content sits in banner-content." },
    { name: "BannerTitle", slot: "banner-title", description: "The headline." },
    { name: "BannerDescription", slot: "banner-description", description: "Supporting text." },
    { name: "BannerAction", slot: "banner-action", description: "A link or button, pushed to the trailing edge." },
    { name: "(close)", slot: "banner-close", description: "Dismiss button, when dismissible." },
  ],
  variants: [{ name: "variant", values: ["neutral", "info", "warning", "danger", "moment"], default: "neutral", description: "moment spends the accent: something needs a person." }],
  props: [
    { name: "label", type: "string", default: "\"Announcement\"", description: "Accessible name of the region." },
    { name: "dismissible", type: "boolean", default: "false", description: "Show a dismiss button." },
    { name: "open / defaultOpen / onOpenChange", type: "boolean", description: "Controlled or uncontrolled visibility; persist dismissal yourself." },
    { name: "icon", type: "ReactNode | null", description: "Replace or remove the icon." },
    { name: "labels", type: "Partial<BannerLabels>", description: "Every string, for translation: region name and Dismiss (label wins). Defaults in defaultBannerLabels." },
  ],
  states: ["data-variant", "data-state=open"],
  tokens: ["raised", "foreground", "muted-foreground", "border", "info", "warning", "warning-foreground", "destructive", "destructive-foreground", "highlight", "highlight-foreground", "ring"],
  motion: ["hover"],
  accessibility: {
    role: "region",
    keyboard: [
      { keys: "Tab", action: "Moves to the action and the dismiss button" },
      { keys: "Enter / Space", action: "Dismisses, on the dismiss button" },
    ],
    notes: [
      "It is a landmark, not a live region: a banner present on load is found, not shouted. Announce one that appears later with announce().",
      "After dismissing, move focus somewhere sensible if the button had it.",
    ],
  },
  registryDependencies: ["utils", "icons"],
  dependencies: ["class-variance-authority"],
  example: `<Banner variant="warning" dismissible>\n  <BannerTitle>Provider degraded</BannerTitle>\n  <BannerDescription>Responses may be slower until 15:00 UTC.</BannerDescription>\n  <BannerAction><a href="/status">Status page</a></BannerAction>\n</Banner>`,
});
