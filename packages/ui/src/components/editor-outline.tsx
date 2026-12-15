"use client";

import * as React from "react";
import type { Editor } from "@tiptap/react";
import { TriangleAlert } from "lucide-react";
import { cn } from "../lib/cn.ts";
import { useEditorFromProps, useEditorSelector } from "./rich-text-editor.tsx";
import { formatNumber } from "../lib/format.ts";
import { useLocale } from "./locale-provider.tsx";


export interface OutlineHeading {
  /** Document position (editor) or any id. */
  id: string | number;
  level: number;
  text: string;
}

/** Headings of an editor document, with their positions. */
export function getEditorHeadings(editor: Editor): OutlineHeading[] {
  const out: OutlineHeading[] = [];
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name === "heading")
      out.push({
        id: pos,
        level: Number(node.attrs.level ?? 2),
        text: node.textContent,
      });
    return node.isBlock && node.type.name !== "heading";
  });
  return out;
}

export interface EditorOutlineLabels {
  /** Title above the list and the nav's name. The title and aria-label props win. */
  title: string;
  empty: string;
  emptyHeading: string;
  /** Tooltip on a skipped level; levels are formatted in the locale. */
  skips: (from: string, to: string) => string;
  /** Screen-reader text after a heading that skips a level. */
  skipsLevel: string;
}

export const defaultEditorOutlineLabels: EditorOutlineLabels = {
  title: "Outline",
  empty: "Headings you add appear here.",
  emptyHeading: "Empty heading",
  skips: (from, to) => `Skips from heading ${from} to ${to}`,
  skipsLevel: ", skips a heading level",
};

export interface EditorOutlineProps
  extends Omit<React.ComponentProps<"nav">, "onSelect" | "title"> {
  /** Live from this editor (or the one in context). */
  editor?: Editor | null;
  /** Or a fixed list of headings. */
  headings?: readonly OutlineHeading[];
  /** Called when a heading is chosen. With an editor, the caret moves there and it scrolls into view first. */
  onNavigate?: (heading: OutlineHeading) => void;
  /** Title above the list. Default "Outline". `null` for none. */
  title?: React.ReactNode;
  /** Flag headings that skip a level (H2 then H4). Default true. */
  warnSkippedLevels?: boolean;
  /** Every string, for translation. Defaults in defaultEditorOutlineLabels. */
  labels?: Partial<EditorOutlineLabels>;
}

/**
 * The document's headings while writing: click to jump, the heading under
 * the caret is marked, and skipped levels are flagged because they confuse
 * screen-reader navigation.
 */
export function EditorOutline({
  editor: editorProp,
  headings: headingsProp,
  onNavigate,
  title: titleProp,
  warnSkippedLevels = true,
  labels,
  className,
  "aria-label": ariaLabel,
  ...props
}: EditorOutlineProps) {
  const t = { ...defaultEditorOutlineLabels, ...labels };
  const title = titleProp === undefined ? t.title : titleProp;
  const { locale } = useLocale();
  const editor = useEditorFromProps(editorProp);
  const live = useEditorSelector(
    editor,
    (e) => {
      const hs = getEditorHeadings(e);
      const from = e.state.selection.from;
      const active =
        [...hs].reverse().find((h) => Number(h.id) <= from)?.id ?? null;
      return { hs, active };
    },
    { hs: [] as OutlineHeading[], active: null as string | number | null }
  );
  const headings = headingsProp ?? live.hs;
  const active = headingsProp ? null : live.active;
  const minLevel = headings.reduce((m, h) => Math.min(m, h.level), 6);

  const go = (h: OutlineHeading) => {
    if (editor && !headingsProp) {
      const pos = Number(h.id);
      editor
        .chain()
        .focus()
        .setTextSelection(pos + 1)
        .run();
      const dom = editor.view.nodeDOM(pos);
      if (dom instanceof HTMLElement)
        dom.scrollIntoView({ block: "start", behavior: "smooth" });
    }
    onNavigate?.(h);
  };

  return (
    <nav
      data-slot="editor-outline"
      aria-label={ariaLabel ?? t.title}
      className={cn("grid min-w-0 content-start gap-2", className)}
      {...props}
    >
      {title !== null ? (
        <p className="px-2 text-caption font-semibold text-muted-foreground">
          {title}
        </p>
      ) : null}
      {headings.length === 0 ? (
        <p
          data-slot="editor-outline-empty"
          className="px-2 text-body-sm text-muted-foreground"
        >
          {t.empty}
        </p>
      ) : (
        <ol className="grid gap-0.5">
          {headings.map((h, i) => {
            const prev = headings[i - 1];
            const skipped =
              warnSkippedLevels &&
              (prev ? h.level > prev.level + 1 : h.level > minLevel);
            const isActive = active !== null && h.id === active;
            return (
              <li
                key={`${h.id}-${i}`}
                style={{
                  paddingInlineStart: `${(h.level - minLevel) * 0.875}rem`,
                }}
              >
                <button
                  type="button"
                  data-slot="editor-outline-item"
                  data-level={h.level}
                  aria-current={isActive ? "location" : undefined}
                  className={cn(
                    "relative flex w-full min-w-0 items-center gap-1.5 rounded-md px-2 py-1 text-start text-body-sm text-muted-foreground pressable focus-ring",
                    "transition-colors motion-hover hover:bg-accent hover:text-foreground",
                    h.level === minLevel && "font-medium text-foreground",
                    isActive &&
                      "text-foreground before:absolute before:inset-y-1 before:-start-0.5 before:w-[3px] before:rounded-full before:bg-primary before:content-['']"
                  )}
                  onClick={() => go(h)}
                >
                  <span className="min-w-0 flex-1 truncate">
                    {h.text || (
                      <span className="text-muted-foreground">
                        {t.emptyHeading}
                      </span>
                    )}
                  </span>
                  {skipped ? (
                    <span
                      className="inline-flex shrink-0 items-center text-destructive [&_svg]:size-3.5"
                      title={t.skips(
                        formatNumber(prev?.level ?? minLevel, locale),
                        formatNumber(h.level, locale)
                      )}
                    >
                      <TriangleAlert aria-hidden strokeWidth={2} />
                      <span className="sr-only">{t.skipsLevel}</span>
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </nav>
  );
}
