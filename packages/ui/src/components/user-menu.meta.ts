import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "User Menu",
  slug: "user-menu",
  kind: "core",
  group: "Account",
  summary: "The account menu on the avatar: who is signed in, your links, theme and language, sign out.",
  use: [
    "Top bar or sidebar footer of any signed-in app"
  ],
  avoid: [
    "Switching between accounts: use AccountSwitcher"
  ],
  parts: [
    {
      "name": "Trigger",
      "slot": "user-menu-trigger",
      "description": "Avatar or avatar + name."
    },
    {
      "name": "UserMenu",
      "slot": "user-menu",
      "description": "Menu content."
    }
  ],
  variants: [
    {
      "name": "trigger",
      "values": [
        "avatar",
        "full"
      ],
      "default": "avatar"
    }
  ],
  props: [
    {
      "name": "user",
      "type": "{ name, email?, avatarSrc? }",
      "description": "Who."
    },
    {
      "name": "children",
      "type": "ReactNode",
      "description": "Your DropdownMenuItems (with any icons)."
    },
    {
      "name": "showTheme / theme / onThemeChange",
      "type": "boolean / ThemePreference",
      "description": "Theme submenu; Kairos's store by default."
    },
    {
      "name": "language",
      "type": "{ value, options, onValueChange }",
      "description": "Language submenu."
    },
    {
      "name": "onSignOut",
      "type": "() => void",
      "description": "Sign out item."
    }
  ],
  states: [
    "data-state (open)"
  ],
  tokens: [
    "popover",
    "border",
    "accent",
    "accent-foreground",
    "muted-foreground",
    "ring"
  ],
  motion: [
    "enter-popover",
    "exit-popover",
    "press"
  ],
  accessibility: {
    "role": "menu",
    "keyboard": [
      {
        "keys": "Enter / Space",
        "action": "Opens"
      },
      {
        "keys": "Arrow keys",
        "action": "Move"
      },
      {
        "keys": "ArrowRight",
        "action": "Opens a submenu"
      },
      {
        "keys": "Escape",
        "action": "Closes"
      }
    ],
    "notes": [
      "The avatar trigger is named \"Account menu for …\"."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "avatar",
    "dropdown-menu",
    "theme-toggle"
  ],
  dependencies: [
    "radix-ui"
  ],
  example: "<UserMenu user={{ name: \"Ines Rocha\", email: \"ines@example.com\" }} onSignOut={signOut}>\n  <DropdownMenuItem><UserIcon /> Profile</DropdownMenuItem>\n</UserMenu>",
});
