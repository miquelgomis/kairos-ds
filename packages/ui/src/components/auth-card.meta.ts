import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Auth Card",
  slug: "auth-card",
  kind: "core",
  group: "Account",
  summary: "The frame every auth screen shares: brand, title, description, form, footer link and legal line, centred or split with media.",
  use: [
    "Sign in, sign up, forgot and reset password, verify email and one-time code screens",
    "A split sign-in page with a product picture or a quote"
  ],
  avoid: [
    "Forms inside an app's settings: use SettingsSection",
    "Marketing sign-up blocks: use NewsletterForm or a CTA section"
  ],
  parts: [
    {
      "name": "AuthPage",
      "slot": "auth-page",
      "description": "Full-height main that centres the card."
    },
    {
      "name": "AuthCard",
      "slot": "auth-card",
      "description": "The card. `media` makes it split when wide enough."
    },
    {
      "name": "AuthCardBrand",
      "slot": "auth-card-brand",
      "description": "Logo and name; sizes any icon to 24px."
    },
    {
      "name": "AuthCardHeader",
      "slot": "auth-card-header",
      "description": "Title and description group."
    },
    {
      "name": "AuthCardTitle",
      "slot": "auth-card-title",
      "description": "The page h1 (asChild for another level)."
    },
    {
      "name": "AuthCardDescription",
      "slot": "auth-card-description",
      "description": "One line under the title."
    },
    {
      "name": "AuthCardBody",
      "slot": "auth-card-body",
      "description": "The form area."
    },
    {
      "name": "AuthCardFooter",
      "slot": "auth-card-footer",
      "description": "\"No account? Sign up\" line."
    },
    {
      "name": "AuthCardLegal",
      "slot": "auth-card-legal",
      "description": "Terms and privacy line."
    }
  ],
  variants: [],
  props: [
    { "name": "AuthCardTitle.as", "type": "\"h1\" | \"h2\" | \"h3\" | \"h4\" | \"h5\" | \"h6\"", "default": "\"h1\"", "description": "Heading element. Default \"h1\"; \"h2\" when the page already has an h1." },
    {
      "name": "media",
      "type": "ReactNode",
      "description": "Picture or quote for the split layout; shown once the card is 48rem wide (container query)."
    },
    {
      "name": "AuthCardTitle.asChild",
      "type": "boolean",
      "description": "Render your own heading element.",
      "default": "false"
    }
  ],
  states: [
    "data-layout=\"centered|split\""
  ],
  tokens: [
    "card",
    "card-foreground",
    "border",
    "ink",
    "ink-foreground",
    "muted-foreground",
    "primary",
    "ring",
    "radius-3xl",
    "radius-2xl"
  ],
  motion: [],
  accessibility: {
    "role": "main (AuthPage)",
    "keyboard": [],
    "notes": [
      "The title is the page's h1.",
      "Links in the footer and legal line get the focus ring and an underline, not colour alone."
    ]
  },
  registryDependencies: [
    "utils",
    "slot"
  ],
  dependencies: [],
  example: "<AuthPage>\n  <AuthCard>\n    <AuthCardBrand><Logo /> Kairos</AuthCardBrand>\n    <AuthCardHeader>\n      <AuthCardTitle>Sign in</AuthCardTitle>\n      <AuthCardDescription>Welcome back.</AuthCardDescription>\n    </AuthCardHeader>\n    <AuthCardBody><SignInForm /></AuthCardBody>\n    <AuthCardFooter>No account? <a href=\"/sign-up\">Sign up</a></AuthCardFooter>\n  </AuthCard>\n</AuthPage>",
});
