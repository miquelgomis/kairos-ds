import { components } from "../../lib/docs";
import { llmsFullText } from "../../lib/llms";

export const dynamic = "force-static";

export function GET() {
  return new Response(llmsFullText(components), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
