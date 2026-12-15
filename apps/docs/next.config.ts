import type { NextConfig } from "next";

const config: NextConfig = {
  async headers() {
    return [
      {
        // Every response. No full Content-Security-Policy: the theme boot script and Next's inline
        // RSC payload would need nonces on every page, so a strict one would break the static pages.
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
        ],
      },
      {
        // Pages may be framed only by the docs themselves (block previews embed /embed/*);
        // the registry and the JSON files stay frameable and fetchable from anywhere.
        source: "/((?!r/|kairos\\.).*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      // Every component page has a Markdown twin for agents: /docs/components/button.md
      { source: "/docs/components/:slug.md", destination: "/md/components/:slug" },
    ];
  },
};

export default config;
