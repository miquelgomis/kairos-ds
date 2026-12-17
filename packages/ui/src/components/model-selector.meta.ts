import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ModelSelector",
  slug: "model-selector",
  kind: "agent",
  group: "Conversation",
  summary: "Choose the model for the next turn, with capabilities, context size and price visible before the choice.",
  use: ["Prompt toolbars where people pick a model", "Settings pages listing available models"],
  avoid: ["Two or three fixed options with no trade-offs: use SegmentedControl or Select"],
  parts: [
    { name: "ModelSelector (trigger)", slot: "model-selector-trigger", description: "Shows the current model." },
    { name: "ModelSelector (content)", slot: "model-selector-content", description: "Floating panel." },
    { name: "ModelSelector (input)", slot: "model-selector-input", description: "Search field." },
    { name: "ModelSelector (list)", slot: "model-selector-list", description: "Listbox of models grouped by provider." },
    { name: "ModelSelector (group)", slot: "model-selector-group", description: "One provider." },
    { name: "ModelSelector (item)", slot: "model-selector-item", description: "One model: name, capability badges, context, relative cost." },
    { name: "ModelSelector (badge)", slot: "model-selector-badge", description: "A capability." },
    { name: "ModelSelector (empty)", slot: "model-selector-empty", description: "No search results." },
    { name: "ModelSelector (footer)", slot: "model-selector-footer", description: "Description and exact prices of the active row." },
    { name: "ModelSelector (icon)", slot: "model-selector-icon", description: "The model logo or icon in the trigger and in each row." },
  ],
  variants: [],
  props: [
    { name: "models", type: "ModelOption[]", description: "{ id, name, provider?, description?, capabilities?, context?, cost?: { input, output } (USD per M tokens), disabled?, disabledReason? }" },
    { name: "value / defaultValue / onValueChange", type: "string", description: "Selected model id." },
    { name: "placeholder", type: "string", default: "\"Choose a model\"", description: "Trigger text with no selection." },
    { name: "searchPlaceholder", type: "string", default: "\"Search models\"", description: "Search field placeholder." },
    { name: "open / defaultOpen / onOpenChange", type: "boolean", description: "Panel state." },
    { name: "align / side", type: "string", default: "\"start\" / \"bottom\"", description: "Panel placement." },
    { name: "contentClassName", type: "string", description: "Classes for the panel." },
    { name: "models[].icon", type: "ReactNode", description: "A logo or icon from any source, shown in the row and in the trigger. Decorative; the name is always read." },
    { name: "labels", type: "Partial<ModelSelectorLabels>", description: "Every string, for translation: placeholder, search, list names, empty, capabilities by id, context(tokens), cost(input, output), footer prices." },
    { name: "locale", type: "string", description: "Locale of token counts (\"200K\"). Defaults to LocaleProvider. Prices stay in USD." },
  ],
  states: ["data-state=open|closed (trigger)", "data-selected=true (active row)", "data-selected-model (chosen row)", "data-disabled"],
  tokens: ["popover", "popover-foreground", "border", "accent", "accent-foreground", "raised", "muted-foreground", "foreground", "primary", "ring", "font-mono", "text-label", "text-caption", "z-popover"],
  motion: ["enter-popover", "exit-popover", "press", "hover"],
  accessibility: {
    role: "combobox + listbox",
    keyboard: [
      { keys: "Enter / Space / Arrow Down (trigger)", action: "Opens the panel with focus in search" },
      { keys: "Type", action: "Filters by name, provider or capability (all words must match)" },
      { keys: "Arrow Up / Arrow Down", action: "Moves through models, wrapping at the ends" },
      { keys: "Enter", action: "Chooses the active model and closes" },
      { keys: "Escape", action: "Closes and returns focus to the trigger" },
    ],
    notes: [
      "Each option's name includes capabilities, context and price, so the footer is not the only place cost is stated.",
      "The trigger reads \"Model: <name>\".",
      "Unavailable models stay listed with the reason, but cannot be chosen.",
    ],
  },
  registryDependencies: ["utils", "icons", "surface"],
  dependencies: ["cmdk", "radix-ui"],
  example: `<ModelSelector
  models={[
    { id: "sonnet", name: "Claude Sonnet", provider: "Anthropic", capabilities: ["vision", "tools"], context: 200_000, cost: { input: 3, output: 15 } },
    { id: "haiku", name: "Claude Haiku", provider: "Anthropic", capabilities: ["tools"], context: 200_000, cost: { input: 1, output: 5 } },
  ]}
  defaultValue="sonnet"
/>`,
});
