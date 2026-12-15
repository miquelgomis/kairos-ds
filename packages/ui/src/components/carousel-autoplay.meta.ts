import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Carousel Autoplay",
  slug: "carousel-autoplay",
  kind: "core",
  group: "Media",
  summary: "Rotation for any carousel that people can always stop: a visible Pause/Play button, a thin track that fills with the time on the slide, and the clock hook behind every rotating Kairos carousel.",
  use: ["A promotional carousel that should move on its own", "Building your own rotating component (useAutoplay)", "Reading the motion tier from script (useReducedMotion)"],
  avoid: ["Content people need to read or act on: let them move it", "Rotation without the button: WCAG 2.2.2 requires a way to pause"],
  parts: [
    { name: "CarouselAutoplay", slot: "carousel-autoplay", description: "Drop inside a <Carousel>: Pause/Play plus the time track." },
    { name: "AutoplayToggle", slot: "autoplay-toggle", description: "The Pause/Play button. Its name says what it does next." },
    { name: "CarouselAutoplay (progress)", slot: "carousel-autoplay-progress", description: "Track that fills with the time on the slide (reads --kairos-autoplay)." },
  ],
  variants: [],
  props: [
    { name: "AutoplayToggle.pauseIcon / playIcon", type: "ReactNode", description: "Replace the glyphs. Any icon source: lucide, heroicons, an inline SVG, an icon font span with data-icon, an <img>." },
    { name: "delay", type: "number", default: "6000", description: "Time on each slide in ms." },
    { name: "defaultPlaying", type: "boolean", default: "true", description: "Start rotating. Under reduced motion it starts paused regardless." },
    { name: "playing / onPlayingChange", type: "boolean / (playing) => void", description: "Controlled playing state." },
    { name: "showProgress", type: "boolean", default: "true", description: "Draw the time track under the button." },
    { name: "useAutoplay(options)", type: "{ delay, onAdvance, … } => AutoplayState", description: "Hook: a pausable clock; returns playing, running, toggle, reset, setHeld, progressRef and rootProps. Writes --kairos-autoplay (0–1) to progress elements without re-rendering." },
    { name: "useReducedMotion(ref?)", type: "boolean", description: "Hook: true under data-motion=\"reduced|off\" on an ancestor or the OS setting; data-motion=\"full\" overrides." },
    { name: "stopOnFocus", type: "boolean", default: "true", description: "useAutoplay: keyboard focus inside stops rotation for good." },
    { name: "pauseOnHover", type: "boolean", default: "true", description: "useAutoplay: a resting mouse pointer suspends rotation." },
    { name: "labels", type: "Partial<AutoplayToggleLabels>", description: "On AutoplayToggle and CarouselAutoplay: the Play/Pause names and visible words, for translation (pauseLabel / playLabel win). Defaults in defaultAutoplayToggleLabels." },
  ],
  states: ["data-state=running|suspended|paused", "data-autoplay=playing|paused (on the carousel)", "--kairos-autoplay (0–1)"],
  tokens: ["foreground", "border", "accent", "ring"],
  motion: ["press", "release"],
  accessibility: {
    role: "button (Pause/Play)",
    keyboard: [
      { keys: "Enter / Space", action: "Pause or play the rotation" },
      { keys: "Tab into the carousel", action: "Stops the rotation (it does not restart until Play is pressed)" },
    ],
    notes: [
      "WCAG 2.2.2: the Pause button is always visible while anything rotates.",
      "The carousel's counter switches to aria-live=\"off\" while rotating and back to polite when paused, so rotation is never narrated.",
      "Hover suspends; leaving resumes. Hidden tabs suspend.",
      "Under reduced motion rotation never starts by itself.",
    ],
  },
  registryDependencies: ["utils", "icons", "button", "carousel"],
  dependencies: ["embla-carousel-react"],
  example: `<Carousel label="This week">\n  <CarouselContent>…</CarouselContent>\n  <div className="mt-3 flex items-center gap-2">\n    <CarouselAutoplay delay={6000} />\n    <CarouselControls className="mt-0 ms-auto" />\n  </div>\n</Carousel>`,
});
