# Kairos — Vision and design direction

> Interfaces for the moment that matters.

This document is the reference every design and engineering decision in Kairos is checked against. If a component, page or token cannot be justified here, it does not ship.

## 1. Thesis

Products built with AI have two kinds of time in them. The ancient Greeks had a word for each.

- **Chronos** is clock time: continuous, sequential, measurable. It is how an agent works. It reads, plans, calls tools, streams text, retries. It is constant, mostly uneventful, and mostly not the human's business.
- **Kairos** is the opportune moment: the instant when something must be decided. It is when the agent needs a person: approve this action, choose between options, correct a wrong assumption, confirm before something irreversible.

Most AI interfaces get this backwards. They make chronos loud (glowing orbs, shimmering gradients, spinning loaders, "thinking" theatre) and kairos quiet (an approval button that looks like every other button). Kairos inverts it:

**The machine's time is calm. The human's moment is unmistakable.**

## 2. Principles

1. **Colour is an attention budget.** The interface is ink and bone. One accent colour, *vermilion*, appears only when a human is needed: a decision, a primary action, a focus point. If everything is vermilion, nothing is a moment. Status colours (danger, success, warning, info) exist but are spent sparingly.
2. **Motion is time made visible.** Every animation encodes something about time: progress, elapsed duration, arrival, waiting. Nothing moves to decorate. Ambient effects are opt-in (`data-intensity="expressive"`) and always pausable.
3. **Two voices.** The machine speaks in monospace: logs, timecodes, tool calls, tokens. The human interface speaks in a grotesk. Moments of decision and editorial statements may use a serif. The reader should always know who is talking.
4. **Two readers.** Every page and component is read by people and by agents. The accessibility tree is the agent's interface, so it is designed, not left to chance. Every surface has a machine-readable equivalent (manifest, Markdown, tokens).
5. **Show components in time, not in grids.** A component is a sequence of states: idle, thinking, streaming, awaiting, done, failed. Documentation lets you scrub through that sequence instead of laying variants out as a static wall.
6. **Accessible by construction.** Contrast is enforced at build time for every theme and every seed. Motion has full, reduced and off tiers. Focus is always visible. These are invariants, not features.
7. **Originality never costs usability.** Navigation, search, copy buttons and keyboard support are first-class and conventional where convention helps. Creativity goes into meaning, not into making things hard to find.

## 3. Visual language

| Element | Decision | Why |
| --- | --- | --- |
| Canvas | Ink (warm near-black) in dark, bone (warm off-white) in light | Warm neutrals feel like paper and print, not like a terminal or a gaming rig. |
| Accent | Vermilion, one hue only | Historically the colour of marks that demand attention: corrections, seals, signals. It is not the purple-and-cyan of generic AI products. |
| Agent activity | Steel: a barely tinted cool grey | Agent work is visible but recessive. It must never compete with the human's moment. |
| UI type | Schibsted Grotesk | A grotesk with newspaper roots: plain, dense, legible. |
| Machine type | Martian Mono | Technical and distinctive, with a width axis for dense logs. |
| Human/editorial type | Newsreader | A reading serif for statements and decisions. Used sparingly. |
| Shape | Small radii, hairline rules, generous whitespace | Precision instruments and printed matter, not bubbles. |
| Depth | Rules and tone, not glows and blur | Glow exists as a token but defaults to off; glass only under `expressive`. |

## 4. What we refuse (anti-patterns)

- Purple-to-cyan gradients and gradient-filled headline words.
- Pulsing "new" pills, sparkle icons, orbs, auras.
- Bento grids as a substitute for structure.
- Background grids and noise as decoration.
- Swatch walls as the main content of a foundations page.
- Spinners where elapsed time or progress could be shown.
- "AI" labels that announce instead of disclose: say what the system did, not that it is magic.
- Infinite animations that cannot be paused.

## 5. Positioning

Kairos is a complete design system, compatible with shadcn/ui (token names, registry format), whose priority and signature is **agent activity and human trust**: tool calls, step timelines, approvals, diffs, citations, interrupt and undo, cost meters. Generic primitives (Button, Dialog, Select) exist because a complete system needs them, but they are not the story.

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

## 7. Open verification items

Claims from the December 2026 research that must be verified before we build on them: shadcn's Base UI default and `registry:base` item type, React 19.3 `<ViewTransition>` stability, DTCG 2025.10 resolver schema details, Figma variable scopes and `codeSyntax` fields, WebMCP API shape.
