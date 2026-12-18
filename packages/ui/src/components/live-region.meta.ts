import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "LiveRegion",
  slug: "live-region",
  kind: "core",
  group: "Feedback",
  summary: "Screen-reader announcements for updates the screen doesn't move focus to: Announcer speaks a message through Kairos's single shared region, LiveRegion is a visible region that is read when it changes, and useAnnounce is the hook.",
  use: ["\"3 results\", \"Saved\", \"Item removed\"", "A visible result count that changes as you filter"],
  avoid: ["Errors tied to a field: use FieldError (aria-describedby)", "Toasts already announce themselves"],
  parts: [
    { name: "LiveRegion", slot: "live-region", description: "role=status (alert when assertive)." },
    { name: "Announcer", slot: "—", description: "Renders nothing; speaks through the shared region." },
  ],
  variants: [
    { name: "politeness", values: ["polite", "assertive"], default: "polite" },
  ],
  props: [
    { name: "message (Announcer)", type: "string | null", description: "Spoken when it changes; the same text after an empty one (null, \"\") is spoken again." },
    { name: "debounce (Announcer)", type: "number", default: "0", description: "Wait for typing to settle." },
    { name: "atomic (LiveRegion)", type: "boolean", default: "true", description: "" },
    { name: "visuallyHidden (LiveRegion)", type: "boolean", default: "false", description: "" },
    { name: "useAnnounce()", type: "hook", description: "Returns announce(message, politeness)." },
  ],
  states: [],
  tokens: [],
  motion: [],
  accessibility: {
    role: "status / alert",
    keyboard: [],
    notes: ["Kairos keeps one polite region in the page from the start; regions created and filled at once are often skipped.", "Assertive interrupts: keep it for errors the person must hear now."],
  },
  registryDependencies: ["announce"],
  dependencies: [],
  example: "<Announcer message={`${count} results`} debounce={400} />\n<LiveRegion>Showing {shown} of {total} orders</LiveRegion>",
});
