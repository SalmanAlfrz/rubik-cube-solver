import {
  applyMoves,
  isSolved,
  sizeOf,
  type CubeSize,
} from "../lib/cube/index.ts";
import type { SolveMethod } from "../lib/types.ts";
import { prepareBigCube, solveBigCube } from "./big-cube.ts";
import { solveTwoByTwo, twoByTwoTables } from "./two-by-two.ts";
import { solveTwoPhase } from "./two-phase.ts";
import { mSliceTables, twoPhaseTables } from "./two-phase-tables.ts";

// The solver engine. Each cube size is a module of its own; to support another
// size, add an entry here.

type Engine = {
  /** Saved with every solution, so old ones can be told apart. */
  version: string;
  prepare: () => void;
  /** Looks for a short way until `limitMs` is over; the 2x2 needs no time. */
  solve: (state: string, limitMs: number) => string[];
};

const ENGINES: Record<CubeSize, Engine> = {
  2: {
    version: "2x2-optimal-1",
    prepare: twoByTwoTables,
    solve: solveTwoByTwo,
  },
  3: {
    version: "3x3-two-phase-2",
    prepare: twoPhaseTables,
    solve: (state, limitMs) => solveTwoPhase(state, { limitMs }),
  },
  4: {
    version: "4x4-reduction-1",
    prepare: () => prepareBigCube(4),
    solve: (state, limitMs) => solveBigCube(state, 4, limitMs),
  },
  5: {
    version: "5x5-reduction-1",
    prepare: () => prepareBigCube(5),
    solve: (state, limitMs) => solveBigCube(state, 5, limitMs),
  },
};
/** The other method. Only the 3x3 has one. */
const M_SLICE: Engine = {
  version: "3x3-m-slice-1",
  prepare: mSliceTables,
  solve: (state, limitMs) => solveTwoPhase(state, { limitMs, mSlice: true }),
};

const engineFor = (size: CubeSize, method: SolveMethod) =>
  size === 3 && method === "m-slice" ? M_SLICE : ENGINES[size];

/** Builds the tables of one size ahead of the first question. */
export const prepareSolver = (size: CubeSize, method: SolveMethod = "normal") =>
  engineFor(size, method).prepare();

export type SolveOptions = {
  method?: SolveMethod;
  /** How long to look for a shorter way once there is one. */
  limitMs?: number;
};
export type Solution = { moves: string[]; solverVersion: string };

/** Solves a state that passed `checkCube`. */
export function solveCube(
  state: string,
  { method = "normal", limitMs = 1000 }: SolveOptions = {},
): Solution {
  const size = sizeOf(state);
  if (!size) throw new Error("Unknown cube size.");
  const engine = engineFor(size, method);
  const moves = isSolved(state, size) ? [] : engine.solve(state, limitMs);
  if (!isSolved(applyMoves(state, size, moves), size))
    throw new Error("The solver returned moves that do not solve the cube.");
  return { moves, solverVersion: engine.version };
}
