"use client";

import * as React from "react";
import { announce } from "../lib/announce.ts";
import { cn } from "../lib/cn.ts";

export interface StreamingTextProps extends React.ComponentProps<"div"> {
  /** True while tokens are still arriving. */
  streaming: boolean;
  /**
   * Announce once when streaming ends. A string is spoken as is; true speaks
   * the element's text. Default false: most transcripts are read on demand.
   */
  announceOnComplete?: boolean | string;
}

/**
 * Text that grows as a model writes it. Busy while streaming, so screen
 * readers wait for the whole answer instead of reading every token.
 */
export function StreamingText({ streaming, announceOnComplete = false, className, children, ...props }: StreamingTextProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const wasStreaming = React.useRef(streaming);
  React.useEffect(() => {
    if (wasStreaming.current && !streaming && announceOnComplete) {
      const text = typeof announceOnComplete === "string" ? announceOnComplete : ref.current?.textContent ?? "";
      if (text) announce(text);
    }
    wasStreaming.current = streaming;
  }, [streaming, announceOnComplete]);

  return (
    <div
      ref={ref}
      data-slot="streaming-text"
      data-streaming={streaming || undefined}
      aria-busy={streaming || undefined}
      className={cn(
        "text-body",
        // the caret follows the last block of text
        "data-streaming:[&>:last-child]:after:ml-0.5 data-streaming:[&>:last-child]:after:inline-block data-streaming:[&>:last-child]:after:h-[1em] data-streaming:[&>:last-child]:after:w-[0.5ch] data-streaming:[&>:last-child]:after:translate-y-[0.15em] data-streaming:[&>:last-child]:after:animate-caret data-streaming:[&>:last-child]:after:bg-ai data-streaming:[&>:last-child]:after:content-['']",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
