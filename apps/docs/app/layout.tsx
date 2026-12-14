import type { Metadata, Viewport } from "next";
import { DM_Mono, Funnel_Display, Funnel_Sans } from "next/font/google";
import { Toaster, TooltipProvider } from "@kairos-ds/ui";
import type { ReactNode } from "react";
import { displayBootScript } from "./_components/display-settings";
import "./globals.css";

// The three Kairos faces, loaded into the variables the theme reads (see docs/DESIGN-LANGUAGE.md).
const display = Funnel_Display({ subsets: ["latin"], variable: "--font-kairos-display", weight: "variable", display: "swap" });
const sans = Funnel_Sans({ subsets: ["latin"], variable: "--font-kairos-sans", weight: "variable", style: ["normal", "italic"], display: "swap" });
const mono = DM_Mono({ subsets: ["latin"], variable: "--font-kairos-mono", weight: ["400", "500"], display: "swap" });

const description =
  "Design system parts for React, Next.js and Tailwind: accessible components, design tokens and docs for shops, dashboards, landing pages and AI agents.";

export const metadata: Metadata = {
  metadataBase: new URL("https://kairos.miquelgomis.es"),
  title: { default: "Kairos · design system parts for React, Next.js and Tailwind", template: "%s · Kairos" },
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Kairos",
    title: "Kairos · design system parts for React, Next.js and Tailwind",
    description,
  },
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
      </head>
      <body className="min-h-dvh antialiased">
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster />
      </body>
    </html>
  );
}
