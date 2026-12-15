"use client";

import {
  Button,
  filterReviews,
  getReplyStats,
  ProsCons,
  Rating,
  RatingBadge,
  ReportContentDialog,
  Review,
  ReviewActions,
  ReviewBody,
  ReviewCard,
  ReviewCarousel,
  ReviewCategoryBreakdown,
  ReviewCategoryScores,
  ReviewContext,
  ReviewDate,
  ReviewFilters,
  ReviewHelpful,
  ReviewHighlights,
  ReviewInbox,
  ReviewList,
  ReviewMedia,
  ReviewMeta,
  ReviewModerationQueue,
  ReviewPhotos,
  ReviewProfile,
  ReviewRating,
  ReviewReply,
  ReviewReplyComposer,
  ReviewReport,
  ReviewRequest,
  ReviewStatus,
  ReviewSummary,
  ReviewTitle,
  ReviewTranslated,
  ReviewVerified,
  ReviewWall,
  VerdictBox,
  type ModerationItem,
  type ReviewData,
  type ReviewFilterValue,
} from "@kairos-ds/ui";
import {
  ReviewsStats,
} from "@kairos-ds/ui/charts";
import {
  ReviewComposer,
} from "@kairos-ds/ui/dnd";
import { BadgeCheck, CalendarDays, Heart, KeyRound, MapPin, MessageSquareText, SprayCan, Star, Tag, Target } from "lucide-react";
import { useState, type ComponentType } from "react";
import { photo } from "./media";

/* -------------------------------------------------------------------------- */
/* Shared sample data: one stay (Casa Lumen, Lisbon) and one product.           */
/* -------------------------------------------------------------------------- */

const day = (m: number, d: number) => new Date(2026, m, d);

const stayReviews: ReviewData[] = [
  {
    id: "s1",
    rating: 5,
    title: "Bright, quiet and ten minutes from the river",
    body: "The flat gets sun all morning and the street goes silent after ten. Marta left a hand-drawn map of the bakeries and a tide table for the beach at Carcavelos.\n\nCheck-in took two minutes with the key box. We'd book it again for a longer stay.",
    author: { name: "Ines Rocha", subtitle: "Porto, Portugal · 14 reviews", avatar: photo("ines", 80, 80) },
    date: day(9, 14),
    verified: "Verified stay",
    context: "Stayed 4 nights · October 2026 · Family trip",
    topics: ["Spotless", "Quiet", "Location"],
    photos: [
      { src: photo("balcony", 900, 700), alt: "Balcony with two chairs over a tiled street" },
      { src: photo("kitchen", 900, 700), alt: "Kitchen with open shelves" },
      { src: photo("bedroom", 900, 700), alt: "Bedroom with linen curtains" },
    ],
    categories: [
      { label: "Cleanliness", value: 5 },
      { label: "Location", value: 5 },
      { label: "Value", value: 4 },
    ],
    helpful: { yes: 18, no: 1 },
    source: "Kairos Stays",
    reply: { author: "Marta", role: "Host", date: day(9, 16), body: "Thank you, Ines. The tide table stays on the fridge for the next guests. Come back in spring when the jacarandas bloom." },
  },
  {
    id: "s2",
    rating: 4,
    body: "Great base for walking everywhere. The bed is firm and the shower takes a minute to warm up, but the host answered every message within the hour.",
    author: { name: "Jonas Weber", subtitle: "Berlin, Germany" },
    date: day(9, 3),
    verified: "Verified stay",
    context: "Stayed 6 nights · September 2026 · Solo",
    topics: ["Location", "Host"],
    helpful: { yes: 6 },
    source: "Kairos Stays",
    lang: "en",
    translation: {
      from: "German",
      originalLang: "de",
      provider: "Machine translation",
      original: "Tolle Lage, alles zu Fuß erreichbar. Das Bett ist fest und die Dusche braucht eine Minute, bis sie warm ist, aber die Gastgeberin hat jede Nachricht innerhalb einer Stunde beantwortet.",
    },
  },
  {
    id: "s3",
    rating: 3,
    title: "Lovely flat, noisy Friday",
    body: "The bar on the corner was loud until two on Friday. Earplugs were in the drawer, which helped. Otherwise clean and exactly as pictured.",
    author: { name: "Amara Okafor", subtitle: "London, UK" },
    date: day(8, 21),
    verified: "Verified stay",
    context: "Stayed 2 nights · September 2026 · Couple",
    topics: ["Noise", "Spotless"],
    helpful: { yes: 11, no: 2 },
    source: "Kairos Stays",
  },
  {
    id: "s4",
    rating: 5,
    body: "Spotless, well stocked and the coffee was a nice touch. The tram stop is right outside.",
    author: { name: "Lucía Martín", subtitle: "Madrid, Spain" },
    date: day(8, 2),
    verified: "Verified stay",
    context: "Stayed 3 nights · August 2026 · Friends",
    topics: ["Spotless", "Location"],
    helpful: { yes: 3 },
    source: "Kairos Stays",
  },
];

const shopReviews: ReviewData[] = [
  { id: "g1", rating: 5, title: "Fixed my bike the same afternoon", body: "Dropped it at 2, picked it up at 6 with a new chain and a clear bill. They showed me the worn cog before replacing it.", author: { name: "Pau Ferrer" }, date: day(10, 12), source: "Google", verified: false },
  { id: "g2", rating: 5, body: "Honest advice. They told me I didn't need new brakes yet, just pads. Will be back.", author: { name: "Clara Vidal" }, date: day(10, 4), source: "Google" },
  { id: "g3", rating: 4, body: "Good repair and fair price. Busy on Saturdays, so call ahead.", author: { name: "Marc Soler" }, date: day(9, 28), source: "Trustpilot" },
  { id: "g4", rating: 5, title: "Best tune-up in town", body: "Gears shift like new. They also lent me a bike while mine was in the shop, which saved my week.", author: { name: "Nora Puig" }, date: day(9, 19), source: "Google" },
  { id: "g5", rating: 5, body: "Quick puncture fix on the way to work. In and out in fifteen minutes.", author: { name: "Oriol Mas" }, date: day(9, 7), source: "Trustpilot" },
  { id: "g6", rating: 4, body: "Knowledgeable staff, small shop so a bit cramped. Great selection of tubes.", author: { name: "Júlia Roca" }, date: day(8, 30), source: "Google" },
];

const categories = [
  { label: "Cleanliness", value: 4.9, icon: <SprayCan strokeWidth={1.75} /> },
  { label: "Accuracy", value: 4.8, icon: <BadgeCheck strokeWidth={1.75} /> },
  { label: "Check-in", value: 5.0, icon: <KeyRound strokeWidth={1.75} /> },
  { label: "Communication", value: 4.9, icon: <MessageSquareText strokeWidth={1.75} /> },
  { label: "Location", value: 4.7, icon: <MapPin strokeWidth={1.75} /> },
  { label: "Value", value: 4.6, icon: <Tag strokeWidth={1.75} /> },
];

/* -------------------------------------------------------------------------- */

function RatingDemo() {
  const [stay, setStay] = useState(0);
  const [nps, setNps] = useState<number | undefined>(undefined);
  return (
    <div className="grid gap-8">
      <div className="grid gap-2">
        <p id="rate-stay" className="text-label">How was your stay?</p>
        <Rating aria-labelledby="rate-stay" value={stay} onValueChange={setStay} size="lg" labels={["Terrible", "Poor", "Okay", "Good", "Excellent"]} showLabel />
      </div>
      <div className="grid gap-2">
        <p id="rate-nps" className="text-label">How likely are you to recommend us to a friend?</p>
        <Rating aria-labelledby="rate-nps" variant="numeric" min={0} max={10} value={nps} onValueChange={setNps} />
        <div className="flex max-w-md justify-between text-caption text-muted-foreground">
          <span>Not likely</span>
          <span>Very likely</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <Rating value={4.5} step={0.5} readOnly size="sm" showValue count={1284} />
        <Rating variant="numeric" readOnly value={8.7} size="lg" />
        <Rating readOnly value={4} size="md" icon={<Heart fill="currentColor" strokeWidth={1.75} />} getValueText={(v) => `${v} out of 5 hearts`} />
      </div>
    </div>
  );
}

function ReviewListDemo() {
  const [stars, setStars] = useState<number | undefined>();
  const shown = stars ? stayReviews.filter((r) => Math.round(r.rating) === stars) : stayReviews;
  return (
    <div className="grid gap-8">
      <ReviewSummary
        average={4.8}
        count={128}
        label="Guest favourite"
        distribution={{ 5: 104, 4: 17, 3: 5, 2: 1, 1: 1 }}
        onSelect={(s) => setStars(stars === s ? undefined : s)}
        selected={stars}
      />
      <ReviewList columns={2}>
        {shown.map((r) => (
          <Review key={r.id} status={r.status}>
            <ReviewProfile name={r.author.name} src={r.author.avatar} subtitle={r.author.subtitle} />
            <ReviewMeta>
              <ReviewRating value={r.rating} />
              <span aria-hidden="true">·</span>
              <ReviewDate date={r.date} format="month" />
              <span aria-hidden="true">·</span>
              <ReviewVerified icon={<BadgeCheck className="text-success" strokeWidth={1.75} />}>{String(r.verified)}</ReviewVerified>
            </ReviewMeta>
            {r.context ? <ReviewContext icon={<CalendarDays strokeWidth={1.75} />}>{r.context}</ReviewContext> : null}
            {r.title ? <ReviewTitle>{r.title}</ReviewTitle> : null}
            {r.translation ? (
              <ReviewTranslated from={r.translation.from} originalLang={r.translation.originalLang} original={<ReviewBody clamp={4}><p>{r.translation.original}</p></ReviewBody>}>
                <ReviewBody clamp={4}><p>{String(r.body)}</p></ReviewBody>
              </ReviewTranslated>
            ) : (
              <ReviewBody clamp={4}>
                {String(r.body).split("\n\n").map((p) => <p key={p}>{p}</p>)}
              </ReviewBody>
            )}
            {r.categories ? <ReviewCategoryScores scores={r.categories} /> : null}
            {r.photos ? <ReviewPhotos photos={r.photos} /> : null}
            {r.reply ? (
              <ReviewReply author={r.reply.author} role={r.reply.role} date={r.reply.date} reviewDate={r.date}>
                <p>{String(r.reply.body)}</p>
              </ReviewReply>
            ) : null}
            <ReviewActions>
              <ReviewHelpful yes={r.helpful?.yes ?? 0} no={r.helpful?.no ?? 0} />
              <ReportContentDialog trigger={<ReviewReport />} blockAuthor={r.author.name} onSubmit={() => new Promise((res) => setTimeout(res, 700))} />
            </ReviewActions>
          </Review>
        ))}
      </ReviewList>
      {shown.length === 0 ? <p className="text-body-sm text-muted-foreground">No reviews with {stars} stars yet.</p> : null}
    </div>
  );
}

function ReviewSummaryDemo() {
  const [selected, setSelected] = useState<number | undefined>();
  return (
    <div className="grid gap-10">
      <ReviewSummary
        average={4.6}
        count={1284}
        distribution={{ 5: 902, 4: 241, 3: 88, 2: 31, 1: 22 }}
        onSelect={(s) => setSelected(selected === s ? undefined : s)}
        selected={selected}
      />
      <ReviewSummary
        scale={10}
        average={8.7}
        count={412}
        label="Excellent"
        buckets={[
          { value: "superb", label: "Superb 9+", count: 240 },
          { value: "good", label: "Good 7–9", count: 128 },
          { value: "okay", label: "Okay 5–7", count: 32 },
          { value: "poor", label: "Poor 1–5", count: 12 },
        ]}
      />
      <ReviewSummary layout="compact" average={4.9} count={86} noun={{ one: "guest review", other: "guest reviews" }} />
    </div>
  );
}

function ReviewCategoryBreakdownDemo() {
  return (
    <div className="grid gap-10">
      <ReviewCategoryBreakdown categories={categories} />
      <ReviewCategoryBreakdown layout="tiles" categories={categories} label="Ratings by category, tiles" />
    </div>
  );
}

function ReviewCardDemo() {
  const s1 = stayReviews[0]!;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ReviewCard review={s1} footer={<ReviewActions><ReviewHelpful yes={18} no={1} /><ReviewReport /></ReviewActions>} />
      <div className="grid content-start gap-4">
        <ReviewCard review={stayReviews[1]!} />
        <ReviewCard review={{ ...shopReviews[0]!, status: "pending" }} variant="quote" showStatus />
      </div>
    </div>
  );
}

function ReviewComposerDemo() {
  return (
    <div className="max-w-2xl">
      <ReviewComposer
        subject={{ title: "Casa Lumen, Lisbon", subtitle: "12–16 Oct · 4 nights", image: photo("casa-lumen", 200, 200) }}
        defaultValues={{ rating: 0 }}
        categories={[
          { id: "cleanliness", label: "Cleanliness" },
          { id: "accuracy", label: "Accuracy", description: "Did it match the photos?" },
          { id: "location", label: "Location" },
          { id: "value", label: "Value" },
        ]}
        prompts={["What stood out?", "How was the host?", "Who would enjoy it?"]}
        guidelines={{ href: "#guidelines" }}
        onSaveDraft={() => new Promise((res) => setTimeout(res, 500))}
        onSubmit={() => new Promise((res) => setTimeout(res, 900))}
      />
    </div>
  );
}

function ReviewReplyDemo() {
  const [published, setPublished] = useState<string | null>(null);
  return (
    <div className="grid max-w-2xl gap-6">
      <ReviewCard review={stayReviews[2]!} variant="plain" showReply={false} />
      {published ? (
        <ReviewReply author="Marta" role="Host" date={new Date()} reviewDate={stayReviews[2]!.date} actions={<Button variant="ghost" size="sm" onClick={() => setPublished(null)}>Edit</Button>}>
          <p>{published}</p>
        </ReviewReply>
      ) : (
        <ReviewReplyComposer
          replyingAs="Marta, host of Casa Lumen"
          maxLength={500}
          templates={[
            { label: "Thanks", text: "Thank you for staying with us and for the kind words." },
            { label: "Noise", text: "Thanks for telling us about the noise on Friday. We've added a note to the listing and double glazing goes in next month." },
          ]}
          onSubmit={async (text) => {
            await new Promise((res) => setTimeout(res, 700));
            setPublished(text);
          }}
        />
      )}
    </div>
  );
}

function ReviewFiltersDemo() {
  const [value, setValue] = useState<ReviewFilterValue>({});
  const shown = filterReviews(stayReviews, value);
  return (
    <div className="grid gap-6">
      <ReviewFilters
        value={value}
        onValueChange={setValue}
        ratingCounts={{ 5: 2, 4: 1, 3: 1, 2: 0, 1: 0 }}
        topics={[
          { label: "Spotless", count: 3 },
          { label: "Location", count: 3 },
          { label: "Noise", count: 1 },
        ]}
        languages={[
          { value: "en", label: "English" },
          { value: "de", label: "German" },
        ]}
        verifiedLabel="Verified stays"
        resultCount={shown.length}
      />
      <div className="grid gap-4 md:grid-cols-2">
        {shown.map((r) => (
          <ReviewCard key={r.id} review={r} showReply={false} clamp={3} />
        ))}
      </div>
    </div>
  );
}

function ReviewHighlightsDemo() {
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <ReviewHighlights
      title="What guests mention"
      summaryBy="ai"
      basedOn={128}
      noun="guests"
      summary={<p>Guests say the flat is spotless and bright, the host answers fast and the tram stop is right outside. A few mention noise from the corner bar on weekends.</p>}
      topics={[
        { label: "Spotless", count: 42, sentiment: "positive", icon: <SprayCan strokeWidth={1.75} /> },
        { label: "Great location", count: 38, sentiment: "positive", icon: <MapPin strokeWidth={1.75} /> },
        { label: "Responsive host", count: 31, sentiment: "positive" },
        { label: "Natural light", count: 19, sentiment: "positive" },
        { label: "Weekend noise", count: 6, sentiment: "negative" },
        { label: "Firm bed", count: 4, sentiment: "mixed" },
      ]}
      selected={selected}
      onSelectedChange={setSelected}
    />
  );
}

function ReviewMediaDemo() {
  const seeds = ["balcony", "kitchen", "bedroom", "street", "view", "bathroom", "tram", "bakery", "beach"];
  return (
    <ReviewMedia
      title="Photos from guests"
      total={24}
      photos={seeds.map((s, i) => ({ src: photo(s, 1000, 800), alt: `Guest photo: ${s}`, credit: `From ${["Ines R.", "Jonas W.", "Amara O."][i % 3]}` }))}
    />
  );
}

function ReviewRequestDemo() {
  const [rating, setRating] = useState(0);
  return (
    <div className="grid max-w-2xl gap-6">
      <ReviewRequest
        item={{ title: "Casa Lumen, Lisbon", subtitle: "12–16 Oct · hosted by Marta", image: photo("casa-lumen", 200, 200) }}
        question="How was your stay?"
        rating={rating}
        onRate={setRating}
        onWrite={() => {}}
        writeLabel={rating ? `Continue with ${rating} stars` : "Write a review"}
        deadline={new Date(Date.now() + 12 * 86_400_000)}
        doubleBlind
        onRemindLater={() => {}}
        onDismiss={() => {}}
      />
      <ReviewRequest
        variant="inline"
        item={{ title: "Velo Taller", subtitle: "Repair on 12 Nov", image: photo("velo", 120, 120) }}
        question="Happy with the repair?"
        external={{ href: "https://www.google.com/maps", label: "Review us on Google" }}
      />
    </div>
  );
}

function RatingBadgeDemo() {
  return (
    <div className="grid gap-6">
      <p className="text-body-sm">
        Bike repairs in Gràcia since 2009. <RatingBadge size="inline" rating={4.8} count={1284} source="Google" />
      </p>
      <div className="flex flex-wrap gap-3">
        <RatingBadge rating={4.8} count={1284} source="Google" href="https://www.google.com/maps" />
        <RatingBadge rating={4.6} count={312} source="Trustpilot" label="Excellent" sourceIcon={<Star fill="currentColor" strokeWidth={1.75} />} />
      </div>
      <div className="flex flex-wrap gap-3">
        <RatingBadge size="card" rating={4.7} count={86} source="App Store" />
        <RatingBadge size="card" rating={9.1} scale={10} label="Superb" count={412} source="Guest reviews" />
      </div>
    </div>
  );
}

function ReviewCarouselDemo() {
  return (
    <ReviewCarousel
      title="What riders say"
      aggregate={{ rating: 4.8, count: 1284, source: "Google" }}
      seeAll={{ href: "https://www.google.com/maps", label: "All reviews on Google" }}
      reviews={shopReviews}
    />
  );
}

function ReviewWallDemo() {
  return <ReviewWall title="Loved by riders in Gràcia" reviews={[...shopReviews, ...stayReviews.slice(0, 2).map((r) => ({ ...r, reply: undefined, photos: undefined }))]} pageSize={6} />;
}

function ProsConsDemo() {
  return (
    <ProsCons
      prosTitle="What we like"
      consTitle="What we don't"
      pros={["Legible at 30 m, day or night", "Sapphire crystal at this price", "Bezel clicks firmly, no play"]}
      cons={["Bracelet pulls arm hair", "Date window is hard to read"]}
    />
  );
}

function VerdictBoxDemo() {
  return (
    <VerdictBox
      score={8.6}
      scoreLabel="Excellent"
      product="Tidewater 40 dive watch"
      award="Editor's choice"
      verdict="The best dive watch under €400: legible, tough, and honest about its size."
      bestFor={["Divers on a budget", "Small wrists", "A first automatic"]}
      scores={[
        { label: "Legibility", value: 9.2, icon: <Target strokeWidth={1.75} /> },
        { label: "Build", value: 8.8 },
        { label: "Comfort", value: 7.6 },
        { label: "Value", value: 9.0 },
      ]}
      pros={["Legible at 30 m", "Sapphire crystal"]}
      cons={["Bracelet pulls hair"]}
      price={<span>€389</span>}
      actions={
        <>
          <Button>€389 at Paper &amp; Pine</Button>
          <Button variant="outline">€399 at Tidewater</Button>
        </>
      }
      disclosure="We bought this watch and wore it for six weeks. We may earn a commission when you buy through these links."
    />
  );
}

function ReportContentDialogDemo() {
  return (
    <div className="flex flex-wrap gap-3">
      <ReportContentDialog trigger={<Button variant="outline">Report review</Button>} blockAuthor="Tom Berg" onSubmit={() => new Promise((res) => setTimeout(res, 800))} />
      <ReportContentDialog trigger={<ReviewReport>Report comment</ReviewReport>} subject="comment" onSubmit={() => new Promise((res) => setTimeout(res, 800))} />
    </div>
  );
}

function ReviewModerationQueueDemo() {
  const items: ModerationItem[] = [
    {
      review: { ...stayReviews[2]!, status: "flagged", id: "m1" },
      target: "Casa Lumen · Listing #4417",
      reports: [{ reason: "Conflict of interest", count: 2 }],
      authorHistory: "6 reviews · none removed · member since 2021",
    },
    {
      review: { id: "m2", rating: 1, title: "Scam!!!", body: "Call me on 600 123 456 for a better flat at half the price.", author: { name: "best_deals_99" }, date: day(10, 18), status: "pending" },
      target: "Casa Lumen · Listing #4417",
      flags: ["Contains a phone number", "Possible spam"],
      authorHistory: "1 review · account created yesterday",
    },
    {
      review: { ...stayReviews[3]!, status: "pending", id: "m3" },
      target: "Rua das Flores loft · Listing #5120",
      authorHistory: "22 reviews · none removed",
    },
  ];
  return <ReviewModerationQueue items={items} onDecision={() => new Promise((res) => setTimeout(res, 400))} onUndo={() => {}} defaultFilter="all" />;
}

function ReviewInboxDemo() {
  const items = [
    { review: { ...stayReviews[2]!, reply: undefined }, target: "Casa Lumen" },
    { review: { ...stayReviews[3]!, reply: undefined }, target: "Rua das Flores loft" },
    { review: stayReviews[0]!, target: "Casa Lumen" },
  ];
  return (
    <ReviewInbox
      items={items}
      replyAs="Marta"
      replyRole="Host"
      templates={[{ label: "Thanks", text: "Thank you for staying with us." }]}
      onReply={() => new Promise((res) => setTimeout(res, 600))}
    />
  );
}

function ReviewsStatsDemo() {
  const stats = getReplyStats(stayReviews);
  const history = [
    { period: "May", average: 4.5, reviews: 18 },
    { period: "Jun", average: 4.6, reviews: 24 },
    { period: "Jul", average: 4.7, reviews: 31 },
    { period: "Aug", average: 4.6, reviews: 35 },
    { period: "Sep", average: 4.8, reviews: 27 },
    { period: "Oct", average: 4.8, reviews: 22 },
  ];
  return (
    <ReviewsStats
      title="Reviews, last 30 days"
      average={{ value: 4.8, previous: 4.6, trend: history.map((h) => h.average) }}
      count={{ value: 22, previous: 27, trend: history.map((h) => h.reviews) }}
      replyRate={{ value: Math.max(stats.replyRate, 0.92), previous: 0.85 }}
      medianReplyHours={{ value: 6, previous: 9 }}
      periodLabel="vs September"
      history={history}
    />
  );
}

function ReviewStatusRow() {
  return (
    <div className="flex flex-wrap gap-2">
      {(["published", "pending", "flagged", "hidden", "rejected"] as const).map((s) => (
        <ReviewStatus key={s} status={s} />
      ))}
    </div>
  );
}

/** slug → demo for the reviews area. */
export const demos: Record<string, { Demo: ComponentType; timed?: boolean }> = {
  rating: { Demo: RatingDemo },
  "review-list": { Demo: ReviewListDemo },
  "review-summary": { Demo: ReviewSummaryDemo },
  "review-category-breakdown": { Demo: ReviewCategoryBreakdownDemo },
  "review-card": {
    Demo: function ReviewCardWithStatus() {
      return (
        <div className="grid gap-6">
          <ReviewCardDemo />
          <ReviewStatusRow />
        </div>
      );
    },
  },
  "review-composer": { Demo: ReviewComposerDemo },
  "review-reply": { Demo: ReviewReplyDemo },
  "review-filters": { Demo: ReviewFiltersDemo },
  "review-highlights": { Demo: ReviewHighlightsDemo },
  "review-media": { Demo: ReviewMediaDemo },
  "review-request": { Demo: ReviewRequestDemo },
  "rating-badge": { Demo: RatingBadgeDemo },
  "review-carousel": { Demo: ReviewCarouselDemo },
  "review-wall": { Demo: ReviewWallDemo },
  "pros-cons": { Demo: ProsConsDemo },
  "verdict-box": { Demo: VerdictBoxDemo },
  "report-content-dialog": { Demo: ReportContentDialogDemo },
  "review-moderation-queue": { Demo: ReviewModerationQueueDemo },
  "review-inbox": { Demo: ReviewInboxDemo },
  "reviews-stats": { Demo: ReviewsStatsDemo },
};
