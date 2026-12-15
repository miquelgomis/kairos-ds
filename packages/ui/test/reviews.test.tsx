import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  aggregateRatingJsonLd,
  filterReviews,
  getReplyStats,
  jsonLdScriptProps,
  ProsCons,
  RatingBadge,
  ReportContentDialog,
  reviewedItemJsonLd,
  reviewJsonLd,
  ReviewCard,
  ReviewCarousel,
  ReviewCategoryBreakdown,
  ReviewFilters,
  ReviewHighlights,
  ReviewInbox,
  ReviewMedia,
  ReviewModerationQueue,
  ReviewReply,
  ReviewReplyComposer,
  ReviewRequest,
  ReviewSummary,
  ReviewWall,
  VerdictBox,
  type ReviewData,
} from "../src/areas/reviews.ts";
import {
  ReviewsStats,
} from "../src/charts.ts";
import {
  ReviewComposer,
} from "../src/dnd.ts";
import { Rating } from "../src/components/rating.tsx";
import { Review, ReviewBody, ReviewList, ReviewReport, ReviewTranslated } from "../src/components/review-list.tsx";
import { axeViolations } from "./axe.ts";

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

const reviews: ReviewData[] = [
  {
    id: "r1",
    rating: 5,
    title: "Bright and quiet",
    body: "Quiet street and a tide table on the fridge.\n\nWe would come back.",
    author: { name: "Ines Rocha", subtitle: "Lisbon" },
    date: new Date(2026, 9, 2),
    verified: "Verified stay",
    source: "Google",
    topics: ["Quiet"],
    photos: [{ src: "data:,", alt: "Balcony" }],
    helpful: { yes: 4 },
    reply: { author: "Casa Lumen", role: "Host", date: new Date(2026, 9, 3), body: "Thank you, Ines." },
  },
  {
    id: "r2",
    rating: 2,
    body: "Noisy at night.",
    author: { name: "Tom Berg" },
    date: new Date(2026, 9, 10),
    source: "Trustpilot",
    topics: ["Noise"],
    helpful: { yes: 9 },
  },
  { id: "r3", rating: 4, body: "Good value for the area.", author: { name: "Ana Ruiz" }, date: new Date(2026, 9, 12), verified: true, lang: "es" },
];

describe("Rating (reviews additions)", () => {
  it("reads labels with the value and supports a numeric scale", async () => {
    const onChange = vi.fn();
    const { container } = render(
      <>
        <Rating aria-label="Overall" defaultValue={4} labels={["Terrible", "Poor", "Okay", "Good", "Excellent"]} showLabel />
        <Rating aria-label="Likelihood" variant="numeric" onValueChange={onChange} />
        <Rating variant="numeric" readOnly value={8.7} />
      </>,
    );
    expect(screen.getByRole("slider", { name: "Overall" })).toHaveAttribute("aria-valuetext", "4 out of 5 stars, Good");
    const nps = screen.getByRole("slider", { name: "Likelihood" });
    expect(nps).toHaveAttribute("aria-valuetext", "No score");
    nps.focus();
    await userEvent.keyboard("{End}");
    expect(onChange).toHaveBeenLastCalledWith(10);
    await userEvent.keyboard("{ArrowLeft}");
    expect(onChange).toHaveBeenLastCalledWith(9);
    expect(screen.getByRole("img", { name: "8.7 out of 10" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("ReviewSummary and ReviewCategoryBreakdown", () => {
  it("shows a 10-point tile with buckets and category bars", async () => {
    const onSelect = vi.fn();
    const { container } = render(
      <>
        <ReviewSummary
          scale={10}
          average={8.7}
          count={412}
          label="Excellent"
          buckets={[
            { value: "9", label: "Superb", count: 240 },
            { value: "7", label: "Good", count: 172 },
          ]}
          onSelect={onSelect}
        />
        <ReviewCategoryBreakdown categories={[{ label: "Cleanliness", value: 4.9 }, { label: "Location", value: 4.7 }]} />
        <ReviewCategoryBreakdown layout="tiles" label="Tiles" categories={[{ label: "Value", value: 4.6 }]} />
      </>,
    );
    expect(screen.getByRole("img", { name: "8.7 out of 10" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /^Superb/ }));
    expect(onSelect).toHaveBeenCalledWith("9");
    expect(screen.getByRole("list", { name: "Ratings by category" })).toHaveTextContent("4.9 out of 5");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("ReviewCard and ReviewList parts", () => {
  it("renders a full review with reply, photos, source and a visually hidden heading", async () => {
    const { container } = render(
      <main>
        <ReviewCard review={reviews[0]!} />
        <ReviewCard review={reviews[1]!} variant="plain" />
      </main>,
    );
    expect(screen.getByRole("heading", { name: "Bright and quiet" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Review by Tom Berg" })).toBeInTheDocument();
    expect(screen.getByText("Response from Casa Lumen")).toBeInTheDocument();
    expect(screen.getByText("1 day later", { exact: false })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open photo 1 of 1: Balcony" })).toBeInTheDocument();
    expect(screen.getByText("Posted on Google")).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("toggles a translation and keeps report as a quiet button", async () => {
    const { container } = render(
      <ReviewList>
        <Review>
          <ReviewTranslated from="Spanish" original={<p lang="es">Muy tranquilo.</p>}>
            <ReviewBody>
              <p>Very quiet.</p>
            </ReviewBody>
          </ReviewTranslated>
          <ReviewReport />
        </Review>
      </ReviewList>,
    );
    expect(screen.getByText("Very quiet.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Show original" }));
    expect(screen.getByText("Muy tranquilo.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show translation" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Report" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("ReviewComposer", () => {
  it("validates, then sends and shows the moderation state", async () => {
    const onSubmit = vi.fn(async () => {});
    const { container } = render(<ReviewComposer minLength={20} maxPhotos={0} categories={[{ id: "clean", label: "Cleanliness" }]} onSubmit={onSubmit} />);
    expect(await axeViolations(container)).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Submit review" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Choose a star rating.")).toBeInTheDocument();
    const overall = screen.getByRole("slider", { name: "Overall rating" });
    expect(overall).toHaveFocus();
    await userEvent.keyboard("5");
    expect(overall).toHaveAttribute("aria-valuetext", "5 out of 5 stars, Excellent");
    await userEvent.click(screen.getByRole("button", { name: "Submit review" }));
    expect(screen.getByRole("textbox", { name: "Your review" })).toHaveFocus();
    expect(screen.getByText(/20 more characters needed/)).toBeInTheDocument();
    await userEvent.keyboard("Bright, quiet and spotless flat.");
    await userEvent.click(screen.getByRole("radio", { name: "Yes" }));
    await userEvent.click(screen.getByRole("switch", { name: "Post without my name" }));
    await userEvent.click(screen.getByRole("button", { name: "Submit review" }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ rating: 5, body: "Bright, quiet and spotless flat.", recommend: true, anonymous: true }));
    expect(await screen.findByText("Waiting for moderation")).toBeInTheDocument();
  });
});

describe("ReviewReply", () => {
  it("counts characters, uses templates and publishes", async () => {
    const onSubmit = vi.fn(async () => {});
    const { container } = render(
      <>
        <ReviewReply author="Casa Lumen" role="Host" date={new Date(2026, 9, 5)} reviewDate={new Date(2026, 9, 2)}>
          <p>Thanks.</p>
        </ReviewReply>
        <ReviewReplyComposer maxLength={20} templates={[{ label: "Thank you", text: "Thank you for staying." }]} onSubmit={onSubmit} />
      </>,
    );
    expect(screen.getByText(/3 days later/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Thank you" }));
    const box = screen.getByRole("textbox", { name: "Your public reply" });
    expect(box).toHaveValue("Thank you for staying.");
    await userEvent.click(screen.getByRole("button", { name: "Publish reply" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Keep it under 20 characters.")).toBeInTheDocument();
    await userEvent.clear(box);
    await userEvent.type(box, "Thanks, Ines.");
    await userEvent.click(screen.getByRole("button", { name: "Publish reply" }));
    expect(onSubmit).toHaveBeenCalledWith("Thanks, Ines.");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("ReviewFilters and filterReviews", () => {
  it("filters by stars, photos and query, and sorts", async () => {
    expect(filterReviews(reviews, { ratings: [5] }).map((r) => r.id)).toEqual(["r1"]);
    expect(filterReviews(reviews, { withPhotos: true }).map((r) => r.id)).toEqual(["r1"]);
    expect(filterReviews(reviews, { query: "noisy" }).map((r) => r.id)).toEqual(["r2"]);
    expect(filterReviews(reviews, { sort: "lowest" }).map((r) => r.id)).toEqual(["r2", "r3", "r1"]);
    expect(filterReviews(reviews, { sort: "helpful" })[0]!.id).toBe("r2");

    const onChange = vi.fn();
    const { container } = render(
      <ReviewFilters ratingCounts={{ 5: 1, 4: 1, 3: 0, 2: 1, 1: 0 }} topics={[{ label: "Noise", count: 1 }]} onValueChange={onChange} resultCount={3} />,
    );
    expect(screen.getByRole("button", { name: /^3 stars/ })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: /^5 stars/ }));
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ ratings: [5] }));
    await userEvent.click(screen.getByRole("button", { name: /With photos/ }));
    expect(screen.getByRole("button", { name: /With photos/ })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ ratings: [], withPhotos: false }));
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("ReviewHighlights", () => {
  it("discloses AI summaries and toggles topics", async () => {
    const onSelected = vi.fn();
    const { container } = render(
      <ReviewHighlights
        summaryBy="ai"
        basedOn={128}
        summary={<p>Guests say it is spotless.</p>}
        topics={[{ label: "Spotless", count: 42, sentiment: "positive" }]}
        selected={[]}
        onSelectedChange={onSelected}
      />,
    );
    expect(screen.getByText(/Summarised by AI from 128 reviews/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Spotless, mentioned in 42 reviews, mostly positive/ }));
    expect(onSelected).toHaveBeenCalledWith(["Spotless"]);
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("RatingBadge", () => {
  it("reads one sentence and links out", async () => {
    const { container } = render(<RatingBadge rating={4.8} count={1284} source="Google" href="https://example.com/reviews" />);
    const link = screen.getByRole("link");
    expect(link).toHaveTextContent("Rated 4.8 out of 5 from 1,284 reviews on Google");
    expect(link).toHaveAttribute("target", "_blank");
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("ReviewRequest and ReviewMedia", () => {
  it("rates with one tap and opens photos", async () => {
    const onRate = vi.fn();
    const { container } = render(
      <main>
        <ReviewRequest item={{ title: "Casa Lumen" }} question="How was your stay?" onRate={onRate} deadline={new Date(2026, 9, 20)} now={new Date(2026, 9, 8)} doubleBlind onRemindLater={() => {}} onDismiss={() => {}} />
        <ReviewMedia photos={[{ src: "data:,", alt: "Balcony" }, { src: "data:,", alt: "Kitchen" }, { src: "data:,", alt: "Beach" }]} max={2} />
      </main>,
    );
    const stars = screen.getByRole("slider", { name: "How was your stay?" });
    stars.focus();
    await userEvent.keyboard("4");
    expect(onRate).toHaveBeenCalledWith(4);
    expect(screen.getByText("12 days left to write a review")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show all 3 photos" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Open photo 1 of 3: Balcony" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });
});

describe("ProsCons and VerdictBox", () => {
  it("are labelled and axe clean", async () => {
    const { container } = render(
      <main>
        <VerdictBox score={8.6} product="Tidewater 40" award="Editor's choice" verdict="Legible and tough." bestFor={["Divers"]} pros={["Legible"]} cons={["Heavy"]} scores={[{ label: "Legibility", value: 9 }]} />
        <ProsCons pros={["Bright dial"]} cons={["Loud clasp"]} headingLevel={2} />
      </main>,
    );
    expect(screen.getByText("Score: 8.6 out of 10.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "What we like" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Cons" })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("ReportContentDialog", () => {
  it("needs a reason, then sends and confirms", async () => {
    const onSubmit = vi.fn(async () => {});
    render(<ReportContentDialog trigger={<ReviewReport />} blockAuthor="Tom Berg" onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole("button", { name: "Report" }));
    const dialog = await screen.findByRole("dialog", { name: "Report this review" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Send report" }));
    expect(within(dialog).getByText("Pick a reason.")).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("radio", { name: /Something else/ }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Send report" }));
    expect(within(dialog).getByText("Tell us what is wrong.")).toBeInTheDocument();
    await userEvent.type(within(dialog).getByRole("textbox", { name: "Details" }), "Copied from another site.");
    await userEvent.click(within(dialog).getByRole("checkbox", { name: "Also block Tom Berg" }));
    expect(await axeViolations(dialog)).toEqual([]);
    await userEvent.click(within(dialog).getByRole("button", { name: "Send report" }));
    expect(onSubmit).toHaveBeenCalledWith({ reason: "other", details: "Copied from another site.", block: true });
    expect(await screen.findByRole("heading", { name: "Thanks, we got your report" })).toBeInTheDocument();
  });
});

describe("ReviewModerationQueue", () => {
  it("decides with the keyboard and in bulk, with undo", async () => {
    const onDecision = vi.fn(async () => {});
    const onUndo = vi.fn();
    const items = [
      { review: { ...reviews[0]!, status: "pending" as const }, target: "Casa Lumen", flags: ["Contains a phone number"] },
      { review: { ...reviews[1]!, status: "pending" as const }, reports: [{ reason: "Fake or paid", count: 2 }] },
      { review: { ...reviews[2]!, status: "pending" as const } },
    ];
    const { container } = render(<ReviewModerationQueue items={items} onDecision={onDecision} onUndo={onUndo} />);
    expect(await axeViolations(container)).toEqual([]);
    const first = screen.getByRole("article", { name: "Review by Ines Rocha" });
    first.focus();
    await userEvent.keyboard("a");
    expect(onDecision).toHaveBeenCalledWith(["r1"], "approve", undefined);
    expect(await screen.findByText("Approved")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(onUndo).toHaveBeenCalledWith("r1");
    await userEvent.click(screen.getByRole("checkbox", { name: "Select all 3" }));
    await userEvent.click(within(screen.getByRole("toolbar", { name: "Bulk actions" })).getByRole("button", { name: "Approve" }));
    expect(onDecision).toHaveBeenLastCalledWith(["r1", "r2", "r3"], "approve", undefined);
  });
});

describe("ReviewInbox", () => {
  it("lists unanswered reviews and publishes a reply in place", async () => {
    const onReply = vi.fn(async () => {});
    const items = reviews.map((review) => ({ review }));
    expect(getReplyStats(reviews)).toMatchObject({ replied: 1, total: 3 });
    const { container } = render(<ReviewInbox items={items} replyAs="Casa Lumen" replyRole="Host" onReply={onReply} now={new Date(2026, 9, 20)} />);
    expect(screen.getByText(/Reply rate 33%/)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Reply" })).toHaveLength(2);
    expect(await axeViolations(container)).toEqual([]);
    await userEvent.click(screen.getAllByRole("button", { name: "Reply" })[0]!);
    const box = screen.getByRole("textbox", { name: "Your public reply" });
    expect(box).toHaveFocus();
    await userEvent.type(box, "Sorry about the noise.");
    await userEvent.click(screen.getByRole("button", { name: "Publish reply" }));
    expect(onReply).toHaveBeenCalledWith("r2", "Sorry about the noise.");
    expect(await screen.findAllByRole("button", { name: "Reply" })).toHaveLength(1);
  });
});

describe("ReviewWall, ReviewCarousel and ReviewsStats", () => {
  it("render, filter by source and show more", async () => {
    const { container } = render(
      <main>
        <ReviewWall title="Wall" reviews={reviews} pageSize={2} />
        <ReviewCarousel reviews={reviews} aggregate={{ rating: 4.6, count: 3, source: "Google" }} seeAll={{ href: "/reviews" }} />
        <ReviewsStats
          average={{ value: 4.7, previous: 4.6, trend: [4.5, 4.6, 4.7] }}
          count={{ value: 86, previous: 71 }}
          replyRate={{ value: 0.92, previous: 0.85 }}
          medianReplyHours={{ value: 6, previous: 9 }}
          history={[
            { period: "Sep", average: 4.6, reviews: 71 },
            { period: "Oct", average: 4.7, reviews: 86 },
          ]}
          chartInitialDimension={{ width: 400, height: 200 }}
        />
      </main>,
    );
    const wall = screen.getByRole("region", { name: "Wall" });
    expect(within(wall).getAllByRole("article")).toHaveLength(2);
    await userEvent.click(within(wall).getByRole("button", { name: "Show more reviews" }));
    expect(within(wall).getAllByRole("article")).toHaveLength(3);
    await userEvent.click(within(wall).getByRole("button", { name: /^Trustpilot/ }));
    expect(within(wall).getAllByRole("article")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "See all reviews" })).toBeInTheDocument();
    expect(screen.getByText("Median reply time")).toBeInTheDocument();
    expect(screen.getByText("6 hours")).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("JSON-LD helpers", () => {
  it("build schema.org objects and escape them", () => {
    expect(aggregateRatingJsonLd({ ratingValue: 4.567, reviewCount: 128 })).toEqual({
      "@type": "AggregateRating",
      ratingValue: 4.57,
      bestRating: 5,
      worstRating: 1,
      reviewCount: 128,
    });
    const review = reviewJsonLd({ author: "Ines", datePublished: new Date(Date.UTC(2026, 9, 2)), ratingValue: 5, reviewBody: "</script>", itemReviewed: { type: "Product", name: "Watch" } });
    expect(review).toMatchObject({ "@context": "https://schema.org", "@type": "Review", datePublished: "2026-10-02", itemReviewed: { "@type": "Product", name: "Watch" } });
    const page = reviewedItemJsonLd({ item: { type: "LocalBusiness", name: "Casa Lumen" }, aggregate: { ratingValue: 4.8, ratingCount: 10 }, reviews: [{ author: "Ines", datePublished: "2026-10-02", ratingValue: 5 }] });
    expect(page).toMatchObject({ "@type": "LocalBusiness", aggregateRating: { ratingCount: 10 }, review: [{ "@type": "Review" }] });
    expect(jsonLdScriptProps(review).dangerouslySetInnerHTML.__html).not.toContain("</script>");
    expect(() => aggregateRatingJsonLd({ ratingValue: 4 })).toThrow();
  });
});

