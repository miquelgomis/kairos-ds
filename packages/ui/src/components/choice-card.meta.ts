import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ChoiceCard",
  slug: "choice-card",
  kind: "core",
  group: "Inputs",
  summary: "Radio or checkbox choices as selectable cards with a title, a description, an icon and a trailing detail (a price): plan pickers, shipping options, onboarding questions.",
  use: ["Choosing a plan or a shipping method", "Onboarding: \"What will you use it for?\"", "Several options that need a line of explanation each"],
  avoid: ["Short options: use RadioGroup or Checkbox", "Payment methods: use PaymentMethodPicker"],
  parts: [
    { name: "ChoiceCardGroup", slot: "choice-card-group", description: "radiogroup or group; data-type." },
    { name: "ChoiceCard", slot: "choice-card", description: "One card (role radio or checkbox); data-state checked." },
    { name: "indicator", slot: "choice-card-indicator", description: "Radio dot or check." },
    { name: "icon", slot: "choice-card-icon", description: "Leading icon tile." },
    { name: "title / description / aside / content", slot: "choice-card-title / -description / -aside / -content", description: "Text parts." },
  ],
  variants: [
    { name: "type", values: ["radio", "checkbox"], default: "radio" },
    { name: "columns", values: ["1", "2", "3", "4"], default: "1", description: "From sm up; phones stack." },
  ],
  props: [
    { name: "value / defaultValue / onValueChange", type: "string or string[]", description: "Selection (string for radio, string[] for checkbox)." },
    { name: "disabled", type: "boolean", description: "Whole group or one card." },
    { name: "title", type: "ReactNode", description: "On ChoiceCard." },
    { name: "description", type: "ReactNode", description: "" },
    { name: "icon", type: "ReactNode", description: "Any icon source." },
    { name: "aside", type: "ReactNode", description: "Price or tag." },
    { name: "children", type: "ReactNode", description: "Extra content under the description." },
  ],
  states: ["data-state=checked|unchecked", "data-disabled"],
  tokens: ["card", "border", "foreground", "primary", "primary-foreground", "input", "ring"],
  motion: ["hover", "snap-in", "reveal"],
  accessibility: {
    role: "radiogroup / group",
    keyboard: [
      { keys: "Tab", action: "Into the group (radio) or to each card (checkbox)" },
      { keys: "Arrow keys", action: "Radio: move and select" },
      { keys: "Space", action: "Checkbox: toggle; radio: select" },
    ],
    notes: ["Each card is named by its title and described by its description.", "Chosen cards get a 2px foreground outline and the pink control: shape and colour."],
  },
  registryDependencies: ["icon"],
  dependencies: ["radix-ui"],
  example: "<ChoiceCardGroup columns={3} defaultValue=\"pro\" aria-label=\"Plan\">\n  <ChoiceCard value=\"free\" title=\"Free\" description=\"For trying it out\" aside=\"€0\" />\n  <ChoiceCard value=\"pro\" title=\"Pro\" description=\"For a small team\" aside=\"€12\" />\n</ChoiceCardGroup>",
});
