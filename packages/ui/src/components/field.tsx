"use client";

import * as React from "react";
import { Label as LabelPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { iconHost, iconHostSm } from "./icon.tsx";

interface FieldContextValue {
  id: string;
  /** Id of the mounted FieldLabel (its own `id` prop or a generated one). */
  labelId: string | undefined;
  generatedLabelId: string;
  setLabelId: (value: string | undefined) => void;
  descriptionId: string;
  errorId: string;
  invalid: boolean;
  hasDescription: boolean;
  hasError: boolean;
  setHasDescription: (value: boolean) => void;
  setHasError: (value: boolean) => void;
}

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
  if (!field) return {};
  const describedBy = [
    props["aria-describedby"],
    field.hasDescription ? field.descriptionId : undefined,
    field.hasError ? field.errorId : undefined,
  ]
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

/** Groups a label, a control, a description and an error, and wires their ids. */
export function Field({ className, invalid = false, ...props }: FieldProps) {
  const id = React.useId();
  const [hasDescription, setHasDescription] = React.useState(false);
  const [hasError, setHasError] = React.useState(false);
  const [labelId, setLabelId] = React.useState<string>();
  const value = React.useMemo(
    () => ({
      id: `${id}-control`,
      labelId,
      generatedLabelId: `${id}-label`,
      setLabelId,
      descriptionId: `${id}-description`,
      errorId: `${id}-error`,
      invalid,
      hasDescription,
      hasError,
      setHasDescription,
      setHasError,
    }),
    [id, labelId, invalid, hasDescription, hasError],
  );
  return (
    <FieldContext value={value}>
      <div
        data-slot="field"
        data-invalid={invalid || undefined}
        className={cn("group/field grid gap-1.5 data-invalid:[&_[data-slot=label]]:text-destructive", className)}
        {...props}
      />
    </FieldContext>
  );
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
  const setLabelId = field?.setLabelId;
  React.useLayoutEffect(() => {
    setLabelId?.(id);
    return () => setLabelId?.(undefined);
  }, [setLabelId, id]);
  return <Label data-slot="field-label" id={id} htmlFor={htmlFor ?? field?.id} {...props} />;
}

export function FieldDescription({ className, id, ...props }: React.ComponentProps<"p">) {
  const field = React.useContext(FieldContext);
  const setHasDescription = field?.setHasDescription;
  React.useLayoutEffect(() => {
    setHasDescription?.(true);
    return () => setHasDescription?.(false);
  }, [setHasDescription]);
  return (
    <p
      data-slot="field-description"
      id={id ?? field?.descriptionId}
      className={cn("text-body-sm text-muted-foreground [&_svg]:inline [&_svg]:align-[-0.125em]", iconHostSm, className)}
      {...props}
    />
  );
}

/** The error message. Renders only when the field is invalid and has content. */
export function FieldError({ className, id, children, ...props }: React.ComponentProps<"p">) {
  const field = React.useContext(FieldContext);
  const visible = (field?.invalid ?? true) && children != null && children !== false;
  const setHasError = field?.setHasError;
  React.useLayoutEffect(() => {
    setHasError?.(visible);
    return () => setHasError?.(false);
  }, [setHasError, visible]);
  if (!visible) return null;
  return (
    <p
      data-slot="field-error"
      id={id ?? field?.errorId}
      className={cn("flex items-center gap-1.5 text-body-sm font-medium text-destructive animate-enter-content before:size-1.5 before:shrink-0 before:rounded-full before:bg-destructive before:content-['']", className)}
      {...props}
    >
      {children}
    </p>
  );
}
