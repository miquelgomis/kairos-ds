import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  StickySidebarLayout,
  StickySidebarLayoutAside,
  StickySidebarLayoutMain,
} from "../src/components/sticky-sidebar-layout.tsx";
import { Card, CardMedia } from "../src/components/card.tsx";
import { ScrollArea } from "../src/components/scroll-area.tsx";
import { AppShell, AppShellAside, AppShellMain, AppShellSidebar, AppShellSkipLink } from "../src/components/app-shell.tsx";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../src/components/accordion.tsx";

// Audit 10 (Layout): sheet duplication, interactive Card, ScrollArea tab stop, RTL.

describe("StickySidebarLayout collapse=sheet", () => {
  it("renders the aside children once when the sheet opens", async () => {
    const user = userEvent.setup();
    render(
      <StickySidebarLayout collapse="sheet" label="Filters">
        <StickySidebarLayoutMain>Results</StickySidebarLayoutMain>
        <StickySidebarLayoutAside>
          <input id="q" aria-label="Query" />
        </StickySidebarLayoutAside>
      </StickySidebarLayout>,
    );
    expect(document.querySelectorAll("#q")).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "Filters" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(document.querySelectorAll("#q")).toHaveLength(1);
    expect(screen.getByRole("dialog").querySelector("#q")).not.toBeNull();
    await user.keyboard("{Escape}");
    expect(document.querySelectorAll("#q")).toHaveLength(1);
  });
});

describe("Card", () => {
  it("interactive with onClick is a keyboard-operable button", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Card interactive onClick={onClick}>
        Plan
      </Card>,
    );
    const card = screen.getByRole("button", { name: "Plan" });
    await user.tab();
    expect(card).toHaveFocus();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("ignores keys from nested controls and keeps a plain div without onClick", () => {
    const onClick = vi.fn();
    const { container, rerender } = render(
      <Card interactive onClick={onClick}>
        <input aria-label="Inner" />
      </Card>,
    );
    fireEvent.keyDown(screen.getByLabelText("Inner"), { key: "Enter" });
    expect(onClick).not.toHaveBeenCalled();
    rerender(<Card interactive>Static</Card>);
    const card = container.querySelector("[data-slot=card]")!;
    expect(card.getAttribute("role")).toBeNull();
    expect(card.getAttribute("tabindex")).toBeNull();
  });

  it("CardMedia falls back to 16/9 for an invalid ratio", () => {
    const { container } = render(<CardMedia ratio={Number.NaN} />);
    const media = container.querySelector("[data-slot=card-media]") as HTMLElement;
    expect(Number.parseFloat(media.style.aspectRatio)).toBeCloseTo(16 / 9);
    const { container: c2 } = render(<CardMedia ratio={1 / 0} />);
    expect(Number.parseFloat((c2.querySelector("[data-slot=card-media]") as HTMLElement).style.aspectRatio)).toBeCloseTo(16 / 9);
  });
});

describe("ScrollArea", () => {
  it("is no tab stop when its content fits", () => {
    const { container } = render(
      <ScrollArea className="h-32">
        <div>Scrollable</div>
      </ScrollArea>,
    );
    const viewport = container.querySelector("[data-slot=scroll-area-viewport]")!;
    expect(viewport.getAttribute("tabindex")).toBeNull();
    expect(viewport.getAttribute("role")).toBeNull();
  });

  it("becomes a named region while it overflows", () => {
    const desc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", { configurable: true, get: () => 500 });
    try {
      const { container } = render(
        <ScrollArea className="h-32" viewportProps={{ "aria-label": "Log" }}>
          <div>Scrollable</div>
        </ScrollArea>,
      );
      const viewport = container.querySelector("[data-slot=scroll-area-viewport]")!;
      expect(viewport.getAttribute("tabindex")).toBe("0");
      expect(viewport.getAttribute("role")).toBe("region");
      expect(viewport.getAttribute("aria-label")).toBe("Log");
    } finally {
      if (desc) Object.defineProperty(HTMLElement.prototype, "scrollHeight", desc);
      else delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
    }
  });
});

describe("RTL-safe layout classes", () => {
  it("AppShell sidebar, aside and skip link use logical properties", () => {
    const { container } = render(
      <AppShell>
        <AppShellSkipLink />
        <AppShellSidebar>Nav</AppShellSidebar>
        <AppShellMain>Main</AppShellMain>
        <AppShellAside>Info</AppShellAside>
      </AppShell>,
    );
    const html = container.innerHTML;
    expect(html).not.toMatch(/\bborder-r\b|\bborder-l\b|focus:left-3/);
    expect(html).toMatch(/border-e/);
    expect(html).toMatch(/border-s/);
  });

  it("Accordion trigger aligns to the reading start", () => {
    render(
      <Accordion type="single" collapsible>
        <AccordionItem value="a">
          <AccordionTrigger>Shipping</AccordionTrigger>
          <AccordionContent>Free</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    const trigger = screen.getByRole("button", { name: "Shipping" });
    expect(trigger.className).toMatch(/text-start/);
    expect(trigger.className).not.toMatch(/text-left/);
  });
});
