import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Heading } from "../src/components/heading.tsx";

// Audit2 11 (Typography) #1: a level outside 1–6 rendered <h0>, <h7>, <hNaN>, <h2.5>.

describe("Heading level from data", () => {
  it.each([
    [0, "H1"],
    [7, "H6"],
    [Number.NaN, "H2"],
    [2.5, "H3"],
    [-4, "H1"],
  ])("level %s renders %s", (level, tag) => {
    const el = render(<Heading level={level as never}>T</Heading>).container.firstElementChild!;
    expect(el.tagName).toBe(tag);
    expect(el.getAttribute("data-size")).toBe(tag.toLowerCase());
  });

  it("valid levels are unchanged", () => {
    expect(render(<Heading level={4}>T</Heading>).container.firstElementChild!.tagName).toBe("H4");
  });
});
