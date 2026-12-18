import { act, fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ReviewCard, type ReviewData } from "../src/components/review-card.tsx";
import { ReviewComposer } from "../src/components/review-composer.tsx";
import { ReviewFilters } from "../src/components/review-filters.tsx";
import { ReviewHighlights } from "../src/components/review-highlights.tsx";
import { ReviewInbox } from "../src/components/review-inbox.tsx";
import { ReviewHelpful, ReviewPhotos } from "../src/components/review-list.tsx";
import { ReviewMedia } from "../src/components/review-media.tsx";
import { ReviewModerationQueue } from "../src/components/review-moderation-queue.tsx";
import { ReviewReply } from "../src/components/review-reply.tsx";
import { ReviewRequest } from "../src/components/review-request.tsx";
import { ReviewSummary } from "../src/components/review-summary.tsx";
import { ReviewsStats } from "../src/components/reviews-stats.tsx";

// Audit2 19 (Reviews) #1: impossible scores and counts stated as facts;
// #2: unsafe URLs from data in href/src; #3: the A shortcut deciding twice.

const NaN_ = Number.NaN;
const INF = Number.POSITIVE_INFINITY;
const impossible = /NaN|∞|Infinity|-\d/;

const review = (over: Partial<ReviewData> = {}): ReviewData => ({
  id: "r1",
  rating: 4,
  body: "Nice",
  author: { name: "Ana" },
  date: new Date("2026-11-01T10:00:00Z"),
  ...over,
});

describe("#1 impossible figures", () => {
  it("ReviewCard: category scores and the reply's 'days later' with bad data", () => {
    const { container } = render(
      <ReviewCard
        review={review({
          date: new Date("x"),
          categories: [
            { label: "Clean", value: NaN_ },
            { label: "Staff", value: 99 },
          ],
          reply: { author: "Owner", date: new Date("2026-11-02T10:00:00Z"), body: "Thanks" },
        })}
      />,
    );
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/NaN|99/);
    expect(text).toContain("5 out of 5");
    expect(text).not.toMatch(/days later/);
  });

  it("ReviewHelpful, ReviewFilters and ReviewHighlights", () => {
    const { container } = render(
      <>
        <ReviewHelpful yes={NaN_} no={-1} />
        <ReviewFilters ratingCounts={{ 5: NaN_, 4: -3, 3: INF }} topics={[{ label: "Wifi", count: NaN_ }]} resultCount={NaN_} />
        <ReviewHighlights summary="Good" basedOn={NaN_} topics={[{ label: "Bed", count: -5 }, { label: "Bath", count: INF }]} />
      </>,
    );
    expect(container.textContent).not.toMatch(impossible);
  });

  it("ReviewMedia total, ReviewInbox waiting, ReviewRequest deadline, ReviewSummary distribution", () => {
    const { container } = render(
      <>
        <ReviewMedia photos={[{ src: "/a.jpg", alt: "A" }]} total={NaN_} />
        <ReviewInbox replyAs="Owner" items={[{ review: review({ date: new Date("x") }) }]} onReply={() => {}} now={new Date("2026-12-01T00:00:00Z")} />
        <ReviewRequest item={{ title: "Stay" }} deadline={new Date("x")} now={new Date("2026-12-01T00:00:00Z")} />
        <ReviewSummary average={4} count={3} distribution={{ 5: NaN_, 4: -3, 3: INF, 2: 1.5 }} />
      </>,
    );
    const text = container.textContent ?? "";
    expect(text).not.toMatch(impossible);
    expect(text).not.toMatch(/Waiting|days left/);
    for (const el of container.querySelectorAll("[aria-label]")) expect(el.getAttribute("aria-label")).not.toMatch(/NaN/);
  });

  it("ReviewReply with an invalid review date", () => {
    const { container } = render(<ReviewReply author="Owner" date={new Date("2026-11-02")} reviewDate={new Date("x")}>Thanks</ReviewReply>);
    expect(container.textContent).not.toMatch(/NaN|later/);
  });

  it("ReviewsStats caps and omits impossible figures", () => {
    const { container } = render(
      <ReviewsStats
        average={{ value: NaN_, previous: 4 }}
        count={{ value: -5 }}
        replyRate={{ value: 1.5, previous: -0.5 }}
        medianReplyHours={{ value: INF }}
      />,
    );
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/NaN|∞|150|-5/);
    expect(text).toContain("—");
    expect(text).toContain("100%");
  });
});

describe("#2 unsafe URLs from data", () => {
  it("ReviewCard sourceUrl and photos", () => {
    const { container } = render(
      <ReviewCard review={review({ source: "Google", sourceUrl: "data:text/html,<script>alert(1)</script>", photos: [{ src: "javascript:alert(1)", alt: "p" }] })} />,
    );
    expect(container.querySelector("a[href^='data:']")).toBeNull();
    expect(container.textContent).toContain("Posted on Google");
    for (const img of container.querySelectorAll("img")) expect(img.getAttribute("src") ?? "").not.toMatch(/^javascript:/i);
  });

  it("ReviewPhotos, ReviewRequest and ReviewComposer", () => {
    const { container } = render(
      <>
        <ReviewPhotos photos={[{ src: "javascript:alert(1)", alt: "p" }]} />
        <ReviewRequest item={{ title: "Stay", image: "javascript:alert(1)" }} external={{ href: "data:text/html,x", label: "Google" }} />
        <ReviewComposer subject={{ title: "Stay", image: "javascript:alert(1)" }} onSubmit={() => {}} />
      </>,
    );
    for (const img of container.querySelectorAll("img")) expect(img.getAttribute("src") ?? "").not.toMatch(/^javascript:/i);
    expect(container.querySelector("a[href^='data:']")).toBeNull();
  });
});

describe("#3 moderation shortcut", () => {
  it("pressing A twice while the decision is on its way decides once", async () => {
    vi.useFakeTimers();
    try {
      const onDecision = vi.fn(() => new Promise<void>((r) => setTimeout(r, 50)));
      const { container } = render(<ReviewModerationQueue items={[{ review: review({ status: "pending" }) }]} onDecision={onDecision} />);
      const item = container.querySelector<HTMLElement>("[data-slot=moderation-item]")!;
      fireEvent.keyDown(item, { key: "a" });
      fireEvent.keyDown(item, { key: "a" });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(60);
      });
      expect(onDecision).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
