import type { Metadata, Viewport } from "next";
import { DM_Mono, Funnel_Display, Funnel_Sans } from "next/font/google";
import { Toaster, TooltipProvider } from "@kairos-ds/ui";
import { Analytics } from "@vercel/analytics/next";
import type { ReactNode } from "react";
import { displayBootScript } from "./_components/display-settings";
import { SiteFooter } from "./_components/site-footer";
import { SITE } from "../lib/docs";
import { AUTHOR, jsonLd, projectJsonLd, SITE_DESCRIPTION } from "../lib/seo";
import "./globals.css";

// The three Kairos faces, loaded into the variables the theme reads (see docs/DESIGN-LANGUAGE.md).
const display = Funnel_Display({ subsets: ["latin"], variable: "--font-kairos-display", weight: "variable", display: "swap" });
const sans = Funnel_Sans({ subsets: ["latin"], variable: "--font-kairos-sans", weight: "variable", style: ["normal", "italic"], display: "swap" });
const mono = DM_Mono({ subsets: ["latin"], variable: "--font-kairos-mono", weight: ["400", "500"], display: "swap" });

const homeTitle = "Kairos · design system parts for React, Next.js and Tailwind";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: homeTitle, template: "%s · Kairos" },
  description: SITE_DESCRIPTION,
  applicationName: "Kairos",
  authors: [{ name: AUTHOR.name, url: AUTHOR.url }],
  creator: AUTHOR.name,
  publisher: AUTHOR.name,
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", siteName: "Kairos", locale: "en_US", title: homeTitle, description: SITE_DESCRIPTION },
  twitter: { card: "summary_large_image", title: homeTitle, description: SITE_DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#051f15" },
    { media: "(prefers-color-scheme: light)", color: "#f3f8f6" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-intensity="subtle"
      className={`${display.variable} ${sans.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: displayBootScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(projectJsonLd)} />
      </head>
      <body className="min-h-dvh antialiased">
        <TooltipProvider>
          {children}
          <SiteFooter />
        </TooltipProvider>
        <Toaster />
        <Analytics />
      </body>
    </html>
  );
}
