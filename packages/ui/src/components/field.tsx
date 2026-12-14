"use client";

import * as React from "react";
import { Label as LabelPrimitive } from "radix-ui";
import { cn } from "../lib/cn.ts";
import { iconHost, iconHostSm } from "./icon.tsx";

interface FieldContextValue {
  id: string;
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
export function useFieldControl(props: { id?: string; "aria-describedby"?: string; "aria-invalid"?: React.AriaAttributes["aria-invalid"] }) {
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
    "aria-describedby": describedBy || undefined,
    "aria-invalid": props["aria-invalid"] ?? (field.invalid || undefined),
  };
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
  const value = React.useMemo(
    () => ({
      id: `${id}-control`,
      descriptionId: `${id}-description`,
      errorId: `${id}-error`,
      invalid,
      hasDescription,
      hasError,
      setHasDescription,
      setHasError,
    }),
    [id, invalid, hasDescription, hasError],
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

export function FieldLabel({ htmlFor, ...props }: React.ComponentProps<typeof Label>) {
  const field = React.useContext(FieldContext);
  return <Label data-slot="field-label" htmlFor={htmlFor ?? field?.id} {...props} />;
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
