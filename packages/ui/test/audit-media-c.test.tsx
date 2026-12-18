import { act, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { CardCarousel, CardCarouselContent, CardCarouselItem } from "../src/components/card-carousel.tsx";
import { useAutoplay } from "../src/components/carousel-autoplay.tsx";
import { CompareSlider, CompareSliderLayer } from "../src/components/compare-slider.tsx";
import { QrCode, encodeQr, qrToSvgString } from "../src/components/qr-code.tsx";

// Audit 09 (Media): numbers that are NaN, 0 or out of range; QrCode boostEcc and versions.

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
});

afterEach(() => vi.useRealTimers());

describe("CompareSlider value out of range (MEDIA 2)", () => {
  it.each([
    [Number.NaN, "50"],
    [150, "100"],
    [-20, "0"],
  ])("value %s: picture and screen reader agree on %s percent", (value, shown) => {
    const { container } = render(
      <CompareSlider value={value}>
        <CompareSliderLayer side="after" />
        <CompareSliderLayer side="before" />
      </CompareSlider>,
    );
    const root = container.querySelector<HTMLElement>("[data-slot=compare-slider]")!;
    expect(root.style.getPropertyValue("--compare")).toBe(`${shown}%`);
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", `${shown}% before`);
  });
});

describe("useAutoplay delay that is not a time (MEDIA 2)", () => {
  it("delay 0 does not advance on every frame", async () => {
    vi.useFakeTimers();
    const onAdvance = vi.fn();
    renderHook(() => useAutoplay({ delay: 0, onAdvance }));
    await act(async () => vi.advanceTimersByTime(200));
    expect(onAdvance).not.toHaveBeenCalled();
  });

  it("delay NaN falls back to the default time instead of never advancing", async () => {
    vi.useFakeTimers();
    const onAdvance = vi.fn();
    renderHook(() => useAutoplay({ delay: Number.NaN, onAdvance }));
    await act(async () => vi.advanceTimersByTime(6200));
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });
});

describe("CardCarousel perView 0 or NaN (MEDIA 2)", () => {
  it.each([0, Number.NaN, -2])("perView %s keeps one card per view", (perView) => {
    const { container } = render(
      <CardCarousel label="Cards" perView={perView}>
        <CardCarouselContent>
          <CardCarouselItem index={0}>One</CardCarouselItem>
        </CardCarouselContent>
      </CardCarousel>,
    );
    const root = container.querySelector<HTMLElement>("[style*='--cc-base']")!;
    expect(root.style.getPropertyValue("--cc-base")).toBe("1");
    expect(root.style.getPropertyValue("--cc-xl")).toBe("1");
  });
});

describe("QrCode margin and size (MEDIA 2)", () => {
  it("a negative margin keeps the standard quiet zone, so no module is cropped", () => {
    const { container } = render(<QrCode value="HELLO" margin={-2} />);
    const svg = container.querySelector("svg")!;
    const dim = Number(svg.getAttribute("viewBox")!.split(" ")[2]);
    expect(dim).toBe(Number(container.querySelector("figure")!.getAttribute("data-version")) * 4 + 17 + 8);
    expect(container.querySelector("path")!.getAttribute("d")).not.toMatch(/M-/);
  });

  it("NaN margin and size never reach the viewBox or the width", () => {
    const { container } = render(<QrCode value="HELLO" margin={Number.NaN} size={Number.NaN} />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("viewBox")).not.toContain("NaN");
    expect(svg.getAttribute("width")).toBe("176");
    expect(qrToSvgString("HELLO", { margin: Number.NaN, size: Number.NaN })).not.toContain("NaN");
  });
});

describe("encodeQr boostEcc and versions (MEDIA 8)", () => {
  it("boostEcc is on by default, as documented", () => {
    expect(encodeQr("HELLO", "L").ecc).toBe(encodeQr("HELLO", "L", { boostEcc: true }).ecc);
    expect(encodeQr("HELLO", "L").ecc).not.toBe("L");
    expect(encodeQr("HELLO", "L", { boostEcc: false }).ecc).toBe("L");
  });

  it("versions outside 1–40 are clamped instead of throwing a cryptic RangeError", () => {
    expect(encodeQr("x", "M", { minVersion: 0 }).version).toBe(1);
    expect(encodeQr("x", "M", { minVersion: 50 }).version).toBe(40);
    expect(encodeQr("x", "M", { minVersion: 5, maxVersion: 2 }).version).toBe(5);
    expect(encodeQr("x", "M", { minVersion: Number.NaN }).version).toBe(1);
  });
});
