import { parentPort, workerData } from "node:worker_threads";
import type { CubeSize } from "../lib/cube/index.ts";
import { prepareSolver, solveCube, type Solution } from "./index.ts";

// Runs the solver on its own thread, so pages and other requests never wait for
// a hard cube. `workerData.sizes` lists the
// sizes this thread is for. It must be an object: the bundler adds to it.

/** A cube state. The next one is sent after the reply to this one. */
export type SolverRequest = string;
/** "ready" comes once, when all tables are built. */
export type SolverReply = "ready" | { solution?: Solution };

parentPort?.on("message", (cubeState: SolverRequest) => {
  let solution: Solution | undefined;
  try {
    solution = solveCube(cubeState);
  } catch (error) {
    console.error("Solver failure:", error);
  }
  parentPort?.postMessage({ solution } satisfies SolverReply);
});

// Between sizes, waiting questions get their turn.
const { sizes } = workerData as { sizes: CubeSize[] };
(function prepareNext() {
  const size = sizes.shift();
  if (!size) return parentPort?.postMessage("ready" satisfies SolverReply);
  prepareSolver(size);
  setImmediate(prepareNext);
})();
