import { readRegistryFile, registryFiles } from "../../../../lib/registry";

export const dynamic = "force-static";

export async function generateStaticParams() {
  return (await registryFiles("shadcn")).map((name) => ({ name }));
}

/** The registry for the shadcn CLI: /r/shadcn/<item>.json, with registryDependencies as absolute URLs. */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const body = await readRegistryFile(name, "shadcn");
  if (!body) return new Response("Not found", { status: 404 });
  return new Response(body, {
    headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" },
  });
}
