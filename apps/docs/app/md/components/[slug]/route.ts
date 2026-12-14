import { components, getComponent } from "../../../../lib/docs";
import { componentMarkdown } from "../../../../lib/markdown";

export const dynamic = "force-static";

export function generateStaticParams() {
  return components.map((c) => ({ slug: c.slug }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = getComponent(slug);
  if (!c) return new Response("Not found", { status: 404 });
  return new Response(componentMarkdown(c), { headers: { "content-type": "text/markdown; charset=utf-8" } });
}
