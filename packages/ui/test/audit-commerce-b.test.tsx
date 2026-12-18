// Audit 16 · Commerce: catalogue URLs are sanitised (MEDIA 2).
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  Cart,
  CartItem,
  CartItemInfo,
  CartItemTitle,
  CartList,
  ProductCard,
  ProductCardBody,
  ProductCardTitle,
  ProductGallery,
  PromoBanner,
  PromoBannerAction,
  PromoBannerContent,
} from "../src/areas/commerce.ts";

globalThis.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
} as unknown as typeof IntersectionObserver;

const hostile = ["javascript:alert(1)", "data:text/html,<script>alert(1)</script>", "vbscript:x", " \u0001javascript:alert(1)"];

describe("MEDIA 2: hrefs from a catalogue never carry a script scheme", () => {
  it.each(hostile)("CartItemTitle drops %s", (href) => {
    const { container } = render(
      <Cart>
        <CartList>
          <CartItem>
            <CartItemInfo>
              <CartItemTitle href={href}>Field Notebook</CartItemTitle>
            </CartItemInfo>
          </CartItem>
        </CartList>
      </Cart>,
    );
    expect(container.querySelector("a")).toBeNull();
    expect(container).toHaveTextContent("Field Notebook");
  });

  it.each(hostile)("ProductCardTitle drops %s", (href) => {
    const { container } = render(
      <ProductCard>
        <ProductCardBody>
          <ProductCardTitle href={href}>Brass loupe</ProductCardTitle>
        </ProductCardBody>
      </ProductCard>,
    );
    expect(container.querySelector("a")).toBeNull();
    expect(container).toHaveTextContent("Brass loupe");
  });

  it.each(hostile)("PromoBannerAction drops %s", (href) => {
    const { container } = render(
      <PromoBanner>
        <PromoBannerContent>Free shipping.</PromoBannerContent>
        <PromoBannerAction href={href}>See the offer</PromoBannerAction>
      </PromoBanner>,
    );
    expect(container.querySelector("[data-slot=promo-banner-action]")).not.toHaveAttribute("href");
  });

  it("safe hrefs are kept", () => {
    const { container } = render(
      <>
        <ProductCard>
          <ProductCardBody>
            <ProductCardTitle href="/p/loupe">Brass loupe</ProductCardTitle>
          </ProductCardBody>
        </ProductCard>
        <PromoBanner>
          <PromoBannerAction href="https://example.com/offer">See the offer</PromoBannerAction>
        </PromoBanner>
      </>,
    );
    expect(container.querySelector("[data-slot=product-card-title] a")).toHaveAttribute("href", "/p/loupe");
    expect(container.querySelector("[data-slot=promo-banner-action]")).toHaveAttribute("href", "https://example.com/offer");
  });
});

describe("MEDIA 2: ProductGallery never loads a script URL", () => {
  it("drops javascript: and data:text/html from main, zoom and thumbnail images", () => {
    const { container } = render(
      <ProductGallery
        zoom="hover"
        images={[
          { src: "javascript:alert(1)", alt: "First" },
          { src: "/ok.jpg", thumbSrc: "data:text/html,<script>alert(1)</script>", zoomSrc: "vbscript:x", alt: "Second" },
        ]}
      />,
    );
    const srcs = [...container.querySelectorAll("img")].map((img) => img.getAttribute("src"));
    expect(srcs.length).toBeGreaterThan(0);
    for (const src of srcs) expect(src ?? "").not.toMatch(/^(javascript|vbscript|data:text)/i);
    expect(srcs).toContain("/ok.jpg");
  });

  it("keeps SVG and raster image data URLs", () => {
    const svg = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg'/>";
    const { container } = render(<ProductGallery images={[{ src: svg, alt: "Drawing" }]} />);
    expect(container.querySelector("[data-slot=product-gallery-slide] img")).toHaveAttribute("src", svg);
  });
});
