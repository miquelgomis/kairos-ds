"use client";

import * as React from "react";
import { Label as LabelPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { iconHost, iconHostSm } from "./icon.tsx";

interface FieldContextValue {
  id: string;
  /** Id of the FieldLabel naming the control, when there is one. */
  labelId: string | undefined;
  /** Id of the FieldDescription, when one is rendered. */
  descriptionId: string | undefined;
  /** Id of the FieldError, when it is shown. */
  errorId: string | undefined;
  generatedLabelId: string;
  generatedDescriptionId: string;
  generatedErrorId: string;
  invalid: boolean;
  register: (part: FieldPart, id: string | undefined) => void;
  /** Id the control actually has (its own id prop wins over `id`); the label's htmlFor follows it. */
  controlId: string;
  registerControl: (id: string | undefined) => void;
}

type FieldPart = "label" | "description" | "error";
type FieldParts = Record<FieldPart, string | undefined>;

const FieldContext = React.createContext<FieldContextValue | null>(null);

/**
 * Props a control inside a Field should receive: id, aria-describedby and
 * aria-invalid, wired to the field's label, description and error.
 * Returns an empty object outside a Field.
 */
export function useFieldControl(props: {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
  "aria-label"?: string;
  "aria-labelledby"?: string;
}) {
  const field = React.useContext(FieldContext);
  // A control with its own id tells the Field, so FieldLabel's htmlFor points at it.
  const registerControl = field?.registerControl;
  const ownId = props.id;
  React.useLayoutEffect(() => {
    if (!registerControl || !ownId) return;
    registerControl(ownId);
    return () => registerControl(undefined);
  }, [registerControl, ownId]);
  if (!field) return {};
  const describedBy = [props["aria-describedby"], field.descriptionId, field.errorId]
    .filter(Boolean)
    .join(" ");
  return {
    id: props.id ?? field.id,
    // The FieldLabel names the control; an explicit aria-label or aria-labelledby wins.
    "aria-labelledby": props["aria-labelledby"] ?? (props["aria-label"] ? undefined : field.labelId),
    "aria-describedby": describedBy || undefined,
    "aria-invalid": props["aria-invalid"] ?? (field.invalid || undefined),
  };
}

const noopSubscribe = () => () => {};

function findLabelFor(id: string): HTMLLabelElement | null {
  return document.querySelector<HTMLLabelElement>(`label[for="${id.replace(/["\\]/g, "\\$&")}"]`);
}

/**
 * The id of the label naming a control that is not a labelable element (a
 * group, a slider thumb), for aria-labelledby: the Field's FieldLabel id, or
 * else a `<label for={id}>` found in the document (given an id if it has none).
 */
export function useLabelledBy(id: string | undefined, enabled: boolean): string | undefined {
  const field = React.useContext(FieldContext);
  const fromField = enabled && field?.labelId && id === field.id ? field.labelId : undefined;
  const search = id && enabled && !fromField ? id : undefined;
  // The document is read on the client only, after hydration; a label without an id gets one below.
  const found = React.useSyncExternalStore(
    noopSubscribe,
    () => {
      const label = search ? findLabelFor(search) : null;
      return label ? label.id || `${search}-label` : undefined;
    },
    () => undefined,
  );
  React.useEffect(() => {
    const label = search ? findLabelFor(search) : null;
    if (label && !label.id) label.id = `${search}-label`;
  });
  return fromField ?? (enabled ? found : undefined);
}

export interface FieldProps extends React.ComponentProps<"div"> {
  /** Marks the control invalid and shows FieldError. */
  invalid?: boolean;
}

const noParts: FieldParts = { label: undefined, description: undefined, error: undefined };

/**
 * The parts a Field renders, read from its children before anything mounts (the
 * server render and hydration): FieldLabel, FieldDescription and a shown FieldError
 * placed directly or inside plain elements and fragments. Parts inside other
 * components are not looked for (they may not render their children), so an idref
 * never points at an element missing from the HTML; they join after mount.
 */
function scanParts(node: React.ReactNode, invalid: boolean, generated: FieldParts, found: FieldParts) {
  React.Children.forEach(node, (child) => {
    if (!React.isValidElement<{ id?: string; children?: React.ReactNode }>(child)) return;
    const { id, children } = child.props;
    if (child.type === FieldLabel) found.label = id ?? generated.label;
    else if (child.type === FieldDescription) found.description = id ?? generated.description;
    else if (child.type === FieldError) {
      if (errorShown(invalid, children)) found.error = id ?? generated.error;
    } else if (typeof child.type === "string" || child.type === React.Fragment) scanParts(children, invalid, generated, found);
  });
  return found;
}

const errorShown = (invalid: boolean, children: React.ReactNode) => invalid && children != null && children !== false;

/**
 * Groups a label, a control, a description and an error, and wires their ids.
 * The ids are derived from the Field's useId, so the server HTML already carries
 * the control's aria-labelledby and aria-describedby; only parts that are
 * rendered are referenced.
 */
/** False on the server and while hydrating, true after: no state set in an effect. */
const useMounted = () => React.useSyncExternalStore(noopSubscribe, () => true, () => false);

export function Field({ className, invalid = false, children, ...props }: FieldProps) {
  const id = React.useId();
  const generated = React.useMemo<FieldParts>(
    () => ({ label: `${id}-label`, description: `${id}-description`, error: `${id}-error` }),
    [id],
  );
  // Once mounted, the parts say themselves which of them are there (layout effects, before paint).
  const [registered, setRegistered] = React.useState<FieldParts>(noParts);
  // False on the server and while hydrating; true once mounted (and from the start for later client mounts).
  const mounted = useMounted();
  const register = React.useCallback((part: FieldPart, value: string | undefined) => {
    setRegistered((prev) => (prev[part] === value ? prev : { ...prev, [part]: value }));
  }, []);
  const [ownControlId, registerControl] = React.useState<string | undefined>(undefined);
  const scanned = mounted ? null : scanParts(children, invalid, generated, { ...noParts });
  const parts = scanned ?? registered;
  const value = React.useMemo(
    () => ({
      id: `${id}-control`,
      labelId: parts.label,
      descriptionId: parts.description,
      errorId: parts.error,
      generatedLabelId: generated.label!,
      generatedDescriptionId: generated.description!,
      generatedErrorId: generated.error!,
      invalid,
      register,
      controlId: ownControlId ?? `${id}-control`,
      registerControl,
    }),
    [id, parts.label, parts.description, parts.error, generated, invalid, register, ownControlId],
  );
  return (
    <FieldContext value={value}>
      <div
        data-slot="field"
        data-invalid={invalid || undefined}
        // content-start: next to a taller field in the same row, the extra height stays below instead of stretching the control.
        className={cn("group/field grid content-start gap-1.5 data-invalid:[&_[data-slot=label]]:text-destructive", className)}
        {...props}
      >
        {children}
      </div>
    </FieldContext>
  );
}

/**
 * Hides the enclosing Field from its children. For composite controls that place
 * the Field's id, description and invalid state themselves (on a group) and hold
 * inner controls that would otherwise repeat them.
 */
export function FieldBoundary({ children }: { children?: React.ReactNode }) {
  return <FieldContext value={null}>{children}</FieldContext>;
}

export function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        "flex items-center gap-2 text-label select-none",
        iconHost,
        "peer-disabled:cursor-not-allowed peer-disabled:opacity-50 group-has-[:disabled:not(option)]/field:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

/** The field's label. Pass `id` to choose its id; the control's aria-labelledby follows it. */
export function FieldLabel({ htmlFor, id: idProp, ...props }: React.ComponentProps<typeof Label>) {
  const field = React.useContext(FieldContext);
  const id = idProp ?? field?.generatedLabelId;
  useRegister(field, "label", id);
  return <Label data-slot="field-label" id={id} htmlFor={htmlFor ?? field?.controlId} {...props} />;
}

function useRegister(field: FieldContextValue | null, part: FieldPart, id: string | undefined) {
  const register = field?.register;
  React.useLayoutEffect(() => {
    if (!register) return;
    register(part, id);
    return () => register(part, undefined);
  }, [register, part, id]);
}

export function FieldDescription({ className, id: idProp, ...props }: React.ComponentProps<"p">) {
  const field = React.useContext(FieldContext);
  const id = idProp ?? field?.generatedDescriptionId;
  useRegister(field, "description", id);
  return (
    <p
      data-slot="field-description"
      id={id}
      className={cn("text-body-sm text-muted-foreground [&_svg]:inline [&_svg]:align-[-0.125em]", iconHostSm, className)}
      {...props}
    />
  );
}

/** The error message. Renders only when the field is invalid and has content. */
export function FieldError({ className, id: idProp, children, ...props }: React.ComponentProps<"p">) {
  const field = React.useContext(FieldContext);
  const visible = errorShown(field?.invalid ?? true, children);
  const id = idProp ?? field?.generatedErrorId;
  useRegister(field, "error", visible ? id : undefined);
  if (!visible) return null;
  return (
    <p
      data-slot="field-error"
      id={id}
      className={cn("flex items-center gap-1.5 text-body-sm font-medium text-destructive animate-enter-content before:size-1.5 before:shrink-0 before:rounded-full before:bg-destructive before:content-['']", className)}
      {...props}
    >
      {children}
    </p>
  );
}
