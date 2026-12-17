import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Role Select",
  slug: "role-select",
  kind: "core",
  group: "Inputs",
  summary: "Pick a role where each option says what it can do, custom roles are tagged and roles you can't grant explain why.",
  use: [
    "Invite forms, member rows, API key scopes"
  ],
  avoid: [
    "Editing what roles can do: use PermissionsMatrix"
  ],
  parts: [
    {
      "name": "RoleSelect",
      "slot": "role-select",
      "description": "Trigger."
    },
    {
      "name": "Content",
      "slot": "role-select-content",
      "description": "Listbox."
    },
    {
      "name": "Item",
      "slot": "role-select-item",
      "description": "Option with description."
    }
  ],
  variants: [
    {
      "name": "size",
      "values": [
        "sm",
        "md"
      ],
      "default": "md"
    }
  ],
  props: [
    { name: "labels", type: "Partial<RoleSelectLabels>", description: "Every string, for translation: placeholder and the Custom tag; placeholder wins over labels.placeholder. Defaults in defaultRoleSelectLabels." },
    {
      "name": "roles",
      "type": "{ value, label, description?, custom?, disabled?, icon? }[]",
      "description": "disabled can be a reason string."
    },
    {
      "name": "value / defaultValue / onValueChange",
      "type": "string",
      "description": "Selection."
    },
    {
      "name": "placeholder",
      "type": "string",
      "description": "",
      "default": "\"Choose a role\""
    }
  ],
  states: [
    "data-state (open)",
    "data-disabled (items)"
  ],
  tokens: [
    "input",
    "popover",
    "border",
    "accent",
    "muted-foreground",
    "primary",
    "ring",
    "z-popover",
  ],
  motion: [
    "enter-popover",
    "exit-popover"
  ],
  accessibility: {
    "role": "combobox + listbox",
    "keyboard": [
      {
        "keys": "Enter / Space / ArrowDown",
        "action": "Opens"
      },
      {
        "keys": "Arrow keys",
        "action": "Move"
      },
      {
        "keys": "Type",
        "action": "Jumps to a role"
      }
    ],
    "notes": [
      "Only the role name is the option's text value; descriptions are read as content."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "field",
    "input"
  ],
  dependencies: [
    "radix-ui"
  ],
  example: "<RoleSelect roles={[{ value: \"admin\", label: \"Admin\", description: \"Everything except billing\" }]} defaultValue=\"admin\" />",
});
