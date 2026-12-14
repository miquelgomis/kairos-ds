import { breakpoints, density } from "@kairos-ds/tokens";
import { Grid, GridItem, Sticky, type GridSpan } from "@kairos-ds/ui";
import type { Metadata } from "next";
import { metadataFor } from "../../../../lib/seo";
import { Code, DataTable, Pager, PageHeader, Section } from "../../_components/prose";
import { CodeBlock } from "../../_components/preview";

export const metadata: Metadata = metadataFor("/docs/foundations/layout");

const steps = [0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32] as const;
const use: Partial<Record<(typeof steps)[number], string>> = {
  1: "Icon to label",
  2: "Inside controls, tag clusters",
  3: "Between related lines, toolbar groups",
  4: "Default Stack and Grid gap, card padding",
  6: "Between form groups, card grids on desktop",
  8: "Between blocks inside a section",
  16: "Section padding on phones (lg)",
  24: "Section padding on desktop (lg)",
};

const spans: { label: string; cells: GridSpan[] }[] = [
  { label: "12", cells: [12] },
  { label: "8 + 4", cells: [8, 4] },
  { label: "6 + 6", cells: [6, 6] },
  { label: "4 + 4 + 4", cells: [4, 4, 4] },
  { label: "3 × 4", cells: [3, 3, 3, 3] },
];

const gridExample = `<Grid cols={12} gap={{ base: 4, lg: 6 }}>
  <GridItem span={{ base: "full", lg: 8 }}>Main</GridItem>
  <GridItem span={{ base: "full", lg: 4 }}>Sidebar</GridItem>
</Grid>

// Dashboard KPIs: 1 column on phones, 2 from sm, 4 from lg
<Grid as="ul" cols={{ base: 1, sm: 2, lg: 4 }}>…</Grid>

// Product grid that adapts to its space, not the screen
<Grid as="ul" minItemWidth="14rem" gap={{ base: 3, md: 6 }}>…</Grid>`;

const containerExample = `// Breakpoints follow the nearest @container instead of the viewport
<Container query size="full">
  <Grid cols={{ base: 1, "@md": 2, "@xl": 3 }}>…</Grid>
</Container>`;

const stickyExample = `// A side column that sticks while the main column scrolls (only from lg, where it sits beside it)
<Grid cols={12} gap={6}>
  <GridItem span={{ base: "full", lg: 8 }}>…</GridItem>
  <GridItem span={{ base: "full", lg: 4 }} sticky={{ base: false, lg: true }} top={6} stickyScroll>
    <OrderSummary />
  </GridItem>
</Grid>

// Anything else that should stay in view; data-stuck lets it change once pinned
<Sticky top={2} className="bg-background data-stuck:shadow-sm">
  <FilterBar />
</Sticky>
<Sticky side="bottom" offset="none">
  <Button className="w-full">Pay €64.00</Button>
</Sticky>

// The whole pattern: main + sticky aside that collapses on phones
<StickySidebarLayout side="left" asideSpan={3} collapse="sheet" label="Filters">
  <StickySidebarLayoutAside><Filters /></StickySidebarLayoutAside>
  <StickySidebarLayoutMain as="main"><Results /></StickySidebarLayoutMain>
</StickySidebarLayout>`;

const headerExample = `// A sticky SiteHeader writes its height to the scroll root…
<SiteHeader hideOnScroll>…</SiteHeader>
// …so this sits under it, and moves up while the header is hidden
<Sticky top={4}>…</Sticky>

// Anchors and focused elements should not land under the header either
.anchor-target { scroll-margin-top: calc(var(--kairos-header-height, 0px) + 1.5rem); }`;

export default function LayoutPage() {
  const bps = Object.entries(breakpoints) as [string, number][];
  return (
    <article>
      <PageHeader
        overline="Foundations"
        title="Layout"
        lead="Five breakpoints, one spacing scale and a 12-column grid. Every layout component takes the same responsive props, so a page reads the same in code as it does on screen."
      />

      <Section id="breakpoints" title="Breakpoints">
        <p>
          Mobile first: a value applies from its breakpoint up until a larger one overrides it. The names are Tailwind&apos;s,
          the values come from <Code>@kairos-ds/tokens</Code>, and <Code>Container</Code> sizes are the same numbers, so a
          container named <Code>lg</Code> is exactly as wide as the <Code>lg</Code> breakpoint.
        </p>
        <DataTable
          caption="Viewport breakpoints"
          head={["Key", "From", "Typical screen"]}
          widths={["20%", "25%", "55%"]}
          rows={[
            [<Code key="b">base</Code>, "0", "Phones in portrait"],
            ...bps.map(([name, rem]) => [
              <Code key={name}>{name}</Code>,
              `${rem}rem · ${rem * 16}px`,
              { sm: "Large phones, small tablets", md: "Tablets in portrait", lg: "Laptops, tablets in landscape", xl: "Desktops", "2xl": "Wide desktops" }[name] ?? "",
            ]),
          ]}
        />
        <p>
          Components can also respond to the space they are given instead of the screen. Prefix a key with <Code>@</Code>{" "}
          (<Code>@sm</Code> 24rem, <Code>@md</Code> 28rem, <Code>@lg</Code> 32rem, <Code>@xl</Code> 36rem, <Code>@2xl</Code> 42rem)
          and it follows the nearest container: a card grid then works the same in a sidebar and in the main column.
        </p>
        <CodeBlock code={containerExample} />
      </Section>

      <Section id="responsive-props" title="Responsive props">
        <p>
          Any layout prop takes one value or one value per breakpoint: <Code>{"gap={4}"}</Code> or{" "}
          <Code>{"gap={{ base: 3, lg: 6 }}"}</Code>. The same shape works for <Code>cols</Code>, <Code>span</Code>,{" "}
          <Code>direction</Code>, <Code>align</Code>, <Code>justify</Code>, <Code>wrap</Code> and padding, in Grid, Stack, Flex,
          Cluster, Box and Spacer.
        </p>
        <p>
          <strong>Why it works with Tailwind v4.</strong> Tailwind only generates classes it can find as text in your source, so
          building <Code>{"`md:grid-cols-${n}`"}</Code> at runtime silently fails. Kairos never does that. Each prop has a table
          of literal classes, one per breakpoint (<Code>md:grid-cols-(--k-cols-md)</Code>), and the value travels as a CSS
          variable on the element (<Code>--k-cols-md: repeat(2, minmax(0, 1fr))</Code>). Tailwind sees every class at build
          time, any value works at any breakpoint, and only the breakpoints you use add a class.
        </p>
      </Section>

      <Section id="grid" title="The grid">
        <p>
          <Code>Grid</Code> takes 1 to 12 equal columns per breakpoint, and <Code>GridItem</Code> spans and starts per
          breakpoint. Columns are <Code>minmax(0, 1fr)</Code>, so long words and wide tables never push a column wider than
          its share. For a classic page, use 12 columns and spans; for collections, give the number of columns per
          breakpoint, or let <Code>minItemWidth</Code> fit as many as the space allows.
        </p>
        <div className="grid gap-2" aria-hidden="true">
          {spans.map((row) => (
            <Grid key={row.label} cols={12} gap={2}>
              {row.cells.map((span, i) => (
                <GridItem key={i} span={span} className="flex h-9 items-center justify-center rounded-lg border border-border font-mono text-caption text-muted-foreground">
                  {span}
                </GridItem>
              ))}
            </Grid>
          ))}
        </div>
        <CodeBlock code={gridExample} />
        <p>
          Placement never changes the order of the source. Keep the DOM in reading order: keyboard focus and screen readers
          follow the source, not the picture.
        </p>
      </Section>

      <Section id="sticky" title="Sticky and scrolling">
        <p>
          Long pages keep a few things in view: the site header, a table of contents, filters, an order summary, a pay bar
          on a phone. Kairos has three ways to do it, all built on <Code>position: sticky</Code>, so nothing is measured in
          JavaScript and nothing jumps.
        </p>
        <ul className="grid list-disc gap-2 pl-5">
          <li>
            <Code>GridItem sticky</Code> pins a column of your own grid. It is responsive (<Code>{"sticky={{ base: false, lg: true }}"}</Code>),
            so the column only sticks where it sits beside the main one, and it aligns to the start of its row so it is
            only as tall as its content. <Code>stickyScroll</Code> lets a tall column scroll on its own.
          </li>
          <li>
            <Code>Sticky</Code> pins anything else, to the top or the bottom, and sets <Code>data-stuck</Code> while pinned so
            you can add a shadow or a border only then.
          </li>
          <li>
            <Code>StickySidebarLayout</Code> is the whole pattern: main plus a sticky aside on the 12-column grid, moving
            above, below or into a sheet on narrow widths.
          </li>
        </ul>
        <div aria-hidden="true" className="h-72 overflow-y-auto overscroll-contain rounded-3xl border border-border bg-card p-4 @container">
          <Grid cols={{ base: 1, "@lg": 12 }} gap={3}>
            <GridItem span={{ base: "full", "@lg": 8 }} className="grid gap-2">
              <Sticky top={0} offset="none" className="rounded-full border border-border bg-card px-4 py-2 text-body-sm font-semibold data-stuck:shadow-sm">
                Sticky filter bar
              </Sticky>
              {Array.from({ length: 10 }, (_, i) => (
                <div key={i} className="h-12 rounded-xl bg-foreground/15" />
              ))}
            </GridItem>
            <GridItem
              span={{ base: "full", "@lg": 4 }}
              sticky={{ base: false, "@lg": true }}
              offset="none"
              className="grid h-40 content-end rounded-2xl bg-foreground p-4 text-background"
            >
              <span className="font-display text-heading-3">Sticky column</span>
              <span className="text-body-sm opacity-80">Scroll the frame</span>
            </GridItem>
          </Grid>
        </div>
        <CodeBlock code={stickyExample} />
        <h3 className="font-display text-heading-4">Under the header</h3>
        <p>
          A sticky <Code>SiteHeader</Code> (or an <Code>AppShell</Code>) publishes its height as{" "}
          <Code>--kairos-header-height</Code> on its scroll root. Every sticky part adds it to its own <Code>top</Code> by
          default (<Code>offset=&quot;header&quot;</Code>), so pinned things sit under the header instead of behind it. With{" "}
          <Code>hideOnScroll</Code> the header slides away on the way down and the variable drops to 0, so pinned things move
          up into the space; under reduced motion the header simply stays put.
        </p>
        <CodeBlock code={headerExample} />
        <p>
          Two rules keep it usable. Sticky only works inside its nearest scrolling ancestor and never under{" "}
          <Code>overflow: hidden</Code>. And keep pinned things short: together they should not cover more than a quarter of a
          phone screen, and a focused element must never end up hidden beneath them (WCAG 2.4.11).
        </p>
      </Section>

      <Section id="spacing" title="Spacing scale">
        <p>
          Spacing is a single unit, <Code>--spacing</Code>, multiplied by a step. Step 4 is 1rem at the default density.
          Layout props take the step as a number (<Code>{"gap={4}"}</Code>, the same as <Code>gap-4</Code>), or any CSS
          length when you need one. Because everything is a multiple of the unit, <Code>data-density</Code> on any element
          rescales the whole subtree: compact for dense tools, spacious for reading.
        </p>
        <DataTable
          caption="Spacing steps at each density"
          head={["Step", "compact", "comfortable", "spacious", "Typical use"]}
          widths={["12%", "16%", "18%", "16%", "38%"]}
          rows={steps.map((step) => [
            <span key={step} className="flex items-center gap-3">
              <span className="font-mono tabular-nums">{step}</span>
              <span aria-hidden="true" className="h-px bg-foreground" style={{ width: `calc(var(--spacing) * ${Math.min(step, 16)})` }} />
            </span>,
            `${+(step * density.compact * 16).toFixed(1)}px`,
            `${+(step * density.comfortable * 16).toFixed(1)}px`,
            `${+(step * density.spacious * 16).toFixed(1)}px`,
            use[step] ?? "",
          ])}
        />
      </Section>

      <Section id="rhythm" title="Vertical rhythm">
        <p>
          Pages are bands. <Code>Section</Code> gives every band the same block padding, stepping up at <Code>md</Code> so
          a phone does not spend its height on whitespace: <Code>sm</Code> 32 → 40px, <Code>md</Code> 48 → 64px,{" "}
          <Code>lg</Code> 64 → 96px (default), <Code>xl</Code> 96 → 128px. Inside a band, Stack gaps carry the rhythm; long-form
          text inside <Code>Prose</Code> uses em-based margins so its rhythm scales with its size.
        </p>
      </Section>

      <Section id="choosing" title="Choosing a primitive">
        <DataTable
          caption="Which layout component to use"
          head={["You need", "Use"]}
          widths={["60%", "40%"]}
          rows={[
            ["A page column at a maximum width, with gutters", <Code key="c">Container</Code>],
            ["A band of a page with consistent padding and an optional tone", <Code key="s">Section</Code>],
            ["Siblings in one line, evenly spaced, maybe with rules between", <Code key="st">Stack / HStack</Code>],
            ["Items of different widths that wrap: tags, chips, buttons", <Code key="cl">Cluster</Code>],
            ["Rows and columns: page grids, dashboards, product grids", <Code key="g">Grid / GridItem</Code>],
            ["Raw flexbox control: grow, shrink, basis", <Code key="f">Flex / FlexItem</Code>],
            ["Something in the middle of a box or the screen", <Code key="ce">Center</Code>],
            ["Header, sidebar, main and aside for an app", <Code key="a">AppShell</Code>],
            ["A list beside the selected item", <Code key="sv">SplitView</Code>],
            ["Content with a sticky table of contents, filters or summary", <Code key="ssl">StickySidebarLayout</Code>],
            ["One thing that stays in view while the rest scrolls", <Code key="st2">Sticky</Code>],
          ]}
        />
      </Section>

      <Pager href="/docs/foundations/layout" />
    </article>
  );
}
