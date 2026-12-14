import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "List",
  slug: "list",
  kind: "core",
  group: "Data display",
  summary: "Composable rows: media, title, description, trailing meta and actions. For files, members, orders, integrations, conversations.",
  use: ["Settings lists, member lists, connected integrations", "Navigation rows that are links (ListItem asChild)", "Order lines, search results"],
  avoid: ["Comparable columns people sort: use DataTable", "Time-ordered records: use Timeline", "Menus of commands: use DropdownMenu or Command"],
  parts: [
    { name: "List", slot: "list", description: "ul (asChild for ol or div)." },
    { name: "ListItem", slot: "list-item", description: "A row; asChild makes the whole row a link or button (wrapped in list-item-wrapper)." },
    { name: "ListItemMedia", slot: "list-item-media", description: "Leading avatar, icon tile or thumbnail." },
    { name: "ListItemContent", slot: "list-item-content", description: "Title and description." },
    { name: "ListItemTitle", slot: "list-item-title", description: "Primary text." },
    { name: "ListItemDescription", slot: "list-item-description", description: "Secondary text, up to two lines." },
    { name: "ListItemMeta", slot: "list-item-meta", description: "Trailing facts with tabular figures: time, size, count." },
    { name: "ListItemActions", slot: "list-item-actions", description: "Trailing buttons." },
    { name: "ListGroupLabel", slot: "list-group-label", description: "A label above a run of rows." },
  ],
  variants: [
    { name: "variant", values: ["plain", "outline"], default: "plain", description: "On List. outline: bordered and ruled." },
    { name: "size", values: ["sm", "md", "lg"], default: "md", description: "On ListItem." },
    { name: "media", values: ["avatar", "icon", "image"], default: "avatar", description: "ListItemMedia variant." },
  ],
  props: [{ name: "asChild", type: "boolean", default: "false", description: "List and ListItem: render your own element." }],
  states: ["data-variant", "data-size", "data-state=selected", "aria-current=page"],
  tokens: ["foreground", "raised", "muted-foreground", "border", "accent", "highlight", "highlight-foreground", "ring"],
  motion: ["hover"],
  accessibility: {
    role: "list",
    keyboard: [{ keys: "Tab", action: "Moves to link rows and to actions" }],
    notes: [
      "Only rows rendered as links or buttons get hover and focus styles; static rows do not pretend to be clickable.",
      "Do not put ListItemActions inside a row that is itself a link or button.",
    ],
  },
  registryDependencies: ["utils", "slot"],
  dependencies: ["class-variance-authority"],
  example: `<List variant="outline">\n  <ListItem>\n    <ListItemMedia variant="icon"><GitHubIcon /></ListItemMedia>\n    <ListItemContent>\n      <ListItemTitle>GitHub</ListItemTitle>\n      <ListItemDescription>Read access to 3 repositories</ListItemDescription>\n    </ListItemContent>\n    <ListItemActions><Button size="sm" variant="outline">Manage</Button></ListItemActions>\n  </ListItem>\n</List>`,
});
