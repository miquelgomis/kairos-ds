import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Link } from "../src/components/link.tsx";
import { Prose } from "../src/components/prose.tsx";
import proseMeta from "../src/components/prose.meta.ts";
import { ShowMore } from "../src/components/show-more.tsx";
import { TypographyDescriptionDetails, TypographyList, TypographyListItem } from "../src/components/typography-list.tsx";

// Audit 11 (Typography): Prose example injected unsanitized HTML, Link kept data:/vbscript: hrefs,
// ShowMore lost focus to body and accepted invalid line counts, lists used physical padding.

describe("Prose example", () => {
  it("sanitizes the HTML it passes to dangerouslySetInnerHTML and says Prose does not", () => {
    expect(proseMeta.example).toMatch(/sanitize\(post\.html\)/);
    expect(proseMeta.example).not.toMatch(/__html: post\.html/);
    expect(proseMeta.accessibility.notes.join(" ")).toMatch(/does not sanitize/);
  });
});

describe("Link", () => {
  it("drops data:, vbscript: and javascript: hrefs", () => {
    render(
      <>
        <Link href="data:text/html,<script>alert(1)</script>">a</Link>
        <Link href="vbscript:msgbox(1)">b</Link>
        <Link href={" \u0001javascript:alert(1)"}>c</Link>
        <Link href="/docs">d</Link>
      </>,
    );
    expect(screen.getByText("a").closest("a")!.hasAttribute("href")).toBe(false);
    expect(screen.getByText("b").closest("a")!.hasAttribute("href")).toBe(false);
    expect(screen.getByText("c").closest("a")!.hasAttribute("href")).toBe(false);
    expect(screen.getByText("d").closest("a")!.getAttribute("href")).toBe("/docs");
  });
});

describe("ShowMore", () => {
  const originals = new Map<string, PropertyDescriptor | undefined>();
  beforeAll(() => {
    const define = (prop: string, get: (el: HTMLElement) => number) => {
      originals.set(prop, Object.getOwnPropertyDescriptor(HTMLElement.prototype, prop));
      Object.defineProperty(HTMLElement.prototype, prop, {
        configurable: true,
        get(this: HTMLElement) {
          return get(this);
        },
      });
    };
    // The content "overflows" three lines when its text is long.
    define("scrollHeight", (el) => (el.dataset.slot === "show-more-content" && (el.textContent ?? "").length > 20 ? 100 : 40));
    define("clientHeight", (el) => (el.dataset.slot === "show-more-content" ? 40 : 0));
  });
  afterAll(() => {
    for (const [prop, desc] of originals) {
      if (desc) Object.defineProperty(HTMLElement.prototype, prop, desc);
      else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[prop];
    }
  });

  it("shows no Show less for short text that is expanded by default", () => {
    render(<ShowMore defaultExpanded>short</ShowMore>);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("moves focus to the text, not body, when the focused button goes away", () => {
    const long = "a long description that overflows three lines";
    const { container, rerender } = render(<ShowMore defaultExpanded>{long}</ShowMore>);
    const button = screen.getByRole("button", { name: /show less/i });
    act(() => button.focus());
    expect(document.activeElement).toBe(button);
    rerender(<ShowMore defaultExpanded>short</ShowMore>);
    expect(screen.queryByRole("button")).toBeNull();
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(container.querySelector('[data-slot="show-more-content"]'));
  });

  it("keeps focus on the button while toggling long text", () => {
    render(<ShowMore>{"a long description that overflows three lines"}</ShowMore>);
    const button = screen.getByRole("button", { name: /read more/i });
    act(() => button.focus());
    fireEvent.click(button);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /show less/i }));
  });

  it.each([0, -1, Number.NaN, 2.7])("clamps to a valid line count for lines=%s", (lines) => {
    const { container } = render(<ShowMore lines={lines}>text</ShowMore>);
    const style = container.querySelector<HTMLElement>('[data-slot="show-more-content"]')!.getAttribute("style") ?? "";
    const expected = Number.isFinite(lines) ? Math.max(1, Math.floor(lines)) : 3;
    expect(style).toMatch(new RegExp(`line-clamp: ${expected}[ ;]`));
  });
});

describe("RTL-safe list padding", () => {
  it("TypographyList and its items use logical padding", () => {
    render(
      <>
        <TypographyList variant="disc" data-testid="disc"><TypographyListItem data-testid="li">x</TypographyListItem></TypographyList>
        <TypographyList variant="decimal" data-testid="decimal"><TypographyListItem>y</TypographyListItem></TypographyList>
        <TypographyList variant="dash" data-testid="dash"><TypographyListItem>z</TypographyListItem></TypographyList>
        <TypographyList variant="none" data-testid="none"><TypographyListItem>w</TypographyListItem></TypographyList>
      </>,
    );
    for (const id of ["disc", "decimal", "dash", "none", "li"]) {
      const cls = screen.getByTestId(id).className;
      expect(cls).not.toMatch(/(^|\s)p[lr]-/);
      expect(cls).toMatch(/(^|\s)ps-/);
    }
  });

  it("the leader description details align to the inline end", () => {
    render(<TypographyDescriptionDetails data-testid="dd">1</TypographyDescriptionDetails>);
    const cls = screen.getByTestId("dd").className;
    expect(cls).not.toMatch(/text-right/);
    expect(cls).toMatch(/dl:text-end/);
  });

  it("Prose lists, dd and table cells use logical padding", () => {
    render(<Prose data-testid="prose" />);
    const cls = screen.getByTestId("prose").className;
    expect(cls).not.toMatch(/\]:p[lr]-\[/);
    expect(cls).toMatch(/\]:ps-\[1\.5em\]/);
    expect(cls).toMatch(/\]:pe-\[1em\]/);
  });
});
