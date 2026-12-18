"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";
import { Button } from "./button.tsx";

interface GroupContextValue {
  openId: string | null;
  setOpenId: (id: string | null) => void;
}

const GroupContext = React.createContext<GroupContextValue | null>(null);

export interface EditableFieldGroupProps extends React.ComponentProps<"div"> {
  /** The row that is open, when you control it. */
  openId?: string | null;
  onOpenIdChange?: (id: string | null) => void;
}

/**
 * A list of EditableFieldRows where only one can be open at a time: while
 * one is being edited, the other Edit buttons are disabled (Airbnb's
 * Personal info).
 */
export function EditableFieldGroup({ openId: openProp, onOpenIdChange, className, ...props }: EditableFieldGroupProps) {
  const [openState, setOpenState] = React.useState<string | null>(null);
  const openId = openProp !== undefined ? openProp : openState;
  const value = React.useMemo(
    () => ({
      openId,
      setOpenId: (id: string | null) => {
        if (openProp === undefined) setOpenState(id);
        onOpenIdChange?.(id);
      },
    }),
    [openId, openProp, onOpenIdChange],
  );
  return (
    <GroupContext value={value}>
      <div data-slot="editable-field-group" className={cn("divide-y divide-border", className)} {...props} />
    </GroupContext>
  );
}

/** Calls the render-prop children in their own component: `close` is for handlers, never for render. */
function RenderEditor({ render, close }: { render: (api: { close: () => void }) => React.ReactNode; close: () => void }) {
  return render({ close });
}

export interface EditableFieldRowProps extends Omit<React.ComponentProps<"div">, "children" | "onSubmit"> {
  /** Unique within a group. Defaults to a generated id. */
  id?: string;
  label: React.ReactNode;
  /** The current value, read-only. Empty shows `emptyText`. */
  value?: React.ReactNode;
  /** Default labels.notProvided ("Not provided"). */
  emptyText?: string;
  /** Shown under the label while editing: why we need it, who sees it. */
  description?: React.ReactNode;
  /** The editor. A function receives `close` for editors that save themselves. */
  children?: React.ReactNode | ((api: { close: () => void }) => React.ReactNode);
  /** Save the editor. Return a string to show it as an error and stay open. */
  onSave?: () => void | string | Promise<void | string>;
  onCancel?: () => void;
  /** The editor holds changes. Shows an "Unsaved" note; Save is disabled until then. */
  dirty?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Cannot be edited: say why ("Contact support to change your legal name"). */
  locked?: React.ReactNode;
  saveLabel?: string;
  /** Every string, for translation: Edit, Add, Cancel, Save, Unsaved, the empty value and the saved announcement. emptyText and saveLabel win. Defaults in defaultEditableFieldRowLabels. */
  labels?: Partial<EditableFieldRowLabels>;
}

export interface EditableFieldRowLabels {
  notProvided: string;
  unsaved: string;
  edit: string;
  /** The toggle when the value is empty. */
  add: string;
  cancel: string;
  save: string;
  /** Announced after a save; `field` is the label, or labels.field when the label is not text. */
  saved: (field: string) => string;
  field: string;
  /** Shown when onSave throws without a message. */
  error: string;
}

export const defaultEditableFieldRowLabels: EditableFieldRowLabels = {
  notProvided: "Not provided",
  unsaved: "Unsaved",
  edit: "Edit",
  add: "Add",
  cancel: "Cancel",
  save: "Save",
  saved: (field) => `${field} saved.`,
  field: "Field",
  error: "Something went wrong. Try again.",
};

/**
 * One account detail that reads "Phone number · +34 6•• ••• 812 · Edit" and
 * opens in place into its editor with Save and Cancel. Focus moves into the
 * editor on open and back to Edit on close.
 */
export function EditableFieldRow({
  id: idProp,
  label,
  value,
  emptyText: emptyTextProp,
  description,
  children,
  onSave,
  onCancel,
  dirty,
  open: openProp,
  onOpenChange,
  locked,
  saveLabel: saveLabelProp,
  labels,
  className,
  ...props
}: EditableFieldRowProps) {
  const t: EditableFieldRowLabels = { ...defaultEditableFieldRowLabels, ...labels };
  const emptyText = emptyTextProp ?? t.notProvided;
  const saveLabel = saveLabelProp ?? t.save;
  const generated = React.useId();
  const id = idProp ?? generated;
  const group = React.useContext(GroupContext);
  const [openState, setOpenState] = React.useState(false);
  const open = openProp ?? (group ? group.openId === id : openState);
  const blocked = !!group && group.openId !== null && group.openId !== id;
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const editorRef = React.useRef<HTMLDivElement>(null);
  const editRef = React.useRef<HTMLButtonElement>(null);
  const labelId = `${id}-label`;
  const empty = value == null || value === "";

  const setOpen = (next: boolean) => {
    if (openProp === undefined) {
      if (group) group.setOpenId(next ? id : null);
      else setOpenState(next);
    }
    onOpenChange?.(next);
    setError(null);
    if (next) {
      requestAnimationFrame(() => editorRef.current?.querySelector<HTMLElement>("input, select, textarea, button, [tabindex]:not([tabindex='-1'])")?.focus());
    } else {
      requestAnimationFrame(() => editRef.current?.focus());
    }
  };

  const save = async () => {
    if (!onSave) return setOpen(false);
    setPending(true);
    setError(null);
    try {
      const result = await onSave();
      if (typeof result === "string" && result) {
        setError(result);
        announce(result, "assertive");
      } else {
        announce(t.saved(typeof label === "string" ? label : t.field));
        setOpen(false);
      }
    } catch (cause) {
      // The editor stays open and says why.
      const message = cause instanceof Error && cause.message ? cause.message : t.error;
      setError(message);
      announce(message, "assertive");
    } finally {
      setPending(false);
    }
  };

  const cancel = () => {
    onCancel?.();
    setOpen(false);
  };

  return (
    <div
      data-slot="editable-field-row"
      data-state={open ? "editing" : "reading"}
      data-dirty={dirty || undefined}
      className={cn("grid gap-3 py-5", blocked && "opacity-60", className)}
      {...props}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="grid min-w-0 gap-1">
          <p id={labelId} className="flex flex-wrap items-center gap-2 text-label">
            {label}
            {dirty && open ? <span className="rounded-full bg-highlight px-2 text-caption font-semibold text-highlight-foreground">{t.unsaved}</span> : null}
          </p>
          {open ? (
            description ? <p className="text-body-sm text-pretty text-muted-foreground">{description}</p> : null
          ) : (
            <p data-slot="editable-field-value" className="text-body-sm break-words text-muted-foreground">
              {empty ? emptyText : value}
            </p>
          )}
          {!open && locked ? <p className="text-caption text-muted-foreground">{locked}</p> : null}
        </div>
        {!locked ? (
          <Button
            ref={editRef}
            type="button"
            variant="link"
            data-slot="editable-field-toggle"
            aria-expanded={open}
            aria-controls={open ? `${id}-editor` : undefined}
            aria-describedby={labelId}
            disabled={blocked}
            onClick={() => (open ? cancel() : setOpen(true))}
            className="shrink-0 text-body-sm"
          >
            {open ? t.cancel : empty ? t.add : t.edit}
          </Button>
        ) : null}
      </div>
      {open ? (
        <form
          id={`${id}-editor`}
          data-slot="editable-field-editor"
          aria-labelledby={labelId}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !event.defaultPrevented) {
              event.preventDefault();
              cancel();
            }
          }}
          className="grid animate-enter-content gap-4"
        >
          <div ref={editorRef} className="grid gap-3">
            {typeof children === "function" ? <RenderEditor render={children} close={() => setOpen(false)} /> : children}
          </div>
          {error ? <p role="alert" className="text-body-sm text-destructive">{error}</p> : null}
          {onSave ? (
            <div className="flex">
              <Button type="submit" pending={pending} disabled={dirty === false}>
                {saveLabel}
              </Button>
            </div>
          ) : null}
        </form>
      ) : null}
    </div>
  );
}
