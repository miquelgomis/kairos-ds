"use client";

/**
 * The editor plumbing that needs no Tiptap code: the context that holds the
 * nearest editor, the hooks that read it, and shortcut labels. RichTextEditor
 * fills the context; WordCount and MarkdownEditor read from here, so they
 * work (and bundle) without the optional Tiptap peers.
 */

import * as React from "react";

/** What the shared hooks need from an editor. A Tiptap `Editor` fits. */
export interface EditorEventSource {
  on(event: "transaction" | "update", fn: () => void): unknown;
  off(event: "transaction" | "update", fn: () => void): unknown;
  readonly isDestroyed: boolean;
}

/** Holds the nearest EditorRoot's value. rich-text-editor.tsx narrows its type. */
export const EditorContext = React.createContext<{ editor: EditorEventSource | null } | null>(null);

/** The editor passed as a prop, or the one from the nearest EditorRoot. */
export function useEditorFromContext<E extends EditorEventSource>(editor?: E | null): E | null {
  const ctx = React.useContext(EditorContext);
  return editor ?? (ctx?.editor as E | null | undefined) ?? null;
}

/** Re-render when the selection or content changes, returning `selector(editor)`. Safe with a null editor; skips renders when the result is unchanged. */
export function useEditorSelector<E extends EditorEventSource, T>(editor: E | null, selector: (editor: E) => T, fallback: T): T {
  const selectorRef = React.useRef(selector);
  selectorRef.current = selector;
  const fallbackRef = React.useRef(fallback);
  const cache = React.useRef<{ editor: E; key: string; value: T } | null>(null);
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      if (!editor) return () => {};
      editor.on("transaction", onChange);
      editor.on("update", onChange);
      return () => {
        editor.off("transaction", onChange);
        editor.off("update", onChange);
      };
    },
    [editor],
  );
  const getSnapshot = () => {
    if (!editor || editor.isDestroyed) return fallbackRef.current;
    const value = selectorRef.current(editor);
    const key = JSON.stringify(value);
    if (cache.current && cache.current.editor === editor && cache.current.key === key) return cache.current.value;
    cache.current = { editor, key, value };
    return value;
  };
  return React.useSyncExternalStore(subscribe, getSnapshot, () => fallbackRef.current);
}

function isApple(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
}

/** "⌘B" on Apple keyboards, "Ctrl+B" elsewhere. */
export function formatShortcut(keys: readonly string[]): string {
  const apple = isApple();
  const map: Record<string, string> = apple
    ? { Mod: "⌘", Alt: "⌥", Shift: "⇧", Ctrl: "⌃", Enter: "↵" }
    : { Mod: "Ctrl", Alt: "Alt", Shift: "Shift", Ctrl: "Ctrl", Enter: "Enter" };
  const parts = keys.map((k) => map[k] ?? k);
  return apple ? parts.join("") : parts.join("+");
}
