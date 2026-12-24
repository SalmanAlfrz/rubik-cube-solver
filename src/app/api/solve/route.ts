import { ApiError, readJson, withApi } from "@/lib/api";
import { SolverBusyError, solve } from "@/services/solver.service";
import { solveSchema } from "@/validators/solves";

export const runtime = "nodejs";

export function POST(request: Request) {
  return withApi(request, async () => {
    const { cubeState } = solveSchema.parse(await readJson(request));
    const result = await solve(cubeState).catch((error: unknown) => {
      if (!(error instanceof SolverBusyError)) throw error;
      throw new ApiError(
        503,
        "SOLVER_BUSY",
        "Sedang banyak kubus yang dihitung. Coba lagi sebentar lagi.",
      );
    });
    if ("issues" in result)
      throw new ApiError(
        422,
        "UNSOLVABLE_CUBE",
        "Kubus ini tidak bisa diselesaikan.",
        result.issues.map(({ title, advice }) => ({
          field: "cubeState",
          message: `${title}. ${advice}`,
        })),
      );
    return Response.json({ data: result.solution });
  });
}
