import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  OgPreview,
  checkOgImage,
  ogCrop,
  ogFormats,
} from "../src/index.ts";
import { axeViolations } from "./axe.ts";

const base = {
  title: "How we cut our build time in half",
  description:
    "Three changes to caching and one to our test runner took CI from 14 to 6 minutes. Here is what we changed.",
  url: "https://www.paper.blog/2026/build-time",
  siteName: "Paper",
};
const good = { src: "data:image/png;base64,AAAA", width: 1200, height: 630 };

const checks = (container: HTMLElement) =>
  [...container.querySelectorAll("[data-check]")].map((el) => el.getAttribute("data-check"));

/** Renders on the server and in jsdom; fails on a throw or a React error. */
function renderBoth(ui: React.ReactElement) {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    expect(() => renderToString(ui)).not.toThrow();
    const result = render(ui);
    expect(errors).not.toHaveBeenCalled();
    return result;
  } finally {
    errors.mockRestore();
  }
}

describe("ogCrop / checkOgImage", () => {
  it("computes centred cover crops", () => {
    expect(ogCrop(1.91, 1.91)).toEqual({ width: 1, height: 1 });
    expect(ogCrop(1.91, 1).width).toBeCloseTo(1 / 1.91);
    expect(ogCrop(1, 1.91)).toEqual({ width: 1, height: 1 / 1.91 });
    expect(ogCrop(Number.NaN, 2)).toEqual({ width: 1, height: 1 });
    expect(ogCrop(0, 0)).toEqual({ width: 1, height: 1 });
  });

  it("flags each bad image", () => {
    expect(checkOgImage({ src: "" })).toEqual(["noImage"]);
    expect(checkOgImage({ src: "x.png", failed: true })).toEqual(["imageError"]);
    expect(checkOgImage({ src: "x.png", width: 400, height: 210, alt: "a" })).toEqual(["tooSmall"]);
    expect(checkOgImage({ src: "x.png", width: 800, height: 420, alt: "a" })).toEqual(["belowRecommended"]);
    expect(checkOgImage({ src: "x.png", width: 1200, height: 1200, alt: "a" })).toEqual(["aspect"]);
    expect(checkOgImage({ src: "x.png", width: 1200, height: 630 })).toEqual(["noAlt"]);
    expect(checkOgImage({ src: "x.png", width: 1200, height: 630, alt: "Chart" })).toEqual([]);
    expect(checkOgImage({ src: "x.png", width: Number.NaN, height: 0, alt: "a" })).toEqual([]);
  });
});

describe("OgPreview", () => {
  it("renders every format in the all view, with host, ratios and no problems", async () => {
    const { container } = render(<OgPreview {...base} image={good} imageAlt="Build chart" />);
    const panels = container.querySelectorAll("[data-slot=og-preview-format]");
    expect([...panels].map((p) => p.getAttribute("data-format"))).toEqual([...ogFormats]);
    for (const slot of ["large", "wide", "square", "message", "chat"])
      expect(container.querySelector(`[data-slot=og-preview-${slot}]`)).not.toBeNull();
    expect(container.querySelectorAll("[data-slot=og-preview-image]")).toHaveLength(5);
    expect(screen.getAllByText("paper.blog").length).toBeGreaterThan(0);
    expect(screen.getAllByText("1.91:1").length).toBe(2);
    expect(screen.getByText("Image 1,200 × 630 px · 1.9:1")).toBeInTheDocument();
    expect(checks(container)).toEqual(["ok"]);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("switches to one format with the keyboard", async () => {
    const onViewChange = vi.fn();
    const { container } = render(<OgPreview {...base} image={good} onViewChange={onViewChange} />);
    const all = screen.getByRole("tab", { name: "All formats" });
    all.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Large card" })).toHaveAttribute("aria-selected", "true");
    expect(onViewChange).toHaveBeenLastCalledWith("large");
    expect(container.querySelector("[data-slot=og-preview]")).toHaveAttribute("data-view", "large");
    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getAllByRole("figure")).toHaveLength(1);
  });

  it("marks the X format and the formats subset", () => {
    const { container, rerender } = render(<OgPreview {...base} image={good} />);
    expect(container.querySelector("[data-format=wide]")).toHaveTextContent("X uses this");
    rerender(<OgPreview {...base} image={good} twitterCard="summary" formats={["square", "large", "square"]} />);
    expect([...container.querySelectorAll("[data-slot=og-preview-format]")].map((p) => p.getAttribute("data-format"))).toEqual(["square", "large"]);
    expect(container.querySelector("[data-format=square]")).toHaveTextContent("X uses this");
  });

  it("draws the safe area on the large card", () => {
    const { container } = render(<OgPreview {...base} image={good} safeArea defaultView="large" />);
    const overlay = container.querySelector("[data-slot=og-preview-safe-area]");
    expect(overlay).not.toBeNull();
    expect(overlay).toHaveAttribute("aria-hidden", "true");
  });

  it("warns for each bad case", () => {
    const one = (props: Partial<React.ComponentProps<typeof OgPreview>>) => {
      const { container, unmount } = render(<OgPreview {...base} imageAlt="Alt" {...props} />);
      const out = checks(container);
      unmount();
      return out;
    };
    expect(one({ image: null })).toEqual(["noImage"]);
    expect(one({ image: { src: "x.png", width: 300, height: 157 } })).toEqual(["tooSmall"]);
    expect(one({ image: { src: "x.png", width: 800, height: 420 } })).toEqual(["belowRecommended"]);
    expect(one({ image: { src: "x.png", width: 1080, height: 1080 } })).toEqual(["belowRecommended", "aspect"]);
    expect(one({ image: good, imageAlt: undefined })).toEqual(["noAlt"]);

    const { container } = render(<OgPreview {...base} title={"A".repeat(120)} description={"word ".repeat(80)} image={good} imageAlt="a" />);
    const meters = container.querySelectorAll("[data-slot=seo-length-meter]");
    expect([...meters].map((m) => m.getAttribute("data-status"))).toEqual(["long", "long"]);
    expect(screen.getByRole("meter", { name: "Title length" })).toHaveAttribute("aria-valuetext", "120 characters, will be cut off");
  });

  it("shows text-only cards without an image", () => {
    const { container } = render(<OgPreview {...base} image="" />);
    expect(container.querySelectorAll("[data-slot=og-preview-image]")).toHaveLength(0);
    expect(screen.getAllByText("Text only")).toHaveLength(5);
    expect(screen.getByText(/No og:image/)).toBeInTheDocument();
  });

  it("falls back when the image fails to load", () => {
    const { container } = render(<OgPreview {...base} image="https://cdn.example/broken.png" imageAlt="a" />);
    const imgs = container.querySelectorAll("[data-slot=og-preview-image]");
    expect(imgs.length).toBe(5);
    fireEvent.error(imgs[0]!);
    expect(container.querySelectorAll("[data-slot=og-preview-image]")).toHaveLength(0);
    expect(checks(container)).toEqual(["imageError"]);
    expect(screen.getAllByText("Text only")).toHaveLength(5);
  });

  it("reads the size from the image when not given", () => {
    const { container } = render(<OgPreview {...base} image="https://cdn.example/a.png" imageAlt="a" />);
    expect(screen.getByText("Image size not known yet")).toBeInTheDocument();
    const img = container.querySelector("[data-slot=og-preview-image]") as HTMLImageElement;
    Object.defineProperty(img, "naturalWidth", { value: 400, configurable: true });
    Object.defineProperty(img, "naturalHeight", { value: 400, configurable: true });
    fireEvent.load(img);
    expect(checks(container)).toEqual(["tooSmall", "aspect"]);
    expect(container.querySelector("[data-format=large]")).toHaveTextContent("Cuts 48% of the height");
  });

  it("takes translated labels", () => {
    render(
      <OgPreview
        {...base}
        image={null}
        labels={{ all: "Todos", formats: { large: { name: "Tarjeta grande", usedBy: "Casi todas" } } as never, issues: { noImage: "Sin imagen" } as never }}
      />
    );
    expect(screen.getByRole("tab", { name: "Todos" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Tarjeta grande" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Wide card" })).toBeInTheDocument();
    expect(screen.getByText("Sin imagen")).toBeInTheDocument();
  });

  it("never throws on hostile input", () => {
    const huge = "x".repeat(20000);
    const cases: React.ComponentProps<typeof OgPreview>[] = [
      { title: "", description: "", url: "" },
      { title: huge, description: huge, url: "not a url ::: %%", siteName: huge, image: { src: "x.png", width: 0, height: Number.NaN } },
      { title: "t", description: "d", url: "https://a.b", image: { src: "", width: -5, height: Infinity } },
      { title: "t", description: "d", url: "javascript:alert(1)", image: { src: "x.png", width: 1200 } },
      { ...base, defaultView: "nope" as never, view: "bad" as never, formats: [] },
      { ...base, formats: ["bogus" as never], limits: { title: [0, 0], description: [Number.NaN, Number.NaN] } },
      // values a JS caller might pass despite the types
      { title: undefined as never, description: null as never, url: 42 as never, image: { src: undefined as never } as never, imageAlt: 5 as never },
    ];
    for (const props of cases) {
      const { unmount, container } = renderBoth(<OgPreview {...props} />);
      expect(container.querySelector("[data-slot=og-preview]")).not.toBeNull();
      unmount();
    }
    render(<OgPreview title="t" description="d" url="not a url ::: %%" />);
    expect(screen.getAllByText("not a url ::: %%").length).toBeGreaterThan(0);
  });
});
