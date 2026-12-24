import { ApiError, readJson, withApiPermission } from "@/lib/api";
import { deleteLesson, updateLesson } from "@/services/lessons.service";
import { idSchema } from "@/validators/common";
import { updateLessonSchema } from "@/validators/lessons";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
const manage = { lessons: ["manage" as const] };
const missing = () =>
  new ApiError(404, "NOT_FOUND", "Materi ini sudah tidak ada.");

export function PATCH(request: Request, context: Context) {
  return withApiPermission(request, manage, async () => {
    const id = idSchema.parse((await context.params).id);
    const input = updateLessonSchema.parse(await readJson(request));
    const lesson = await updateLesson(id, input);
    if (lesson === "missing") throw missing();
    if (lesson === "slug-taken")
      throw new ApiError(
        409,
        "SLUG_TAKEN",
        "Alamat halaman ini sudah dipakai materi lain.",
      );
    return Response.json({ data: lesson });
  });
}

export function DELETE(request: Request, context: Context) {
  return withApiPermission(request, manage, async () => {
    const id = idSchema.parse((await context.params).id);
    if (!(await deleteLesson(id))) throw missing();
    return new Response(null, { status: 204 });
  });
}
