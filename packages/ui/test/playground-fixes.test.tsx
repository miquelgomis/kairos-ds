import * as React from "react";
import { render, screen } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { LineChart } from "../src/charts.ts";
import { AppShellHeader } from "../src/components/app-shell.tsx";
import {
  DirectoryListingAside,
  DirectoryListingBody,
  DirectoryListingCard,
  DirectoryListingPrice,
  DirectoryListingTitle,
} from "../src/components/directory-listing-card.tsx";
import { EditorImageBlock } from "../src/components/editor-image-block.tsx";
import { NewsletterForm } from "../src/components/newsletter-form.tsx";
import { NotificationCenter } from "../src/components/notification-center.tsx";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "../src/components/resizable.tsx";
import { ReviewRequest } from "../src/components/review-request.tsx";
import { Sticky } from "../src/components/sticky.tsx";
import { sanitizeImageSrc } from "../src/lib/url.ts";

describe("ReviewsStats rating chart: values at the top of the domain", () => {
  // Without ResizeObserver, Recharts keeps initialDimension instead of measuring jsdom's zero-size boxes.
  let saved: typeof ResizeObserver;
  beforeAll(() => {
    saved = globalThis.ResizeObserver;
    // @ts-expect-error jsdom stub removal
    delete globalThis.ResizeObserver;
  });
  afterAll(() => {
    globalThis.ResizeObserver = saved;
  });

  it("draws the line through the last points that sit on the axis maximum, unclipped", () => {
    const history = [
      { period: "May", average: 4.5 },
      { period: "Jun", average: 4.6 },
      { period: "Jul", average: 4.7 },
      { period: "Aug", average: 4.6 },
      { period: "Sep", average: 4.8 },
      { period: "Oct", average: 4.8 },
    ];
    const { container } = render(
      <LineChart data={history} index="period" series={{ average: { label: "Average" } }} label="Average" animate={false} initialDimension={{ width: 400, height: 200 }} />,
    );
    const line = container.querySelector(".recharts-line");
    expect(line).not.toBeNull();
    expect(line!.closest("[clip-path]")).toBeNull();
    const d = container.querySelector(".recharts-line-curve")!.getAttribute("d")!;
    // One move plus a segment per later point, and the last two points on the same (top) y.
    const ys = [...d.matchAll(/[ML,C]\s*([\d.]+),([\d.]+)/g)].map((m) => Number(m[2]));
    expect(ys.at(-1)).toBe(ys.at(-4));
    expect(Math.min(...ys)).toBe(ys.at(-1));
  });
});

describe("ReviewRequest inline layout", () => {
  it("wraps instead of squeezing the question into a narrow middle column", () => {
    const { container } = render(
      <ReviewRequest
        variant="inline"
        item={{ title: "Casa Lumen, Lisbon", subtitle: "12–16 Oct" }}
        onRate={() => {}}
        deadline={new Date(Date.now() + 13 * 86_400_000)}
        doubleBlind
        note="Reviews go live once you both write one."
        onWrite={() => {}}
        external={{ href: "https://example.com", label: "Review us on Google" }}
        onRemindLater={() => {}}
        onDismiss={() => {}}
      />,
    );
    const section = container.querySelector("[data-slot=review-request]")!;
    expect(section.className).toMatch(/\bflex-wrap\b/);
    expect(section.className).not.toMatch(/grid-cols-\[auto_1fr_auto\]/);
    expect(container.querySelector("[data-slot=review-request-body]")!.className).toMatch(/flex-\[1_1_16rem\]/);
    expect(container.querySelector("[data-slot=review-request-actions]")!.className).toMatch(/sm:ms-auto/);
  });

  it("keeps the card variant a grid", () => {
    const { container } = render(<ReviewRequest item={{ title: "Casa Lumen" }} onRate={() => {}} />);
    expect(container.querySelector("[data-slot=review-request]")!.className).toMatch(/\bgrid\b/);
  });
});

describe("Sticky stacking", () => {
  it("sits under the site header and every overlay (dialogs and sheets are z-50)", () => {
    render(<Sticky data-testid="bar">Filters</Sticky>);
    const bar = screen.getByTestId("bar");
    expect(bar.className).toMatch(/\bz-30\b/);
    expect(bar.className).not.toMatch(/z-\(--z-sticky\)/);
  });

  it("keeps the AppShell header under overlays too", () => {
    render(<AppShellHeader data-testid="header">Kairos</AppShellHeader>);
    const header = screen.getByTestId("header");
    expect(header.className).toMatch(/\bz-40\b/);
    expect(header.className).not.toMatch(/z-\(--z-header\)/);
  });
});

describe("Resizable vertical group", () => {
  it("keeps a minimum height so its panels do not collapse in a parent without one", () => {
    const { container } = render(
      <ResizablePanelGroup orientation="vertical">
        <ResizablePanel defaultSize="50">Top</ResizablePanel>
        <ResizableHandle aria-label="Resize" />
        <ResizablePanel defaultSize="50">Bottom</ResizablePanel>
      </ResizablePanelGroup>,
    );
    const group = container.querySelector("[data-slot=resizable-panel-group]")!;
    expect(group).toHaveAttribute("data-orientation", "vertical");
    expect(group.className).toMatch(/data-\[orientation=vertical\]:min-h-48/);
  });
});

describe("EditorImageBlock error", () => {
  const attrs = { src: "/a.png", alt: "", caption: "", size: "small" as const, align: "center" as const, decorative: false };

  it("drops the alt-text badge while the error banner holds the bottom edge", () => {
    const { rerender } = render(<EditorImageBlock attrs={attrs} error="The upload failed." onRetry={() => {}} onChange={() => {}} />);
    expect(screen.getByRole("alert")).toHaveTextContent("The upload failed.");
    expect(screen.queryByRole("button", { name: "Add alt text" })).toBeNull();
    rerender(<EditorImageBlock attrs={attrs} onChange={() => {}} />);
    expect(screen.getByRole("button", { name: "Add alt text" })).toBeInTheDocument();
  });

  it("keeps refusing SVG data URLs: only raster data images are allowed", () => {
    expect(sanitizeImageSrc("data:image/svg+xml;utf8,%3Csvg%2F%3E")).toBeNull();
    expect(sanitizeImageSrc("data:image/webp;base64,AAAA")).toBe("data:image/webp;base64,AAAA");
  });
});

describe("DirectoryListingCard mini with a price", () => {
  it("keeps room for the name and lets the price truncate", () => {
    const { container } = render(
      <DirectoryListingCard layout="mini">
        <DirectoryListingBody>
          <DirectoryListingTitle>Northwind</DirectoryListingTitle>
        </DirectoryListingBody>
        <DirectoryListingAside>
          <DirectoryListingPrice>From €8 / user / month</DirectoryListingPrice>
        </DirectoryListingAside>
      </DirectoryListingCard>,
    );
    const card = container.querySelector("[data-slot=directory-listing-card]") ?? container.firstElementChild!;
    expect(card.outerHTML).toMatch(/grid-cols-\[auto_auto_minmax\(min\(10rem,100%\),1fr\)_minmax\(0,auto\)\]/);
    const aside = container.querySelector("[data-slot=directory-listing-aside]")!;
    expect(aside.className).toMatch(/\[&>\[data-slot=directory-listing-price\]\]:truncate/);
  });
});

describe("NotificationCenter unread count", () => {
  it("anchors the badge to the bell's corner, not over the icon", () => {
    const { container } = render(
      <NotificationCenter notifications={[{ id: "1", title: "Agent needs approval", time: Date.now() }]} />,
    );
    const count = container.querySelector("[data-slot=notification-center-count]")!;
    expect(count).toHaveTextContent("1");
    expect(count.className).toMatch(/start-\[calc\(50%\+3px\)\]/);
    expect(count.className).not.toMatch(/\bright-0\.5\b/);
    // The round button must not clip it.
    expect(count.parentElement!.className).toMatch(/\boverflow-visible\b/);
    expect(count.parentElement!.className).not.toMatch(/\boverflow-hidden\b/);
  });
});

describe("NewsletterForm controlled error", () => {
  it("shows a default message when status is error and none is given", () => {
    render(<NewsletterForm onSubscribe={vi.fn()} status="error" />);
    expect(screen.getByRole("alert")).toHaveTextContent("That did not go through. Try again in a moment.");
    // A failed request is not a wrong address.
    expect(screen.getByRole("textbox", { name: "Email" })).not.toHaveAttribute("aria-invalid");
  });

  it("translates the default and keeps a custom message", () => {
    const { rerender } = render(<NewsletterForm onSubscribe={vi.fn()} status="error" labels={{ error: "No se ha podido enviar." }} />);
    expect(screen.getByRole("alert")).toHaveTextContent("No se ha podido enviar.");
    rerender(<NewsletterForm onSubscribe={vi.fn()} status="error" errorMessage="Our mail service did not answer." />);
    expect(screen.getByRole("alert")).toHaveTextContent("Our mail service did not answer.");
    rerender(<NewsletterForm onSubscribe={vi.fn()} status="idle" />);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
