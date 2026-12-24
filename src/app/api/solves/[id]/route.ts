import { ApiError, withApiSession } from "@/lib/api";
import { deleteSolve, getSolve } from "@/services/solves.service";
import { idSchema } from "@/validators/common";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
const missing = () =>
  new ApiError(404, "NOT_FOUND", "Solusi ini tidak ada di riwayatmu.");

export function GET(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const id = idSchema.parse((await context.params).id);
    const solve = await getSolve(session.user.id, id);
    if (!solve) throw missing();
    return Response.json({ data: solve });
  });
}

export function DELETE(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const id = idSchema.parse((await context.params).id);
    if (!(await deleteSolve(session.user.id, id))) throw missing();
    return new Response(null, { status: 204 });
  });
}
