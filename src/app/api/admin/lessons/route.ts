import { ApiError, readJson, withApiPermission } from "@/lib/api";
import { createLesson, listAllLessons } from "@/services/lessons.service";
import { createLessonSchema } from "@/validators/lessons";

export const runtime = "nodejs";
const manage = { lessons: ["manage" as const] };

export function GET(request: Request) {
  return withApiPermission(request, manage, async () =>
    Response.json({ data: await listAllLessons() }),
  );
}

export function POST(request: Request) {
  return withApiPermission(request, manage, async () => {
    const input = createLessonSchema.parse(await readJson(request));
    const lesson = await createLesson(input);
    if (!lesson)
      throw new ApiError(
        409,
        "SLUG_TAKEN",
        "Alamat halaman ini sudah dipakai materi lain.",
      );
    return Response.json({ data: lesson }, { status: 201 });
  });
}
