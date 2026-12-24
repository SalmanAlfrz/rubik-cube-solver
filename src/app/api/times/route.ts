import { readJson, withApiSession } from "@/lib/api";
import { createTime, getTimeSummary } from "@/services/times.service";
import { createTimeSchema } from "@/validators/times";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) =>
    Response.json({ data: await getTimeSummary(session.user.id) }),
  );
}

export function POST(request: Request) {
  return withApiSession(request, async (session) => {
    const input = createTimeSchema.parse(await readJson(request));
    return Response.json(
      { data: await createTime(session.user.id, input) },
      { status: 201 },
    );
  });
}
