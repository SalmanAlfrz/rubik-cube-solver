import { withApi } from "@/lib/api";
import { listLessons } from "@/services/lessons.service";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApi(request, async (session) =>
    Response.json({ data: await listLessons(session?.user.id ?? null) }),
  );
}
