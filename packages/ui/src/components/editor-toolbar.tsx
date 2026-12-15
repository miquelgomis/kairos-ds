"use client";

import * as React from "react";
import { Toolbar as ToolbarPrimitive } from "radix-ui";
import type { Editor } from "@tiptap/react";
import { Ellipsis } from "lucide-react";
import { cn } from "../lib/cn.ts";
import { ChevronDownIcon } from "../lib/icons.tsx";
import { toggleVariants } from "./toggle.tsx";
import { Kbd } from "./kbd.tsx";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./tooltip.tsx";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "./dropdown-menu.tsx";
import {
  commandAllowed,
  editorCommands,
  formatShortcut,
  useEditorFromProps,
  useEditorSelector,
  useRichTextEditorContext,
  type EditorCommand,
  type EditorCommandId,
  type EditorFeatures,
} from "./rich-text-editor.tsx";

export type EditorToolbarItem = EditorCommandId | EditorCommand;

export interface EditorToolbarGroupSpec {
  id: string;
  /** Accessible name of the group and its heading in the overflow menu. */
  label: string;
  items: readonly EditorToolbarItem[];
}

export type EditorToolbarGroupId =
  | "marks"
  | "link"
  | "lists"
  | "blocks"
  | "insert"
  | "history";

/** Strings of the toolbar itself. Command names come from the editor's commands. */
export interface EditorToolbarLabels {
  /** Names of the default groups. */
  groups: Record<EditorToolbarGroupId, string>;
  /** The toolbar's name. The aria-label prop wins. */
  toolbar: string;
  /** The block type button: "Block type: Heading 2". */
  blockType: (current: string) => string;
  turnInto: string;
  more: string;
  /** Hidden text that sizes the block type button: the longest block name. */
  measure: string;
}

export const defaultEditorToolbarLabels: EditorToolbarLabels = {
  groups: {
    marks: "Text style",
    link: "Link",
    lists: "Lists",
    blocks: "Blocks",
    insert: "Insert",
    history: "History",
  },
  toolbar: "Formatting",
  blockType: (current) => `Block type: ${current}`,
  turnInto: "Turn into",
  more: "More formatting",
  measure: "Heading 2",
};

/** The default groups, in the order they collapse into "More" (last first). Pass group names to translate them. */
export function defaultToolbarGroups(
  names: Partial<Record<EditorToolbarGroupId, string>> = {}
): EditorToolbarGroupSpec[] {
  const n = { ...defaultEditorToolbarLabels.groups, ...names };
  return [
    {
      id: "marks",
      label: n.marks,
      items: ["bold", "italic", "underline", "strike", "code"],
    },
    { id: "link", label: n.link, items: ["link"] },
    {
      id: "lists",
      label: n.lists,
      items: ["bulletList", "orderedList", "taskList"],
    },
    {
      id: "blocks",
      label: n.blocks,
      items: ["blockquote", "codeBlock", "horizontalRule"],
    },
    { id: "insert", label: n.insert, items: ["image", "embed", "table"] },
    { id: "history", label: n.history, items: ["undo", "redo"] },
  ];
}

const resolve = (item: EditorToolbarItem): EditorCommand =>
  typeof item === "string" ? editorCommands[item] : item;

/** Block types offered by the block menu, filtered by features. */
const blockTypeIds: EditorCommandId[] = [
  "paragraph",
  "heading1",
  "heading2",
  "heading3",
  "heading4",
  "bulletList",
  "orderedList",
  "taskList",
  "blockquote",
  "codeBlock",
];

function filterGroups(
  groups: readonly EditorToolbarGroupSpec[],
  f: EditorFeatures
) {
  return groups
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (it) => typeof it !== "string" || commandAllowed(it, f)
      ),
    }))
    .filter((g) => g.items.length > 0);
}

function ariaKeys(keys?: readonly string[]) {
  if (!keys) return undefined;
  const mac = keys.map((k) => (k === "Mod" ? "Meta" : k)).join("+");
  const other = keys.map((k) => (k === "Mod" ? "Control" : k)).join("+");
  return mac === other ? mac : `${other} ${mac}`;
}

interface CommandState {
  active: Record<string, boolean>;
  disabled: Record<string, boolean>;
  block: string;
}

function useCommandState(
  editor: Editor | null,
  commands: readonly EditorCommand[]
): CommandState {
  return useEditorSelector(
    editor,
    (e) => {
      const active: Record<string, boolean> = {};
      const disabled: Record<string, boolean> = {};
      for (const c of commands) {
        active[c.id] = c.isActive?.(e) ?? false;
        disabled[c.id] = !e.isEditable || (c.isDisabled?.(e) ?? false);
      }
      const block =
        blockTypeIds
          .slice()
          .reverse()
          .find(
            (id) => editorCommands[id].isActive?.(e) && id !== "paragraph"
          ) ?? "paragraph";
      return { active, disabled, block };
    },
    { active: {}, disabled: {}, block: "paragraph" }
  );
}

const toolbarItemClasses = cn(
  toggleVariants({ size: "sm" }),
  "data-[state=on]:bg-foreground/10 data-[state=on]:text-foreground"
);

export interface EditorToolbarButtonProps
  extends Omit<
    React.ComponentProps<typeof ToolbarPrimitive.Button>,
    "children"
  > {
  command: EditorToolbarItem;
  editor?: Editor | null;
  active?: boolean;
  /** Show the label next to the icon. Default false (icon with tooltip). */
  showLabel?: boolean;
}

/** One command as a toolbar control: pressed state, tooltip with its shortcut, aria-keyshortcuts. */
export function EditorToolbarButton({
  command,
  editor: editorProp,
  active: activeProp,
  disabled: disabledProp,
  showLabel = false,
  className,
  ...props
}: EditorToolbarButtonProps) {
  const editor = useEditorFromProps(editorProp);
  const cmd = resolve(command);
  const state = useCommandState(editor, [cmd]);
  const active = activeProp ?? state.active[cmd.id] ?? false;
  const disabled = disabledProp ?? (!editor || state.disabled[cmd.id]);
  const toggles = cmd.isActive !== undefined;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <ToolbarPrimitive.Button
          type="button"
          data-slot="editor-toolbar-button"
          data-command={cmd.id}
          data-state={toggles ? (active ? "on" : "off") : undefined}
          aria-pressed={toggles ? active : undefined}
          aria-label={showLabel ? undefined : cmd.label}
          aria-keyshortcuts={ariaKeys(cmd.shortcut)}
          disabled={disabled}
          className={cn(
            toolbarItemClasses,
            !showLabel && "w-8 px-0",
            className
          )}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => editor && cmd.run(editor)}
          {...props}
        >
          {cmd.icon}
          {showLabel ? <span>{cmd.label}</span> : null}
        </ToolbarPrimitive.Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="flex items-center gap-2">
        <span>{cmd.label}</span>
        {cmd.shortcut ? (
          <Kbd className="border-background/30 bg-transparent text-background">
            {formatShortcut(cmd.shortcut)}
          </Kbd>
        ) : null}
      </TooltipContent>
    </Tooltip>
  );
}

export interface EditorBlockTypeMenuProps
  extends Omit<React.ComponentProps<"button">, "children"> {
  editor?: Editor | null;
  /** Uses blockType and turnInto. Defaults in defaultEditorToolbarLabels. */
  labels?: Partial<EditorToolbarLabels>;
}

/** "Text ▾": shows the block under the caret and turns it into another. */
export function EditorBlockTypeMenu({
  editor: editorProp,
  className,
  disabled,
  labels,
  ...props
}: EditorBlockTypeMenuProps) {
  const t = { ...defaultEditorToolbarLabels, ...labels };
  const editor = useEditorFromProps(editorProp);
  const { features } = useRichTextEditorContext();
  const ids = blockTypeIds.filter((id) => commandAllowed(id, features));
  const state = useCommandState(editor, []);
  const current =
    editorCommands[state.block as EditorCommandId] ?? editorCommands.paragraph;
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <ToolbarPrimitive.Button
          type="button"
          data-slot="editor-block-type-menu"
          aria-label={t.blockType(current.label)}
          disabled={disabled ?? !editor?.isEditable}
          className={cn(
            toolbarItemClasses,
            "w-auto justify-between gap-1.5 px-2 text-foreground",
            className
          )}
          onMouseDown={(event) => event.preventDefault()}
          {...props}
        >
          {current.icon}
          <span className="max-w-24 truncate max-sm:sr-only">
            {current.label}
          </span>
          <ChevronDownIcon className="size-3.5 text-muted-foreground" />
        </ToolbarPrimitive.Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-56"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          editor?.commands.focus();
        }}
      >
        <DropdownMenuLabel>{t.turnInto}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={current.id}
          onValueChange={(id) =>
            editor && editorCommands[id as EditorCommandId].run(editor)
          }
        >
          {ids.map((id) => {
            const c = editorCommands[id];
            return (
              <DropdownMenuRadioItem key={id} value={id} startIcon={c.icon}>
                {c.label}
                {c.markdown ? (
                  <DropdownMenuShortcut className="font-mono">
                    {c.markdown.trim()}
                  </DropdownMenuShortcut>
                ) : null}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export interface EditorToolbarProps
  extends Omit<React.ComponentProps<typeof ToolbarPrimitive.Root>, "children"> {
  editor?: Editor | null;
  /** Command groups. Default `defaultToolbarGroups()`, filtered by the editor's features. */
  groups?: readonly EditorToolbarGroupSpec[];
  /** Show the block type menu first. Default true. */
  blockType?: boolean;
  /** Pinned at the far end and never collapsed: a save status, a publish button. */
  end?: React.ReactNode;
  /** Strings of the toolbar, for translation; aria-label still wins. Defaults in defaultEditorToolbarLabels. */
  labels?: Partial<EditorToolbarLabels>;
}

/**
 * The fixed formatting bar. One tab stop, arrow keys between controls,
 * pressed states that follow the caret, shortcuts in every tooltip. Groups
 * that do not fit collapse into "More", last group first.
 */
export function EditorToolbar({
  editor: editorProp,
  groups,
  blockType = true,
  end,
  className,
  "aria-label": ariaLabelProp,
  labels,
  ...props
}: EditorToolbarProps) {
  const editor = useEditorFromProps(editorProp);
  const { features } = useRichTextEditorContext();
  const t = { ...defaultEditorToolbarLabels, ...labels };
  const ariaLabel = ariaLabelProp ?? t.toolbar;
  // Keyed on the group names' text, so a new labels object each render doesn't re-measure.
  const groupNames = JSON.stringify(t.groups);
  const resolved = React.useMemo(
    () =>
      filterGroups(
        groups ?? defaultToolbarGroups(JSON.parse(groupNames)),
        features
      ),
    [groups, features, groupNames]
  );
  const all = React.useMemo(
    () => resolved.flatMap((g) => g.items.map(resolve)),
    [resolved]
  );
  const state = useCommandState(editor, all);

  const rootRef = React.useRef<HTMLDivElement>(null);
  const measureRef = React.useRef<HTMLDivElement>(null);
  const endRef = React.useRef<HTMLDivElement>(null);
  const itemCount = all.length;
  const [visible, setVisible] = React.useState(itemCount);

  React.useLayoutEffect(() => {
    const root = rootRef.current;
    const measure = measureRef.current;
    if (!root || !measure || typeof ResizeObserver === "undefined") return;
    const compute = () => {
      const groupsW = Array.from(
        measure.querySelectorAll<HTMLElement>("[data-measure-group]")
      ).map((g) =>
        Array.from(g.children).map((el) => (el as HTMLElement).offsetWidth)
      );
      const lead =
        (measure.querySelector<HTMLElement>("[data-measure-lead]")
          ?.offsetWidth ?? 0) + 9;
      const style = getComputedStyle(root);
      const avail =
        root.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight) -
        (endRef.current?.offsetWidth ?? 0) -
        lead;
      if (groupsW.every((g) => g.every((w) => w === 0))) return;
      // Separator between groups, gap inside one.
      const cost = (gi: number, ii: number, w: number) =>
        w + (ii === 0 ? (gi > 0 ? 9 : 0) : 2);
      const total = groupsW.reduce(
        (a, g, gi) => a + g.reduce((b, w, ii) => b + cost(gi, ii, w), 0),
        0
      );
      // Leave room for "More" (and its separator) once anything collapses.
      const budget = total <= avail ? avail : avail - 44;
      let used = 0;
      let count = 0;
      outer: for (const [gi, g] of groupsW.entries()) {
        for (const [ii, w] of g.entries()) {
          if (used + cost(gi, ii, w) > budget) break outer;
          used += cost(gi, ii, w);
          count++;
        }
      }
      setVisible(count);
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(root);
    return () => ro.disconnect();
  }, [resolved, end]);

  // Split groups at the item level: a group that only partly fits keeps its
  // first items in the bar and sends the rest to "More" under its label.
  const shown: EditorToolbarGroupSpec[] = [];
  const hidden: EditorToolbarGroupSpec[] = [];
  let left = visible;
  for (const group of resolved) {
    const take = Math.max(0, Math.min(left, group.items.length));
    left -= take;
    if (take) shown.push({ ...group, items: group.items.slice(0, take) });
    if (take < group.items.length)
      hidden.push({ ...group, items: group.items.slice(take) });
  }

  return (
    <TooltipProvider delayDuration={400}>
      <ToolbarPrimitive.Root
        ref={rootRef}
        data-slot="editor-toolbar"
        aria-label={ariaLabel}
        className={cn(
          "relative flex min-w-0 items-center gap-1 overflow-hidden",
          className
        )}
        {...props}
      >
        {blockType ? (
          <>
            <EditorBlockTypeMenu editor={editor} labels={labels} />
            <ToolbarPrimitive.Separator className="mx-0.5 h-5 w-px shrink-0 bg-border" />
          </>
        ) : null}
        {shown.map((group, gi) => (
          <React.Fragment key={group.id}>
            {gi > 0 ? (
              <ToolbarPrimitive.Separator className="mx-0.5 h-5 w-px shrink-0 bg-border" />
            ) : null}
            <div
              role="group"
              aria-label={group.label}
              data-slot="editor-toolbar-group"
              className="flex shrink-0 items-center gap-0.5"
            >
              {group.items.map((item) => {
                const c = resolve(item);
                return (
                  <EditorToolbarButton
                    key={c.id}
                    command={c}
                    editor={editor}
                    active={state.active[c.id]}
                    disabled={!editor || state.disabled[c.id]}
                  />
                );
              })}
            </div>
          </React.Fragment>
        ))}
        {hidden.length ? (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <ToolbarPrimitive.Button
                type="button"
                data-slot="editor-toolbar-more"
                aria-label={t.more}
                className={cn(toolbarItemClasses, "w-8 px-0")}
                disabled={!editor}
                onMouseDown={(event) => event.preventDefault()}
              >
                <Ellipsis aria-hidden strokeWidth={1.75} />
              </ToolbarPrimitive.Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-60"
              onCloseAutoFocus={(event) => {
                event.preventDefault();
                editor?.commands.focus();
              }}
            >
              {hidden.map((group, gi) => (
                <React.Fragment key={group.id}>
                  {gi > 0 ? <DropdownMenuSeparator /> : null}
                  <DropdownMenuLabel>{group.label}</DropdownMenuLabel>
                  {group.items.map((item) => {
                    const c = resolve(item);
                    const shortcut = c.shortcut ? (
                      <DropdownMenuShortcut>
                        {formatShortcut(c.shortcut)}
                      </DropdownMenuShortcut>
                    ) : null;
                    return c.isActive ? (
                      <DropdownMenuCheckboxItem
                        key={c.id}
                        checked={state.active[c.id] ?? false}
                        disabled={state.disabled[c.id]}
                        startIcon={c.icon}
                        onSelect={() => editor && c.run(editor)}
                      >
                        {c.label}
                        {shortcut}
                      </DropdownMenuCheckboxItem>
                    ) : (
                      <DropdownMenuItem
                        key={c.id}
                        disabled={state.disabled[c.id]}
                        startIcon={c.icon}
                        onSelect={() => editor && c.run(editor)}
                      >
                        {c.label}
                        {shortcut}
                      </DropdownMenuItem>
                    );
                  })}
                </React.Fragment>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
        {end ? (
          <div
            ref={endRef}
            data-slot="editor-toolbar-end"
            className="ms-auto flex shrink-0 items-center gap-2 ps-2"
          >
            {end}
          </div>
        ) : null}
        {/* Off-screen copy used to measure each group's width. */}
        <div
          ref={measureRef}
          aria-hidden="true"
          inert
          className="pointer-events-none invisible absolute top-0 left-0 flex h-0 items-center gap-1 overflow-hidden"
        >
          {blockType ? (
            <span
              data-measure-lead
              className={cn(toolbarItemClasses, "w-auto gap-1.5 px-2")}
            >
              <span className="size-4" />
              <span className="max-sm:hidden">{t.measure}</span>

              <span className="size-3.5" />
            </span>
          ) : null}
          {resolved.map((group) => (
            <span
              key={group.id}
              data-measure-group
              className="flex shrink-0 gap-0.5"
            >
              {group.items.map((item) => (
                <span
                  key={resolve(item).id}
                  className={cn(toolbarItemClasses, "w-8 px-0")}
                />
              ))}
            </span>
          ))}
        </div>
      </ToolbarPrimitive.Root>
    </TooltipProvider>
  );
}
