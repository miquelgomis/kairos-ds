import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "InputGroup",
  slug: "input-group",
  kind: "core",
  group: "Inputs",
  summary: "An input (or textarea) joined with addons: icons, units, buttons, keyboard hints. One border, one focus ring.",
  use: ["Units and prefixes: https://, $, tokens, ms", "An inline action: copy, generate, clear", "Phone numbers with a country code, currency amounts", "A textarea with a toolbar above or below (block addons)"],
  avoid: ["Separate actions next to a field: use ButtonGroup", "Search fields: use SearchInput, which builds on this"],
  parts: [
    { name: "InputGroup", slot: "input-group", description: "The bordered group (role group)." },
    { name: "InputGroupAddon", slot: "input-group-addon", description: "Content at inline-start, inline-end, block-start or block-end. Clicking it focuses the control." },
    { name: "InputGroupButton", slot: "input-group-button", description: "A compact button inside an addon." },
    { name: "InputGroupText", slot: "input-group-text", description: "Static text (sans, muted): a unit or prefix." },
    { name: "InputGroupInput", slot: "input-group-control", description: "The input." },
    { name: "InputGroupTextarea", slot: "input-group-control", description: "The textarea." },
  ],
  variants: [
    { name: "size", values: ["sm", "md", "lg"], default: "md" },
    { name: "align (addon)", values: ["inline-start", "inline-end", "block-start", "block-end"], default: "inline-start" },
    { name: "size (button)", values: ["xs", "sm", "icon-xs", "icon-sm"], default: "xs" },
  ],
  props: [
    { name: "align", type: "\"inline-start\" | \"inline-end\" | \"block-start\" | \"block-end\"", default: "\"inline-start\"", description: "Addon placement; logical, so it flips in RTL." },
    { name: "variant (button)", type: "ButtonProps[\"variant\"]", default: "\"ghost\"", description: "Button style." },
  ],
  states: ["data-size", "data-align", ":focus-within (ring)", "aria-invalid (on control → group border)", "disabled"],
  tokens: ["input", "card", "ring", "foreground", "muted-foreground", "destructive", "accent", "shadow-xs", "radius-lg", "radius-full"],
  motion: ["hover", "press"],
  accessibility: {
    role: "group",
    keyboard: [{ keys: "Tab", action: "Moves from the control to any addon buttons" }],
    notes: [
      "Inside a Field the control gets the label, description and error.",
      "Icon-only InputGroupButtons need aria-label.",
      "Units in InputGroupText are visual; put the unit in the label too (\"Timeout (ms)\") so it is read.",
    ],
  },
  registryDependencies: ["utils", "button", "field"],
  dependencies: ["class-variance-authority"],
  example: `<InputGroup>\n  <InputGroupAddon><InputGroupText>https://</InputGroupText></InputGroupAddon>\n  <InputGroupInput placeholder="hooks.example.com" />\n  <InputGroupAddon align="inline-end">\n    <InputGroupButton>Test</InputGroupButton>\n  </InputGroupAddon>\n</InputGroup>`,
});
