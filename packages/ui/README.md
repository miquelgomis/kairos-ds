<p align="center"><a href="https://kairos.miquelgomis.es"><img src="https://kairos.miquelgomis.es/brand/social/readme-header-on-dark-1280x320.png" alt="Kairos, a design system for products of every kind, by Miquel Gomis" width="100%"></a></p>

# @kairos-ds/ui

The components of [Kairos](https://kairos.miquelgomis.es): 19 shadcn-compatible core components on Radix, and 11 components for agent activity and human decisions (Approval, ToolCall, StepList, Thinking, StreamingText, Message, PromptInput, DiffView, Citation, UsageMeter, Elapsed).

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
