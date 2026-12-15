import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Members List",
  slug: "members-list",
  kind: "core",
  group: "Account",
  summary: "Members and pending invites in one list: avatar, inline role, last active, 2FA and SSO state, and admin actions.",
  use: [
    "Team, workspace or store staff settings"
  ],
  avoid: [
    "Large directories with sorting and bulk actions: use DataTable"
  ],
  parts: [
    {
      "name": "MembersList",
      "slot": "members-list",
      "description": "Header with counts and filter, then the list."
    },
    {
      "name": "Member",
      "slot": "member",
      "description": "One row (data-status)."
    }
  ],
  variants: [],
  props: [
    { name: "labels", type: "Partial<MembersListLabels>", description: "Every string, for translation: the count line, filter, badges, last-active lines, menu items, announcements; roleSelect goes to the inline role pickers. Counts arrive in the locale. Defaults in defaultMembersListLabels." },
    {
      "name": "members",
      "type": "AccountMember[]",
      "description": "{ id, name?, email, avatarSrc?, role, status?, lastActiveAt?, invitedAt?, twoFactor?, sso?, you?, owner? }."
    },
    {
      "name": "roles",
      "type": "RoleOption[]",
      "description": "For the inline RoleSelect."
    },
    {
      "name": "onRoleChange",
      "type": "(id, role) => void | Promise",
      "description": "Inline role change."
    },
    {
      "name": "onRemove / onResendInvite / onRevokeInvite / onTransferOwnership",
      "type": "(id) => void",
      "description": "Row actions."
    },
    {
      "name": "searchable",
      "type": "boolean",
      "description": "Filter.",
      "default": "true above 8"
    }
  ],
  states: [
    "data-status=\"active|invited|expired\""
  ],
  tokens: [
    "card",
    "border",
    "foreground",
    "muted-foreground",
    "success",
    "warning",
    "destructive"
  ],
  motion: [
    "press",
    "enter-popover"
  ],
  accessibility: {
    "role": "list",
    "keyboard": [
      {
        "keys": "Enter / Space",
        "action": "Opens role select or actions"
      }
    ],
    "notes": [
      "Role selects and action buttons are named with the person.",
      "2FA state has text, not only the shield."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "announce",
    "format",
    "avatar",
    "badge",
    "button",
    "dropdown-menu",
    "locale-provider",
    "role-select"
  ],
  dependencies: [
    "radix-ui"
  ],
  example: "<MembersList members={members} roles={roles} onRoleChange={setRole} onRemove={remove} />",
});
