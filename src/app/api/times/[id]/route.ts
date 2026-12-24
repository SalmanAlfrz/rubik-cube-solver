import { ApiError, withApiSession } from "@/lib/api";
import { deleteTime } from "@/services/times.service";
import { idSchema } from "@/validators/common";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export function DELETE(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const id = idSchema.parse((await context.params).id);
    if (!(await deleteTime(session.user.id, id)))
      throw new ApiError(404, "NOT_FOUND", "Waktu ini tidak ada di riwayatmu.");
    return new Response(null, { status: 204 });
  });
}
