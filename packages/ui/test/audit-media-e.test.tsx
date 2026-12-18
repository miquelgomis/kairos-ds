import { act, render, screen } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Carousel, CarouselContent, CarouselItem } from "../src/components/carousel.tsx";
import { CarouselDots } from "../src/components/carousel-dots.tsx";
import { CarouselThumbnail, CarouselThumbnails } from "../src/components/carousel-thumbnails.tsx";
import { Icon } from "../src/components/icon.tsx";

// Audit 09 (Media): dots and thumbnails were tabs with no tab panel; Icon with src named twice.

const SIZE = 300;
const originals = new Map<string, PropertyDescriptor | undefined>();
beforeAll(() => {
  class IntersectionObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  (globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver ??= IntersectionObserverStub;
  const define = (prop: string, get: (el: HTMLElement) => number) => {
    originals.set(prop, Object.getOwnPropertyDescriptor(HTMLElement.prototype, prop));
    Object.defineProperty(HTMLElement.prototype, prop, {
      configurable: true,
      get(this: HTMLElement) {
        return get(this);
      },
    });
  };
  const index = (el: HTMLElement) => (el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0);
  const isSlide = (el: HTMLElement) => el.parentElement?.parentElement?.getAttribute("data-slot") === "carousel-viewport";
  define("offsetWidth", () => SIZE);
  define("offsetHeight", () => SIZE);
  define("offsetLeft", (el) => (isSlide(el) ? index(el) * SIZE : 0));
  define("offsetTop", () => 0);
});
afterAll(() => {
  for (const [prop, descriptor] of originals) {
    if (descriptor) Object.defineProperty(HTMLElement.prototype, prop, descriptor);
    else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[prop];
  }
});

const flush = () => act(async () => {});

describe("CarouselDots and CarouselThumbnails are not tabs without panels (MEDIA 6)", () => {
  it("dots: a toolbar of buttons, the current one aria-current", async () => {
    render(
      <Carousel label="Plans">
        <CarouselContent>
          {["A", "B", "C"].map((p, i) => (
            <CarouselItem key={p} index={i}>
              {p}
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselDots />
      </Carousel>,
    );
    await flush();
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.getByRole("toolbar", { name: "Choose slide" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Slide 1 of 3" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: "Slide 2 of 3" })).not.toHaveAttribute("aria-current");
  });

  it("thumbnails: a toolbar of buttons, the current one aria-current", async () => {
    render(
      <Carousel label="Watch">
        <CarouselContent>
          {["Front", "Back"].map((p, i) => (
            <CarouselItem key={p} index={i}>
              {p}
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselThumbnails>
          <CarouselThumbnail index={0} alt="Front" />
          <CarouselThumbnail index={1} alt="Back" />
        </CarouselThumbnails>
      </Carousel>,
    );
    await flush();
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
    expect(screen.getByRole("toolbar", { name: "Choose image" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Front" })).toHaveAttribute("aria-current", "true");
  });
});

describe("Icon with label (MEDIA 7)", () => {
  it("an image icon is named once, by its alt", () => {
    render(<Icon src="/i.png" label="Home" />);
    const img = screen.getByRole("img", { name: "Home" });
    expect(img).toHaveAttribute("alt", "Home");
    expect(img).not.toHaveAttribute("aria-label");
    expect(img).not.toHaveAttribute("role");
  });

  it("an icon-font glyph is hidden behind the label", () => {
    render(<Icon name="home" font="material-symbols-rounded" label="Home" />);
    const icon = screen.getByRole("img", { name: "Home" });
    expect(icon.querySelector("[aria-hidden=true]")).toHaveTextContent("home");
  });
});
