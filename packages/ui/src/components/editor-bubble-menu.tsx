"use client";

import * as React from "react";
import { Toolbar as ToolbarPrimitive } from "radix-ui";
import { NodeSelection } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { Table as TableIcon } from "lucide-react";
import { cn } from "../lib/cn.ts";
import { popoverSurface } from "../lib/surface.ts";
import { toggleVariants } from "./toggle.tsx";
import { TooltipProvider } from "./tooltip.tsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./dropdown-menu.tsx";
import {
  EditorBlockTypeMenu,
  EditorToolbarButton,
  type EditorToolbarItem,
  type EditorToolbarLabels,
} from "./editor-toolbar.tsx";
import {
  commandAllowed,
  useEditorFromProps,
  useEditorSelector,
  useRichTextEditorContext,
} from "./rich-text-editor.tsx";

export interface EditorTableMenuLabels {
  table: string;
  addRowAbove: string;
  addRowBelow: string;
  addColumnLeft: string;
  addColumnRight: string;
  toggleHeaderRow: string;
  deleteRow: string;
  deleteColumn: string;
  deleteTable: string;
}

export const defaultEditorTableMenuLabels: EditorTableMenuLabels = {
  table: "Table",
  addRowAbove: "Add row above",
  addRowBelow: "Add row below",
  addColumnLeft: "Add column left",
  addColumnRight: "Add column right",
  toggleHeaderRow: "Toggle header row",
  deleteRow: "Delete row",
  deleteColumn: "Delete column",
  deleteTable: "Delete table",
};

export interface EditorBubbleMenuLabels {
  toolbar: string;
  /** The "Turn into" menu (EditorToolbarLabels blockType and turnInto). */
  blockType?: Partial<EditorToolbarLabels>;
  table?: Partial<EditorTableMenuLabels>;
}

export const defaultEditorBubbleMenuLabels: EditorBubbleMenuLabels = {
  toolbar: "Selection formatting",
};

export interface EditorBubbleMenuProps
  extends Omit<React.ComponentProps<"div">, "children"> {
  editor?: Editor | null;
  /** Commands shown, in order. Default marks and link. */
  items?: readonly EditorToolbarItem[];
  /** Show "Turn into" first. Default true. */
  blockType?: boolean;
  /** Extra controls after the built-in ones (a "Comment" button, an AI action). */
  children?: React.ReactNode;
  /** Strings of the menu, for translation. Command names come from the editor's commands. Defaults in defaultEditorBubbleMenuLabels. */
  labels?: Partial<EditorBubbleMenuLabels>;
}

const defaultItems: readonly EditorToolbarItem[] = [
  "bold",
  "italic",
  "underline",
  "strike",
  "code",
  "link",
];

/**
 * The formatting popup over a text selection. Alt+F10 moves focus into it
 * from the text; Escape returns to the text. Inside a table it adds row and
 * column actions.
 */
export function EditorBubbleMenu({
  editor: editorProp,
  items = defaultItems,
  blockType = true,
  className,
  children,
  labels: labelsProp,
  ...props
}: EditorBubbleMenuProps) {
  const t = { ...defaultEditorBubbleMenuLabels, ...labelsProp };
  const editor = useEditorFromProps(editorProp);
  const { features, linkEditorOpen } = useRichTextEditorContext();
  const ref = React.useRef<HTMLDivElement>(null);
  const inTable = useEditorSelector(editor, (e) => e.isActive("table"), false);
  const openRef = React.useRef(linkEditorOpen);
  React.useLayoutEffect(() => {
    openRef.current = linkEditorOpen;
  });

  React.useEffect(() => {
    if (!editor) return;
    const dom = editor.view.dom;
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey && event.key === "F10") {
        const first = ref.current?.querySelector<HTMLElement>(
          "button:not([disabled])"
        );
        if (first && ref.current?.offsetParent !== null) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    dom.addEventListener("keydown", onKey);
    return () => dom.removeEventListener("keydown", onKey);
  }, [editor]);

  if (!editor) return null;
  const visible = items.filter(
    (it) => typeof it !== "string" || commandAllowed(it, features)
  );

  return (
    <BubbleMenu
      editor={editor}
      ref={ref}
      data-slot="editor-bubble-menu"
      className={cn(popoverSurface, "z-40 max-w-[calc(100vw-1rem)]", className)}
      options={{
        placement: "top",
        offset: 8,
        flip: true,
        shift: { padding: 8 },
      }}
      shouldShow={({ editor: e, state, from, to }) => {
        if (!e.isEditable || openRef.current) return false;
        if (state.selection instanceof NodeSelection) return false;
        if (e.isActive("codeBlock")) return false;
        const hasText =
          from !== to && state.doc.textBetween(from, to, " ").trim().length > 0;
        return (
          hasText ||
          (e.isActive("table") &&
            e.state.selection.constructor.name === "CellSelection")
        );
      }}
      {...props}
    >
      <TooltipProvider delayDuration={400}>
        <ToolbarPrimitive.Root
          aria-label={t.toolbar}
          className="flex items-center gap-0.5 overflow-x-auto p-1"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              editor.commands.focus();
            }
          }}
        >
          {blockType ? (
            <>
              <EditorBlockTypeMenu editor={editor} labels={t.blockType} />
              <ToolbarPrimitive.Separator className="mx-0.5 h-5 w-px shrink-0 bg-border" />
            </>
          ) : null}
          {visible.map((item) => (
            <EditorToolbarButton
              key={typeof item === "string" ? item : item.id}
              command={item}
              editor={editor}
            />
          ))}
          {inTable && features.table ? (
            <>
              <ToolbarPrimitive.Separator className="mx-0.5 h-5 w-px shrink-0 bg-border" />
              <EditorTableMenu editor={editor} labels={t.table} />
            </>
          ) : null}
          {children}
        </ToolbarPrimitive.Root>
      </TooltipProvider>
    </BubbleMenu>
  );
}

/** Row, column and header actions for the table under the caret. */
export function EditorTableMenu({
  editor: editorProp,
  labels,
}: {
  editor?: Editor | null;
  /** Every string, for translation. Defaults in defaultEditorTableMenuLabels. */
  labels?: Partial<EditorTableMenuLabels>;
}) {
  const editor = useEditorFromProps(editorProp);
  const t = { ...defaultEditorTableMenuLabels, ...labels };
  if (!editor) return null;
  const run = (
    fn: (c: ReturnType<Editor["chain"]>) => ReturnType<Editor["chain"]>
  ) => fn(editor.chain().focus()).run();
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <ToolbarPrimitive.Button
          type="button"
          data-slot="editor-table-menu"
          className={cn(toggleVariants({ size: "sm" }), "gap-1 px-2")}
          onMouseDown={(event) => event.preventDefault()}
        >
          <TableIcon aria-hidden strokeWidth={1.75} />
          <span>{t.table}</span>
        </ToolbarPrimitive.Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-52">
        <DropdownMenuItem onSelect={() => run((c) => c.addRowBefore())}>
          {t.addRowAbove}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => run((c) => c.addRowAfter())}>
          {t.addRowBelow}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => run((c) => c.addColumnBefore())}>
          {t.addColumnLeft}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => run((c) => c.addColumnAfter())}>
          {t.addColumnRight}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => run((c) => c.toggleHeaderRow())}>
          {t.toggleHeaderRow}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => run((c) => c.deleteRow())}
        >
          {t.deleteRow}
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => run((c) => c.deleteColumn())}
        >
          {t.deleteColumn}
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => run((c) => c.deleteTable())}
        >
          {t.deleteTable}

        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
