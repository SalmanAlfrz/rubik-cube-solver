import { parentPort, workerData } from "node:worker_threads";
import type { CubeSize } from "../lib/cube/index.ts";
import { SOLVE_METHODS } from "../lib/types.ts";
import {
  prepareSolver,
  solveCube,
  type Solution,
  type SolveOptions,
} from "./index.ts";

// Runs the solver on its own thread, so pages and other requests never wait for
// a hard cube. `workerData.sizes` lists the
// sizes this thread is for. It must be an object: the bundler adds to it.

/** One cube. The next one is sent after the reply to this one. */
export type SolverRequest = { cubeState: string } & SolveOptions;
/** "ready" comes once, when all tables are built. */
export type SolverReply = "ready" | { solution?: Solution };

parentPort?.on("message", ({ cubeState, ...options }: SolverRequest) => {
  let solution: Solution | undefined;
  try {
    solution = solveCube(cubeState, options);
  } catch (error) {
    console.error("Solver failure:", error);
  }
  parentPort?.postMessage({ solution } satisfies SolverReply);
});

// Between tables, waiting questions get their turn.
const { sizes } = workerData as { sizes: CubeSize[] };
const needed = SOLVE_METHODS.flatMap((method) =>
  sizes.map((size) => ({ size, method })),
);
(function prepareNext() {
  const next = needed.shift();
  if (!next) return parentPort?.postMessage("ready" satisfies SolverReply);
  prepareSolver(next.size, next.method);
  setImmediate(prepareNext);
})();
