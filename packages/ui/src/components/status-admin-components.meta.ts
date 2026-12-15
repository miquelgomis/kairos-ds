import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Status admin components",
  slug: "status-admin-components",
  kind: "core",
  group: "Status",
  summary: "Manage the components behind a status page: groups and components to rename, reorder, describe, mark as third party, hide from uptime, link to a monitor, and set a status by hand.",
  use: ["The components screen of a status admin"],
  avoid: ["Posting an incident: use incident-composer", "Drag-and-drop trees: use sortable-tree"],
  parts: [
    { name: "StatusAdminComponents", slot: "status-admin-components", description: "Root." },
    { name: "(group)", slot: "status-admin-group", description: "A group card with name, order buttons and its components." },
    { name: "(component)", slot: "status-admin-component", description: "A row: order buttons, name, manual flag, status select, details toggle. data-status, data-manual." },
    { name: "(details)", slot: "status-admin-details", description: "Description, show uptime, third party, monitor, remove." },
  ],
  variants: [],
  props: [
    { name: "items / defaultItems / onItemsChange", type: "StatusListItem[]", description: "Controlled or uncontrolled list." },
    { name: "createId", type: "() => string", description: "Ids for new rows." },
    { name: "renderMonitor", type: "(component) => ReactNode", description: "Link a component to its monitor." },
    { name: "labels", type: "StatusPageLabelsInput & { admin?: Partial<StatusAdminComponentsLabels> }", description: "Every string, for translation: the shared status words plus `admin` (buttons, field names, move and remove announcements). Defaults in defaultStatusAdminComponentsLabels." },
  ],
  states: ["data-status", "data-manual"],
  tokens: ["card", "background", "border", "highlight", "highlight-foreground", "accent", "muted-foreground", "destructive", "ring"],
  motion: ["snap-in", "press"],
  accessibility: {
    role: "region",
    keyboard: [
      { keys: "Tab", action: "Moves through order buttons, names, status and details" },
      { keys: "Enter / Space", action: "Moves a row up or down; focus follows the row" },
    ],
    notes: ["Reordering uses buttons, so it works without a pointer; moves are announced.", "A status set by hand shows a \"Set by hand\" chip that hands it back to monitors."],
  },
  registryDependencies: ["utils", "icons", "announce", "status-page", "status-page-provider", "button", "input", "select", "status-legend", "switch"],
  dependencies: [],
  example: `<StatusAdminComponents defaultItems={items} onItemsChange={save} />`,
});
