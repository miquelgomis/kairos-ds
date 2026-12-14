import { breakpoints, density } from "@kairos-ds/tokens";
import { Grid, GridItem, type GridSpan } from "@kairos-ds/ui";
import type { Metadata } from "next";
import { Code, DataTable, Pager, PageHeader, Section } from "../../_components/prose";
import { CodeBlock } from "../../_components/preview";

export const metadata: Metadata = { title: "Layout", alternates: { canonical: "/docs/foundations/layout" } };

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
          ]}
        />
      </Section>

      <Pager href="/docs/foundations/layout" />
    </article>
  );
}
