import * as React from "react";
import { cn } from "../lib/cn.ts";

export interface HoneypotFieldProps extends Omit<React.ComponentProps<"input">, "type" | "tabIndex" | "autoComplete" | "aria-hidden"> {
  /** The field bots fill in. Pick a name a bot wants to complete ("website", "company"). Default "website". */
  name?: string;
  /** Its visible-to-bots label. Default "Website". */
  label?: string;
}

/**
 * A spam trap for forms: a text field people never see or reach, that bots fill in.
 * Off screen (not display:none, which many bots skip), out of the tab order and hidden
 * from assistive technology, with autofill off so a browser never fills it for a person.
 * On the server, treat a non-empty value as a bot and answer as if it went through.
 */
export function HoneypotField({ name = "website", label = "Website", className, ...props }: HoneypotFieldProps) {
  return (
    <div data-slot="honeypot-field" aria-hidden="true" className={cn("pointer-events-none absolute -start-[9999px] top-auto size-px overflow-hidden", className)}>
      <label>
        {label}
        <input type="text" name={name} tabIndex={-1} autoComplete="off" defaultValue="" {...props} />
      </label>
    </div>
  );
}
