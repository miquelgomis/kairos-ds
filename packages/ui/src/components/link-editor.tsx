"use client";

import * as React from "react";
import { Popover as PopoverPrimitive } from "radix-ui";
import type { Editor } from "@tiptap/react";
import { ExternalLink, FileText, Unlink } from "lucide-react";
import { cn } from "../lib/cn.ts";
import { Button } from "./button.tsx";
import { Checkbox } from "./checkbox.tsx";
import { Field, FieldError, FieldLabel } from "./field.tsx";
import { Input } from "./input.tsx";
import { Popover, PopoverContent } from "./popover.tsx";
import { sanitizeUrl } from "./rich-text-editor.tsx";

export interface LinkValue {
  url: string;
  text: string;
  newTab: boolean;
}

export interface LinkSuggestion {
  title: string;
  url: string;
  /** A second line: a path, a section, a date. */
  description?: string;
  icon?: React.ReactNode;
}

/** Adds https:// to bare domains and mailto: to email addresses. Returns null when it cannot be a link. */
export function normalizeLinkUrl(input: string): string | null {
  const value = input.trim();
  if (!value || /\s/.test(value)) return null;
  if (/^(\/|#|\?|\.\/|\.\.\/)/.test(value)) return value;
  // A bare host, international names included, with an optional port, then a path, query or fragment
  // ("localhost:3000", "example.com?ref=a", "münchen.de#map"). Before schemes: digits after a colon are a port.
  if (/^(localhost|[\p{L}\p{N}_-]+(\.[\p{L}\p{N}_-]+)+)(:\d+)?([/?#].*)?$/iu.test(value))
    return `https://${value}`;
  // A scheme as typed ("mailto:ana@example.com", "tel:…") goes before the bare-email guess.
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return sanitizeUrl(value);
  if (/^[^@/\s:]+@[^@/\s]+\.[\p{L}]{2,}$/iu.test(value)) return `mailto:${value}`;
  return null;
}

export interface LinkEditorLabels {
  link: string;
  /** Address placeholder with searchLinks. */
  searchPlaceholder: string;
  placeholder: string;
  invalid: string;
  required: string;
  /** Shown when searchLinks rejects. */
  searchFailed: string;
  pages: string;
  text: string;
  textPlaceholder: string;
  newTab: string;
  remove: string;
  cancel: string;
  update: string;
  add: string;
}

export const defaultLinkEditorLabels: LinkEditorLabels = {
  link: "Link",
  searchPlaceholder: "Paste a link or search pages",
  placeholder: "example.com/page",
  invalid: "Enter a full web address, like example.com/page",
  required: "Enter a web address",
  searchFailed: "Couldn't search pages. Paste the address instead.",
  pages: "Pages",
  text: "Text",
  textPlaceholder: "Shown instead of the address",
  newTab: "Open in a new tab",
  remove: "Remove link",
  cancel: "Cancel",
  update: "Update link",
  add: "Add link",
};

export interface LinkEditorProps
  extends Omit<React.ComponentProps<"form">, "onSubmit" | "defaultValue"> {
  /** The link being edited. Empty url for a new link. */
  defaultValue?: Partial<LinkValue>;
  /** Show the "Text" field. Default true. */
  showText?: boolean;
  onSubmit: (value: LinkValue) => void;
  /** Shown as "Remove link" when the selection already has one. */
  onRemove?: () => void;
  onCancel?: () => void;
  /** Search your own pages as the writer types ("pricing" → /pricing). */
  searchLinks?: (
    query: string
  ) => Promise<readonly LinkSuggestion[]> | readonly LinkSuggestion[];
  /** Every string, for translation. Defaults in defaultLinkEditorLabels. */
  labels?: Partial<LinkEditorLabels>;
}

/**
 * The fields of a link: address (validated, https:// added for bare
 * domains), text, open in a new tab, and remove. Enter applies, Escape
 * cancels. Use it inside any popover; EditorLinkPopover wires it to an editor.
 */
export function LinkEditor({
  defaultValue,
  showText = true,
  onSubmit,
  onRemove,
  onCancel,
  searchLinks,
  labels: labelsProp,
  className,
  ...props
}: LinkEditorProps) {
  const t = { ...defaultLinkEditorLabels, ...labelsProp };
  const [url, setUrl] = React.useState(defaultValue?.url ?? "");
  const [text, setText] = React.useState(defaultValue?.text ?? "");
  const [newTab, setNewTab] = React.useState(defaultValue?.newTab ?? false);
  const [error, setError] = React.useState<string | null>(null);
  const [found, setFound] = React.useState<{ query: string; items: readonly LinkSuggestion[] }>({ query: "", items: [] });
  const [searchFailed, setSearchFailed] = React.useState(false);
  const [active, setActive] = React.useState(-1);
  const listId = React.useId();
  const editing = Boolean(defaultValue?.url);

  // Only words are searched; an address (scheme, path or a dot) clears the list.
  const query = url.trim();
  const searchable = Boolean(searchLinks) && Boolean(query) && !/^[a-z]+:|^\/|\./i.test(query);
  // Suggestions belong to the query they were found for: while a new search runs, none can be picked.
  const results = searchable && found.query === query ? found.items : [];

  React.useEffect(() => {
    if (!searchLinks || !searchable) return;
    const q = query;
    let live = true;
    const t = setTimeout(async () => {
      try {
        const items = await searchLinks(q);
        if (live) {
          setFound({ query: q, items: items.slice(0, 6) });
          setSearchFailed(false);
          setActive(-1);
        }
      } catch {
        if (live) {
          setFound({ query: q, items: [] });
          setSearchFailed(true);
        }
      }
    }, 150);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [query, searchable, searchLinks]);

  const submit = (override?: LinkSuggestion) => {
    const target = override?.url ?? url;
    const normalized = normalizeLinkUrl(target);
    if (!normalized) {
      setError(
        target.trim() ? t.invalid : t.required
      );
      return;
    }
    onSubmit({
      url: normalized,
      text: text.trim() || (override?.title ?? ""),
      newTab,
    });
  };

  return (
    <form
      data-slot="link-editor"
      noValidate
      className={cn("grid gap-3", className)}
      onSubmit={(event) => {
        event.preventDefault();
        submit(active >= 0 ? results[active] : undefined);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && onCancel) {
          event.preventDefault();
          event.stopPropagation();
          onCancel();
        }
      }}
      {...props}
    >
      <Field invalid={Boolean(error)}>
        <FieldLabel>{t.link}</FieldLabel>
        <Input
          data-slot="link-editor-url"
          type="text"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          autoFocus
          placeholder={
            searchLinks ? t.searchPlaceholder : t.placeholder
          }
          value={url}
          role={searchLinks ? "combobox" : undefined}
          aria-expanded={searchLinks ? results.length > 0 : undefined}
          aria-controls={searchLinks && results.length ? listId : undefined}
          aria-autocomplete={searchLinks ? "list" : undefined}
          aria-activedescendant={
            active >= 0 ? `${listId}-${active}` : undefined
          }
          onChange={(event) => {
            setUrl(event.target.value);
            setError(null);
          }}
          onKeyDown={(event) => {
            if (!results.length) return;
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActive((i) => (i + 1) % results.length);
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((i) => (i <= 0 ? results.length - 1 : i - 1));
            }
          }}
        />
        <FieldError>{error}</FieldError>
        {searchFailed && searchable && !error ? (
          <p role="status" className="text-body-sm text-muted-foreground">
            {t.searchFailed}
          </p>
        ) : null}
        {results.length ? (
          <ul
            id={listId}
            role="listbox"
            aria-label={t.pages}
            data-slot="link-editor-results"
            className="-mx-1 grid gap-0.5"
          >
            {results.map((r, i) => (
              <li
                key={r.url}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                data-highlighted={i === active ? "" : undefined}
                className="flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-body-sm data-highlighted:bg-accent hover:bg-accent [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => submit(r)}
              >
                {r.icon ?? <FileText aria-hidden strokeWidth={1.75} />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{r.title}</span>
                  <span className="block truncate text-caption text-muted-foreground">
                    {r.description ?? r.url}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </Field>
      {showText ? (
        <Field>
          <FieldLabel>{t.text}</FieldLabel>
          <Input
            data-slot="link-editor-text"
            value={text}
            placeholder={t.textPlaceholder}
            onChange={(event) => setText(event.target.value)}
          />
        </Field>
      ) : null}
      <label className="flex items-center gap-2 text-body-sm">
        <Checkbox
          data-slot="link-editor-new-tab"
          checked={newTab}
          onCheckedChange={(v) => setNewTab(v === true)}
        />
        {t.newTab}
        <ExternalLink
          aria-hidden
          strokeWidth={1.75}
          className="size-3.5 text-muted-foreground"
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        {onRemove && editing ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="-ms-2 text-destructive"
            onClick={onRemove}
          >
            <Unlink aria-hidden strokeWidth={1.75} />
            {t.remove}
          </Button>
        ) : null}
        <span className="flex-1" />
        {onCancel ? (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            {t.cancel}
          </Button>
        ) : null}
        <Button type="submit" size="sm">
          {editing ? t.update : t.add}
        </Button>
      </div>
    </form>
  );
}

export interface EditorLinkPopoverProps {
  editor: Editor;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  searchLinks?: LinkEditorProps["searchLinks"];
  /** Strings of the link form. Defaults in defaultLinkEditorLabels. */
  labels?: Partial<LinkEditorLabels>;
}

/** LinkEditor anchored to the selection. EditorRoot mounts it; Mod+K, the toolbar and the bubble menu open it. */
export function EditorLinkPopover({
  editor,
  open,
  onOpenChange,
  searchLinks,
  labels,
}: EditorLinkPopoverProps) {
  const anchor = React.useRef<{ getBoundingClientRect: () => DOMRect }>({
    getBoundingClientRect: () => new DOMRect(),
  });
  const [initial, setInitial] = React.useState<Partial<LinkValue>>({});
  const range = React.useRef({ from: 0, to: 0 });
  const selected = React.useRef<Partial<LinkValue>>({});

  // Opening reads the selection from the editor (an external system) before paint: the range
  // and anchor for positioning, and the link already there to prefill the form.
  React.useLayoutEffect(() => {
    if (!open) return;
    const { state, view } = editor;
    let { from, to } = state.selection;
    const href = editor.getAttributes("link").href as string | undefined;
    if (href) {
      editor.commands.extendMarkRange("link");
      ({ from, to } = editor.state.selection);
    }
    range.current = { from, to };
    const start = view.coordsAtPos(from);
    const end = view.coordsAtPos(to);
    anchor.current = {
      getBoundingClientRect: () =>
        new DOMRect(
          Math.min(start.left, end.left),
          start.top,
          Math.max(1, Math.abs(end.right - start.left)),
          end.bottom - start.top
        ),
    };
    selected.current = {
      url: href ?? "",
      text: editor.state.doc.textBetween(from, to, " "),
      newTab: editor.getAttributes("link").target === "_blank",
    };
    setInitial(selected.current);
  }, [open, editor]);

  const close = () => {
    onOpenChange(false);
    requestAnimationFrame(() => editor.commands.focus());
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => (next ? onOpenChange(true) : close())}
    >
      <PopoverPrimitive.Anchor virtualRef={anchor} />
      {open ? (
        <PopoverContent
          data-slot="editor-link-popover"
          side="bottom"
          align="start"
          className="w-[min(22rem,calc(100vw-1rem))]"
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <LinkEditor
            key={`${initial.url}|${initial.text}`}
            defaultValue={initial}
            searchLinks={searchLinks}
            labels={labels}
            onCancel={close}

            onRemove={() => {
              editor
                .chain()
                .focus()
                .setTextSelection(range.current)
                .unsetLink()
                .run();
              onOpenChange(false);
            }}
            onSubmit={({ url, text, newTab }) => {
              const { from, to } = range.current;
              const current = editor.state.doc.textBetween(from, to, " ");
              const label = text || current || url;
              const attrs = { href: url, target: newTab ? "_blank" : null };
              const chain = editor
                .chain()
                .focus()
                .setTextSelection({ from, to });
              if (label !== current) {
                chain
                  .insertContent({
                    type: "text",
                    text: label,
                    marks: [{ type: "link", attrs }],
                  })
                  .setTextSelection(from + label.length)
                  .unsetMark("link")
                  .run();
              } else {
                chain
                  .extendMarkRange("link")
                  .setLink(attrs)
                  .setTextSelection(to)
                  .run();
              }
              onOpenChange(false);
            }}
          />
        </PopoverContent>
      ) : null}
    </Popover>
  );
}
