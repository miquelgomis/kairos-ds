/**
 * Blocks: full pages and emails composed from Kairos components. Plain data,
 * safe on the server and the client. The live demos live in
 * app/docs/_demos/blocks.tsx (client), keyed by the same slugs.
 */

export const blockCategories = ["Account", "Booking", "Directory", "Search", "Forms", "Back office", "Editor", "Status", "Email"] as const;
export type BlockCategory = (typeof blockCategories)[number];

export interface BlockInfo {
  slug: string;
  title: string;
  /** One line, concrete. */
  summary: string;
  category: BlockCategory;
  /** Component slugs it is built from, most visible first. */
  uses: string[];
  /** Where the code lives: a repo path and the top-level function that renders the block. */
  source: { file: string; fn: string };
  /** Emails render in EmailPreview; pages render in a device frame. */
  kind: "page" | "email";
}

const demo = (area: string) => `apps/docs/app/docs/_demos/${area}.tsx`;
const EMAIL_FILE = demo("email-templates");

const email = (slug: string, title: string, summary: string, fn: string): BlockInfo => ({
  slug: `email-${slug}`,
  title,
  summary,
  category: "Email",
  uses: ["email-kit", "email-preview"],
  source: { file: EMAIL_FILE, fn },
  kind: "email",
});

export const blocks: BlockInfo[] = [
  {
    slug: "sign-in-page",
    title: "Sign-in page",
    summary: "A split auth card with a customer quote: email and password, social buttons, a passkey and a work SSO path.",
    category: "Account",
    uses: ["auth-card", "sign-in-form", "social-login-buttons", "passkey-button", "sso-domain-prompt", "button"],
    source: { file: demo("account"), fn: "SignInBlock" },
    kind: "page",
  },
  {
    slug: "account-settings-page",
    title: "Account settings page",
    summary: "A settings nav beside personal info, identity, two-step verification, passkeys, sessions, members, data export and account deletion.",
    category: "Account",
    uses: [
      "settings-nav",
      "settings-section",
      "editable-field-row",
      "identity-verification-flow",
      "two-factor-setup",
      "passkey-manager",
      "session-list",
      "connected-accounts",
      "notification-preferences",
      "invite-members",
      "members-list",
      "data-export-request",
      "danger-zone",
      "field",
      "input",
    ],
    source: { file: demo("account"), fn: "AccountSettingsBlock" },
    kind: "page",
  },
  {
    slug: "search-with-map",
    title: "Search with map",
    summary: "Stay search: listing cards next to a map of price pins. On phones a toggle swaps the list for the map.",
    category: "Booking",
    uses: ["search-bar-booking", "listing-card", "map-price-pins"],
    source: { file: demo("booking"), fn: "SearchWithMapBlock" },
    kind: "page",
  },
  {
    slug: "listing-detail",
    title: "Listing detail with booking widget",
    summary: "A stay's page: photo grid, amenities, availability calendar, location map, cancellation policy and a booking widget with the price breakdown.",
    category: "Booking",
    uses: ["booking-widget", "availability-calendar", "amenities-list", "location-map", "cancellation-policy"],
    source: { file: demo("booking"), fn: "ListingDetailBlock" },
    kind: "page",
  },
  {
    slug: "trips",
    title: "Trips",
    summary: "A guest's trips in upcoming, past and cancelled tabs, with reservation cards, a hold countdown and delivery tracking.",
    category: "Booking",
    uses: ["reservation-card", "countdown-hold", "order-tracker", "tabs", "button"],
    source: { file: demo("booking"), fn: "TripsBlock" },
    kind: "page",
  },
  {
    slug: "order-tracking",
    title: "Order tracking",
    summary: "An order shipped in two parcels: progress for each, the courier on a map and the delivery history.",
    category: "Booking",
    uses: ["order-tracker", "map-price-pins", "button"],
    source: { file: demo("booking"), fn: "OrderTrackingBlock" },
    kind: "page",
  },
  {
    slug: "directory-results",
    title: "Directory results page",
    summary: "Software directory results: breadcrumb, a filter panel with live facet counts, sort and listing cards with votes.",
    category: "Directory",
    uses: ["filter-panel", "directory-listing-card", "vote-button", "button"],
    source: { file: demo("directory"), fn: "DirectoryResultsBlock" },
    kind: "page",
  },
  {
    slug: "directory-listing-detail",
    title: "Listing detail with alternatives",
    summary: "A tool's page in a directory: brand avatar, badges, votes, save, a facts list and a row of alternatives.",
    category: "Directory",
    uses: ["avatar", "vote-button", "wishlist-button", "badge", "description-list", "directory-listing-card", "button"],
    source: { file: demo("directory"), fn: "DirectoryListingDetailBlock" },
    kind: "page",
  },
  {
    slug: "directory-categories",
    title: "Category index and mega-menu",
    summary: "A category mega-menu in the navigation bar, and an index of every category below it.",
    category: "Directory",
    uses: ["navigation-menu", "heading"],
    source: { file: demo("directory"), fn: "DirectoryCategoriesBlock" },
    kind: "page",
  },
  {
    slug: "alternatives-index",
    title: "Alternatives index",
    summary: "A filterable list of “alternatives to” pages, with an empty state for tools nobody has listed yet.",
    category: "Directory",
    uses: ["button"],
    source: { file: demo("directory"), fn: "AlternativesIndexBlock" },
    kind: "page",
  },
  {
    slug: "brand-logos",
    title: "Brand logo tiles",
    summary: "Brand avatars at every size: logos and monograms share one frame, plus the grey tile for a brand you may name but not show.",
    category: "Directory",
    uses: ["avatar"],
    source: { file: demo("directory"), fn: "BrandLogosBlock" },
    kind: "page",
  },
  {
    slug: "search-results",
    title: "Search results page",
    summary: "Autocomplete, result counts by type, sort, highlighted matches and pagination, with the no-results state one click away.",
    category: "Search",
    uses: ["search-autocomplete", "sort-select", "highlight", "pagination", "empty-state", "tag", "badge", "button"],
    source: { file: demo("search"), fn: "SearchResultsBlockDemo" },
    kind: "page",
  },
  {
    slug: "multi-step-errors",
    title: "Multi-step form with an error summary",
    summary: "A stepped form whose error summary links each problem to its field, opening the right step first.",
    category: "Forms",
    uses: ["form", "stepper", "field", "input"],
    source: { file: demo("forms-admin"), fn: "MultiStepErrorsBlock" },
    kind: "page",
  },
  {
    slug: "activity-feed",
    title: "Activity feed",
    summary: "Who did what, grouped by day, with repeated events folded and a show-more at the end.",
    category: "Back office",
    uses: ["timeline", "relative-time", "badge"],
    source: { file: demo("forms-admin"), fn: "ActivityFeedBlock" },
    kind: "page",
  },
  {
    slug: "post-editor",
    title: "Post editor",
    summary: "A blog editor: title and subtitle, rich text with toolbar and bubble menu, save status, word count, revisions, post settings and publishing.",
    category: "Editor",
    uses: [
      "rich-text-editor",
      "editor-toolbar",
      "editor-bubble-menu",
      "save-status",
      "word-count",
      "post-status-badge",
      "post-settings-panel",
      "revision-history",
      "publish-panel",
      "segmented-control",
      "sheet",
      "popover",
      "badge",
      "button",
    ],
    source: { file: demo("editor"), fn: "PostEditorBlock" },
    kind: "page",
  },
  {
    slug: "status-page",
    title: "Public status page",
    summary: "Overall status, active incidents, maintenance, components by region, response time and incident history, in English or Spanish.",
    category: "Status",
    uses: [
      "status-overall",
      "incident-card",
      "maintenance-notice",
      "status-component-list",
      "status-region-switcher",
      "status-response-time",
      "incident-history",
      "incident-updates",
      "status-subscribe",
      "status-legend",
      "status-page-provider",
      "locale-provider",
      "segmented-control",
    ],
    source: { file: demo("status"), fn: "StatusPageBlockDemo" },
    kind: "page",
  },
  {
    slug: "status-admin",
    title: "Status admin",
    summary: "The operator's side of a status page: the incident list, an incident composer and component status controls.",
    category: "Status",
    uses: ["incident-composer", "status-admin-components", "incident-card", "system-status-banner", "segmented-control", "button"],
    source: { file: demo("status"), fn: "StatusAdminBlockDemo" },
    kind: "page",
  },
  email("sign-in-code", "Sign-in code", "A six-digit sign-in code that expires in 10 minutes, for a notes app.", "SignInCode"),
  email("magic-link", "Magic link", "A one-time sign-in link that expires in 15 minutes, for an analytics product.", "MagicLink"),
  email("verify-email", "Verify email", "Confirm the address to finish sign-up, with three things to try first.", "VerifyEmail"),
  email("password-reset", "Password reset", "A reset link that works for an hour, and what to do if you did not ask for it.", "PasswordReset"),
  email("new-sign-in", "New sign-in alert", "A sign-in from a device the account has not seen: browser, place and time, and a button to secure the account.", "NewSignIn"),
  email("order-receipt", "Order receipt", "Order confirmed: items, totals with discount and VAT, the shipping address and how it was paid.", "OrderReceipt"),
  email("payment-due", "Payment due", "An invoice due in six days: the facts, a pay button with the amount and bank transfer details.", "PaymentDue"),
  email("payment-failed", "Payment failed", "The bank declined a subscription charge: the date to fix it by and a button to update the card.", "PaymentFailed"),
  email("invoice-paid", "Invoice paid", "A studio's receipt for a paid invoice: line items, reverse-charge VAT and a PDF download.", "InvoicePaid"),
  email("shipping-update", "Shipping update", "Out for delivery today between 14:00 and 16:00, with delivery progress and a tracking button.", "ShippingUpdate"),
  email("booking-confirmation", "Booking confirmed", "A holiday rental booking: a photo, check-in and check-out, the address and the free cancellation date.", "BookingConfirmation"),
  email("team-invitation", "Team invitation", "An invitation to join a workspace, from a named teammate, that expires in seven days.", "TeamInvitation"),
  email("weekly-digest", "Weekly digest", "A week of activity in numbers, what is new in the product and a tip of the week.", "WeeklyDigest"),
  email("newsletter", "Newsletter", "A food publication's issue: a lead recipe with a photo, then more stories with their own pictures.", "Newsletter"),
];

export function getBlock(slug: string): BlockInfo | undefined {
  return blocks.find((b) => b.slug === slug);
}

export function blocksIn(category: BlockCategory): BlockInfo[] {
  return blocks.filter((b) => b.category === category);
}

/** Blocks that use a component, for "Used in blocks" on component pages. */
export function blocksUsing(componentSlug: string): BlockInfo[] {
  return blocks.filter((b) => b.uses.includes(componentSlug));
}

export const blockHref = (slug: string) => `/docs/blocks/${slug}`;
export const blockEmbedHref = (slug: string) => `/embed/blocks/${slug}`;
