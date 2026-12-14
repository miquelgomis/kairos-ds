import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Testimonial",
  slug: "testimonial",
  kind: "core",
  group: "Marketing",
  summary: "What a real person said, in the display face, with their name, job title and portrait; alone, as a statement, or in a carousel.",
  use: ["Social proof beside a feature or pricing", "One large quote that carries a section (size=\"statement\")", "Several quotes in little space (TestimonialCarousel)"],
  avoid: ["Invented or anonymous quotes", "Auto-advancing carousels: people read at their own pace", "Star ratings for products: use Rating"],
  parts: [
    { name: "Testimonial", slot: "testimonial", description: "The figure." },
    { name: "TestimonialQuote", slot: "testimonial-quote", description: "Blockquote in the display face, with typographic quote marks." },
    { name: "TestimonialAuthor", slot: "testimonial-author", description: "Figcaption: avatar, name (cite), job title." },
    { name: "TestimonialCarousel", slot: "testimonial-carousel", description: "Carousel of testimonials with previous/next and a counter." },
  ],
  variants: [
    { name: "size", values: ["default", "statement"], default: "default" },
    { name: "perView", values: ["1", "2", "3"], default: "1", description: "TestimonialCarousel slides per view at wide widths." },
  ],
  props: [
    { name: "TestimonialAuthor.name", type: "string", description: "Person's name; also the initials fallback." },
    { name: "TestimonialAuthor.jobTitle", type: "ReactNode", description: "\"Head of Support, Northwind\"." },
    { name: "TestimonialAuthor.avatarSrc", type: "string", description: "Portrait URL." },
    { name: "TestimonialCarousel.label", type: "string", default: "\"Testimonials\"", description: "Accessible name." },
  ],
  states: ["data-size", "data-state=active|inactive (carousel slides)"],
  tokens: ["card", "card-foreground", "border", "foreground", "muted-foreground", "muted", "font-display", "text-statement", "text-body-lg"],
  motion: ["layout"],
  accessibility: {
    role: "figure with blockquote and figcaption; the carousel is a labelled region (aria-roledescription=carousel)",
    keyboard: [
      { keys: "ArrowLeft / ArrowRight", action: "Previous / next testimonial when the carousel has focus" },
      { keys: "Tab", action: "Reaches the previous and next buttons" },
    ],
    notes: ["Slides are named \"2 of 5\"; the counter announces politely.", "Quote marks are decorative and hidden from screen readers."],
  },
  registryDependencies: ["utils", "avatar", "carousel"],
  dependencies: ["radix-ui", "embla-carousel-react"],
  example: `<Testimonial>\n  <TestimonialQuote>We stopped losing work to runaway agents the week we added approvals.</TestimonialQuote>\n  <TestimonialAuthor name="Ana López" jobTitle="Head of Support, Northwind" avatarSrc="/ana.jpg" />\n</Testimonial>`,
});
