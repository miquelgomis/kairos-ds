import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "SEO preview",
  slug: "seo-preview",
  kind: "core",
  group: "Editor",
  summary:
    "How a page will look as a search result and as a shared link card, with length guidance for the title and description.",
  use: [
    "The search and social section of post settings",
    "Product and landing page SEO fields in a CMS",
  ],
  avoid: [
    "Previewing arbitrary URLs: this renders the values you pass, it does not fetch",
    "Checking how the social image crops in each app (square thumbnail, 2:1, chat) and whether its size works: use OgPreview",
  ],
  parts: [
    {
      name: "SeoPreview",
      slot: "seo-preview",
      description: "Tabs (search, social) and meters.",
    },
    {
      name: "SeoSearchResult",
      slot: "seo-preview-search",
      description:
        "Site, breadcrumb URL, title and snippet, truncated like result pages.",
    },
    {
      name: "SeoSocialCard",
      slot: "seo-preview-social",
      description: "1.91:1 image card with host, title and description.",
    },
    {
      name: "SeoLengthMeter",
      slot: "seo-length-meter",
      description:
        "role=meter: missing, short, good or cut off; the good range is marked on the track.",
    },
  ],
  variants: [
    {
      name: "show",
      values: ["both", "search", "social"],
      default: "both",
    },
  ],
  props: [
    {
      name: "title / description / url",
      type: "string",
      description: "The values your meta tags get.",
    },
    {
      name: "siteName / image / favicon / date",
      type: "various",
      description: "Optional parts of the previews.",
    },
    {
      name: "limits",
      type: "{ title?: [min, max], description?: [min, max] }",
      default: "[30, 60] / [70, 160]",
      description: "Character ranges.",
    },
    {
      name: "meters",
      type: "boolean",
      default: "true",
      description: "Show length meters.",
    },
    {
      name: "truncateForPreview",
      type: "(text, max) => string",
      description: "Word-boundary truncation with an ellipsis.",
    },
    { name: "labels", type: "Partial<SeoPreviewLabels>", description: "Every string, for translation: untitled, empty snippet and image notes, tab names, meter names, and meter (SeoLengthMeterLabels: status words, length(label), valueText(count, message)). SeoLengthMeter, SeoSearchResult and SeoSocialCard take labels too. Defaults in defaultSeoPreviewLabels and defaultSeoLengthMeterLabels." },
  ],
  states: ["data-status (meter)"],
  tokens: [
    "card",
    "border",
    "foreground",
    "muted-foreground",
    "success",
    "warning",
    "destructive",
    "radius-2xl",
    "radius-full",
  ],
  motion: ["layout"],
  accessibility: {
    role: "meter",
    keyboard: [
      {
        keys: "ArrowLeft / ArrowRight",
        action: "Switch between the search and social tabs",
      },
    ],
    notes: [
      'Meters have a value text ("72 characters, will be cut off").',
      "Status is said in words, not only colour.",
    ],
  },
  registryDependencies: ["utils", "format", "locale-provider", "tabs"],
  dependencies: ["lucide-react"],
  example:
    '<SeoPreview\n  title="How we cut our build time in half"\n  description="Three changes to caching and one to our test runner."\n  url="https://paper.blog/build-time"\n  siteName="Paper"\n  image={cover}\n/>',
});
