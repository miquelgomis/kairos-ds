import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "OG preview",
  slug: "og-preview",
  kind: "core",
  group: "Editor",
  summary:
    "How a page's OpenGraph image and tags look when the link is shared: the same image as each kind of app crops it (large 1.91:1 card, wide 2:1, square thumbnail, message bubble, chat unfurl), with checks for its size, shape and description.",
  use: [
    "The social image field of post or page settings: see whether the logo or headline survives the square crop",
    "Reviewing og:image templates before shipping them",
    "Next to SeoPreview when sharing matters more than search: SeoPreview shows one social card, this one shows every crop and checks the image",
  ],
  avoid: [
    "Search result previews and the title/description fields alone: use SeoPreview",
    "Previewing arbitrary URLs: this renders the values you pass, it never fetches the page; only the image you pass is loaded",
    "Reproducing a specific platform's look: the cards are generic Kairos cards named by shape",
  ],
  parts: [
    {
      name: "OgPreview",
      slot: "og-preview",
      description:
        "Tabs (all formats, then one per format), the format panels and the checks section.",
    },
  ],
  variants: [
    {
      name: "defaultView",
      values: ["all", "large", "wide", "square", "message", "chat"],
      default: "all",
      description: "Tab shown first.",
    },
  ],
  props: [
    {
      name: "title / description / url",
      type: "string",
      description: "og:title, og:description and og:url. Only the URL's host is shown; an invalid URL is shown as written.",
    },
    { name: "siteName", type: "string", description: "og:site_name." },
    {
      name: "image",
      type: "string | { src, width?, height? } | null",
      description:
        "og:image, with og:image:width/height when you have them. Without them the size is read from the image once it loads. Missing or failing to load: every format shows its text-only card.",
    },
    { name: "imageAlt", type: "string", description: "og:image:alt. Missing: a check says so." },
    {
      name: "twitterCard",
      type: '"summary" | "summary_large_image"',
      default: '"summary_large_image"',
      description: "twitter:card. Marks which format X uses: wide for summary_large_image, square for summary.",
    },
    {
      name: "formats",
      type: "OgFormat[]",
      default: "all five",
      description: "Which formats and in which order: large, wide, square, message, chat.",
    },
    {
      name: "view / onViewChange",
      type: 'OgFormat | "all"',
      description: "Controlled tab.",
    },
    {
      name: "safeArea",
      type: "boolean",
      default: "false",
      description: "Outline on the large card what the 1:1 and 2:1 crops keep, shading what the square thumbnail loses.",
    },
    {
      name: "checks",
      type: "boolean",
      default: "true",
      description: "Image checks (missing, failed, smaller than 600 × 315 or 1200 × 630, far from 1.91:1, no alt) and the title and description length meters.",
    },
    {
      name: "limits",
      type: "{ title?: [min, max], description?: [min, max] }",
      default: "[30, 60] / [70, 160]",
      description: "Character ranges of the meters, as in SeoPreview.",
    },
    {
      name: "checkOgImage / ogCrop",
      type: "functions",
      description:
        "checkOgImage({ src, width, height, failed, alt }) → OgIssue[]; ogCrop(imageRatio, frameRatio) → the fractions of width and height a centred cover crop keeps.",
    },
    {
      name: "labels",
      type: "Partial<OgPreviewLabels>",
      description:
        "Every string, for translation: format names and where each is used, tab names, badges, crop notes, safe-area legend, check texts (functions get formatted numbers), severity words and meter names (meter: SeoLengthMeterLabels). Defaults in defaultOgPreviewLabels.",
    },
  ],
  states: [
    "data-view (root)",
    "data-format (panel)",
    "data-check / data-severity (check row)",
    "data-status (meter)",
  ],
  tokens: [
    "card",
    "background",
    "raised",
    "border",
    "rule",
    "ink",
    "foreground",
    "muted-foreground",
    "success",
    "warning",
    "destructive",
    "radius-2xl",
    "radius-xl",
    "radius-full",
  ],
  motion: ["layout"],
  accessibility: {
    role: "tablist",
    keyboard: [
      { keys: "ArrowLeft / ArrowRight", action: "Move between the format tabs" },
      { keys: "Tab", action: "Into the shown format, then the checks" },
    ],
    notes: [
      "Each format is a figure captioned with its name, ratio and where it is used.",
      "Each check says its severity in words (\"Problem\", \"Worth fixing\") before the text; colour only repeats it.",
      "The image keeps imageAlt as its alt text; without it the image is decorative here and a check asks for one.",
      "The safe-area overlay is decorative; its legend says what it shows.",
    ],
  },
  registryDependencies: ["utils", "format", "locale-provider", "tabs", "seo-preview"],
  dependencies: ["lucide-react"],
  example:
    '<OgPreview\n  title="How we cut our build time in half"\n  description="Three changes to caching and one to our test runner."\n  url="https://paper.blog/build-time"\n  siteName="Paper"\n  image={{ src: ogImage, width: 1200, height: 630 }}\n  imageAlt="Build time chart dropping from 14 to 6 minutes"\n  safeArea\n/>',
});
