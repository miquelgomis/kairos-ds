import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kairos design system",
    short_name: "Kairos",
    description: "Design system parts for React, Next.js and Tailwind: components, tokens and docs for people and coding agents.",
    start_url: "/",
    scope: "/",
    display: "minimal-ui",
    lang: "en",
    theme_color: "#051f15",
    background_color: "#051f15",
    icons: [
      { src: "/icon.svg", type: "image/svg+xml", sizes: "any" },
      { src: "/brand/icon-192.png", type: "image/png", sizes: "192x192", purpose: "any" },
      { src: "/brand/icon-512.png", type: "image/png", sizes: "512x512", purpose: "any" },
      { src: "/brand/icon-maskable-512.png", type: "image/png", sizes: "512x512", purpose: "maskable" },
    ],
  };
}
