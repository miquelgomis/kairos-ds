import { defineConfig } from "vitest/config";

export default defineConfig({
  // The email test renders the docs' email templates, whose tsconfig preserves JSX for Next; compile it here.
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    environment: "jsdom",
    setupFiles: ["./test/setup.ts"],
    include: ["test/**/*.test.{ts,tsx}"],
  },
});
