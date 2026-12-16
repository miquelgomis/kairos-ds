<p align="center"><a href="https://kairos.miquelgomis.es"><img src="https://kairos.miquelgomis.es/brand/social/readme-header-on-dark-1280x320.png" alt="Kairos, a design system for products of every kind, by Miquel Gomis" width="100%"></a></p>

# kairos-ds

Add [Kairos](https://kairos.miquelgomis.es) components to a Next.js app as source you own.

```sh
npx kairos-ds init                       # kairos.json, theme import, cn() helper
npx kairos-ds add approval tool-call     # components and everything they need
npx kairos-ds list                       # what is available
npx kairos-ds diff approval              # your copy vs the registry
npx kairos-ds theme                      # brand colour, radius, fonts (asks you)
npx kairos-ds mcp                        # MCP server for coding agents
```

Options: `--overwrite`, `--dry-run`, `--no-install`, `--registry <url|dir>`, `--cwd <dir>`.

Files you have edited are never replaced unless you pass `--overwrite`.

## Theme

```sh
npx kairos-ds theme --primary "#2f6fed" --radius medium --font-sans "IBM Plex Sans"
```

It builds the palettes from your brand colour, checks contrast for light and dark, and writes a marked block into your global CSS (re-running replaces it). Fonts go into `app/kairos-fonts.ts` through `next/font` and get added to `<html>` in your root layout. Flags: `--preset`, `--primary`, `--neutral`, `--radius`, `--font-sans`, `--font-mono`, `--density`, `--intensity`, `--force`. With no flags it asks.

## MCP server

`kairos-ds mcp` runs a [Model Context Protocol](https://modelcontextprotocol.io) server over stdio, so a coding agent can look Kairos up instead of guessing.

```sh
claude mcp add kairos -- npx -y kairos-ds mcp
```

For Cursor, VS Code and other clients, add `{ "command": "npx", "args": ["-y", "kairos-ds", "mcp"] }` to their MCP servers.

| Tool | What it does |
| --- | --- |
| `search_components` | Finds components for a need in plain words |
| `get_component` | Import line, use and avoid, example, parts, props, keyboard and tokens of one component |
| `list_components` | Every group and its components, or one group with summaries |
| `get_tokens` | Semantic colours, type scale, radius, shadows and motion |
| `validate_code` | Checks a file: wrong import entry, names Kairos doesn't export, raw colours, fill-only tokens as text, uppercase labels, two primary buttons, unnamed icon buttons |

It reads the manifest of the `@kairos-ds/ui` installed in your project, so answers match your version; with none installed it uses the latest from the docs site (`--manifest <path|url>` picks another). In a project set up with the CLI (a `kairos.json` at or above the directory it runs in) it gives imports of your own copies (`@/components/ui/...`, `@/lib/kairos/...`), and `validate_code` checks them. Run from a monorepo root, it looks for `kairos.json` files a few levels below and gives both the npm package and the CLI imports; `--cwd apps/web` points it at one app. It calls no model and no server of ours: everything runs on your machine.

## Author

Kairos is designed and built by [Miquel Gomis](https://www.miquelgomis.es). Released under the MIT licence.
