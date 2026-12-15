import exportsJson from "@kairos-ds/ui/exports.json";

export const dynamic = "force-static";

/** What each @kairos-ds/ui entry exports. Read by `kairos-ds mcp` to check imports. */
export function GET() {
  return Response.json(exportsJson, { headers: { "access-control-allow-origin": "*" } });
}
