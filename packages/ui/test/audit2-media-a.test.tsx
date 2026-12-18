import * as React from "react";
import { renderToString } from "react-dom/server";
import { render, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  CarouselThumbnail,
  CarouselThumbnails,
  StoryViewer,
  StoryViewerContent,
  StoryViewerItem,
  StoryViewerProgress,
} from "../src/areas/carousels.ts";
import { Carousel, CarouselContent, CarouselItem } from "../src/components/carousel.tsx";
import { Image } from "../src/components/image.tsx";

// Audit 09 (Media) · 0.4.18: StoryViewer server HTML, nameless thumbnails, Image without a source.
describe("StoryViewer server render (MEDIA 1)", () => {
  it("shows the requested story, the real count and the segments in the first HTML", () => {
    const html = renderToString(
      <StoryViewer label="Stories" defaultIndex={1}>
        <StoryViewerProgress />
        <StoryViewerContent>
          <StoryViewerItem key="a">First</StoryViewerItem>
          <StoryViewerItem key="b">Second</StoryViewerItem>
        </StoryViewerContent>
      </StoryViewer>,
    );
    const doc = new DOMParser().parseFromString(html, "text/html");
    const items = Array.from(doc.querySelectorAll("[data-slot=story-viewer-item]"));
    expect(items.map((el) => el.getAttribute("aria-label"))).toEqual(["1 of 2", "2 of 2"]);
    expect(items.map((el) => el.getAttribute("data-state"))).toEqual(["inactive", "active"]);
    expect(doc.querySelectorAll("[data-slot=story-viewer-segment]")).toHaveLength(2);
  });

  it("still counts when Content sits inside a wrapper element", () => {
    const html = renderToString(
      <StoryViewer label="Stories" defaultIndex={9}>
        <div>
          <StoryViewerContent>
            <StoryViewerItem>A</StoryViewerItem>
            <StoryViewerItem>B</StoryViewerItem>
            <StoryViewerItem>C</StoryViewerItem>
          </StoryViewerContent>
        </div>
      </StoryViewer>,
    );
    const doc = new DOMParser().parseFromString(html, "text/html");
    const active = doc.querySelector("[data-slot=story-viewer-item][data-state=active]");
    expect(active?.getAttribute("aria-label")).toBe("3 of 3");
  });
});

describe("CarouselThumbnail with an empty alt (MEDIA 2)", () => {
  it("is named by position instead of a nameless button", () => {
    const html = renderToString(
      <Carousel label="Product images">
        <CarouselContent>
          <CarouselItem index={0}>A</CarouselItem>
          <CarouselItem index={1}>B</CarouselItem>
        </CarouselContent>
        <CarouselThumbnails>
          <CarouselThumbnail index={0} src="/a.jpg" alt="" />
          <CarouselThumbnail index={1} src="/b.jpg" alt="Back" />
        </CarouselThumbnails>
      </Carousel>,
    );
    const doc = new DOMParser().parseFromString(html, "text/html");
    const names = Array.from(doc.querySelectorAll("[data-slot=carousel-thumbnail]")).map((el) => el.getAttribute("aria-label"));
    expect(names).toEqual(["Image 1 of 2", "Back"]);
  });
});

describe("Image without a source (MEDIA 3)", () => {
  it("goes straight to the error fallback and renders no src=\"\"", async () => {
    const onStatusChange = vi.fn();
    const { container } = render(<Image src="" alt="empty" onStatusChange={onStatusChange} />);
    const img = container.querySelector("img")!;
    expect(img.hasAttribute("src")).toBe(false);
    expect(container.querySelector("[data-slot=image-frame]")).toHaveAttribute("data-state", "error");
    expect(container.querySelector("[data-slot=image-fallback]")).toBeInTheDocument();
    await waitFor(() => expect(onStatusChange).toHaveBeenCalledWith("error"));
  });

  it("does the same with no src at all", () => {
    const { container } = render(<Image alt="none" />);
    expect(container.querySelector("[data-slot=image-frame]")).toHaveAttribute("data-state", "error");
  });

  it("still loads a real source", () => {
    const { container } = render(<Image src="/photo.jpg" alt="photo" />);
    expect(container.querySelector("[data-slot=image-frame]")).toHaveAttribute("data-state", "loading");
    expect(container.querySelector("img")).toHaveAttribute("src", "/photo.jpg");
  });
});
