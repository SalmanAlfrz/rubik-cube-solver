import { ApiError, readJson, withApiSession } from "@/lib/api";
import { createSolve, listSolves } from "@/services/solves.service";
import { createSolveSchema } from "@/validators/solves";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) =>
    Response.json({ data: await listSolves(session.user.id) }),
  );
}

export function POST(request: Request) {
  return withApiSession(request, async (session) => {
    const input = createSolveSchema.parse(await readJson(request));
    const solve = await createSolve(session.user.id, input);
    if (!solve)
      throw new ApiError(
        422,
        "WRONG_SOLUTION",
        "Langkah ini tidak menyelesaikan kubusnya, jadi tidak disimpan.",
      );
    return Response.json({ data: solve }, { status: 201 });
  });
}
