import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Citation } from "../src/components/citation.tsx";
import { CodeBlock, parseLineRanges } from "../src/components/code-block.tsx";
import { MessageAudio } from "../src/components/message-attachments.tsx";

// Audit2 12 (Conversation) #2: impossible numbers printed or announced as facts.

describe("Citation index", () => {
  it.each([Number.NaN, Number.POSITIVE_INFINITY, -1, 1.5, 0])("index %s shows a dash, never the number", (index) => {
    const { container } = render(<Citation index={index} href="https://example.com/a" title="T" />);
    const a = container.querySelector('[data-slot="citation"]')!;
    expect(a.textContent).toBe("—");
    expect(a.getAttribute("aria-label")).not.toMatch(/NaN|Infinity|-1|1\.5|Source 0/);
  });

  it("a valid index is unchanged", () => {
    const { container } = render(<Citation index={3} href="https://example.com/a" title="T" />);
    expect(container.querySelector('[data-slot="citation"]')!.textContent).toBe("3");
  });
});

describe("CodeBlock line numbers", () => {
  it.each([Number.NaN, Number.POSITIVE_INFINITY, -3, 2.5])("startingLineNumber %s never prints an impossible line", (start) => {
    const { container } = render(<CodeBlock code={"a\nb"} showLineNumbers startingLineNumber={start} />);
    const nums = [...container.querySelectorAll('[data-slot="code-block-line-number"]')].map((n) => n.textContent);
    for (const n of nums) expect(n).toMatch(/^[1-9]\d*$/);
  });

  it("a negative or zero highlighted line is not announced", () => {
    const { container } = render(<CodeBlock code={"a\nb"} highlightLines={[-1, 0, 1.5]} />);
    expect(container.textContent).not.toMatch(/highlighted/i);
    expect([...parseLineRanges("0-2")]).toEqual([1, 2]);
  });
});

describe("MessageAudio duration", () => {
  it.each([Number.NaN, Number.POSITIVE_INFINITY, -5])("duration %s is unknown, not a fact", (duration) => {
    const { container } = render(<MessageAudio item={{ name: "voice.m4a", url: "https://example.com/v.m4a", type: "audio/mp4", duration }} />);
    const range = container.querySelector('input[type="range"]')!;
    expect(range.getAttribute("max")).toBe("0");
    expect(range.getAttribute("aria-valuetext") ?? "").not.toMatch(/NaN|Infinity|∞/);
    expect(container.textContent).not.toMatch(/NaN|Infinity|∞/);
  });

  it("a valid duration is unchanged", () => {
    const { container } = render(<MessageAudio item={{ name: "voice.m4a", url: "https://example.com/v.m4a", duration: 65 }} />);
    expect(container.querySelector('input[type="range"]')!.getAttribute("aria-valuetext")).toBe("0 seconds of 1 minute 5 seconds");
  });
});
