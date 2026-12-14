import { readRegistryFile, registryFiles } from "../../../lib/registry";

export const dynamic = "force-static";

export async function generateStaticParams() {
  return (await registryFiles()).map((name) => ({ name }));
}

/** shadcn-compatible registry: /r/index.json and /r/<item>.json */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const body = await readRegistryFile(name);
  if (!body) return new Response("Not found", { status: 404 });
  return new Response(body, {
    headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" },
  });
}
