import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "ListingCard",
  "slug": "listing-card",
  "kind": "core",
  "group": "Booking",
  "summary": "A stay or item card: photos you swipe inside the card, a favourite heart, badges, rating, price per night with total and struck price.",
  "use": [
    "Search results, wishlists, home rows of a marketplace"
  ],
  "avoid": [
    "Products with variants and add to cart: use ProductCard"
  ],
  "parts": [
    {
      "name": "ListingCard",
      "slot": "listing-card",
      "description": "Article."
    },
    {
      "name": "ListingCardMedia",
      "slot": "listing-card-media",
      "description": "Scroll-snap photo strip with arrows and dots."
    },
    {
      "name": "—",
      "slot": "listing-card-track",
      "description": "Scroller."
    },
    {
      "name": "—",
      "slot": "listing-card-dots",
      "description": "Position dots, decorative."
    },
    {
      "name": "ListingCardBadge",
      "slot": "listing-card-badge",
      "description": "\"Guest favourite\" pill, accepts icons."
    },
    {
      "name": "ListingCardFavourite",
      "slot": "listing-card-favourite",
      "description": "WishlistButton on the photo."
    },
    {
      "name": "ListingCardBody",
      "slot": "listing-card-body",
      "description": "Text grid."
    },
    {
      "name": "ListingCardTitle",
      "slot": "listing-card-title",
      "description": "Name; href makes a stretched link."
    },
    {
      "name": "ListingCardRating",
      "slot": "listing-card-rating",
      "description": "★ 4.92 (128) or New."
    },
    {
      "name": "ListingCardMeta",
      "slot": "listing-card-meta",
      "description": "Secondary lines."
    },
    {
      "name": "ListingCardPrice",
      "slot": "listing-card-price",
      "description": "Per night, total, struck price."
    }
  ],
  "variants": [],
  "props": [
    {
      "name": "images",
      "type": "{ src, alt }[]",
      "description": "Photos (media)."
    },
    {
      "name": "ratio",
      "type": "number",
      "default": "20/19",
      "description": "Photo shape."
    },
    {
      "name": "href",
      "type": "string",
      "description": "Title link and photo tap target."
    },
    {
      "name": "amount / compareAt / total / nights / per",
      "type": "—",
      "description": "Price parts."
    },
    {
      "name": "value / count",
      "type": "number",
      "description": "Rating."
    },
    {
      "name": "labels",
      "type": "ListingCardMedia: { previous, next, photo } \u00b7 ListingCardRating: Partial<ListingCardRatingLabels> \u00b7 ListingCardPrice: { total, was }",
      "description": "Every string of each part, for translation. ListingCardRating defaults in defaultListingCardRatingLabels."
    }
  ],
  "states": [
    "data-active (your own)"
  ],
  "tokens": [
    "card",
    "raised",
    "foreground",
    "muted-foreground"
  ],
  "motion": [
    "hover",
    "press"
  ],
  "accessibility": {
    "role": "article",
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Title link, previous/next photo, heart"
      },
      {
        "keys": "Enter",
        "action": "Open the listing"
      }
    ],
    "notes": [
      "Arrow buttons are named with the place; position is announced politely (\"Photo 2 of 6\").",
      "Photos other than the current one are hidden from assistive tech.",
      "Struck prices read as \"Was …\".",
      "href and image src go through sanitizeUrl / sanitizeImgElementSrc (SVG data images kept): javascript:, vbscript: and data:text/html are dropped (unsafe photos are left out)."
    ]
  },
  "registryDependencies": [
    "wishlist-button",
    "icons",
    "locale-provider"
  ],
  "dependencies": [
    "lucide-react"
  ],
  "example": "<ListingCard>\n  <ListingCardMedia images={photos} name=\"Casa Azul\" href=\"/rooms/1\">\n    <ListingCardBadge>Guest favourite</ListingCardBadge>\n    <ListingCardFavourite productName=\"Casa Azul\" />\n  </ListingCardMedia>\n  <ListingCardBody>\n    <ListingCardTitle href=\"/rooms/1\">Sóller, Mallorca</ListingCardTitle>\n    <ListingCardRating value={4.92} count={128} />\n    <ListingCardPrice amount={132} total={720} nights={5} />\n  </ListingCardBody>\n</ListingCard>"
});
