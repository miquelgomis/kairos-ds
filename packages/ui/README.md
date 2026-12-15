<p align="center"><a href="https://kairos.miquelgomis.es"><img src="https://kairos.miquelgomis.es/brand/social/readme-header-on-dark-1280x320.png" alt="Kairos, a design system for products of every kind, by Miquel Gomis" width="100%"></a></p>

# @kairos-ds/ui

The components of [Kairos](https://kairos.miquelgomis.es), 400 of them:

- **Core:** shadcn-compatible actions, inputs, forms, overlays, navigation, data display, charts, feedback, media, layout and typography, built on Radix.
- **Agent:** conversation, execution and trust components for agent activity and human decisions (Approval, ToolCall, StepList, Thinking, StreamingText, PromptInput, DiffView, Citation and more).
- **Kits:** account and auth, commerce, booking, reviews, marketing, status pages and a rich-text editor.

```sh
npm i @kairos-ds/ui
```

```css
@import "tailwindcss";
@import "@kairos-ds/ui/styles.css";
```

```tsx
import { Approval, ApprovalTitle, ApprovalActions, ApprovalApprove, ApprovalReject } from "@kairos-ds/ui";
```

Requires React 19, Tailwind CSS v4 and Node 20 or later. The package is ES modules only: bundlers and Next.js load it as is; a CommonJS test runner (Jest without ESM) needs Node 22.12+ for `require()` of ES modules, or Vitest. Prefer owning the source? Use the CLI: `npx kairos-ds add approval`.

## Optional features

`npm i @kairos-ds/ui` installs only what the core components need. Four features live in their own entry and use libraries you install yourself, as optional peers. The root entry never imports them, so a project that doesn't use them neither downloads nor bundles them.

| Entry | What's in it | Install first |
| --- | --- | --- |
| `@kairos-ds/ui/charts` | `ChartContainer` and the Recharts bindings, `BarChart`, `LineChart`, `AreaChart`, `RadarChart`, `ScatterChart`, `ComboChart`, `ReviewsStats`, `StatusResponseTime` | `npm i recharts` |
| `@kairos-ds/ui/editor` | `RichTextEditor`, `EditorToolbar`, `EditorBubbleMenu`, `SlashCommandMenu`, `MentionPicker`, `LinkEditor`, `EditorImageBlock`, `EmbedBlock`, `EditorOutline`, `CommentComposerLite` | `npm i @tiptap/react @tiptap/pm @tiptap/starter-kit @tiptap/extensions @tiptap/extension-list @tiptap/extension-table @tiptap/extension-mention @tiptap/extension-bubble-menu @tiptap/extension-floating-menu @tiptap/suggestion` |
| `@kairos-ds/ui/code` | `CodeBlock` (Shiki), `Markdown`, `MarkdownEditor` | `npm i shiki react-markdown remark-gfm` |
| `@kairos-ds/ui/dnd` | `SortableList`, `ReorderList`, `SortableGrid`, `Kanban`, `TransferList`, `SortableTree`, `RepeaterField`, `ImageUpload`, `PhotoManager`, `ReviewComposer`, `HumanCallComposer` | `npm i @dnd-kit/core @dnd-kit/sortable @dnd-kit/modifiers @dnd-kit/utilities` |

```tsx
import { BarChart } from "@kairos-ds/ui/charts";
import { Markdown } from "@kairos-ds/ui/code";
```

The chart kit without Recharts stays in the root entry: `Sparkline`, `DonutChart`, `PieChart`, `Gauge`, `Heatmap`, `Treemap`, `FunnelChart`, `RadialBarChart`, `BarList`, `ProgressRing`, `ChartCard`, plus the palette, formatters and `ChartFrame`. So do `WordCount` and the status page components: `IncidentUpdates` and `IncidentComposer` render a small built-in Markdown subset and take `renderMarkdown={(md) => <Markdown>{md}</Markdown>}` for the full one.

Per-component paths still work (`@kairos-ds/ui/bar-chart`), and need the same peers.

### Moving from 0.2.0

In 0.2.0 everything came from `@kairos-ds/ui` and the libraries above were installed with it. From 0.3.0, for the components listed in the table, install the peers and change the import path, for example `import { BarChart } from "@kairos-ds/ui"` becomes `import { BarChart } from "@kairos-ds/ui/charts"`. Names and props are unchanged. `useObjectUrl` and `useObjectUrls` are still exported from the root.

Every component ships a machine-readable description in `@kairos-ds/ui/manifest.json` and a shadcn registry item in `@kairos-ds/ui/registry/<name>.json`.

Docs: https://kairos.miquelgomis.es/docs

## Author

Kairos is designed and built by [Miquel Gomis](https://www.miquelgomis.es). Released under the MIT licence.
