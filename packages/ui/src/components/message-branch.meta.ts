import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "MessageBranch",
  slug: "message-branch",
  kind: "agent",
  group: "Conversation",
  summary: "Alternative versions of one turn (regenerated answers, edited prompts) with a \"2 / 3\" picker.",
  use: ["Regenerated responses", "Edited prompts that fork the conversation"],
  avoid: ["Comparing versions side by side: use a diff or columns"],
  parts: [
    { name: "MessageBranch", slot: "message-branch", description: "Root; holds index and count." },
    { name: "MessageBranchContent", slot: "message-branch-content", description: "Holds every branch as a child; renders the current one." },
    { name: "MessageBranchPicker", slot: "message-branch-picker", description: "Previous, position, next. Hidden with one branch." },
    { name: "MessageBranchPicker (position)", slot: "message-branch-position", description: "\"2 / 3\"." },
    { name: "MessageBranchPicker (button)", slot: "message-branch-button", description: "Previous or next." },
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<MessageBranchLabels>", description: "Every string of the picker, for translation: label (default of the label prop), group(label), previous(label), next(label) and position(label, i, n, fmt). Defaults in defaultMessageBranchLabels." },
    { name: "index / defaultIndex / onIndexChange", type: "number", default: "0", description: "Zero-based branch shown." },
    { name: "label", type: "string", default: "\"Response\"", description: "What a branch is called in labels and announcements." },
  ],
  states: ["data-index", "data-count"],
  tokens: ["muted-foreground", "foreground", "accent", "ring", "text-caption"],
  motion: ["press", "hover"],
  accessibility: {
    role: "group",
    keyboard: [
      { keys: "Enter / Space", action: "Previous or next branch" },
      { keys: "Arrow Left / Arrow Right (in the picker)", action: "Previous / next branch" },
    ],
    notes: [
      "Buttons at either end are aria-disabled, not disabled, so focus is not lost.",
      "Changing branch announces \"Response 2 of 3\".",
      "The index is clamped to the branches in the same render, so server HTML already shows the chosen branch; negative or NaN indexes show the first.",
    ],
  },
  registryDependencies: ["utils", "icons", "announce"],
  dependencies: [],
  example: `<MessageBranch defaultIndex={1}>
  <MessageBranchContent>
    <Message><MessageContent>First answer</MessageContent></Message>
    <Message><MessageContent>Second answer</MessageContent></Message>
  </MessageBranchContent>
  <MessageBranchPicker />
</MessageBranch>`,
});
