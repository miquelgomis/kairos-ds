import type { NextConfig } from "next";

const config: NextConfig = {
  async rewrites() {
    return [
      // Every component page has a Markdown twin for agents: /docs/components/button.md
      { source: "/docs/components/:slug.md", destination: "/md/components/:slug" },
    ];
  },
};

export default config;
