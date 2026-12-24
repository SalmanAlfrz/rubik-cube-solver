import { ApiError, withApi } from "@/lib/api";
import { getLesson } from "@/services/lessons.service";
import { slugSchema } from "@/validators/lessons";

export const runtime = "nodejs";
type Context = { params: Promise<{ slug: string }> };

export function GET(request: Request, context: Context) {
  return withApi(request, async (session) => {
    const slug = slugSchema.parse((await context.params).slug);
    const lesson = await getLesson(slug, session?.user.id ?? null);
    if (!lesson)
      throw new ApiError(404, "NOT_FOUND", "Materi tidak ditemukan.");
    return Response.json({ data: lesson });
  });
}
