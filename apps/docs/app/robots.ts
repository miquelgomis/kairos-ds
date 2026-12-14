import type { MetadataRoute } from "next";
import { SITE } from "../lib/docs";

/**
 * Everything is open, AI crawlers included: the site is written to be read by agents
 * (/llms.txt, /r/*, /docs/components/*.md, /tokens/*). Those machine files stay crawlable
 * but are left out of the sitemap, which lists the human pages.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
