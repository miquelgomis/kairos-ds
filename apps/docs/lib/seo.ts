import type { Metadata } from "next";
import { REPO, SITE } from "./docs";
import { pages, type PageInfo, type PagePath } from "./pages";

/**
 * One place for page metadata. Every route calls `pageMetadata` so titles, descriptions,
 * canonicals, Open Graph and Twitter tags stay consistent. Open Graph images come from the
 * `opengraph-image.tsx` / `twitter-image.tsx` files next to each route (Next adds them).
 */
export const SITE_NAME = "Kairos";
export const SITE_TAGLINE = "Design system parts for React, Next.js and Tailwind";
export const SITE_DESCRIPTION =
  "Design system parts for React, Next.js and Tailwind: accessible components, design tokens and docs for shops, dashboards, landing pages and AI agents.";

export function pageMetadata({
  title,
  description,
  path,
  type = "article",
  markdown,
  absoluteTitle,
}: {
  /** Page name; the layout template adds " · Kairos". */
  title: string;
  description: string;
  /** Path from the site root, e.g. "/docs/foundations/color". */
  path: string;
  type?: "website" | "article";
  /** Path of the Markdown twin, if the page has one. */
  markdown?: string;
  /** Use the title as is, without the template (the home page). */
  absoluteTitle?: boolean;
}): Metadata {
  const full = absoluteTitle ? title : `${title} · ${SITE_NAME}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: path,
      ...(markdown ? { types: { "text/markdown": markdown } } : {}),
    },
    openGraph: { type, url: path, siteName: SITE_NAME, locale: "en_US", title: full, description },
    twitter: { card: "summary_large_image", title: full, description },
  };
}

/** Serialise JSON-LD for a <script type="application/ld+json">, safe inside HTML. */
export function jsonLd(data: unknown): { __html: string } {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}

export function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: `${SITE}${item.path}` })),
  };
}

/** The author. One spelling everywhere; the website is the contact point. */
export const AUTHOR = {
  name: "Miquel Gomis",
  url: "https://www.miquelgomis.es",
  github: "https://github.com/miquelgomis",
  page: "/about/miquel-gomis",
} as const;

export const authorJsonLd = {
  "@type": "Person",
  "@id": `${SITE}${AUTHOR.page}#person`,
  name: AUTHOR.name,
  url: AUTHOR.url,
  sameAs: [AUTHOR.url, AUTHOR.github],
};

export const NPM = {
  ui: "https://www.npmjs.com/package/@kairos-ds/ui",
  tokens: "https://www.npmjs.com/package/@kairos-ds/tokens",
  cli: "https://www.npmjs.com/package/kairos-ds",
  org: "https://www.npmjs.com/org/kairos-ds",
} as const;

export const projectJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    authorJsonLd,
    {
      "@type": "WebSite",
      "@id": `${SITE}/#website`,
      url: SITE,
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
      inLanguage: "en",
      author: { "@id": authorJsonLd["@id"] },
      publisher: { "@id": authorJsonLd["@id"] },
    },
    {
      "@type": "SoftwareSourceCode",
      "@id": `${SITE}/#code`,
      name: "Kairos design system",
      description: SITE_DESCRIPTION,
      url: SITE,
      codeRepository: REPO,
      programmingLanguage: ["TypeScript", "React", "CSS"],
      runtimePlatform: "Node.js",
      license: "https://opensource.org/licenses/MIT",
      image: `${SITE}/brand/kairos-app-icon.png`,
      author: { "@id": authorJsonLd["@id"] },
      maintainer: { "@id": authorJsonLd["@id"] },
    },
  ],
};

/** Metadata for a hand-written page listed in lib/pages.ts. */
export function metadataFor(path: PagePath): Metadata {
  const p: PageInfo = pages[path];
  return pageMetadata({ title: p.title, description: p.description, path, type: p.type ?? "article" });
}

/**
 * `<title>` for a component page, before the " · Kairos" suffix: the PascalCase name plus what it is,
 * so short names ("Box", "Alert") still say something in a results page. Stays within 60 characters.
 */
export function componentTitle(name: string): string {
  const long = `${name}: accessible React component`;
  return `${long} · ${SITE_NAME}`.length <= 60 ? long : `${name}: React component`;
}

/** Search-result length (about 70–160 characters) for a component summary from the manifest. */
export function componentDescription(summary: string, name: string, family: string): string {
  const text = summary.trim();
  if (text.length > 160) {
    const sentences = text.match(/[^.!?]+[.!?]+/g) ?? [text];
    let out = "";
    for (const s of sentences) if ((out + s).trim().length <= 160) out += s;
    if (out.trim().length >= 70) return out.trim();
    return `${text.slice(0, 157).replace(/\s+\S*$/, "")}…`;
  }
  if (text.length < 110) {
    const tail = ` ${name} is a ${family.toLowerCase()} component in Kairos, for React, Next.js and Tailwind.`;
    if ((text + tail).length <= 160) return text + tail;
    const short = " From Kairos, for React and Tailwind.";
    if ((text + short).length <= 160) return text + short;
  }
  return text;
}
