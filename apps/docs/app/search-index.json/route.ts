import { searchIndex } from "../../lib/search";

export const dynamic = "force-static";

/** The docs search index, fetched by the browser the first time someone searches. */
export function GET() {
  return Response.json(searchIndex);
}
