import { components } from "../../lib/docs";
import { componentMarkdown } from "../../lib/markdown";

export const dynamic = "force-static";

export function GET() {
  const body = ["# Kairos: full component reference", "", ...components.map((c) => componentMarkdown(c).replace(/^# /, "## ").replace(/\n## /g, "\n### "))].join("\n\n");
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
