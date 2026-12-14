# Kairos: vision and design direction

> Parts for products. Pine & Pink.

This document is the reference every design and engineering decision in Kairos is checked against. If a component, page or token cannot be justified here, it does not ship.

## 1. Thesis

Kairos is a design system you assemble from parts. Every component is a part you can install as a package or copy into your app and own: a button, a dialog, a product card, a chat widget, an approval an agent waits on. Parts share one set of tokens, so a shop, a SaaS dashboard, a marketing site and an agent console built from them read as one product.

It should look like nothing else in the devtool space: warm, characterful and memorable, the system people screenshot and share, and still precise enough that engineers trust it. Joy without kitsch.

## 2. Principles

1. **Pink means a person does this.** The accent marks human acts: the primary action, a selection, the focus ring, the decision an agent is waiting for. Agent activity is a quieter green. Structure is pine. If a screen has pink everywhere, nothing is a choice.
2. **Character from shape and type, not effects.** Pills, round corners, a bold display face and hard printed shadows give the personality. No gradients, glows, glass or blur.
3. **Motion is touch.** Things lift when hovered, sink when pressed, snap in when they open and wobble once when they need you. Nothing loops for decoration; every animation has a reduced and an off tier.
4. **Two readers.** Every page and component is read by people and by agents. The accessibility tree is the agent's interface, so it is designed, not left to chance. Every surface has a machine-readable equivalent (manifest, Markdown, tokens).
5. **Accessible by construction.** Contrast is enforced at build time for every theme and every seed. Focus is always visible. These are invariants, not features.
6. **Originality never costs usability.** Navigation, search, copy buttons and keyboard support are conventional where convention helps. Creativity goes into the look and the feel, not into making things hard to find.

## 3. Visual language: Pine & Pink

The full, enforceable spec is [DESIGN-LANGUAGE.md](./DESIGN-LANGUAGE.md). Every component, kit and docs page follows it. In short:

| Element | Decision | Why |
| --- | --- | --- |
| Canvas | Deep pine in dark (`#051f15`), pale mint paper in light (`#f3f8f6`). Neutrals are green-tinted all the way down. | Nobody associates forest green with AI. It reads as print and nature, not a terminal. |
| Accent | Pink: bubblegum `kairos-400` in dark, raspberry `kairos-600` with white text in light (so it passes 3:1 on the pale page). Bubblegum is always available as `highlight`. | Pink on pine is unexpected, warm and memorable. |
| Agent activity | A quieter green (`chronos` palette, `ai-*` roles). | Agent work is visible but recessive. |
| Brand marks | `highlight` (bubblegum), `sun` (yellow), `ink` (a pine slab with light text). | For drawings, family tiles, code slabs, marks. Never for controls. |
| Type | Funnel Display (headings, figures), Funnel Sans (interface), DM Mono (code, numbers, shortcuts). Sentence case only, never uppercase or letter-spaced. | A characterful display face carries the personality, so the interface can stay plain. |
| Shape | Base radius 0.75rem. Everything pressable is a pill. Cards are `rounded-2xl`, dialogs `rounded-3xl`. | Soft, friendly geometry that is still precise. |
| Depth | Tone and a 1px border at rest; hard, unblurred printed shadows tinted with the darkest pine when something lifts or floats. | Like a second ink slightly out of register. No glows, no edge light. |
| Families | Core = rounded square, agent = circle, kits = half circle. The K logo is assembled from a bar, a wedge and a quarter circle. | A small shape alphabet that becomes the brand's illustration system. |

The theming API (`createThemeOverrides`, `isAccessibleSeed`, presets `kairos`, `cobalt`, `grove`, `signal`, `mono`) still lets any product re-seed the accent and neutrals; Pine & Pink is the default, `kairos`.

## 4. What we refuse (anti-patterns)

- Purple-to-cyan gradients and gradient-filled headline words.
- Pulsing "new" pills, sparkle icons, orbs, auras.
- Bento grids as a substitute for structure.
- Background grids and noise as decoration.
- Swatch walls as the main content of a foundations page.
- Spinners where elapsed time or progress could be shown.
- "AI" labels that announce instead of disclose: say what the system did, not that it is magic.
- Infinite animations that cannot be paused.
- Uppercase, letter-spaced labels and monospace overlines as decoration.
- Soft blurred drop shadows, glows, glass and gradient fills.

## 5. Positioning

Kairos is a complete design system, compatible with shadcn/ui (token names, registry format), for any product built with Next.js: core components, agent components (tool calls, step timelines, approvals, diffs, citations, cost meters) and kits for shops, dashboards and marketing pages. Its signature is the look: Pine & Pink.

## 6. Decisions log

| Date | Decision |
| --- | --- |
| 2026-12-14 | npm package plus a copy-source CLI with a shadcn-compatible registry. |
| 2026-12-14 | Tailwind v4 and Radix primitives behind Kairos's own Slot and API, so moving to Base UI later is cheap. |
| 2026-12-14 | Code is the source of truth; no Figma today. Tokens and manifests carry the metadata needed to generate a Figma library later. |
| 2026-12-14 | Everything in English. |
| 2026-12-14 | Creative direction: Chronos / Kairos, as described in this document. Replaces the earlier violet-and-cyan "futuristic" palette. |
| 2026-12-14 | The CLI ships as the unscoped `kairos-ds` package (`npx kairos-ds`): `kairos` and `kairos-cli` are taken on npm. Libraries stay under `@kairos-ds/*`. |
| 2026-12-14 | Each component has a `*.meta.ts` file. The manifest, the registry, the docs pages, their Markdown twins and llms.txt are all generated from it, so they cannot drift. |
| 2026-12-14 | Copied helpers live under `lib/kairos/*` in the app, so they never collide with a project's own `lib/time` or `lib/icons`. Only `cn()` goes to the shared `lib/utils`. |
| 2026-12-14 | Agent components never move focus. Requests and finished answers are announced once, through one shared polite live region. |
| 2026-12-14 | Icons are inlined (six glyphs) instead of depending on an icon library. |
| 2026-12-14 | Visual language v2 (since superseded by Pine & Pink): hairline rules that carry time, depth from tone plus edge light, spring press and focus lock-on, drawn and written state changes, intensity levels that visibly differ, `raised`/`rule` colours, `figure` type, and a theming API (`createThemeOverrides`, presets) so Kairos serves any product. |
| 2026-12-14 | The home page is rebuilt to answer "what is this?" in three seconds: a plain headline naming the system, install command and agent prompt, four live screens built only from Kairos components, and an index of every component read from the manifest. Chronos/Kairos becomes a footnote there, not the lead. |
| 2026-12-14 | Creative direction replaced by **Pine & Pink** (§3, DESIGN-LANGUAGE.md): green-tinted pine neutrals, a pink accent for human acts, sun yellow and ink slabs as brand marks, Funnel Display / Funnel Sans / DM Mono, pill shapes, base radius 0.75rem, printed shadows, sentence case only. It is the default theme of `@kairos-ds/tokens` and is applied at the source in every component. The Chronos / Kairos visual language (vermilion, warm ink and bone, serif human voice, hairline rules, edge light) is retired. |

## 7. Open verification items

Claims from the December 2026 research that must be verified before we build on them: shadcn's Base UI default and `registry:base` item type, React 19.3 `<ViewTransition>` stability, DTCG 2025.10 resolver schema details, Figma variable scopes and `codeSyntax` fields, WebMCP API shape.

---

<sub>On the name: the Greeks had two words for time. *Chronos* is clock time, the steady work an agent does; *kairos* is the opportune moment, when a person must decide. The first visual language was built on that contrast. It is retired, but the name and the palette names (`kairos` for the accent, `chronos` for agent green) keep the story.</sub>
