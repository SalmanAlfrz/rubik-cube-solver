import {
  applyMoves,
  isSolved,
  sizeOf,
  type CubeSize,
} from "../lib/cube/index.ts";
import { prepareBigCube, solveBigCube } from "./big-cube.ts";
import { solveTwoByTwo, twoByTwoTables } from "./two-by-two.ts";
import { solveTwoPhase, twoPhaseTables } from "./two-phase.ts";

// The solver engine. Each cube size is a module of its own; to support another
// size, add an entry here.

type Engine = {
  /** Saved with every solution, so old ones can be told apart. */
  version: string;
  prepare: () => void;
  solve: (state: string) => string[];
};

const ENGINES: Record<CubeSize, Engine> = {
  2: {
    version: "2x2-optimal-1",
    prepare: twoByTwoTables,
    solve: solveTwoByTwo,
  },
  3: {
    version: "3x3-two-phase-1",
    prepare: twoPhaseTables,
    solve: (state) => solveTwoPhase(state),
  },
  4: {
    version: "4x4-reduction-1",
    prepare: () => prepareBigCube(4),
    solve: (state) => solveBigCube(state, 4),
  },
  5: {
    version: "5x5-reduction-1",
    prepare: () => prepareBigCube(5),
    solve: (state) => solveBigCube(state, 5),
  },
};

/** Builds the tables of one size ahead of the first question. */
export const prepareSolver = (size: CubeSize) => ENGINES[size].prepare();

export type Solution = { moves: string[]; solverVersion: string };

/** Solves a state that passed `checkCube`. Takes up to a few seconds. */
export function solveCube(state: string): Solution {
  const size = sizeOf(state);
  if (!size) throw new Error("Unknown cube size.");
  const engine = ENGINES[size];
  const moves = isSolved(state, size) ? [] : engine.solve(state);
  if (!isSolved(applyMoves(state, size, moves), size))
    throw new Error("The solver returned moves that do not solve the cube.");
  return { moves, solverVersion: engine.version };
}
