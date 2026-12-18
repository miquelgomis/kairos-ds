import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Audit 08 (Feedback) · 0.4.18: NotificationCenter rows aligned physically left.
describe("NotificationCenter rows mirror in RTL (MEDIA 1)", () => {
  it("aligns the row text to the start, not the physical left", () => {
    const source = readFileSync(join(import.meta.dirname, "../src/components/notification-center.tsx"), "utf8");
    expect(source).not.toMatch(/\btext-left\b/);
  });
});
