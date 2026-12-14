/**
 * The Kairos wordmark: "kairos" in the human voice (Newsreader italic), with the
 * Greek acute accent of kairós as its only vermilion stroke. The accent is the
 * mark of emphasis, the moment, drawn once.
 */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span role="img" aria-label="Kairos" className={`font-serif text-[1.5rem] leading-none tracking-[-0.01em] italic ${className}`}>
      <span aria-hidden>
        kair
        <span className="relative inline-block">
          o
          <Acute className="absolute -top-[0.14em] left-[0.24em] h-[0.3em] w-[0.21em]" />
        </span>
        s
      </span>
    </span>
  );
}

/** A typographic acute accent: a wedge, thin at the base and full at the top. */
export function Acute({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 10 14" className={className} aria-hidden>
      <path d="M0.6 13.2 L2.6 14 L10 1.9 L6.4 0 Z" fill="var(--primary)" />
    </svg>
  );
}
