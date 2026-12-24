import { withApi } from "@/lib/api";
import { listPatterns } from "@/services/patterns.service";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApi(request, async () =>
    Response.json({ data: await listPatterns() }),
  );
}
