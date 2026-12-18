import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Markdown } from "../src/components/markdown.tsx";

// Audit 12 (Conversation) #4 and #7: two Markdown answers with [^1] shared footnote ids, and
// lists and quotes used physical padding and borders.

describe("Markdown footnotes", () => {
  it("gives each instance its own footnote ids", () => {
    const md = "Claim[^1].\n\n[^1]: The note.";
    const { container } = render(
      <>
        <Markdown>{md}</Markdown>
        <Markdown>{md}</Markdown>
      </>,
    );
    const ids = [...container.querySelectorAll("[id]")].map((el) => el.id);
    expect(ids.length).toBeGreaterThanOrEqual(6);
    expect(new Set(ids).size).toBe(ids.length);
    // Each reference points at a note in its own answer.
    for (const root of container.querySelectorAll('[data-slot="markdown"]')) {
      const ref = root.querySelector<HTMLAnchorElement>("a[data-footnote-ref]")!;
      const target = ref.getAttribute("href")!.slice(1);
      expect(root.querySelector(`[id="${target}"]`)).not.toBeNull();
      const label = ref.getAttribute("aria-describedby")!;
      expect(root.querySelector(`[id="${label}"]`)).not.toBeNull();
    }
  });
});

describe("Markdown RTL", () => {
  it("uses logical padding and borders for lists and quotes", () => {
    const { container } = render(<Markdown>{"- a\n\n1. b\n\n> c"}</Markdown>);
    const classes = [...container.querySelectorAll("ul, ol, li, blockquote")].map((el) => el.className).join(" ");
    expect(classes).not.toMatch(/(^|\s)(pl-|border-l-)/);
    expect(container.querySelector("ul")!.className).toMatch(/\bps-5\b/);
    expect(container.querySelector("blockquote")!.className).toMatch(/\bborder-s-4\b/);
  });
});
