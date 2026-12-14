import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

export const dynamic = "force-static";

// Resolved from the app root: bundlers rewrite require.resolve into module ids.
const tokensDist = join(process.cwd(), "node_modules/@kairos-ds/tokens/dist");

async function files() {
  const dtcg = (await readdir(`${tokensDist}/dtcg`)).map((f) => ({ name: f, path: `${tokensDist}/dtcg/${f}`, type: "application/json" }));
  return [
    ...dtcg,
    { name: "theme.css", path: `${tokensDist}/theme.css`, type: "text/css" },
    { name: "contrast-report.json", path: `${tokensDist}/contrast-report.json`, type: "application/json" },
  ];
}

export async function generateStaticParams() {
  return (await files()).map((f) => ({ file: f.name }));
}

/** The built tokens, downloadable: DTCG JSON, resolver, CSS and the contrast report. */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const entry = (await files()).find((f) => f.name === file);
  if (!entry) return new Response("Not found", { status: 404 });
  return new Response(await readFile(entry.path, "utf8"), {
    headers: { "content-type": `${entry.type}; charset=utf-8`, "access-control-allow-origin": "*" },
  });
}
