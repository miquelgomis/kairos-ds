import type { Metadata, Viewport } from "next";
import { Martian_Mono, Newsreader, Schibsted_Grotesk } from "next/font/google";
import { Toaster, TooltipProvider } from "@kairos-ds/ui";
import type { ReactNode } from "react";
import { displayBootScript } from "./_components/display-settings";
import "./globals.css";

const sans = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-kairos-sans", display: "swap" });
const mono = Martian_Mono({ subsets: ["latin"], variable: "--font-kairos-mono", display: "swap", axes: ["wdth"] });
const serif = Newsreader({
  subsets: ["latin"],
  variable: "--font-kairos-serif",
  display: "swap",
  style: ["normal", "italic"],
  axes: ["opsz"],
});

const description =
  "A design system for products built with AI. The agent's work stays calm; the human's decision is unmistakable. Readable by people and by agents. Built for Next.js.";

export const metadata: Metadata = {
  metadataBase: new URL("https://kairos.miquelgomis.es"),
  title: { default: "Kairos · interfaces for the moment that matters", template: "%s · Kairos" },
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Kairos",
    title: "Kairos · interfaces for the moment that matters",
    description,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0e0d0b" },
    { media: "(prefers-color-scheme: light)", color: "#f4f1ea" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-intensity="subtle"
      className={`${sans.variable} ${mono.variable} ${serif.variable}`}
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
