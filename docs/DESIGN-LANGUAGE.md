# Kairos design language: Pine & Pink

This is the spec every Kairos component follows. If a component and this file disagree, the component is wrong. The tokens in `@kairos-ds/tokens` implement it; the 30 original components (button, badge, card, dialog, approval, tool-call…) are the reference implementation. Read one of them next to this file before you restyle anything.

The short version: Kairos is built from parts. Pine green carries the structure, pink marks what a person does, a little sun yellow lives in drawings, and the shapes are chunky and friendly. It should look like nothing else in a developer's browser, and still read as a precise tool.

---

## 1. Colour

Use semantic tokens only (`bg-primary`, `text-muted-foreground`, `border-input`…). No hex, no `oklch()`, no Tailwind palette colours (`bg-pink-400`), no arbitrary colours. Opacity modifiers on tokens are fine for hover tints (`hover:bg-primary/90`, `bg-ai/10`).

### The roles

| Token | Dark | Light | What it is for |
|---|---|---|---|
| `background` | pine night `#051f15` | pine paper `#f3f8f6` | The canvas. |
| `foreground` | `#e8f3ee` | pine ink `#0c2d21` | Text and icons. |
| `card` / `popover` | `#0e2f23` | `#fafcfb` | Containers, menus, dialogs. |
| `muted` / `muted-foreground` | | | Quiet fills (skeleton, tracks) and secondary text. |
| `accent` | | | Hover fill of ghost rows and menu items (shadcn meaning). |
| `border` | `#1e4939` | `#d7e5de` | Container outlines and row dividers. Decorative. |
| `input` | | | Outlines of form controls (meets 3:1). |
| **`primary`** | bubblegum `#ff80b8`, ink text | raspberry `#b71971`, white text | **The human's action.** One main button per view, checked controls, the selected tab mark, the focus ring, decisions. |
| **`highlight`** + `highlight-foreground` | bubblegum, ink text | bubblegum, ink text | **Pink as a fill**, same in both themes: selected chips, the current nav item, copy buttons, `<mark>`, the pink panel on the home page. Never text on background. |
| **`sun`** + `sun-foreground` | `#f7cd3a`, ink text | same | Drawings, the kits family shape, a rare "new" sticker. **Never text, never an action, never a status.** |
| **`ink`** + `ink-foreground` | deep pine slab | same slab | Code blocks, commands, terminals, inverted panels, footers. |
| `ai`, `ai-muted`, `ai-border` | mint on pine | deep green on paper | The agent's own work: thinking, streaming, tool calls. Deliberately quiet. |
| `moment-muted`, `moment-border` | | | A decision waiting for a person (Approval, permission requests). |
| `destructive`, `success`, `warning`, `info` | | | Status only. `warning` is a fill: never text on background. |
| `ring` | = primary | = primary | Focus indicator. |
| `raised`, `rule` | | | One tone step off card; strong divider for timelines and axes. |

### When pink is allowed

Pink means *a person does this*. Allowed:
- the single primary button of a view (`variant="primary"`);
- checked checkboxes, radios and switches, the active tab mark, the selected item in a list or nav (`bg-highlight text-highlight-foreground`);
- the focus ring;
- the moment a person must decide (Approval, the `waiting` status);
- copy buttons and other "take this" affordances on docs and marketing surfaces (`highlight`).

Not allowed: agent activity, decoration, large background areas behind running text, borders on ordinary cards, icons that are not actions, error states. Two filled pink buttons next to each other is a bug.

### Yellow and green

- `sun` belongs to drawings and the kits family. If you reach for it in a component, you probably want `warning` (status) or nothing.
- `ai` is the only colour agent activity uses. Running, streaming, thinking: `text-ai`, `bg-ai-muted`, `border-ai-border`. It never uses pink.

### Dark and light

Both themes are first-class; the site defaults to dark. Every component must be checked in both. Never hard-code a theme (`dark:` overrides are allowed only to fix a contrast issue the tokens cannot express; write a comment when you use one). The `.light` / `[data-theme]` attribute can be set on any subtree, so a light panel can live inside a dark page.

---

## 2. Type

Three faces, loaded by the app into `--font-kairos-display`, `--font-kairos-sans`, `--font-kairos-mono`:

| Class | Face | Use it for |
|---|---|---|
| `font-display` | **Funnel Display**, bold, tight | Page titles, section titles, dialog/card/sheet titles, big numbers (prices, stats, counts), the hero. |
| `font-sans` (default) | **Funnel Sans** | Everything else: body, labels, buttons, menus, table text, badges. |
| `font-mono` | **DM Mono** | Code, commands, file paths, IDs (`#4417`), keys (`Kbd`), durations and timecodes, numeric table columns, JSON payloads. |

Sizes come from the type tokens; pair the heading tokens with `font-display`:

| Token | Size / line | Weight | Face |
|---|---|---|---|
| `text-display` | 4rem / 0.95, −0.045em | 700 | display |
| `text-heading-1` | 2.5rem / 1, −0.04em | 700 | display |
| `text-heading-2` | 2rem / 1.05 | 700 | display |
| `text-heading-3` | 1.375rem / 1.2 | 700 | display (dialog, card, sheet titles) |
| `text-heading-4` | 1.125rem / 1.3 | 600 | display (small group titles) |
| `text-statement` | 1.625rem / 1.2 | 600 | display (the question in an approval) |
| `text-body-lg` / `text-body` / `text-body-sm` | 1.125 / 1 / 0.875rem | 400 | sans |
| `text-label` | 0.875rem | 600 | sans (labels, buttons, tabs) |
| `text-caption` | 0.75rem | 500 | sans (metadata, helper text) |
| `text-overline` | 0.75rem | 600 | sans, **sentence case** (small tags like "Decision needed") |
| `text-code` | 0.8125rem / 1.65 | 400 | mono |
| `text-figure` | 2.5rem / 1 | 700 | display + `tabular-nums` |

Rules:
- **Sentence case everywhere.** Titles, buttons, badges, tags, table headers, menu groups. "Decision needed", not "DECISION NEEDED".
- **Banned:** `uppercase`, `tracking-wide`, `tracking-wider`, `tracking-widest`, any positive letter-spacing on labels, `font-serif`, italics for emphasis in UI chrome. The "Fig. 01" caption style and mono overlines are gone.
- Mono is for machine text only. A label is never mono, even if it sits next to code. Badges are sans.
- Numbers that change or line up get `tabular-nums`.
- Headlines use `text-balance`; paragraphs use `text-pretty` and a max width around 60–65ch.

---

## 3. Shape

### Radius scale (base 0.75rem)

| Token | Value | Use |
|---|---|---|
| `rounded-xs` | 0.3rem | Inline code, tiny marks, progress bar ends inside a pill. |
| `rounded-sm` | 0.45rem | Checkbox, Kbd, small swatches. |
| `rounded-md` | 0.6rem | Menu items and list rows inside a floating surface, tooltip. |
| `rounded-lg` | 0.75rem | Inputs, selects, textareas, the prompt box, wells, small cards inside cards. |
| `rounded-xl` | 1.05rem | Popovers, menus, select content, code blocks, tool-call rows. |
| `rounded-2xl` | 1.5rem | Cards, panels, toasts, approval, previews. |
| `rounded-3xl` | 1.95rem | Dialogs, sheets (inner edge), big marketing panels. |
| `rounded-full` | pill | **Buttons**, badges, chips, tags, switches, radio, avatars, segmented tracks, tab marks, meters. |

Rule of thumb: things you *press* are pills; things that *hold* other things are generously rounded rectangles; things you *type into* are `rounded-lg`. Nested radius = outer radius minus padding (a `rounded-2xl p-2` card holds `rounded-xl` children).

### Borders

- 1px `border-border` for containers and row dividers. 1px `border-input` for form controls.
- 2px `border-foreground` for emphasis: a selected card, keycap outlines, a section header underline.
- No decorative hairline rules, no "print" rules between unrelated blocks, no double rules. Separate with space first, a divider second.
- Dashed `border-dashed border-2` is allowed for empty states and drop zones ("Not for" lists in docs).

### Printed shadows

Shadows are a hard offset with no blur (like a sticker lifted off paper), tinted pine. From `md` up they add a short soft cast so floating layers read as floating.

| Token | Use |
|---|---|
| none | Default for cards and panels at rest. Flat is the norm. |
| `shadow-xs` (1px) | Inputs at rest, keycaps, chips that can be dragged. |
| `shadow-sm` (2px) | Raised buttons (secondary), the selected tab pill or segmented thumb, interactive cards at rest. |
| `shadow-md` (4px + cast) | Popovers, menus, select content, hovered interactive cards. |
| `shadow-lg` (6px + cast) | Dialogs, sheets, toasts, command palette. |

No glows, no coloured shadows, no inner edge light (`shadow-edge` is now empty; remove it when you touch a file). Never combine `shadow-*` with `backdrop-blur` glass.

---

## 4. States

| State | Recipe |
|---|---|
| Hover (filled) | `hover:bg-primary/90` (or the variant's own token at /90). |
| Hover (ghost, rows) | `hover:bg-accent hover:text-accent-foreground`. |
| Hover (interactive card) | `hover:-translate-y-0.5 hover:shadow-md` with `motion-hover`. |
| Press | `pressable` utility (scale dip, spring back). Interactive cards: `active:translate-y-0 active:shadow-xs`. |
| Focus | `focus-ring` utility: 2px `ring` outline, 2px gap. Never remove it, never replace it with a glow. Inside an input group, ring the group (`has-focus-visible:`). |
| Selected (control) | `bg-primary text-primary-foreground` (checkbox, radio dot, switch track). |
| Selected (item) | `bg-highlight text-highlight-foreground` pill (nav, chips, list option), or the pink tab mark. |
| Disabled | `disabled:opacity-50 disabled:pointer-events-none` (use `cursor-not-allowed` where pointer events stay on). |
| Invalid | `aria-invalid:border-destructive aria-invalid:focus-visible:outline-destructive`, message in `text-destructive text-body-sm` with an icon, never colour alone. |
| Busy | `aria-busy`, a moving bar or elapsed time. No spinners when progress or time can be shown. |

## 5. Density and sizes

- Control heights: `sm` 32px (`h-8`), `md` 36px (`h-9`, default), `lg` 44px (`h-11`). Touch targets on mobile: at least 40px.
- Horizontal padding of pills: `px-3` sm, `px-4` md, `px-5` lg.
- Card padding: `p-5` (`p-6` on wide layouts). Popover padding: `p-1.5` for menus, `p-4` for content.
- Gap between related controls `gap-2`; between groups `gap-5`/`gap-6`; between page sections `mt-16`+.
- `data-density="compact|spacious"` scales the spacing unit; never hard-code pixel spacing.

## 6. Motion

Playful but precise: parts **snap** into place, things you hover may **wobble**, presses **dip and spring back**.

| Utility | When |
|---|---|
| `pressable` | Every pressable control. |
| `animate-enter-popover` / `exit-popover` + `anchoredMotion` | Floating layers (from the side of their anchor). Never position with `translate`. |
| `animate-enter-overlay` | Dialogs and sheets. |
| `animate-snap-in` | Something that clicks into place: a toast, an approval arriving, a badge that appears, a completed step's check. Spring overshoot. |
| `animate-wobble` | Decorative shapes and icons on hover (`group-hover:animate-wobble`). Never on text or controls. |
| `animate-draw-stroke` | Checks and crosses writing themselves. |
| `animate-stream`, `animate-fade-in` | Streaming tokens and tab content. |
| `motion-hover`, `motion-release`, `motion-layout` | Transitions. Never raw `duration-300`. |

Springs come from tokens (`--ease-spring-snappy`, `-gentle`, `-bouncy`). Reduced motion and `data-motion="reduced|off"` are handled by the tokens: use the utilities above and you get it for free. No infinite loops except on running work (the ticking status glyph); no pulsing pills, no shimmer as decoration.

## 7. Iconography

- Internal glyphs live in `lib/icons.tsx`: 16px viewBox, `stroke="currentColor"`, 1.5px stroke, round caps and joins, `aria-hidden`.
- For a broader set use `lucide-react` with `strokeWidth={1.75}` and `size-4` (`size-5` in 44px controls). List it in the meta's `dependencies`.
- Icons are `currentColor`. They take colour from text, never their own pink.
- Status is shape first (StatusGlyph): pending dotted dial, running ticking hand, done check, failed cross, waiting the pink dot.

## 8. The family shapes

Every component belongs to a family, and every family has a solid shape:

| Family | Shape | Default fill |
|---|---|---|
| Core | rounded square | `foreground` (or `highlight` on a sun/mint tile) |
| Agent | circle | `highlight` |
| Kits (commerce, marketing) | half circle | `sun` |

They appear in the docs (nav headings, the component page title tile, the home legend and index) and as identity marks: an agent's avatar or marker in Message/Conversation is a circle filled with `bg-ai` (the `highlight` tile colour is for the docs only: inside components, pink stays human-only); a product sticker may use the half circle in `bg-sun`. Inside ordinary component chrome (buttons, inputs, menus) the shapes do not appear. They are solid fills, never outlines, never gradients.

The logo K is built from three parts: a bar (foreground), a wedge (highlight) and a quarter circle (sun).

## 9. Copy inside components

English, sentence case, verbs on buttons ("Refund €64.00", not "OK"), concrete numbers, no exclamation marks, no "AI-powered". Placeholders are examples, not instructions.

---

## 10. Do and don't

```tsx
// Do: a section tag
<p className="text-overline text-muted-foreground">Decision needed</p>
// Don't
<p className="font-mono text-overline uppercase tracking-wider">Decision needed</p>

// Do: a dialog title
<DialogTitle className="font-display text-heading-3">Close Paper & Pine?</DialogTitle>
// Don't
<DialogTitle className="font-serif text-statement">…</DialogTitle>

// Do: a badge
<Badge>Paid</Badge>  // rounded-full, sans, sentence case
// Don't
<span className="rounded-sm border px-1.5 font-mono uppercase">PAID</span>

// Do: a selected filter chip
<button aria-pressed className="rounded-full px-3 h-8 bg-highlight text-highlight-foreground">In stock</button>
// Don't: pink text on the canvas
<span className="text-primary">In stock</span>

// Do: a code block
<pre className="rounded-xl bg-ink p-4 font-mono text-code text-ink-foreground">npx kairos-ds init</pre>

// Do: a floating menu
<div className={popoverSurface}>…</div>  // rounded-xl, border, bg-popover, shadow-md
// Don't
<div className="rounded-md bg-popover/80 backdrop-blur shadow-[0_0_24px] shadow-primary/40">…</div>

// Do: an interactive card
<a className="rounded-2xl border border-border bg-card p-5 transition-[translate,box-shadow] motion-hover hover:-translate-y-0.5 hover:shadow-md focus-ring">…</a>
```

## 11. Review checklist

Before you call a component done:

1. No `uppercase`, no positive `tracking-*`, no `font-serif`, no "Fig."-style captions. Sentence case in code, examples and docs.
2. Mono only on code, keys, IDs, durations and numbers.
3. Titles inside the component use `font-display` with a heading token.
4. Radius follows the table: pills for pressables, `rounded-lg` inputs, `rounded-xl` floating, `rounded-2xl` cards, `rounded-3xl` dialogs.
5. Pink only on the human action, checked/selected state, focus or a decision. Agent activity is `ai` green. Yellow only in drawings.
6. Shadows from the printed scale only; flat at rest unless the table says otherwise; no `shadow-edge`, no glows, no blur glass.
7. Semantic tokens only. Check light and dark, and a light panel inside dark.
8. `focus-ring` visible on every interactive part; keyboard map complete; axe clean.
9. Motion from utilities; works with `data-motion="off"` and `prefers-reduced-motion`.
10. `data-slot` on every part, `data-state`/`data-status` for state, props forwarded, `asChild` where it makes sense; meta updated (tokens, motion, example in sentence case).
11. Looks right at 390px.
