import { parentPort, workerData } from "node:worker_threads";
import type { CubeSize } from "../lib/cube/index.ts";
import { prepareSolver, solveCube, type Solution } from "./index.ts";

// Runs the solver on its own thread, so pages and other requests never wait for
// a hard cube. `workerData.sizes` lists the
// sizes this thread is for. It must be an object: the bundler adds to it.

export type SolverRequest = { id: number; cubeState: string };
/** "ready" comes once, when all tables are built. */
export type SolverReply = "ready" | { id: number; solution?: Solution };

parentPort?.on("message", ({ id, cubeState }: SolverRequest) => {
  let solution: Solution | undefined;
  try {
    solution = solveCube(cubeState);
  } catch (error) {
    console.error("Solver failure:", error);
  }
  parentPort?.postMessage({ id, solution } satisfies SolverReply);
});

// Between sizes, waiting questions get their turn.
const { sizes } = workerData as { sizes: CubeSize[] };
(function prepareNext() {
  const size = sizes.shift();
  if (!size) return parentPort?.postMessage("ready" satisfies SolverReply);
  prepareSolver(size);
  setImmediate(prepareNext);
})();
