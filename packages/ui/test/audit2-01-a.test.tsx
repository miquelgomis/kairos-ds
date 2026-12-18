import * as React from "react";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmojiReactions } from "../src/components/emoji-reactions.tsx";

describe("EmojiReactions with impossible counts", () => {
  it("never shows or announces NaN, Infinity or negative counts", () => {
    const { container } = render(
      <EmojiReactions
        addable={false}
        defaultReactions={[
          { emoji: "👍", count: NaN, label: "nan" },
          { emoji: "🎉", count: Infinity, label: "inf" },
          { emoji: "🔥", count: -3, label: "neg", reacted: true },
          { emoji: "✅", count: 2, label: "ok" },
        ]}
      />,
    );
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/NaN|∞|-3/);
    const labels = Array.from(container.querySelectorAll('[data-slot="emoji-reactions-pill"]')).map((el) => el.getAttribute("aria-label"));
    expect(labels.join("|")).not.toMatch(/NaN|∞|-3/);
    // Unusable counts nobody reacted with are left out; yours counts as 1.
    expect(labels).toEqual(["neg: 1 reaction, including you", "ok: 2 reactions"]);
  });
});
