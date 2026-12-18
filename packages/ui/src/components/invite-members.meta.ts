import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Invite Members",
  slug: "invite-members",
  kind: "core",
  group: "Account",
  summary: "Invite several people at once: pasted emails as validated chips, a role, a note, seats left and a domain warning.",
  use: [
    "Team invites in any multi-user product"
  ],
  avoid: [
    "Sharing one document: use a share dialog"
  ],
  parts: [
    {
      "name": "InviteMembers",
      "slot": "invite-members",
      "description": "The form."
    },
    {
      "name": "Outside warning",
      "slot": "invite-members-outside",
      "description": "Addresses outside allowed domains."
    }
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<InviteMembersLabels>", description: "Every string, for translation: fields, validation, the outside-domain warning, seat counts, send button, announcements; roleSelect goes to the role picker. Counts and lists arrive in the locale. Defaults in defaultInviteMembersLabels." },
    {
      "name": "roles / defaultRole",
      "type": "RoleOption[] / string",
      "description": "Role choice."
    },
    {
      "name": "onInvite",
      "type": "({ emails, role, message }) => void | string | Promise",
      "description": "Send."
    },
    {
      "name": "seatsLeft",
      "type": "number",
      "description": "Blocks sending over the limit."
    },
    {
      "name": "allowedDomains",
      "type": "string[]",
      "description": "Warns, doesn't block."
    },
    {
      "name": "existing",
      "type": "string[]",
      "description": "Refused as duplicates."
    },
    {
      "name": "withMessage",
      "type": "boolean",
      "description": "Note field.",
      "default": "true"
    },
    {
      "name": "max",
      "type": "number",
      "description": "Per batch.",
      "default": "50"
    }
  ],
  states: [
    "aria-busy"
  ],
  tokens: [
    "card",
    "card-foreground",
    "border",
    "input",
    "muted-foreground",
    "destructive",
    "primary",
    "primary-foreground",
    "ring",
    "warning"
  ],
  motion: [
    "press",
    "loading"
  ],
  accessibility: {
    "role": "form",
    "keyboard": [
      {
        "keys": "Enter / , / Space",
        "action": "Turns text into an email chip"
      },
      {
        "keys": "Backspace",
        "action": "Removes the last chip"
      }
    ],
    "notes": [
      "Refused addresses are announced with the reason.",
      "Seat count is a polite live region.",
      "Submitting with Enter checks the seats and the role too; a failed onInvite shows its message."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "announce",
    "format",
    "alert",
    "button",
    "field",
    "locale-provider",
    "role-select",
    "sign-in-form",
    "tag-input",
    "textarea"
  ],
  dependencies: [],
  example: "<InviteMembers roles={roles} seatsLeft={4} allowedDomains={[\"acme.com\"]} onInvite={invite} />",
});
