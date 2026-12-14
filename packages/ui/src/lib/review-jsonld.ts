/**
 * schema.org JSON-LD for reviews, so search engines can show stars in
 * results. Pure functions that return plain objects: serialise them into a
 * <script type="application/ld+json"> yourself (JSON.stringify, then escape
 * "<" as "<"), or use `jsonLdScriptProps`.
 *
 * Google only shows review stars for some item types (Product, LocalBusiness,
 * Recipe, Course, Book, Movie, SoftwareApplication, Event, Organization…)
 * and never for reviews a business writes about itself. Mark up only reviews
 * that are visible on the page.
 */

export type JsonLd = Record<string, unknown>;

export interface AggregateRatingInput {
  /** Average, e.g. 4.6. */
  ratingValue: number;
  /** How many ratings. Give this or reviewCount (or both). */
  ratingCount?: number;
  /** How many reviews with text. */
  reviewCount?: number;
  /** Top of the scale. Default 5. */
  bestRating?: number;
  /** Bottom of the scale. Default 1. */
  worstRating?: number;
}

export interface ItemReviewedInput {
  /** schema.org type: "Product", "LocalBusiness", "Hotel", "VacationRental", "SoftwareApplication"… */
  type: string;
  name: string;
  url?: string;
  image?: string | readonly string[];
  /** Any other properties the type needs (address, brand, sku, offers…). */
  extra?: JsonLd;
}

export interface ReviewJsonLdInput {
  author: string;
  /** "Person" (default) or "Organization". */
  authorType?: "Person" | "Organization";
  datePublished: Date | string;
  ratingValue: number;
  bestRating?: number;
  worstRating?: number;
  /** The review text. */
  reviewBody?: string;
  /** The review title. */
  name?: string;
  /** Who published it, e.g. the site or the source platform. */
  publisher?: string;
  /** The thing reviewed. Omit when nesting inside the item's own markup. */
  itemReviewed?: ItemReviewedInput;
  inLanguage?: string;
}

const isoDate = (d: Date | string) => (typeof d === "string" ? d : d.toISOString().slice(0, 10));

function item(input: ItemReviewedInput): JsonLd {
  return {
    "@type": input.type,
    name: input.name,
    ...(input.url ? { url: input.url } : {}),
    ...(input.image ? { image: input.image } : {}),
    ...input.extra,
  };
}

/** An AggregateRating. Nest it in your item's markup, or pass `itemReviewed` to make a standalone object. */
export function aggregateRatingJsonLd(input: AggregateRatingInput & { itemReviewed?: ItemReviewedInput; context?: boolean }): JsonLd {
  if (input.ratingCount === undefined && input.reviewCount === undefined) {
    throw new Error("aggregateRatingJsonLd needs ratingCount or reviewCount.");
  }
  const rating: JsonLd = {
    "@type": "AggregateRating",
    ratingValue: Number(input.ratingValue.toFixed(2)),
    bestRating: input.bestRating ?? 5,
    worstRating: input.worstRating ?? 1,
    ...(input.ratingCount !== undefined ? { ratingCount: input.ratingCount } : {}),
    ...(input.reviewCount !== undefined ? { reviewCount: input.reviewCount } : {}),
  };
  if (input.itemReviewed) {
    return { "@context": "https://schema.org", ...item(input.itemReviewed), aggregateRating: rating };
  }
  return input.context ? { "@context": "https://schema.org", ...rating } : rating;
}

/** One Review. With `itemReviewed` it is a standalone object with @context; without, nest it in the item's `review` array. */
export function reviewJsonLd(input: ReviewJsonLdInput): JsonLd {
  const review: JsonLd = {
    "@type": "Review",
    author: { "@type": input.authorType ?? "Person", name: input.author },
    datePublished: isoDate(input.datePublished),
    reviewRating: {
      "@type": "Rating",
      ratingValue: input.ratingValue,
      bestRating: input.bestRating ?? 5,
      worstRating: input.worstRating ?? 1,
    },
    ...(input.name ? { name: input.name } : {}),
    ...(input.reviewBody ? { reviewBody: input.reviewBody } : {}),
    ...(input.inLanguage ? { inLanguage: input.inLanguage } : {}),
    ...(input.publisher ? { publisher: { "@type": "Organization", name: input.publisher } } : {}),
  };
  return input.itemReviewed ? { "@context": "https://schema.org", ...review, itemReviewed: item(input.itemReviewed) } : review;
}

/** An item with its aggregate rating and reviews, in one object: the usual product or business page. */
export function reviewedItemJsonLd(input: {
  item: ItemReviewedInput;
  aggregate: AggregateRatingInput;
  reviews?: readonly Omit<ReviewJsonLdInput, "itemReviewed">[];
}): JsonLd {
  return {
    "@context": "https://schema.org",
    ...item(input.item),
    aggregateRating: aggregateRatingJsonLd(input.aggregate),
    ...(input.reviews?.length ? { review: input.reviews.map((r) => reviewJsonLd(r)) } : {}),
  };
}

/** Props for <script {...jsonLdScriptProps(data)} />, escaped so a review cannot close the script tag. */
export function jsonLdScriptProps(data: JsonLd | readonly JsonLd[]) {
  return {
    type: "application/ld+json",
    dangerouslySetInnerHTML: { __html: JSON.stringify(data).replace(/</g, "\\u003c") },
  } as const;
}
