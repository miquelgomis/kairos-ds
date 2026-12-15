import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "VoteButton",
  slug: "vote-button",
  kind: "core",
  group: "Directory",
  summary: "An upvote with its count: a tall box for list rows, a compact pill, or a labelled button for a page head. Pressed is the person's own vote (pink); optimistic, with a hidden count below a threshold and a read-only form.",
  use: [
    "Upvoting listings in a directory, launches, feature requests, ideas",
    "Showing a live vote count you push in from the server",
    "A signed-out or closed view that shows the count with no control (readOnly)",
  ],
  avoid: [
    "Saving for later: use WishlistButton",
    "Helpful / not helpful on a review: use ReviewHelpful",
    "Rating something on a scale: use Rating",
  ],
  parts: [
    { name: "VoteButton", slot: "vote-button", description: "The toggle button (or a span when readOnly). data-state on|off." },
    { name: "(count)", slot: "vote-button-count", description: "The visible number; snaps in when it changes." },
    { name: "(label)", slot: "vote-button-label", description: "The action word in the inline size." },
  ],
  variants: [
    { name: "size", values: ["box", "compact", "inline"], default: "box", description: "box 48×56 for rows; compact 32px pill; inline 44px labelled button for a hero." },
  ],
  props: [
    { name: "count", type: "number", description: "Total for the given pressed / defaultPressed state. The person's own vote is added or removed on top while they toggle; new values (live counts) are followed." },
    { name: "pressed / defaultPressed / onPressedChange", type: "boolean / boolean / (pressed) => void | Promise", description: "Controlled or not. Return a promise for an optimistic vote: busy until it settles, rolled back and announced on rejection." },
    { name: "minVisible", type: "number", default: "0", description: "Hide the number below this many; the box shows \"Vote\" instead." },
    { name: "readOnly", type: "boolean", default: "false", description: "Render the count with no control." },
    { name: "itemName", type: "string", description: "Completes the name: \"128, Upvote Northwind\"." },
    { name: "icon", type: "React.ReactNode", description: "Replace the triangle with any icon; SVG fills follow the pressed state." },
    { name: "compactFrom", type: "number | false", default: "10000", description: "Abbreviate from this count (\"12K\"), through lib/format." },
    { name: "labels", type: "Partial<VoteButtonLabels>", description: "action, short, count(n, formatted), added(name), removed(name), failed." },
    { name: "locale", type: "string", description: "Defaults to LocaleProvider." },
  ],
  states: ["data-state=on|off", "data-size", "data-pending", "data-readonly", "aria-pressed", "aria-busy", "disabled"],
  tokens: ["card", "input", "foreground", "accent", "accent-foreground", "highlight", "highlight-foreground", "border", "muted-foreground", "ring"],
  motion: ["press", "hover", "snap-in (count change)", "release"],
  accessibility: {
    role: "button (toggle, aria-pressed)",
    keyboard: [
      { keys: "Enter", action: "Toggles the vote" },
      { keys: "Space", action: "Toggles the vote" },
    ],
    notes: [
      "The name starts with the visible text (\"128, Upvote Northwind\", WCAG 2.5.3); the spelled-out count is the button's description and the state is read as pressed or not pressed.",
      "Adding, removing and a failed save are announced through the shared live region.",
      "Pressed uses the highlight fill and a filled triangle: shape and colour, not colour alone.",
      "readOnly renders a span with the count as text; with the count hidden it is aria-hidden.",
    ],
  },
  registryDependencies: ["utils", "icon", "locale-provider"],
  dependencies: [],
  example: `<VoteButton count={128} itemName="Northwind" onPressedChange={(on) => saveVote(on)} />\n<VoteButton size="compact" count={2} minVisible={3} />\n<VoteButton size="inline" count={128} defaultPressed />\n<VoteButton readOnly count={56} />`,
});
