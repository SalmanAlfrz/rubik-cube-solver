import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { solves } from "@/db/schema";
import {
  applyMoves,
  isSolved,
  sizeOf,
  splitMoves,
  unknownMove,
  type CubeSize,
} from "@/lib/cube";
import type { SavedSolve } from "@/lib/types";
import type { CreateSolveInput } from "@/validators/solves";

/** The history page shows the latest solutions, up to this many. */
const HISTORY_LIMIT = 500;

const fields = {
  id: solves.id,
  cubeSize: solves.cubeSize,
  inputMode: solves.inputMode,
  cubeState: solves.cubeState,
  solutionMoves: solves.solutionMoves,
  createdAt: solves.createdAt,
};
type Row = Pick<typeof solves.$inferSelect, keyof typeof fields>;

const toSolve = ({
  cubeSize,
  solutionMoves,
  createdAt,
  ...row
}: Row): SavedSolve => ({
  ...row,
  cubeSize: Number(cubeSize[0]) as CubeSize,
  moves: splitMoves(solutionMoves),
  createdAt: createdAt.toISOString(),
});

export async function listSolves(userId: string): Promise<SavedSolve[]> {
  const rows = await db
    .select(fields)
    .from(solves)
    .where(eq(solves.userId, userId))
    .orderBy(desc(solves.createdAt), desc(solves.id))
    .limit(HISTORY_LIMIT);
  return rows.map(toSolve);
}

export async function getSolve(
  userId: string,
  id: string,
): Promise<SavedSolve | null> {
  const [row] = await db
    .select(fields)
    .from(solves)
    .where(and(eq(solves.id, id), eq(solves.userId, userId)))
    .limit(1);
  return row ? toSolve(row) : null;
}

/** Null when these moves do not solve this cube. */
export async function createSolve(
  userId: string,
  { cubeState, inputMode, moves, solverVersion }: CreateSolveInput,
): Promise<SavedSolve | null> {
  const size = sizeOf(cubeState);
  if (
    !size ||
    unknownMove(moves, size) ||
    !isSolved(applyMoves(cubeState, size, moves), size)
  )
    return null;
  const [row] = await db
    .insert(solves)
    .values({
      userId,
      cubeSize: `${size}x${size}`,
      inputMode,
      cubeState,
      solutionMoves: moves.join(" "),
      moveCount: moves.length,
      solverVersion,
    })
    .returning(fields);
  return toSolve(row);
}

export async function deleteSolve(userId: string, id: string) {
  const [deleted] = await db
    .delete(solves)
    .where(and(eq(solves.id, id), eq(solves.userId, userId)))
    .returning({ id: solves.id });
  return Boolean(deleted);
}
