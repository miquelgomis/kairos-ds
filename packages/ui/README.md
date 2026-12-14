<p align="center"><a href="https://kairos.miquelgomis.es"><img src="https://kairos.miquelgomis.es/brand/social/readme-header-on-dark-1280x320.png" alt="Kairos, a design system for products of every kind, by Miquel Gomis" width="100%"></a></p>

# @kairos-ds/ui

The components of [Kairos](https://kairos.miquelgomis.es), more than 380 of them:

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

Requires React 19 and Tailwind CSS v4. Prefer owning the source? Use the CLI: `npx kairos-ds add approval`.

Every component ships a machine-readable description in `@kairos-ds/ui/manifest.json` and a shadcn registry item in `@kairos-ds/ui/registry/<name>.json`.

Docs: https://kairos.miquelgomis.es/docs

## Author

Kairos is designed and built by [Miquel Gomis](https://www.miquelgomis.es). Released under the MIT licence.
