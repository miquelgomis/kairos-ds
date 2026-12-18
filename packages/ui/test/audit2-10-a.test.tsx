import { render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Box, spaceValue } from "../src/components/box.tsx";
import { Cluster } from "../src/components/cluster.tsx";
import { FlexItem } from "../src/components/flex.tsx";
import { Grid, GridItem } from "../src/components/grid.tsx";
import { Stack } from "../src/components/stack.tsx";
import { StickySidebarLayout, StickySidebarLayoutAside, StickySidebarLayoutMain } from "../src/components/sticky-sidebar-layout.tsx";

// Audit2 10 (Layout) #1: NaN, Infinity and negatives reached the CSS verbatim
// (calc(var(--spacing) * NaN), repeat(0, …), span NaN, minmax(0, -8fr), flex-grow: NaN).

const html = (ui: React.ReactElement) => render(ui).container.innerHTML;

describe("layout numbers from data never write invalid CSS", () => {
  it("spaceValue drops NaN, Infinity and negatives to 0px; valid steps unchanged", () => {
    expect(spaceValue(Number.NaN as never)).toBe("0px");
    expect(spaceValue(Number.POSITIVE_INFINITY as never)).toBe("0px");
    expect(spaceValue(-1 as never)).toBe("0px");
    expect(spaceValue(4)).toBe("calc(var(--spacing) * 4)");
    expect(spaceValue("2rem")).toBe("2rem");
  });

  it("Stack, Cluster and Box", () => {
    const out = html(
      <>
        <Stack gap={Number.NaN as never} />
        <Cluster gap={Number.POSITIVE_INFINITY as never} />
        <Box p={Number.NaN as never} />
      </>,
    );
    expect(out).not.toMatch(/NaN|Infinity/);
  });

  it("Grid cols, rows and GridItem span/start", () => {
    const out = html(
      <Grid cols={{ base: 0 as never, md: Number.NaN as never }} rows={-2}>
        <GridItem span={Number.NaN as never} start={0 as never} />
        <GridItem span={2.5 as never} />
      </Grid>,
    );
    expect(out).not.toMatch(/NaN|repeat\(0|repeat\(-|span 2\.5/);
    expect(out).toContain("repeat(1, minmax(0, 1fr))");
    expect(out).toContain("span 2 / span 2");
  });

  it("StickySidebarLayout asideSpan is kept within 2–6 twelfths", () => {
    for (const asideSpan of [Number.NaN, 20, -3]) {
      const out = html(
        <StickySidebarLayout asideSpan={asideSpan as never}>
          <StickySidebarLayoutMain>m</StickySidebarLayoutMain>
          <StickySidebarLayoutAside>a</StickySidebarLayoutAside>
        </StickySidebarLayout>,
      );
      expect(out).not.toMatch(/NaNfr|-\d+fr/);
    }
  });

  it("FlexItem grow/shrink that are not finite non-negative numbers are left out", () => {
    // SSR markup: jsdom would silently drop the invalid declarations.
    expect(renderToStaticMarkup(<FlexItem grow={Number.NaN} shrink={-1} />)).not.toMatch(/flex-grow|flex-shrink/);
    const ok = render(<FlexItem grow={2} shrink={false} />).container.firstElementChild as HTMLElement;
    expect(ok.style.flexGrow).toBe("2");
    expect(ok.style.flexShrink).toBe("0");
  });
});
