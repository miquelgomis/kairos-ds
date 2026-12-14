import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "AnnouncementBar",
  slug: "announcement-bar",
  kind: "core",
  group: "Marketing",
  summary: "One static line above the header for a release, event or change that affects the visitor; dismissal is remembered.",
  use: ["Launches and events", "Planned maintenance", "A required action with a deadline (variant=\"moment\")"],
  avoid: ["Marquees and pulsing dots", "Messages about the current task: use Alert or Banner", "Cookie consent: use CookieConsent"],
  parts: [
    { name: "AnnouncementBar", slot: "announcement-bar", description: "The labelled region." },
    { name: "AnnouncementBarTag", slot: "announcement-bar-tag", description: "A plain label: New, Event, Maintenance." },
    { name: "AnnouncementBarLink", slot: "announcement-bar-link", description: "Link with an arrow." },
    { name: "(dismiss)", slot: "announcement-bar-dismiss", description: "Close button when dismissible." },
  ],
  variants: [{ name: "variant", values: ["neutral", "inverted", "moment"], default: "neutral" }],
  props: [
    { name: "dismissible", type: "boolean", default: "false", description: "Show a close button." },
    { name: "onDismiss", type: "() => void", description: "Called on dismiss." },
    { name: "storageKey", type: "string", description: "Remember the dismissal; change the key for a new announcement." },
    { name: "dismissLabel", type: "string", default: "\"Dismiss announcement\"", description: "Close button name." },
  ],
  states: ["data-variant"],
  tokens: ["muted", "foreground", "background", "border", "moment-muted", "moment-border", "ring", "raised", "ink"],
  motion: ["hover", "press"],
  accessibility: {
    role: "region named \"Announcement\"",
    keyboard: [{ keys: "Tab", action: "Reaches the link and the dismiss button" }],
    notes: ["Not a live region: it is present on load, not news arriving.", "The moment variant spends the accent: reserve it for something the visitor must act on."],
  },
  registryDependencies: ["utils", "slot", "icons"],
  dependencies: ["class-variance-authority"],
  example: `<AnnouncementBar dismissible storageKey="v2-launch">\n  <AnnouncementBarTag>New</AnnouncementBarTag>\n  <span>Kairos 2 ships 60 site components.</span>\n  <AnnouncementBarLink href="/changelog">Read the changelog</AnnouncementBarLink>\n</AnnouncementBar>`,
});
