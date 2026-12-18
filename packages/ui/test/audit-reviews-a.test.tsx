// Audit 19 · Reviews (0.4.17): scores off the scale or NaN (MEDIA 1), unsafe URLs (MEDIA 2),
// rejected onReply / onDecision (MEDIA 3).
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { RatingBadge } from "../src/components/rating-badge.tsx";
import type { ReviewData } from "../src/components/review-card.tsx";
import { ReviewCarousel } from "../src/components/review-carousel.tsx";
import { ReviewCategoryBreakdown } from "../src/components/review-category-breakdown.tsx";
import { ReviewComposer } from "../src/components/review-composer.tsx";
import { ReviewInbox } from "../src/components/review-inbox.tsx";
import { ReviewMedia } from "../src/components/review-media.tsx";
import { ReviewModerationQueue } from "../src/components/review-moderation-queue.tsx";
import { ReviewSummary } from "../src/components/review-summary.tsx";
import { VerdictBox } from "../src/components/verdict-box.tsx";

const review: ReviewData = {
  id: "r1",
  rating: 2,
  body: "Too noisy at night.",
  author: { name: "Ana" },
  date: new Date(Date.UTC(2026, 0, 1)),
};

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

describe("MEDIA 1: scores are capped to the scale and NaN is never stated", () => {
  it("RatingBadge caps 9 on a 5 scale and never says NaN", () => {
    const { container, unmount } = render(<RatingBadge rating={9} count={12} />);
    expect(container.textContent).toMatch(/Rated 5\.0 out of 5/);
    expect(container.textContent).not.toMatch(/9\.0/);
    unmount();
    const nan = render(<RatingBadge rating={Number.NaN} count={Number.NaN} />);
    expect(nan.container.textContent).not.toMatch(/NaN/);
    expect(nan.container.textContent).toMatch(/No rating yet/);
  });

  it("ReviewSummary with average NaN shows a dash, not NaN out of 5", () => {
    const { container } = render(<ReviewSummary average={Number.NaN} count={3} />);
    expect(container.textContent).not.toMatch(/NaN/);
    expect(container.textContent).toMatch(/No rating yet/);
  });

  it("ReviewSummary caps an average above the scale", () => {
    const { container } = render(<ReviewSummary average={7} count={3} />);
    expect(container.textContent).toMatch(/5\.0 out of 5/);
  });

  it("VerdictBox caps 42 on a 10 scale and handles NaN", () => {
    const { container, unmount } = render(<VerdictBox score={42} verdict="Good." />);
    expect(container.textContent).toMatch(/10\.0 out of 10/);
    expect(container.textContent).not.toMatch(/42/);
    unmount();
    const nan = render(<VerdictBox score={Number.NaN} verdict="Good." />);
    expect(nan.container.textContent).not.toMatch(/NaN/);
    expect(nan.container.textContent).toMatch(/No score yet/);
  });

  it("ReviewCategoryBreakdown caps values and never says NaN out of 5", () => {
    const { container } = render(
      <ReviewCategoryBreakdown
        categories={[
          { label: "Cleanliness", value: Number.NaN },
          { label: "Location", value: 9 },
        ]}
      />,
    );
    expect(container.textContent).not.toMatch(/NaN/);
    expect(container.textContent).toMatch(/Location5\.0 out of 5/);
    const fills = [...container.querySelectorAll<HTMLElement>("[data-slot=review-category-track] > span")].map((s) => s.style.width);
    expect(fills).toEqual(["0%", "100%"]);
  });
});

describe("MEDIA 2: unsafe URLs from platform data are dropped", () => {
  it("RatingBadge with a data: href is not a link", () => {
    const { container } = render(<RatingBadge rating={4.5} href="data:text/html,x" />);
    expect(container.querySelector("a")).toBeNull();
  });

  it("ReviewCarousel drops a vbscript: seeAll link", () => {
    const { container } = render(<ReviewCarousel reviews={[review]} seeAll={{ href: "vbscript:x" }} />);
    expect(container.querySelector('a[href^="vbscript"]')).toBeNull();
    expect(screen.queryByText("See all reviews")).toBeNull();
  });

  it("ReviewComposer drops a javascript: guidelines link", () => {
    const { container } = render(<ReviewComposer onSubmit={() => {}} guidelines={{ href: "javascript:alert(1)" }} />);
    expect(container.querySelector('a[href^="javascript"]')).toBeNull();
  });

  it("ReviewMedia replaces a javascript: photo src with an empty image", () => {
    const { container } = render(
      <ReviewMedia
        photos={[
          { src: "javascript:alert(1)", alt: "bad" },
          { src: "https://example.com/a.jpg", alt: "good" },
        ]}
      />,
    );
    const srcs = [...container.querySelectorAll("img")].map((i) => i.getAttribute("src"));
    expect(srcs).toHaveLength(2);
    expect(srcs[0]).toMatch(/^data:image\/gif;base64,/);
    expect(srcs[1]).toBe("https://example.com/a.jpg");
  });
});

describe("MEDIA 3: rejected onReply and onDecision show an error", () => {
  it("ReviewInbox: a rejected onReply shows an error and keeps the review unanswered", async () => {
    const user = userEvent.setup();
    const onReply = vi.fn(() => Promise.reject(new Error("Network down")));
    render(<ReviewInbox items={[{ review }]} onReply={onReply} replyAs="Casa Lumen" />);
    await user.click(screen.getByRole("button", { name: /Reply/ }));
    await user.type(screen.getByRole("textbox"), "Thank you for the feedback, we fixed the windows.");
    await user.click(screen.getByRole("button", { name: /Publish/ }));
    await waitFor(() => expect(screen.getByText("Network down")).toBeInTheDocument());
    expect(document.querySelector("[data-slot=review-inbox-item]")).toHaveAttribute("data-state", "unanswered");
  });

  it("ReviewModerationQueue: a rejected onDecision shows an alert and leaves the item open", async () => {
    const user = userEvent.setup();
    const onDecision = vi.fn(() => Promise.reject(new Error("nope")));
    render(<ReviewModerationQueue items={[{ review: { ...review, status: "pending" } }]} onDecision={onDecision} />);
    await user.click(screen.getByRole("button", { name: "Approve" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("The decision was not saved. Try again."));
    expect(document.querySelector("[data-slot=moderation-item]")).toHaveAttribute("data-state", "open");
  });
});
