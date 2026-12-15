import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "ErrorPage",
  slug: "error-page",
  kind: "core",
  group: "Marketing",
  summary: "The 404 / 500 template: a large display status code, a plain explanation, what to do next, and a reference for support.",
  use: ["not-found and error routes", "Access denied, rate limited, maintenance responses"],
  avoid: ["Inline failures inside a page: use Alert or ErrorRecovery", "Jokes or broken-robot illustrations at the visitor's expense"],
  parts: [
    { name: "ErrorPage", slot: "error-page", description: "Main landmark; default copy for known codes." },
    { name: "ErrorPageCode", slot: "error-page-code", description: "The status code, large, in mono, over a hairline." },
    { name: "ErrorPageTitle", slot: "error-page-title", description: "The h1: what happened." },
    { name: "ErrorPageDescription", slot: "error-page-description", description: "Why, and what to do." },
    { name: "ErrorPageActions", slot: "error-page-actions", description: "Home, back, support." },
    { name: "ErrorPageDetails", slot: "error-page-details", description: "Reference id and time, selectable." },
  ],
  variants: [],
  props: [
    { name: "code", type: "number", description: "HTTP status; 400, 401, 403, 404, 410, 429, 500, 502 and 503 get default copy." },
    { name: "as", type: "\"main\" | \"section\" | \"div\"", default: "\"main\"", description: "Landmark element." },
    { name: "errorPageCopy", type: "Record<code, { title; description }>", description: "The default copy, to reuse or translate." },
    { name: "labels", type: "ErrorPageLabelsInput", description: "Every string, for translation: title and description per known code, and the fallback for other codes. Defaults in defaultErrorPageLabels." },
  ],
  states: ["data-code"],
  tokens: ["foreground", "muted-foreground", "muted", "border", "font-mono", "text-display", "text-heading-2"],
  motion: [],
  accessibility: {
    role: "main",
    keyboard: [{ keys: "Tab", action: "Reaches the actions" }],
    notes: ["The title is the page's h1; set document.title to match.", "Reference ids are select-all for easy copying."],
  },
  registryDependencies: ["utils"],
  dependencies: [],
  example: `<ErrorPage code={404}>\n  <ErrorPageCode>404</ErrorPageCode>\n  <ErrorPageTitle>This page does not exist</ErrorPageTitle>\n  <ErrorPageDescription>The link may be broken, or the page may have moved.</ErrorPageDescription>\n  <ErrorPageActions><Button asChild><a href="/">Go home</a></Button></ErrorPageActions>\n</ErrorPage>`,
});
