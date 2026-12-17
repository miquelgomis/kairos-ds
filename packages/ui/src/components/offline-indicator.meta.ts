import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "OfflineIndicator",
  slug: "offline-indicator",
  kind: "core",
  group: "Feedback",
  summary: "A calm note when the connection drops (\"You're offline · Changes will sync when you reconnect\") and a short \"Back online\" when it returns, plus a useOnline hook.",
  use: ["PWAs, dashboards, chat and editors that keep working offline"],
  avoid: ["Server outages: use a Banner or a status banner"],
  parts: [
    { name: "OfflineIndicator", slot: "offline-indicator", description: "Root; data-state offline or restored." },
  ],
  variants: [
    { name: "position", values: ["fixed", "inline"], default: "fixed" },
  ],
  props: [
    { name: "labels", type: "Partial<OfflineIndicatorLabels>", description: "Every string, for translation: offline, offlineDetail and online. The offlineMessage, offlineDetail and onlineMessage props still win. Defaults in defaultOfflineIndicatorLabels." },
    { name: "online", type: "boolean", description: "Override detection." },
    { name: "offlineMessage / offlineDetail / onlineMessage", type: "ReactNode", description: "Copy." },
    { name: "onlineDuration", type: "number", default: "3000", description: "ms the back-online note stays." },
    { name: "useOnline()", type: "hook", description: "navigator.onLine as state." },
  ],
  states: ["data-state=offline|restored"],
  tokens: ["popover", "border", "success", "muted-foreground", "z-toast"],
  motion: ["enter-toast"],
  accessibility: {
    keyboard: [],
    notes: ["Both transitions are announced politely.", "Renders nothing while online."],
  },
  registryDependencies: ["announce"],
  dependencies: [],
  example: "<OfflineIndicator />",
});
