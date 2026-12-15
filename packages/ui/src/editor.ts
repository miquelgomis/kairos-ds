/**
 * @kairos-ds/ui/editor: The rich text editor and its parts, built on Tiptap.
 * Optional entry: install its peers first.
 *
 *   npm i @tiptap/react @tiptap/pm @tiptap/starter-kit @tiptap/extensions @tiptap/extension-list @tiptap/extension-table @tiptap/extension-image @tiptap/extension-mention @tiptap/extension-bubble-menu @tiptap/extension-floating-menu @tiptap/suggestion
 *
 * Kept out of the root entry so `@kairos-ds/ui` installs and bundles without them.
 */
export * from "./components/rich-text-editor.tsx";
export * from "./components/editor-toolbar.tsx";
export * from "./components/editor-bubble-menu.tsx";
export * from "./components/slash-command-menu.tsx";
export * from "./components/mention-picker.tsx";
export * from "./components/link-editor.tsx";
export * from "./components/editor-image-block.tsx";
export * from "./components/embed-block.tsx";
export * from "./components/editor-outline.tsx";
export * from "./components/comment-composer-lite.tsx";
