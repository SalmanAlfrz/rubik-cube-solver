import { readJson, withApiPermission } from "@/lib/api";
import { createPattern, listAllPatterns } from "@/services/patterns.service";
import { patternSchema } from "@/validators/patterns";

export const runtime = "nodejs";
const manage = { patterns: ["manage" as const] };

export function GET(request: Request) {
  return withApiPermission(request, manage, async () =>
    Response.json({ data: await listAllPatterns() }),
  );
}

export function POST(request: Request) {
  return withApiPermission(request, manage, async (session) => {
    const input = patternSchema.parse(await readJson(request));
    return Response.json(
      { data: await createPattern(session.user.id, input) },
      { status: 201 },
    );
  });
}
