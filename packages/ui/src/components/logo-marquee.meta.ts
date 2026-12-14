import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Logo Marquee",
  slug: "logo-marquee",
  kind: "core",
  group: "Marketing",
  summary: "A slow, continuous row of logos or short quotes that people can pause, that slows to a stop under the pointer, and that becomes a still, wrapped list under reduced motion.",
  use: ["Customer logos on a landing page", "Short testimonials or press quotes", "Integrations and partner marks"],
  avoid: ["Anything people must read in full or click often: use a static Logo Cloud", "Fast speeds: above 60 px/s text cannot be read"],
  parts: [
    { name: "LogoMarquee", slot: "logo-marquee", description: "The region; owns speed, direction and pausing." },
    { name: "LogoMarquee (viewport)", slot: "logo-marquee-viewport", description: "Clips the row; fades its ends." },
    { name: "LogoMarquee (track)", slot: "logo-marquee-track", description: "Moves with the Web Animations API." },
    { name: "LogoMarquee (list)", slot: "logo-marquee-list", description: "The list; the loop copy is aria-hidden and inert." },
    { name: "LogoMarquee (item)", slot: "logo-marquee-item", description: "A list item per child." },
    { name: "LogoMarqueeLogo", slot: "logo-marquee-logo", description: "Holds a logo (svg, img or a [data-icon] glyph) at one optical height, in muted foreground." },
    { name: "LogoMarquee (toggle)", slot: "logo-marquee-toggle", description: "Pause/Play scrolling." },
  ],
  variants: [
    { name: "direction", values: ["forward", "backward"], default: "forward" },
    { name: "gap", values: ["md", "lg", "xl"], default: "lg" },
  ],
  props: [
    { name: "label", type: "string", description: "Accessible name (required)." },
    { name: "speed", type: "number", default: "40", description: "Pixels per second." },
    { name: "direction", type: "\"forward\" | \"backward\"", default: "\"forward\"", description: "Towards the reading end or back; follows RTL." },
    { name: "pauseOnHover", type: "boolean", default: "true", description: "Ease to a stop under a mouse pointer." },
    { name: "fade", type: "boolean", default: "true", description: "Fade the row's ends." },
    { name: "controls", type: "boolean", default: "true", description: "Show the Pause/Play button." },
    { name: "controlsPosition", type: "\"start\" | \"end\"", default: "\"end\"", description: "Where the button sits." },
    { name: "playing / defaultPlaying / onPlayingChange", type: "boolean", description: "Controlled or uncontrolled playing." },
  ],
  states: ["data-state=running|paused|static"],
  tokens: ["muted-foreground", "foreground", "border", "ring"],
  motion: ["hover", "press"],
  accessibility: {
    role: "region (section) containing one list",
    keyboard: [
      { keys: "Tab", action: "Reaches links inside items (only the first copy) and the Pause button; focus inside holds the row still" },
      { keys: "Enter / Space on the button", action: "Pause or play scrolling" },
    ],
    notes: [
      "WCAG 2.2.2: moving for more than five seconds, so the Pause button is always visible.",
      "Screen readers get one list; the duplicate used for the loop is aria-hidden and inert.",
      "Under data-motion=\"reduced|off\" or the OS setting it does not move at all: the items wrap into a centred static list and the button is removed.",
      "Pauses while the tab is in the background (Web Animations follow the document timeline).",
    ],
  },
  registryDependencies: ["utils", "carousel-autoplay"],
  dependencies: [],
  example: `<LogoMarquee label="Teams using Kairos" speed={36}>\n  {logos.map((l) => <LogoMarqueeLogo key={l.name}><img src={l.src} alt={l.name} /></LogoMarqueeLogo>)}\n</LogoMarquee>`,
});
