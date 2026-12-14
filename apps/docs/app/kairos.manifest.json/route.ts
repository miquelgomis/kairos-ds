import { manifest } from "../../lib/docs";

export const dynamic = "force-static";

export function GET() {
  return Response.json(manifest, { headers: { "access-control-allow-origin": "*" } });
}
