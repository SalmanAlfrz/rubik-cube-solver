import { ApiError, readJson, withApiPermission } from "@/lib/api";
import { deletePattern, updatePattern } from "@/services/patterns.service";
import { idSchema } from "@/validators/common";
import { patternSchema } from "@/validators/patterns";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
const manage = { patterns: ["manage" as const] };
const missing = () =>
  new ApiError(404, "NOT_FOUND", "Pola ini sudah tidak ada.");

export function PATCH(request: Request, context: Context) {
  return withApiPermission(request, manage, async () => {
    const id = idSchema.parse((await context.params).id);
    const input = patternSchema.parse(await readJson(request));
    const pattern = await updatePattern(id, input);
    if (!pattern) throw missing();
    return Response.json({ data: pattern });
  });
}

export function DELETE(request: Request, context: Context) {
  return withApiPermission(request, manage, async () => {
    const id = idSchema.parse((await context.params).id);
    if (!(await deletePattern(id))) throw missing();
    return new Response(null, { status: 204 });
  });
}
