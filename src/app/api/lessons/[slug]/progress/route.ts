import { ApiError, readJson, withApiSession } from "@/lib/api";
import { setProgress } from "@/services/lessons.service";
import { progressSchema, slugSchema } from "@/validators/lessons";

export const runtime = "nodejs";
type Context = { params: Promise<{ slug: string }> };

export function PUT(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const slug = slugSchema.parse((await context.params).slug);
    const { status } = progressSchema.parse(await readJson(request));
    if (!(await setProgress(session.user.id, slug, status)))
      throw new ApiError(404, "NOT_FOUND", "Materi tidak ditemukan.");
    return Response.json({ data: { slug, status } });
  });
}
