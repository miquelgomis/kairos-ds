import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Passkey Button",
  slug: "passkey-button",
  kind: "core",
  group: "Account",
  summary: "\"Sign in with a passkey\" or \"Add a passkey\" with WebAuthn detection and the conditional-UI hint.",
  use: [
    "Passwordless sign-in",
    "Adding a passkey in security settings"
  ],
  avoid: [
    "Listing existing passkeys: use PasskeyManager"
  ],
  parts: [
    {
      "name": "PasskeyButton",
      "slot": "passkey-button",
      "description": "Wrapper with data-supported."
    }
  ],
  variants: [
    {
      "name": "mode",
      "values": [
        "sign-in",
        "register"
      ],
      "default": "sign-in"
    }
  ],
  props: [
    { name: "labels", type: "Partial<PasskeyButtonLabels>", description: "Every string, for translation: button text per mode (children wins), the error, the unsupported and conditional hints. Defaults in defaultPasskeyButtonLabels." },
    {
      "name": "onPasskey",
      "type": "() => void | string | Promise",
      "description": "Run navigator.credentials.get/create. A string shows as an error; a cancelled sheet is ignored."
    },
    {
      "name": "conditionalHint",
      "type": "boolean",
      "description": "Say passkeys also appear in the email field's suggestions.",
      "default": "true for sign-in"
    },
    {
      "name": "icon",
      "type": "ReactNode",
      "description": "Replace the glyph."
    },
    {
      "name": "usePasskeySupport()",
      "type": "hook",
      "description": "{ supported, conditional } on the client."
    }
  ],
  states: [
    "data-supported",
    "aria-busy"
  ],
  tokens: [
    "input",
    "accent",
    "muted-foreground",
    "destructive"
  ],
  motion: [
    "press",
    "loading"
  ],
  accessibility: {
    "role": "button",
    "keyboard": [
      {
        "keys": "Enter / Space",
        "action": "Starts the passkey ceremony"
      }
    ],
    "notes": [
      "Unsupported browsers get a disabled button with the reason linked by aria-describedby."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "announce",
    "button"
  ],
  dependencies: [],
  example: "<PasskeyButton onPasskey={() => startAuthentication(options)} />",
});
