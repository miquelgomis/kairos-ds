import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Status component list",
  slug: "status-component-list",
  kind: "core",
  group: "Status",
  summary: "Services grouped as status pages list them: group rows with component count, group uptime and worst state that open to each component's state, uptime and 90-day strip.",
  use: ["The systems section of a public status page", "An internal service health overview"],
  avoid: ["Editing components: use status-admin-components", "A single component's history: use uptime-bar"],
  parts: [
    { name: "StatusComponentList", slot: "status-component-list", description: "An accordion (multiple) on a card." },
    { name: "(group)", slot: "status-group", description: "Accordion item for a group; data-status is its worst state." },
    { name: "(group name)", slot: "status-group-name", description: "The group's name in the trigger." },
    { name: "(component)", slot: "status-component", description: "A component row: name, help, state, uptime, strip." },
    { name: "(component name)", slot: "status-component-name", description: "The component's name." },
    { name: "(help)", slot: "status-component-help", description: "\"?\" button that opens the description in a popover." },
  ],
  variants: [],
  props: [
    { name: "items", type: "StatusListItem[]", description: "Groups and loose components in display order." },
    { name: "showUptime", type: "boolean", default: "true", description: "Show strips and percentages (per component: showUptime false hides it)." },
    { name: "range / precision", type: "number", default: "90 / 2", description: "Days per strip; decimals of percentages." },
    { name: "incidents / renderIncident", type: "UptimeIncidentRef[]", description: "Passed to the day cards." },
    { name: "value / defaultValue / onValueChange", type: "string[]", description: "Open groups. Default: groups with a component that is not operational, decided once on mount." },
    { name: "icons", type: "Record<id, ReactNode>", description: "Leading icon per group or component, from any source." },
    { name: "labels / locale", type: "StatusPageLabelsInput / string", description: "Copy and locale overrides." },
  ],
  states: ["data-status on groups and components", "data-state=open|closed on groups (Radix)"],
  tokens: ["card", "card-foreground", "border", "background", "accent", "muted-foreground", "foreground", "ring"],
  motion: ["collapse", "press"],
  accessibility: {
    role: "region",
    keyboard: [
      { keys: "Tab", action: "Moves between group triggers, help buttons and uptime strips" },
      { keys: "Enter / Space", action: "Opens or closes a group; opens a description" },
    ],
    notes: ["Groups use the accordion pattern (button + region).", "Third-party components are labelled in words."],
  },
  registryDependencies: ["utils", "status-page", "status-page-provider", "accordion", "locale-provider", "popover", "status-legend", "uptime-bar"],
  dependencies: [],
  example: `<StatusComponentList items={items} incidents={incidents} />`,
});
