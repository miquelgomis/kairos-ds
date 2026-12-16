"use client";

import { OgPreview, type OgFormat } from "@kairos-ds/ui";
import { missingImage, ogSample } from "../../_demos/media";
import { join, pick, text, type PlaygroundEntry } from "../types";

/** A select's value as a literal type, or undefined when left out. */
const lit = <T extends string>(v: unknown) => (typeof v === "string" && v ? (v as T) : undefined);
/** The attributes without the named playground-only ones (`name="…"`, `name={…}` or a bare `name`). */
const strip = (attrs: string, ...names: string[]) =>
  names
    .reduce((a, n) => a.replace(new RegExp(`(^|\\s)${n}(=("[^"]*"|\\{[^}]*\\}))?(?=\\s|$)`, "g"), ""), attrs)
    .trim();
/** `Name a b` from parts, dropping the empty ones. */
const tag = (name: string, ...parts: string[]) => join(name, parts.filter(Boolean).join(" "));

/** The og:image each preset passes, and how the code panel writes it. */
const ogImages = {
  good: { image: { src: ogSample("card"), width: 1200, height: 630 }, code: "image={{ src: ogImage, width: 1200, height: 630 }}" },
  small: { image: { src: ogSample("small"), width: 480, height: 252 }, code: "image={{ src: ogImage, width: 480, height: 252 }}" },
  square: { image: ogSample("logo"), code: "image={logo}" },
  broken: { image: missingImage, code: 'image="/og/missing.png"' },
  missing: { image: null, code: "" },
} as const;
type OgPreset = keyof typeof ogImages;
const ogPreset = (v: unknown): OgPreset => (typeof v === "string" && v in ogImages ? (v as OgPreset) : "good");

/** Playgrounds for the marketing area. */
export const marketing: Record<string, PlaygroundEntry> = {
  "og-preview": {
    render: (p) => (
      <OgPreview
        {...pick(p, "title", "description", "url", "imagePreset", "defaultView", "twitterCard", "siteName", "imageAlt")}
        title={text(p.title)}
        description={text(p.description)}
        url={text(p.url)}
        siteName={text(p.siteName) || undefined}
        imageAlt={text(p.imageAlt) || undefined}
        image={ogImages[ogPreset(p.imagePreset)].image}
        defaultView={lit<OgFormat | "all">(p.defaultView)}
        twitterCard={lit<"summary" | "summary_large_image">(p.twitterCard)}
      />
    ),
    extra: [
      { name: "title", kind: "text", default: "How we cut our build time in half", description: "og:title." },
      {
        name: "description",
        kind: "text",
        default: "Three changes to caching and one to our test runner took CI from 14 to 6 minutes. Here is what we changed.",
        description: "og:description.",
      },
      { name: "url", kind: "text", default: "https://paper.blog/2026/build-time", description: "og:url. Only the host is shown." },
      {
        name: "imagePreset",
        kind: "select",
        options: ["good", "small", "square", "broken", "missing"],
        default: "good",
        description: "image: 1200 × 630, 480 × 252, a 400 × 400 logo, one that fails to load, or none.",
      },
    ],
    override: {
      siteName: { default: "Paper" },
      imageAlt: { default: "Bar chart of CI minutes falling from 14 to 6, next to the headline Build time, halved." },
    },
    skip: ["locale"],
    stageClassName: "w-[min(56rem,calc(100vw-30rem))] max-lg:w-[calc(100vw-6rem)]",
    code: (attrs, v) => `<${tag("OgPreview", strip(attrs, "imagePreset"), ogImages[ogPreset(v.imagePreset)].code)} />`,
  },
};
