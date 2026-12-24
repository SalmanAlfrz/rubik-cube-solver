import "server-only";
import { Worker } from "node:worker_threads";
import { checkCube, type CubeIssue } from "@/lib/cube";
import type { Solution } from "@/solver";
import type { SolverReply, SolverRequest } from "@/solver/worker";

const MAX_WAITING = 30;
const TIMEOUT_MS = 30_000;

/** Too many cubes are waiting for the solver. */
export class SolverBusyError extends Error {}

type Waiting = {
  resolve: (solution: Solution) => void;
  reject: (error: Error) => void;
};
type Engine = { worker: Worker; waiting: Map<number, Waiting>; next: number };

// One worker per process, also after hot reloads during development.
const globalSolver = globalThis as unknown as { cubeSolver?: Engine };

/** Starts the solver thread, which prepares its tables right away. */
export function startSolver(): Engine {
  if (globalSolver.cubeSolver) return globalSolver.cubeSolver;
  const worker = new Worker(new URL("../solver/worker.ts", import.meta.url));
  const engine: Engine = { worker, waiting: new Map(), next: 1 };
  const stop = (error: Error) => {
    if (globalSolver.cubeSolver === engine) globalSolver.cubeSolver = undefined;
    for (const { reject } of engine.waiting.values()) reject(error);
    engine.waiting.clear();
  };
  worker.on("message", ({ id, solution }: SolverReply) => {
    const waiting = engine.waiting.get(id);
    engine.waiting.delete(id);
    if (solution) waiting?.resolve(solution);
    else waiting?.reject(new Error("The solver could not solve this cube."));
  });
  worker.on("error", stop);
  worker.on("exit", () => stop(new Error("The solver thread stopped.")));
  // An idle solver must not keep the process alive.
  worker.unref();
  globalSolver.cubeSolver = engine;
  return engine;
}

function ask(cubeState: string): Promise<Solution> {
  const engine = startSolver();
  if (engine.waiting.size >= MAX_WAITING) throw new SolverBusyError();
  const id = engine.next++;
  return new Promise<Solution>((resolve, reject) => {
    const timer = setTimeout(() => void engine.worker.terminate(), TIMEOUT_MS);
    engine.waiting.set(id, {
      resolve: (solution) => {
        clearTimeout(timer);
        resolve(solution);
      },
      reject: (error) => {
        clearTimeout(timer);
        reject(error);
      },
    });
    engine.worker.postMessage({ id, cubeState } satisfies SolverRequest);
  });
}

export type SolveResult =
  | { issues: CubeIssue[] }
  | { solution: Solution & { moveCount: number; elapsedMs: number } };

/** Checks a cube and finds its solution, or tells why there is none. */
export async function solve(cubeState: string): Promise<SolveResult> {
  const issues = checkCube(cubeState);
  if (issues.length) return { issues };
  const started = performance.now();
  const solution = await ask(cubeState);
  return {
    solution: {
      ...solution,
      moveCount: solution.moves.length,
      elapsedMs: Math.round(performance.now() - started),
    },
  };
}
