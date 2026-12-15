import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { formatDate, lastUpdated } from "../../../lib/history";
import { pages } from "../../../lib/pages";
import { breadcrumbs, jsonLd, metadataFor } from "../../../lib/seo";
import { Code, DataTable, PageHeader, Pager, Section } from "../_components/prose";

export const metadata: Metadata = metadataFor("/docs/brand");

const B = "/brand";

/** The mark on its 26-unit grid. Colours are passed in so the page can show every variant. */
function Mark({ bar = "var(--foreground)", wedge = "var(--highlight)", quarter = "var(--sun)", className = "", style }: { bar?: string; wedge?: string; quarter?: string; className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 26 26" className={className} style={style} aria-hidden="true" focusable="false">
      <rect width="9" height="26" rx="2" fill={bar} />
      <path d="M10.5 12.5 L14 0 L26 0 Z" fill={wedge} />
      <path d="M10.5 14 A13 12 0 0 1 23.5 26 L10.5 26 Z" fill={quarter} />
    </svg>
  );
}

/** A panel that forces a theme, so the on-dark and on-light files sit on the right ground in either site theme. */
function Ground({ theme, children, className = "" }: { theme: "dark" | "light"; children: ReactNode; className?: string }) {
  return (
    <div data-theme={theme} className={`grid place-items-center rounded-2xl border border-border bg-background p-8 text-foreground ${className}`}>
      {children}
    </div>
  );
}

const colours = [
  { name: "Pine night", hex: "#051f15", token: "--background (dark)", step: "neutral-950", use: "The dark canvas and the app icon tile." },
  { name: "Mist", hex: "#eaf3ee", token: "--foreground (dark)", step: "neutral-100", use: "The bar and wordmark on dark grounds." },
  { name: "Pine ink", hex: "#0e2f23", token: "--foreground (light), --ink", step: "neutral-900", use: "The bar and wordmark on light grounds; the one-colour mark." },
  { name: "Paper", hex: "#f3f8f6", token: "--background (light)", step: "neutral-50", use: "The light canvas." },
  { name: "Bubblegum", hex: "#ff80b8", token: "--highlight", step: "kairos-400", use: "The wedge. Same in both themes." },
  { name: "Raspberry", hex: "#b71971", token: "--primary (light)", step: "kairos-600", use: "Pink actions on light pages. Not part of the mark." },
  { name: "Sun", hex: "#f7cd3a", token: "--sun", step: "sun-300", use: "The quarter circle and the kits family shape." },
  { name: "Mint tile", hex: "#cbeadb", token: "--tile (light)", step: "chronos-200", use: "A soft ground for avatars and core tiles." },
];

const logoFiles = [
  { file: "kairos-mark-on-dark", label: "Mark, on dark", dark: true },
  { file: "kairos-mark-on-light", label: "Mark, on light", dark: false },
  { file: "kairos-mark-mono-dark", label: "Mark, one colour (pine ink)", dark: false },
  { file: "kairos-mark-mono-light", label: "Mark, one colour (white)", dark: true },
  { file: "kairos-lockup-horizontal-on-dark", label: "Horizontal lockup, on dark", dark: true },
  { file: "kairos-lockup-horizontal-on-light", label: "Horizontal lockup, on light", dark: false },
  { file: "kairos-lockup-horizontal-mono-dark", label: "Horizontal lockup, one colour (pine ink)", dark: false },
  { file: "kairos-lockup-horizontal-mono-light", label: "Horizontal lockup, one colour (white)", dark: true },
  { file: "kairos-lockup-stacked-on-dark", label: "Stacked lockup, on dark", dark: true },
  { file: "kairos-lockup-stacked-on-light", label: "Stacked lockup, on light", dark: false },
  { file: "kairos-lockup-stacked-mono-dark", label: "Stacked lockup, one colour (pine ink)", dark: false },
  { file: "kairos-lockup-stacked-mono-light", label: "Stacked lockup, one colour (white)", dark: true },
  { file: "kairos-app-icon", label: "App icon (mark on a pine tile)", dark: false },
];

const iconFiles = [
  { href: "/icon.svg", label: "Favicon, SVG (scales, works on light and dark tabs)", size: "32 × 32 grid" },
  { href: "/favicon.ico", label: "Favicon, ICO", size: "16, 32, 48 px" },
  { href: "/apple-icon.png", label: "Apple touch icon", size: "180 × 180" },
  { href: `${B}/icon-192.png`, label: "PWA icon", size: "192 × 192" },
  { href: `${B}/icon-512.png`, label: "PWA icon", size: "512 × 512" },
  { href: `${B}/icon-maskable-512.png`, label: "PWA icon, maskable (mark inside the safe zone)", size: "512 × 512" },
];

const socialFiles = [
  { href: `${B}/social/avatar-pine-400.png`, label: "Avatar, pine", size: "400 × 400" },
  { href: `${B}/social/avatar-pine-1000.png`, label: "Avatar, pine", size: "1000 × 1000" },
  { href: `${B}/social/avatar-paper-400.png`, label: "Avatar, paper", size: "400 × 400" },
  { href: `${B}/social/avatar-paper-1000.png`, label: "Avatar, paper", size: "1000 × 1000" },
  { href: `${B}/social/avatar-mint-400.png`, label: "Avatar, mint", size: "400 × 400" },
  { href: `${B}/social/avatar-mint-1000.png`, label: "Avatar, mint", size: "1000 × 1000" },
  { href: `${B}/social/github-social-preview-1280x640.png`, label: "GitHub social preview", size: "1280 × 640" },
  { href: `${B}/social/x-header-1500x500.png`, label: "X header (content kept clear of the avatar)", size: "1500 × 500" },
  { href: `${B}/social/linkedin-banner-1584x396.png`, label: "LinkedIn banner", size: "1584 × 396" },
  { href: `${B}/social/readme-header-on-dark-1280x320.png`, label: "README and npm header, dark", size: "1280 × 320" },
  { href: `${B}/social/readme-header-on-light-1280x320.png`, label: "README and npm header, light", size: "1280 × 320" },
];

const misuse = [
  { label: "Don't rotate or tilt it", art: <Mark className="size-16 rotate-[-18deg]" /> },
  { label: "Don't swap or recolour the parts", art: <Mark className="size-16" wedge="var(--sun)" quarter="var(--highlight)" /> },
  { label: "Don't stretch it", art: <Mark className="size-16" style={{ transform: "scaleX(1.5)" }} /> },
  {
    label: "Don't draw it in outline",
    art: (
      <svg viewBox="-1 -1 28 28" className="size-16" aria-hidden="true">
        <rect width="9" height="26" rx="2" fill="none" stroke="currentColor" strokeWidth="1" />
        <path d="M10.5 12.5 L14 0 L26 0 Z" fill="none" stroke="currentColor" strokeWidth="1" />
        <path d="M10.5 14 A13 12 0 0 1 23.5 26 L10.5 26 Z" fill="none" stroke="currentColor" strokeWidth="1" />
      </svg>
    ),
  },
  {
    label: "Don't put the colour mark on pink or yellow",
    art: (
      <span className="grid size-20 place-items-center rounded-xl bg-highlight">
        <Mark className="size-12" bar="var(--highlight-foreground)" />
      </span>
    ),
  },
  {
    label: "Don't add effects: shadows, glows, gradients",
    art: <Mark className="size-16" style={{ filter: "drop-shadow(0 0 10px var(--highlight))" }} />,
  },
];

function Download({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} download className="inline-flex h-8 items-center rounded-full border border-input px-3 text-body-sm font-semibold text-foreground transition-colors motion-hover focus-ring hover:border-foreground">
      {children}
    </a>
  );
}

export default function BrandPage() {
  const modified = lastUpdated(...pages["/docs/brand"].sources);
  return (
    <article>
      <PageHeader
        overline="Brand"
        title="Brand"
        lead="The Kairos mark is a K built from three of its own parts. This page has the rules for using it and every file you might need: logos, favicons, avatars and banners."
      />

      <Section id="mark" title="The mark">
        <div className="grid gap-3 sm:grid-cols-2">
          <Ground theme="dark">
            <Mark className="size-28" />
          </Ground>
          <Ground theme="light">
            <Mark className="size-28" />
          </Ground>
        </div>
        <p>
          The K is a bar, a wedge and a quarter circle: the same solid shapes the components are sorted by. The bar is the
          structure, in the colour of the text. The wedge is bubblegum pink, the colour Kairos keeps for a person&apos;s
          action. The quarter circle is sun yellow, the colour of drawings. The name comes from Greek: <em>chronos</em> is
          clock time, the steady work an agent does, and <em>kairos</em> is the right moment, when a person has to decide.
          The mark is that moment: three parts that snap into one letter.
        </p>
      </Section>

      <Section id="lockups" title="Lockups">
        <p>
          The wordmark is set in Funnel Display Bold, all lowercase, tracked in by 3%, and converted to outlines so it renders
          the same everywhere. In the horizontal lockup the baseline of the word sits on the foot of the mark. Use the stacked
          lockup when the space is closer to a square.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Ground theme="dark" className="min-h-40">
            <img src={`${B}/kairos-lockup-horizontal-on-dark.svg`} alt="Kairos horizontal lockup for dark backgrounds" className="h-12 w-auto" width={174} height={48} />
          </Ground>
          <Ground theme="light" className="min-h-40">
            <img src={`${B}/kairos-lockup-horizontal-on-light.svg`} alt="Kairos horizontal lockup for light backgrounds" className="h-12 w-auto" width={174} height={48} />
          </Ground>
          <Ground theme="dark" className="min-h-56">
            <img src={`${B}/kairos-lockup-stacked-on-dark.svg`} alt="Kairos stacked lockup for dark backgrounds" className="h-28 w-auto" width={130} height={112} />
          </Ground>
          <Ground theme="light" className="min-h-56">
            <img src={`${B}/kairos-lockup-stacked-on-light.svg`} alt="Kairos stacked lockup for light backgrounds" className="h-28 w-auto" width={130} height={112} />
          </Ground>
        </div>
        <p>
          Where colour is not available (print, embossing, a single-colour UI), use the one-colour files: pine ink on light
          grounds, white on dark ones. The parts stay separated by their gaps, so the K still reads.
        </p>
      </Section>

      <Section id="clear-space" title="Clear space and minimum size">
        <div className="grid gap-3 sm:grid-cols-[auto_1fr] sm:items-center">
          <div className="grid place-items-center rounded-2xl border border-border bg-card p-6">
            {/* Clear space equals the bar width (9 of 26 units) on every side. */}
            <svg viewBox="-12 -12 50 50" className="size-48" aria-hidden="true">
              <rect x="-9" y="-9" width="44" height="44" rx="1" fill="none" stroke="var(--muted-foreground)" strokeDasharray="1.2 1.2" strokeWidth="0.4" />
              {/* Ghost bars in the margin: the unit of clear space is the bar itself. */}
              <rect x="-9" y="0" width="8" height="26" rx="2" fill="var(--foreground)" opacity="0.18" />
              <rect x="0" y="-9" width="26" height="8" rx="2" fill="var(--foreground)" opacity="0.18" />
              <text x="-4.5" y="14.5" textAnchor="middle" fontSize="4" fill="var(--muted-foreground)" fontFamily="var(--font-kairos-mono)">x</text>
              <text x="13" y="-3.2" textAnchor="middle" fontSize="4" fill="var(--muted-foreground)" fontFamily="var(--font-kairos-mono)">x</text>
              <rect width="9" height="26" rx="2" fill="var(--foreground)" />
              <path d="M10.5 12.5 L14 0 L26 0 Z" fill="var(--highlight)" />
              <path d="M10.5 14 A13 12 0 0 1 23.5 26 L10.5 26 Z" fill="var(--sun)" />
            </svg>
          </div>
          <div className="grid gap-3">
            <p>
              <strong>Clear space</strong> (<Code>x</Code> in the drawing) is the width of the bar on every side: about a third of the mark&apos;s height. Keep
              text, edges and other logos out of it. For lockups, measure from the mark&apos;s bar too.
            </p>
            <p>
              <strong>Minimum size.</strong> The mark: 16 px tall on screen (the favicon size), 5 mm in print. The horizontal
              lockup: 72 px wide. The stacked lockup: 48 px wide. Below that, use the mark alone.
            </p>
          </div>
        </div>
      </Section>

      <Section id="colour" title="Colour">
        <p>
          Every brand colour is a token in <Code>@kairos-ds/tokens</Code>. In product UI, use the semantic role, never the
          hex: the role is what keeps contrast right in both themes.
        </p>
        <DataTable
          caption="Brand colours with their tokens"
          head={["Colour", "Hex", "Token", "Where it goes"]}
          rows={colours.map((c) => [
            <span key="n" className="flex items-center gap-2.5">
              <span className="size-6 shrink-0 rounded-sm border border-border" style={{ background: c.hex }} aria-hidden="true" />
              {c.name}
            </span>,
            <code key="h" className="font-mono text-code">{c.hex}</code>,
            <span key="t" className="grid gap-0.5">
              <code className="font-mono text-code text-foreground">{c.token}</code>
              <span className="text-caption">{c.step}</span>
            </span>,
            c.use,
          ])}
        />
      </Section>

      <Section id="type" title="Type">
        <DataTable
          caption="Brand typefaces"
          head={["Face", "Sample", "Use"]}
          rows={[
            ["Funnel Display", <span key="s" className="font-display text-heading-3 text-foreground">kairos</span>, "The wordmark, titles, big numbers."],
            ["Funnel Sans", <span key="s" className="font-sans text-body text-foreground">Design system parts</span>, "Everything people read: body, labels, buttons."],
            ["DM Mono", <span key="s" className="font-mono text-code text-foreground">npx kairos-ds init</span>, "Code, commands, IDs and keys."],
          ]}
        />
        <p>All three are open source (SIL Open Font License) and on Google Fonts. Sentence case everywhere; the wordmark is the only all-lowercase line.</p>
      </Section>

      <Section id="misuse" title="Misuse">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {misuse.map((m) => (
            <li key={m.label} className="grid content-between gap-4 rounded-2xl border-2 border-dashed border-border p-5">
              <span className="grid h-24 place-items-center text-foreground">{m.art}</span>
              <span className="text-body-sm text-foreground">{m.label}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="downloads" title="Downloads">
        <p>
          Logos come as SVG (use these whenever you can) and as transparent PNG. Right-click a link and save, or click to
          download.
        </p>
        <h3 className="mt-4 font-display text-heading-4 text-foreground">Logos</h3>
        <ul className="grid gap-2">
          {logoFiles.map((f) => (
            <li key={f.file} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-3">
              <span data-theme={f.dark ? "dark" : "light"} className="grid h-14 w-24 shrink-0 place-items-center rounded-xl bg-background p-2">
                <img src={`${B}/${f.file}.svg`} alt="" className="max-h-10 w-auto max-w-20" width={80} height={40} loading="lazy" />
              </span>
              <span className="min-w-0 flex-1 text-body-sm text-foreground">{f.label}</span>
              <span className="flex gap-2">
                <Download href={`${B}/${f.file}.svg`}>SVG</Download>
                <Download href={`${B}/${f.file}.png`}>PNG</Download>
              </span>
            </li>
          ))}
        </ul>
        <h3 className="mt-6 font-display text-heading-4 text-foreground">Favicons and app icons</h3>
        <FileTable files={iconFiles} caption="Favicon and app icon files" />
        <h3 className="mt-6 font-display text-heading-4 text-foreground">Social accounts</h3>
        <p>
          Avatars keep the mark inside the centre half, so circular crops on GitHub, npm, X, LinkedIn and Bluesky never cut
          a part. Banners keep the text away from where each site puts the profile picture.
        </p>
        <FileTable files={socialFiles} caption="Social account files" />
      </Section>

      <p className="mt-16 text-caption text-muted-foreground">
        Last updated <time dateTime={modified}>{formatDate(modified)}</time>
      </p>
      <Pager href="/docs/brand" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(breadcrumbs([{ name: "Docs", path: "/docs" }, { name: "Brand", path: "/docs/brand" }]))}
      />
    </article>
  );
}

function FileTable({ files, caption }: { files: { href: string; label: string; size: string }[]; caption: string }) {
  return (
    <DataTable
      caption={caption}
      head={["File", "Size", "Download"]}
      rows={files.map((f) => [
        f.label,
        <span key="s" className="font-mono text-code tabular-nums">{f.size}</span>,
        <Download key="d" href={f.href}>{f.href.split("/").at(-1)}</Download>,
      ])}
    />
  );
}
