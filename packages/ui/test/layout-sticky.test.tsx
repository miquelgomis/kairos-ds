import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AppShell,
  AppShellHeader,
  AppShellMain,
  Footer,
  Grid,
  GridItem,
  Hero,
  HeroContent,
  HeroTitle,
  PricingComparison,
  PricingTable,
  SiteHeader,
  SiteHeaderBrand,
  Sticky,
  StickySidebarLayout,
  StickySidebarLayoutAside,
  StickySidebarLayoutMain,
  ThemeToggle,
  setTheme,
  stickyTop,
  themeScript,
} from "../src/index.ts";
import { axeViolations } from "./axe.ts";

const css = (el: Element, name: string) => (el as HTMLElement).style.getPropertyValue(name);

/** A controllable IntersectionObserver: tests push entries into the last observer. */
class FakeObserver {
  static last: FakeObserver | null = null;
  callback: IntersectionObserverCallback;
  options?: IntersectionObserverInit;
  targets: Element[] = [];
  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.callback = callback;
    this.options = options;
    FakeObserver.last = this;
  }
  observe(el: Element) {
    this.targets.push(el);
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
  fire(partial: { isIntersecting: boolean; top: number; bottom?: number; rootTop?: number; rootBottom?: number }) {
    const entry = {
      isIntersecting: partial.isIntersecting,
      boundingClientRect: { top: partial.top, bottom: partial.bottom ?? partial.top + 1 } as DOMRectReadOnly,
      rootBounds: { top: partial.rootTop ?? 0, bottom: partial.rootBottom ?? 800 } as DOMRectReadOnly,
      target: this.targets[0]!,
    } as unknown as IntersectionObserverEntry;
    this.callback([entry], this as unknown as IntersectionObserver);
  }
}

describe("Sticky", () => {
  beforeEach(() => {
    vi.stubGlobal("IntersectionObserver", FakeObserver);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    FakeObserver.last = null;
  });

  it("sticks under the header by default and aligns to the start of its row", () => {
    render(<Sticky top={4}>Filters</Sticky>);
    const el = screen.getByText("Filters");
    expect(el).toHaveAttribute("data-slot", "sticky");
    expect(el).toHaveAttribute("data-side", "top");
    expect(el.className).toContain("sticky");
    expect(el.className).toContain("self-start");
    expect(el.style.top).toBe("calc(var(--kairos-header-height, 0px) + calc(var(--spacing) * 4))");
  });

  it("ignores the header with offset none and sticks to the bottom with side=bottom", () => {
    render(
      <>
        <Sticky top="1rem" offset="none">A</Sticky>
        <Sticky side="bottom" bottom={2}>B</Sticky>
      </>,
    );
    expect(screen.getByText("A").style.top).toBe("1rem");
    const b = screen.getByText("B");
    expect(b.style.bottom).toBe("calc(var(--spacing) * 2)");
    expect(b).toHaveAttribute("data-side", "bottom");
  });

  it("sets data-stuck while pinned and reports changes", () => {
    const onStuckChange = vi.fn();
    render(<Sticky onStuckChange={onStuckChange}>Bar</Sticky>);
    const el = screen.getByText("Bar");
    const sentinel = el.querySelector('[data-slot="sticky-sentinel"]')!;
    expect(sentinel).toHaveAttribute("aria-hidden", "true");
    expect(FakeObserver.last?.targets).toContain(sentinel);
    // jsdom lays nothing out: the element's own rect reads 0, so pin it inside the root
    vi.spyOn(el, "getBoundingClientRect").mockReturnValue({ top: 0, bottom: 40 } as DOMRect);
    act(() => FakeObserver.last!.fire({ isIntersecting: false, top: -2, rootTop: 0 }));
    expect(el).toHaveAttribute("data-stuck", "");
    expect(el).toHaveAttribute("data-state", "stuck");
    expect(onStuckChange).toHaveBeenLastCalledWith(true);
    act(() => FakeObserver.last!.fire({ isIntersecting: true, top: 20, rootTop: 0 }));
    expect(el).not.toHaveAttribute("data-stuck");
    expect(onStuckChange).toHaveBeenLastCalledWith(false);
  });

  it("merges onto a child with asChild and stays axe-clean", async () => {
    const { container } = render(
      <Sticky asChild>
        <nav aria-label="Sections">
          <a href="#a">A</a>
        </nav>
      </Sticky>,
    );
    const nav = screen.getByRole("navigation", { name: "Sections" });
    expect(nav).toHaveAttribute("data-slot", "sticky");
    expect(nav.querySelector('[data-slot="sticky-sentinel"]')).not.toBeNull();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("computes the shared sticky top", () => {
    expect(stickyTop(0, "none")).toBe("0px");
    expect(stickyTop("2rem")).toBe("calc(var(--kairos-header-height, 0px) + 2rem)");
  });
});

describe("GridItem sticky", () => {
  it("sticks only at the breakpoints asked for", () => {
    render(
      <Grid cols={12}>
        <GridItem span={8}>Main</GridItem>
        <GridItem span={4} sticky={{ base: false, lg: true }} top={6} stickyScroll>
          Aside
        </GridItem>
      </Grid>,
    );
    const aside = screen.getByText("Aside");
    expect(aside).toHaveAttribute("data-sticky", "");
    expect(css(aside, "--k-pos")).toBe("relative");
    expect(css(aside, "--k-pos-lg")).toBe("sticky");
    expect(css(aside, "--k-self-lg")).toBe("start");
    expect(css(aside, "--k-top")).toBe("calc(var(--kairos-header-height, 0px) + calc(var(--spacing) * 6))");
    expect(css(aside, "--k-maxh")).toBe("none");
    expect(css(aside, "--k-maxh-lg")).toBe("calc(100dvh - var(--k-top))");
    expect(aside.className).toContain("lg:[position:var(--k-pos-lg)]");
    expect(screen.getByText("Main")).not.toHaveAttribute("data-sticky");
  });
});

describe("StickySidebarLayout", () => {
  it("places main and a named aside on a twelfths grid", async () => {
    const { container } = render(
      <StickySidebarLayout side="left" asideSpan={3} label="On this page">
        <StickySidebarLayoutAside>
          <a href="#intro">Intro</a>
        </StickySidebarLayoutAside>
        <StickySidebarLayoutMain as="article">
          <h2 id="intro">Intro</h2>
        </StickySidebarLayoutMain>
      </StickySidebarLayout>,
    );
    const root = container.querySelector('[data-slot="sticky-sidebar-layout"]')!;
    expect(css(root, "--k-aside-cols")).toBe("minmax(0, 3fr) minmax(0, 9fr)");
    expect(css(root, "--k-aside-top")).toBe("calc(var(--kairos-header-height, 0px) + calc(var(--spacing) * 6))");
    const aside = screen.getByRole("complementary", { name: "On this page" });
    expect(aside.className).toContain("@5xl/aside-layout:sticky");
    expect(aside.className).toContain("order-last");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("puts a fixed-width aside on the right and moves it above on phones", () => {
    const { container } = render(
      <StickySidebarLayout asideWidth="20rem" collapse="above" breakpoint="md">
        <StickySidebarLayoutMain>Form</StickySidebarLayoutMain>
        <StickySidebarLayoutAside>Summary</StickySidebarLayoutAside>
      </StickySidebarLayout>,
    );
    const root = container.querySelector('[data-slot="sticky-sidebar-layout"]')!;
    expect(css(root, "--k-aside-cols")).toBe("minmax(0, 1fr) 20rem");
    const aside = screen.getByRole("complementary", { name: "Details" });
    expect(aside.className).toContain("order-first");
    expect(aside.className).toContain("@3xl/aside-layout:sticky");
  });

  it("collapses into a sheet behind a sticky trigger", async () => {
    render(
      <StickySidebarLayout collapse="sheet" label="Filters">
        <StickySidebarLayoutMain>Results</StickySidebarLayoutMain>
        <StickySidebarLayoutAside>
          <label>
            <input type="checkbox" /> In stock
          </label>
        </StickySidebarLayoutAside>
      </StickySidebarLayout>,
    );
    const trigger = screen.getByRole("button", { name: "Filters" });
    expect(trigger.closest('[data-slot="sticky-sidebar-layout-bar"]')).not.toBeNull();
    await userEvent.click(trigger);
    const dialog = await screen.findByRole("dialog", { name: "Filters" });
    expect(within(dialog).getByRole("checkbox", { name: "In stock" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("Header height", () => {
  afterEach(() => document.documentElement.style.removeProperty("--kairos-header-height"));

  it("a sticky SiteHeader publishes its height on the scroll root", () => {
    const { unmount } = render(
      <SiteHeader>
        <SiteHeaderBrand href="/">Northwind</SiteHeaderBrand>
      </SiteHeader>,
    );
    // jsdom has no layout: offsetHeight is 0, but the variable is written and cleaned up
    expect(document.documentElement.style.getPropertyValue("--kairos-header-height")).toBe("0px");
    unmount();
    expect(document.documentElement.style.getPropertyValue("--kairos-header-height")).toBe("");
  });

  it("a non-sticky SiteHeader leaves it alone", () => {
    render(
      <SiteHeader sticky={false}>
        <SiteHeaderBrand href="/">Northwind</SiteHeaderBrand>
      </SiteHeader>,
    );
    expect(document.documentElement.style.getPropertyValue("--kairos-header-height")).toBe("");
  });

  it("AppShell sets it from headerHeight, and its header is solid", () => {
    const { container } = render(
      <AppShell headerHeight="4rem" height="40rem">
        <AppShellHeader>Bar</AppShellHeader>
        <AppShellMain>Content</AppShellMain>
      </AppShell>,
    );
    const shell = container.querySelector('[data-slot="app-shell"]')!;
    expect(css(shell, "--kairos-header-height")).toBe("4rem");
    const header = screen.getByText("Bar");
    expect(header.className).toContain("bg-background");
    expect(header.className).not.toContain("glass");
  });
});

describe("ThemeToggle storage", () => {
  afterEach(() => localStorage.clear());

  it("can store the theme as one field of a JSON settings object", async () => {
    localStorage.setItem("kairos-display", JSON.stringify({ theme: "dark", motion: "off" }));
    render(<ThemeToggle storageKey="kairos-display" storageField="theme" />);
    expect(await screen.findByRole("radio", { name: "Dark" })).toBeChecked();
    await userEvent.click(screen.getByRole("radio", { name: "Light" }));
    expect(JSON.parse(localStorage.getItem("kairos-display")!)).toEqual({ theme: "light", motion: "off" });
    expect(localStorage.getItem("kairos-theme")).toBeNull();
  });

  it("keeps the bare-string default and accepts icons from any set", async () => {
    render(<ThemeToggle variant="cycle" icons={{ light: <span data-icon>L</span>, dark: <span data-icon>D</span>, system: <span data-icon>S</span> }} />);
    act(() => setTheme("light"));
    expect(localStorage.getItem("kairos-theme")).toBe("light");
    expect(screen.getByRole("button", { name: /Theme: Light/ })).toHaveTextContent("L");
  });

  it("boot script reads a JSON field", () => {
    expect(themeScript("kairos-display", "system", "theme")).toContain('["theme"]');
  });
});

describe("Marketing tones", () => {
  it("Hero ink and Footer ink read as the dark theme inside", () => {
    const { container } = render(
      <>
        <Hero tone="ink">
          <HeroContent>
            <HeroTitle>
              Keep the <mark>decision</mark>
            </HeroTitle>
          </HeroContent>
        </Hero>
        <Footer tone="ink">Links</Footer>
      </>,
    );
    const hero = container.querySelector('[data-slot="hero"]')!;
    expect(hero).toHaveAttribute("data-tone", "ink");
    expect(hero).toHaveAttribute("data-theme", "dark");
    expect(screen.getByRole("heading", { level: 1 }).className).toContain("font-display");
    const footer = container.querySelector('[data-slot="footer"]')!;
    expect(footer).toHaveAttribute("data-tone", "ink");
    expect(footer.querySelector('[data-theme="dark"]')).not.toBeNull();
  });

  it("PricingComparison has a one-plan-at-a-time form for phones", async () => {
    render(
      <PricingTable>
        <PricingComparison
          plans={["Solo", "Team"]}
          highlight={1}
          sections={[{ title: "Agents", rows: [{ label: "Run history", values: ["7 days", "90 days"] }] }]}
        />
      </PricingTable>,
    );
    const picker = screen.getByRole("radiogroup", { name: "Plan to compare" });
    expect(within(picker).getByRole("radio", { name: "Team" })).toBeChecked();
    const stacked = document.querySelector('[data-slot="pricing-comparison-stacked"]')!;
    expect(within(stacked as HTMLElement).getByText("90 days")).toBeInTheDocument();
    await userEvent.click(within(picker).getByRole("radio", { name: "Solo" }));
    expect(within(stacked as HTMLElement).getByText("7 days")).toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
  });
});
