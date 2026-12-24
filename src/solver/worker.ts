import { parentPort } from "node:worker_threads";
import type { CubeSize } from "../lib/cube/index.ts";
import { prepareSolver, solveCube, type Solution } from "./index.ts";

// Runs the solver on its own thread, so pages and other requests never wait for
// a hard cube.

export type SolverRequest = { id: number; cubeState: string };
export type SolverReply = { id: number; solution?: Solution };

parentPort?.on("message", ({ id, cubeState }: SolverRequest) => {
  const reply: SolverReply = { id };
  try {
    reply.solution = solveCube(cubeState);
  } catch (error) {
    console.error("Solver failure:", error);
  }
  parentPort?.postMessage(reply);
});

// The most common size first. Between sizes, waiting questions get their turn.
const sizes: CubeSize[] = [3, 2, 4, 5];
(function prepareNext() {
  const size = sizes.shift();
  if (!size) return;
  prepareSolver(size);
  setImmediate(prepareNext);
})();
