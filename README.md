<p align="center"><a href="https://kairos.miquelgomis.es"><img src="https://kairos.miquelgomis.es/brand/social/readme-header-on-dark-1280x320.png" alt="Kairos, a design system for products of every kind, by Miquel Gomis" width="100%"></a></p>

# Kairos

A design system for products built with AI, for Next.js.

An agent works in *chronos*, continuous time: reading, calling tools, streaming. A person works in *kairos*, the moment something needs deciding. Kairos renders the first calmly and spends its only colour on the second.

**Docs:** https://kairos.miquelgomis.es/docs

## Use it

```sh
npx kairos-ds init
npx kairos-ds add approval tool-call prompt-input
```

Or as a package: `npm i @kairos-ds/ui`, then in your global CSS:

```css
@import "tailwindcss";
@import "@kairos-ds/ui/styles.css";
```

## Packages

| Package | What it is |
| --- | --- |
| [`@kairos-ds/tokens`](packages/tokens) | OKLCH palettes with a build-time contrast gate, springs compiled to CSS, the Tailwind v4 theme and DTCG JSON. |
| [`@kairos-ds/ui`](packages/ui) | More than 380 components: core components on Radix, agent activity and human decisions, and kits for accounts, commerce, booking, reviews, marketing, status pages and the editor. Each has a machine-readable meta file. |
| [`kairos-ds`](packages/cli) | The CLI: copies components and their helpers into your app, with imports rewritten to your aliases, and runs the MCP server for coding agents. |
| [`docs`](apps/docs) | The documentation site, generated from the component manifest. |

## For agents

Every component has a Markdown twin (`/docs/components/<name>.md`), an entry in `/kairos.manifest.json` and an item in a shadcn-compatible registry (`/r/<name>.json`). Start at [`/llms.txt`](https://kairos.miquelgomis.es/llms.txt); the full reference also comes split by area (`/llms/<area>.txt`).

Connect the MCP server and the agent can search components, read their props, get the tokens and check its own code against Kairos rules. It runs locally and calls no model:

```sh
claude mcp add kairos -- npx -y kairos-ds mcp
```

## Develop

Node 24 and pnpm.

```sh
pnpm install
pnpm dev        # docs at http://localhost:3000
pnpm test
pnpm build
```

See [docs/VISION.md](docs/VISION.md) for the reasoning behind the system.

## Author

Kairos is designed and built by [Miquel Gomis](https://www.miquelgomis.es). Released under the MIT licence.
