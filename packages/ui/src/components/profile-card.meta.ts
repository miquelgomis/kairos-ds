import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Profile Card",
  slug: "profile-card",
  kind: "core",
  group: "Account",
  summary: "A person's public profile: avatar, name, verified items, trust figures, place, languages, about and actions.",
  use: [
    "Meet your host, seller profile, driver profile",
    "The header of a profile page"
  ],
  avoid: [
    "Team member lists: use MembersList",
    "Marketing team pages: use TeamGrid"
  ],
  parts: [
    {
      "name": "ProfileCard",
      "slot": "profile-card",
      "description": "The article (data-variant)."
    },
    {
      "name": "Stats",
      "slot": "profile-card-stats",
      "description": "Figures."
    },
    {
      "name": "Badges",
      "slot": "profile-card-badges",
      "description": "VerificationBadges."
    },
    {
      "name": "Facts",
      "slot": "profile-card-facts",
      "description": "Place, languages, joined."
    },
    {
      "name": "About",
      "slot": "profile-card-about",
      "description": "Bio."
    }
  ],
  variants: [
    {
      "name": "variant",
      "values": [
        "card",
        "header"
      ],
      "default": "card"
    }
  ],
  props: [
    { name: "labels", type: "Partial<ProfileCardLabels>", description: "Every string, for translation: Lives in, Speaks (with a locale list), Report this profile. Defaults in defaultProfileCardLabels." },
    {
      "name": "name / avatarSrc / title",
      "type": "string / string / ReactNode",
      "description": "Identity."
    },
    {
      "name": "badges",
      "type": "ReactNode",
      "description": "VerificationBadges."
    },
    {
      "name": "stats",
      "type": "{ label, value }[]",
      "description": "Reviews, rating, years."
    },
    {
      "name": "location / languages / joined",
      "type": "string / string[] / ReactNode",
      "description": "Facts."
    },
    {
      "name": "about",
      "type": "ReactNode",
      "description": "Bio."
    },
    {
      "name": "actions",
      "type": "ReactNode",
      "description": "Message, follow."
    },
    {
      "name": "onReport",
      "type": "() => void",
      "description": "\"Report this profile\"."
    }
  ],
  states: [
    "data-variant"
  ],
  tokens: [
    "card",
    "border",
    "foreground",
    "muted-foreground"
  ],
  motion: [],
  accessibility: {
    "role": "article",
    "keyboard": [],
    "notes": [
      "Named by the person's name.",
      "Stats are a description list."
    ]
  },
  registryDependencies: [
    "utils",
    "icons",
    "format",
    "avatar",
    "button",
    "locale-provider"
  ],
  dependencies: [],
  example: "<ProfileCard name=\"Ines Rocha\" title=\"Superhost\" stats={[{ label: \"Reviews\", value: 214 }]} badges={<VerificationBadge />} />",
});
