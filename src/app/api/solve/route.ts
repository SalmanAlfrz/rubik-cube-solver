import { after } from "next/server";
import { issueText } from "@/i18n/cube-text";
import { getText } from "@/i18n/server";
import { ApiError, readJson, withApi } from "@/lib/api";
import {
  SolverBusyError,
  prepareSolverFor,
  solve,
} from "@/services/solver.service";
import { solveSchema, solverSizeSchema } from "@/validators/solves";

export const runtime = "nodejs";

/** Gets the solver ready while the colors are still being filled in. */
export function GET(request: Request) {
  return withApi(request, async () => {
    const { searchParams } = new URL(request.url);
    const ready = prepareSolverFor(
      solverSizeSchema.parse(searchParams.get("size")),
    );
    // Keeps a server that pauses between requests awake until it is done.
    after(() => ready);
    return new Response(null, { status: 204 });
  });
}

export function POST(request: Request) {
  return withApi(request, async () => {
    const { cubeState, method } = solveSchema.parse(await readJson(request));
    const result = await solve(cubeState, method).catch((error: unknown) => {
      if (!(error instanceof SolverBusyError)) throw error;
      throw new ApiError(503, "SOLVER_BUSY");
    });
    if ("issues" in result) {
      const text = await getText();
      throw new ApiError(
        422,
        "UNSOLVABLE_CUBE",
        result.issues.map((issue) => {
          const { title, advice } = issueText(text, issue);
          return { field: "cubeState", message: `${title}. ${advice}` };
        }),
      );
    }
    return Response.json({ data: result.solution });
  });
}
