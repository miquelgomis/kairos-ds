import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Masonry, MasonryImage, MasonryItem, masonrySpans } from "../src/index.ts";
import { axeViolations } from "./axe.ts";

/** jsdom has no layout: fake the grid's resolved columns and gap, and each tile's height. */
function fakeLayout({ columns, gap, heights }: { columns: number; gap: number; heights: Record<string, number> }) {
  const real = window.getComputedStyle.bind(window);
  vi.spyOn(window, "getComputedStyle").mockImplementation((el, pseudo) => {
    const cs = real(el, pseudo);
    if ((el as HTMLElement).dataset?.slot !== "masonry") return cs;
    return new Proxy(cs, {
      get(target, prop) {
        if (prop === "gridTemplateColumns") return Array.from({ length: columns }, () => "200px").join(" ");
        if (prop === "columnGap") return `${gap}px`;
        const v = Reflect.get(target, prop) as unknown;
        return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(target) : v;
      },
    });
  });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const h = heights[this.id] ?? 0;
    return { x: 0, y: 0, top: 0, left: 0, right: 200, bottom: h, width: 200, height: h, toJSON: () => ({}) } as DOMRect;
  });
}

afterEach(() => vi.restoreAllMocks());

describe("Masonry", () => {
  it("renders a list of tiles with auto-fill columns from minColumnWidth", () => {
    render(
      <Masonry aria-label="Photos" minColumnWidth="12rem" gap={3}>
        <MasonryItem>One</MasonryItem>
        <MasonryItem featured>Two</MasonryItem>
      </Masonry>,
    );
    const list = screen.getByRole("list", { name: "Photos" });
    expect(list).toHaveAttribute("data-slot", "masonry");
    expect(list.style.getPropertyValue("--k-cols")).toBe("repeat(auto-fill, minmax(min(12rem, 100%), 1fr))");
    expect(list.style.getPropertyValue("--k-gap")).toBe("calc(var(--spacing) * 3)");
    expect(list.className).toContain("grid-flow-row-dense");
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[1]).toHaveAttribute("data-featured", "");
    expect(items[1]).toHaveAttribute("data-span", "2");
  });

  it("forces columns where set and keeps the minimum width elsewhere", () => {
    render(<Masonry data-testid="m" columns={{ md: 3 }} />);
    const m = screen.getByTestId("m");
    expect(m.style.getPropertyValue("--k-cols")).toContain("auto-fill");
    expect(m.style.getPropertyValue("--k-cols-md")).toBe("repeat(3, minmax(0, 1fr))");
  });

  it("renders plain divs with as=\"div\", and keeps visual order with dense={false}", () => {
    render(
      <Masonry as="div" data-testid="m" dense={false}>
        <MasonryItem data-testid="i">A</MasonryItem>
      </Masonry>,
    );
    expect(screen.getByTestId("m").tagName).toBe("DIV");
    expect(screen.getByTestId("i").tagName).toBe("DIV");
    expect(screen.getByTestId("m").className).not.toContain("dense");
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("merges onto its child with asChild", () => {
    render(
      <Masonry asChild>
        <section aria-label="Board" data-testid="m">
          <MasonryItem asChild>
            <article data-testid="i">Note</article>
          </MasonryItem>
        </section>
      </Masonry>,
    );
    expect(screen.getByTestId("m")).toHaveAttribute("data-slot", "masonry");
    expect(screen.getByTestId("i")).toHaveAttribute("data-slot", "masonry-item");
    expect(screen.getByTestId("i").tagName).toBe("ARTICLE");
  });

  it("spans rows by measured height plus the gap, and clamps column spans to the columns there are", () => {
    fakeLayout({ columns: 2, gap: 16, heights: { a: 300, b: 120, c: 50 } });
    render(
      <Masonry data-testid="m">
        <MasonryItem id="a" colSpan={3}>A</MasonryItem>
        <MasonryItem id="b" featured>B</MasonryItem>
        <MasonryItem id="c">C</MasonryItem>
      </Masonry>,
    );
    const [a, b, c] = ["a", "b", "c"].map((id) => document.getElementById(id)!);
    expect(screen.getByTestId("m")).toHaveAttribute("data-state", "ready");
    expect(a!.style.gridColumnEnd).toBe("span 2");
    expect(a!.style.gridRowEnd).toBe("span 316");
    expect(b!.style.gridColumnEnd).toBe("span 2");
    expect(b!.style.gridRowEnd).toBe("span 136");
    expect(c!.style.gridColumnEnd).toBe("");
    expect(c!.style.gridRowEnd).toBe("span 66");
  });

  it("never spans more than one column on a one-column phone layout", () => {
    fakeLayout({ columns: 1, gap: 8, heights: { a: 400 } });
    render(
      <Masonry>
        <MasonryItem id="a" featured colSpan={3}>A</MasonryItem>
      </Masonry>,
    );
    expect(document.getElementById("a")!.style.gridColumnEnd).toBe("");
  });

  it("survives hostile spans, columns and sizes", () => {
    const bad = [Number.NaN, -4, 0, 1e9, Number.POSITIVE_INFINITY] as unknown as (1 | 2 | 3)[];
    expect(() =>
      render(
        <Masonry columns={Number.NaN} minColumnWidth="" gap={-3 as 4}>
          {bad.map((s, i) => (
            <MasonryItem key={i} colSpan={s}>
              {i}
            </MasonryItem>
          ))}
        </Masonry>,
      ),
    ).not.toThrow();
    for (const li of screen.getAllByRole("listitem")) expect(["1", "3"]).toContain(li.dataset.span);
    expect(() => render(<Masonry columns={{ base: 1e9, md: -1 }} />)).not.toThrow();
  });

  it("computes spans as a pure function, coarsening the row unit for very tall layouts", () => {
    const small = masonrySpans([{ height: 100, span: 2 }, { height: Number.NaN, span: 9 }], 3, 10);
    expect(small.unit).toBe(1);
    expect(small.tiles).toEqual([{ colSpan: 2, rowSpan: 110 }, { colSpan: 3, rowSpan: 10 }]);
    const tall = masonrySpans(Array.from({ length: 200 }, () => ({ height: 1000, span: 1 })), 1, 0);
    expect(tall.unit).toBeGreaterThan(1);
    expect(tall.tiles[0]!.rowSpan * tall.unit).toBeGreaterThanOrEqual(1000);
    expect(masonrySpans([], 0, Number.NaN)).toEqual({ unit: 1, tiles: [] });
  });

  it("renders on the server without throwing, as a plain grid with no spans", () => {
    const html = renderToString(
      <Masonry aria-label="Photos">
        <MasonryItem featured>
          <MasonryImage src="/a.jpg" width={1200} height={800} alt="Harbour at dawn" />
        </MasonryItem>
        <MasonryItem>Note</MasonryItem>
      </Masonry>,
    );
    expect(html).toContain('data-state="pending"');
    expect(html).not.toContain("grid-row-end");
    expect(html).toContain("aspect-ratio:1.5");
  });

  it("renders an empty list without extra markup", () => {
    const { container } = render(<Masonry aria-label="Empty" />);
    const list = screen.getByRole("list", { name: "Empty" });
    expect(list.children).toHaveLength(0);
    expect(container.children).toHaveLength(1);
  });

  it("holds the image's ratio from width and height, and has no axe violations", async () => {
    const { container } = render(
      <Masonry aria-label="Photos">
        <MasonryItem>
          <MasonryImage src="/a.jpg" width={800} height={1000} alt="Overshirt, front" />
        </MasonryItem>
        <MasonryItem>
          <MasonryImage src="/b.jpg" width={0} height={Number.NaN} alt="Broken size" />
        </MasonryItem>
      </Masonry>,
    );
    const frames = container.querySelectorAll<HTMLElement>("[data-slot=image-frame]");
    expect(frames[0]!.style.aspectRatio).toMatch(/^0\.8/);
    expect(frames[1]!.style.aspectRatio).toBe("");
    expect(await axeViolations(container)).toEqual([]);
  });
});
