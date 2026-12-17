import { shadows, zIndex, zIndexDescriptions } from "@kairos-ds/tokens";
import type { Metadata } from "next";
import { metadataFor } from "../../../../lib/seo";
import { Code, DataTable, Pager, PageHeader, Section } from "../../_components/prose";

export const metadata: Metadata = metadataFor("/docs/foundations/elevation");

const levels = [
  { n: 0, name: "Canvas", cls: "bg-background", recipe: "background", use: "The page." },
  { n: 1, name: "Raised", cls: "rounded-2xl border border-border bg-card", recipe: "raisedSurface", use: "Cards, panels, framed figures. Flat at rest; interactive cards lift to shadow-md on hover." },
  { n: 2, name: "Floating", cls: "rounded-xl border border-border bg-popover shadow-md", recipe: "popoverSurface", use: "Menus, popovers, selects, hover cards." },
  { n: 3, name: "Overlay", cls: "rounded-3xl border border-border bg-popover shadow-lg", recipe: "overlaySurface", use: "Dialogs, sheets, drawers, toasts." },
];

const printed = [
  { k: "xs", use: "Inputs and keycaps: a 1px press line." },
  { k: "sm", use: "Raised buttons, a selected pill, a pending Approval." },
  { k: "md", use: "Popovers, and a card while it is hovered." },
  { k: "lg", use: "Dialogs and toasts." },
] as const;

export default function ElevationPage() {
  return (
    <article>
      <PageHeader
        overline="Foundations"
        title="Elevation"
        lead="Depth is tone first, a border second, and a printed shadow only when something lifts off the page. No glows, no blur, no light catching an edge."
      />

      <Section id="levels" title="Four levels">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {levels.map((l) => (
            <figure key={l.n} className={`grid aspect-[4/5] content-between p-4 ${l.cls} ${l.n === 0 ? "rounded-2xl border-2 border-dashed border-border" : ""}`}>
              <span className="font-display text-figure tabular-nums text-foreground">{l.n}</span>
              <figcaption>
                <span className="block text-label text-foreground">{l.name}</span>
                <span className="font-mono text-caption text-muted-foreground">{l.recipe}</span>
              </figcaption>
            </figure>
          ))}
        </div>
        <DataTable
          caption="Elevation levels"
          widths={["3rem", "10.5rem", "auto"]}
          head={["Level", "Recipe", "For"]}
          rows={levels.map((l) => [String(l.n), <Code key="r">{l.recipe}</Code>, l.use])}
        />
        <p>
          The recipes live in <Code>lib/surface.ts</Code>, so new components land on the same scale. Something that sits on
          the page gets tone and a border; only things that float or are being pressed get a shadow.
        </p>
      </Section>

      <Section id="printed" title="Printed shadows">
        <p>
          Kairos shadows are hard offsets with no blur, tinted with the darkest pine instead of black, like a second ink
          slightly out of register. They grow with height and shrink when pressed: a raised button drops from{" "}
          <Code>shadow-sm</Code> to <Code>shadow-xs</Code> as it moves down a pixel.
        </p>
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
          {printed.map((p) => (
            <div key={p.k} className={`grid content-start justify-items-start gap-2 rounded-2xl border border-border bg-card p-4 shadow-${p.k}`}>
              <Code>{`shadow-${p.k}`}</Code>
              <span className="text-body-sm">{p.use}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-label text-primary-foreground shadow-sm transition-[translate,box-shadow] duration-100 hover:-translate-y-px hover:shadow-md active:translate-y-px active:shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Press me
          </button>
          <span className="text-body-sm">Hover lifts, press sinks.</span>
        </div>
      </Section>

      <Section id="tokens" title="Shadow tokens">
        <DataTable
          caption="Shadow tokens"
          widths={["7rem", "auto"]}
          head={["Token", "Description"]}
          rows={Object.entries(shadows).map(([k, s]) => [<Code key={k}>{`shadow-${k}`}</Code>, s.description])}
        />
      </Section>

      <Section id="stacking" title="Stacking layers">
        <p>
          What sits on top of what is a token too. Every component that leaves the page plane uses a layer utility, never a
          raw <Code>z-50</Code>, so a select inside a dialog opens on top of it, a toast shows over an open dialog, and a
          sticky bar never shows through a scrim. The numbers sit on Tailwind&apos;s <Code>z-0</Code>…<Code>z-50</Code> steps,
          so your own <Code>z-40</Code> header or <Code>z-50</Code> modal lands where you expect.
        </p>
        <DataTable
          caption="Stacking layers, lowest first"
          widths={["8rem", "8.5rem", "3.5rem", "auto"]}
          head={["Utility", "Variable", "Value", "For"]}
          rows={(Object.keys(zIndex) as Array<keyof typeof zIndex>).map((k) => [
            <Code key="u">{`z-${k}`}</Code>,
            <Code key="v">{`--z-${k}`}</Code>,
            String(zIndex[k]),
            zIndexDescriptions[k],
          ])}
        />
        <p>
          Overlay and modal share a step on purpose: whatever opens later portals later, so a dialog opened from a sheet
          covers the sheet. Small local steps (<Code>z-10</Code>, <Code>z-[2]</Code>) are still fine for layering inside one
          component, such as a badge over an image or a pinned table column.
        </p>
      </Section>

      <Pager href="/docs/foundations/elevation" />
    </article>
  );
}
