/**
 * @kairos-ds/ui/code: Code highlighting (Shiki) and Markdown (react-markdown, remark-gfm).
 * Optional entry: install its peers first.
 *
 *   npm i shiki react-markdown remark-gfm
 *
 * Kept out of the root entry so `@kairos-ds/ui` installs and bundles without them.
 */
export * from "./components/code-block.tsx";
export * from "./components/markdown.tsx";
export * from "./components/markdown-editor.tsx";
