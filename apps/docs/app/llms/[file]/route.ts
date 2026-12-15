import { llmsAreas, llmsAreaText } from "../../../lib/llms";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return llmsAreas.map((area) => ({ file: `${area.slug}.txt` }));
}

/** One area of the component reference, e.g. /llms/inputs.txt. */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const area = llmsAreas.find((a) => `${a.slug}.txt` === file);
  if (!area) return new Response("Not found", { status: 404 });
  return new Response(llmsAreaText(area), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
