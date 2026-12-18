import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Gallery } from "../src/components/gallery.tsx";
import { LightboxCarousel, LightboxCarouselTrigger } from "../src/components/lightbox-carousel.tsx";

// Audit 09 (Media): Gallery and LightboxCarousel with stale indexes, empty alt, NaN zoom and unbounded pan.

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
const gif = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

describe("Gallery stale index (MEDIA 1)", () => {
  it("an activeIndex past a shrunken list shows the last image, never '6 / 1'", async () => {
    const two = [
      { src: gif, alt: "A" },
      { src: gif + "#b", alt: "B" },
    ];
    const { rerender } = render(<Gallery images={two} activeIndex={1} />);
    await flush();
    rerender(<Gallery images={two.slice(0, 1)} activeIndex={5} />);
    await flush();
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).queryByText("6 / 1")).toBeNull();
    expect(within(dialog).getByText("1 / 1")).toBeInTheDocument();
    expect(within(dialog).getByRole("img", { name: "A" })).toBeInTheDocument();
  });

  it("no images keeps the lightbox closed", async () => {
    render(<Gallery images={[]} activeIndex={0} />);
    await flush();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("Gallery thumbnail with empty alt (MEDIA 10)", () => {
  it("names the button by its position", () => {
    render(<Gallery images={[{ src: gif, alt: "" }, { src: gif + "#2", alt: "Kitchen" }]} />);
    const buttons = screen.getAllByRole("button");
    expect(buttons[0]).toHaveAccessibleName("Image 1 of 2");
    expect(buttons[1]).toHaveAccessibleName("Kitchen");
  });
});

const photos = [
  { src: gif, alt: "Kitchen" },
  { src: gif + "#2", alt: "Balcony" },
];

describe("LightboxCarousel stale index (MEDIA 1)", () => {
  it("no images: the viewer does not open", async () => {
    render(<LightboxCarousel images={[]} activeIndex={0} />);
    await flush();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("an index past the end zooms the image you see", async () => {
    render(<LightboxCarousel images={photos} activeIndex={5} />);
    await flush();
    const dialog = screen.getByRole("dialog");
    fireEvent.keyDown(dialog, { key: "+" });
    await flush();
    const shown = within(dialog).getByRole("img", { name: "Balcony" });
    expect(shown.style.transform).toContain("scale(1.5)");
  });
});

describe("LightboxCarousel maxZoom NaN (MEDIA 2)", () => {
  it("falls back to 4: + zooms and the output never says NaN", async () => {
    render(<LightboxCarousel images={photos} defaultActiveIndex={0} maxZoom={Number.NaN} />);
    await flush();
    const dialog = screen.getByRole("dialog");
    fireEvent.keyDown(dialog, { key: "+" });
    await flush();
    expect(within(dialog).getByText("150%")).toBeInTheDocument();
    expect(dialog.textContent).not.toContain("NaN");
  });
});

describe("LightboxCarousel pan stays on the stage (MEDIA 9)", () => {
  it("thirty arrow presses never push the picture past its enlarged edges", async () => {
    const user = userEvent.setup();
    render(
      <LightboxCarousel images={photos} label="Photos">
        <LightboxCarouselTrigger index={0} aria-label="Open Kitchen">
          <img src={gif} alt="" />
        </LightboxCarouselTrigger>
      </LightboxCarousel>,
    );
    await user.click(screen.getByRole("button", { name: "Open Kitchen" }));
    await flush();
    await user.keyboard("+");
    for (let i = 0; i < 30; i++) await user.keyboard("{ArrowRight}");
    const img = within(screen.getByRole("dialog")).getByRole("img", { name: "Kitchen" });
    // 1.5× of a 300 px picture overflows 75 px on each side: that is as far as it may move.
    expect(img.style.transform).toBe("translate(-75px) scale(1.5)");
  });

  it("the viewer's description mentions the 0 key that resets the zoom", async () => {
    render(<LightboxCarousel images={photos} defaultActiveIndex={0} />);
    await flush();
    expect(screen.getByRole("dialog")).toHaveAccessibleDescription(/0 to reset the zoom/);
  });
});
