"use client";

import * as React from "react";
import { cn } from "../lib/cn.ts";
import { Button, type ButtonProps } from "./button.tsx";

interface PromptInputContextValue {
  status: "idle" | "streaming";
  value: string;
  setValue: (value: string) => void;
  submit: () => void;
  stop?: () => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
}

const PromptInputContext = React.createContext<PromptInputContextValue | null>(null);

function usePromptInput(part: string) {
  const ctx = React.useContext(PromptInputContext);
  if (!ctx) throw new Error(`<${part}> must be used inside <PromptInput>`);
  return ctx;
}

export interface PromptInputProps extends Omit<React.ComponentProps<"form">, "onSubmit"> {
  /** "streaming" turns the submit button into Stop. */
  status?: "idle" | "streaming";
  /** Receives the trimmed prompt. The field clears unless you return false. */
  onSubmit: (prompt: string) => void | false;
  /** Called by the Stop button while streaming. */
  onStop?: () => void;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

/** Where a person instructs an agent. Enter sends, Shift+Enter adds a line. */
export function PromptInput({
  status = "idle",
  onSubmit,
  onStop,
  value: valueProp,
  defaultValue = "",
  onValueChange,
  className,
  children,
  ...props
}: PromptInputProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const value = valueProp ?? uncontrolled;
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const setValue = React.useCallback(
    (next: string) => {
      setUncontrolled(next);
      onValueChange?.(next);
    },
    [onValueChange],
  );
  const submit = React.useCallback(() => {
    const prompt = value.trim();
    if (!prompt || status === "streaming") return;
    if (onSubmit(prompt) !== false) setValue("");
  }, [value, status, onSubmit, setValue]);

  const ctx = React.useMemo(
    () => ({ status, value, setValue, submit, stop: onStop, textareaRef }),
    [status, value, setValue, submit, onStop],
  );

  return (
    <PromptInputContext value={ctx}>
      <form
        data-slot="prompt-input"
        data-status={status}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className={cn(
          "grid cursor-text gap-2 rounded-xl border border-input bg-card p-3 shadow-xs",
          "transition-[border-color,box-shadow] motion-hover",
          "focus-within:border-ring focus-within:outline-2 focus-within:outline-ring/30",
          className,
        )}
        onPointerDown={(event) => {
          if (event.target === event.currentTarget) {
            event.preventDefault();
            textareaRef.current?.focus();
          }
        }}
        {...props}
      >
        {children}
      </form>
    </PromptInputContext>
  );
}

export function PromptInputTextarea({
  className,
  onKeyDown,
  placeholder = "Ask, or describe a change…",
  "aria-label": ariaLabel = "Prompt",
  ...props
}: React.ComponentProps<"textarea">) {
  const { value, setValue, submit, textareaRef } = usePromptInput("PromptInputTextarea");
  return (
    <textarea
      ref={textareaRef}
      data-slot="prompt-input-textarea"
      name="prompt"
      rows={1}
      value={value}
      aria-label={ariaLabel}
      placeholder={placeholder}
      onChange={(event) => setValue(event.target.value)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
          event.preventDefault();
          submit();
        }
      }}
      className={cn(
        "field-sizing-content max-h-60 min-h-6 w-full resize-none bg-transparent px-1 text-body text-foreground outline-none placeholder:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

export function PromptInputToolbar({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="prompt-input-toolbar" className={cn("flex items-center gap-2", className)} {...props} />;
}

/** Send while idle; Stop while streaming. Stop is never disabled. */
export function PromptInputSubmit({ className, children, ...props }: ButtonProps) {
  const { status, value, stop } = usePromptInput("PromptInputSubmit");
  if (status === "streaming") {
    return (
      <Button
        data-slot="prompt-input-stop"
        type="button"
        variant="outline"
        size="sm"
        onClick={() => stop?.()}
        className={cn("ml-auto gap-1.5", className)}
        {...props}
      >
        <span aria-hidden="true" className="size-2.5 rounded-[2px] bg-current" />
        Stop
      </Button>
    );
  }
  return (
    <Button
      data-slot="prompt-input-submit"
      type="submit"
      size="sm"
      variant="secondary"
      disabled={!value.trim()}
      className={cn("ml-auto", className)}
      {...props}
    >
      {children ?? "Send"}
    </Button>
  );
}
