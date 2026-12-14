"use client";

/**
 * Last resort: the root layout itself failed, so there is no stylesheet and no fonts.
 * Inline styles only, Pine & Pink by hand.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <head>
        <title>Something went wrong · Kairos</title>
        <meta name="robots" content="noindex" />
      </head>
      <body style={{ margin: 0, minHeight: "100dvh", display: "grid", placeItems: "center", background: "#051f15", color: "#eaf3ee", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ maxWidth: "40rem", padding: "2rem", display: "grid", gap: "1.25rem", justifyItems: "start" }}>
          <svg viewBox="0 0 26 26" width="56" height="56" aria-hidden="true">
            <rect width="9" height="26" rx="2" fill="#eaf3ee" />
            <path d="M13 16 L16.5 3.5 L28.5 3.5 Z" fill="#ff80b8" transform="rotate(14 20 10)" />
            <path d="M10.5 14 A13 12 0 0 1 23.5 26 L10.5 26 Z" fill="#f7cd3a" />
          </svg>
          <h1 style={{ margin: 0, fontSize: "2rem", lineHeight: 1.05, letterSpacing: "-0.03em" }}>Kairos could not load</h1>
          <p style={{ margin: 0, fontSize: "1.125rem", lineHeight: 1.5, color: "#9db8ac" }}>
            Something failed before the page could draw. Try again; if it keeps happening, open an issue on GitHub
            {error.digest ? " and quote the reference below" : ""}.
          </p>
          {error.digest ? (
            <code style={{ fontFamily: "ui-monospace, monospace", fontSize: "0.875rem", padding: "0.5rem 0.75rem", border: "1px solid #1e4939", borderRadius: "0.6rem" }}>{error.digest}</code>
          ) : null}
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={reset}
              style={{ font: "inherit", fontWeight: 600, height: "2.75rem", padding: "0 1.5rem", borderRadius: "999px", border: 0, background: "#ff80b8", color: "#051f15", cursor: "pointer" }}
            >
              Try again
            </button>
            <a href="/" style={{ display: "inline-flex", alignItems: "center", fontWeight: 600, height: "2.75rem", padding: "0 1.5rem", borderRadius: "999px", border: "1px solid #6d8f80", color: "#eaf3ee", textDecoration: "none" }}>
              Home page
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
