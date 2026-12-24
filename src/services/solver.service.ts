import "server-only";
import { Worker } from "node:worker_threads";
import { checkCube, sizeOf, type CubeIssue, type CubeSize } from "@/lib/cube";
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
type Engine = {
  worker: Worker;
  /** Resolves once the tables are built. */
  ready: Promise<void>;
  waiting: Map<number, Waiting>;
  next: number;
};

// Big cubes take longer, so they have their own thread and never hold up a 3x3.
const THREADS = { small: [3, 2], big: [4, 5] } satisfies Record<
  string,
  CubeSize[]
>;
type Thread = keyof typeof THREADS;

// One set of threads per process, also after hot reloads during development.
const globalSolver = globalThis as unknown as {
  cubeSolvers?: Partial<Record<Thread, Engine>>;
};
const engines = (globalSolver.cubeSolvers ??= {});

/** Starts a solver thread, which prepares its tables right away. */
function startThread(name: Thread): Engine {
  const running = engines[name];
  if (running) return running;
  const worker = new Worker(new URL("../solver/worker.ts", import.meta.url), {
    workerData: { sizes: THREADS[name] },
  });
  let markReady = () => {};
  const engine: Engine = {
    worker,
    ready: new Promise((resolve) => (markReady = resolve)),
    waiting: new Map(),
    next: 1,
  };
  const stop = (error: Error) => {
    if (engines[name] === engine) delete engines[name];
    for (const { reject } of engine.waiting.values()) reject(error);
    engine.waiting.clear();
  };
  worker.on("message", (reply: SolverReply) => {
    if (reply === "ready") return markReady();
    const { id, solution } = reply;
    const waiting = engine.waiting.get(id);
    engine.waiting.delete(id);
    if (solution) waiting?.resolve(solution);
    else waiting?.reject(new Error("The solver could not solve this cube."));
  });
  worker.on("error", stop);
  worker.on("exit", () => stop(new Error("The solver thread stopped.")));
  // An idle solver must not keep the process alive.
  worker.unref();
  engines[name] = engine;
  return engine;
}

export function startSolver() {
  for (const name of Object.keys(THREADS) as Thread[]) startThread(name);
}

function ask(cubeState: string): Promise<Solution> {
  const engine = startThread((sizeOf(cubeState) ?? 3) > 3 ? "big" : "small");
  if (engine.waiting.size >= MAX_WAITING) throw new SolverBusyError();
  const id = engine.next++;
  return new Promise<Solution>((resolve, reject) => {
    let timer: NodeJS.Timeout | undefined;
    // Building the tables can take long on a slow computer. Stopping the thread
    // then would only start that over, so the limit counts from there.
    engine.ready.then(() => {
      if (engine.waiting.has(id))
        timer = setTimeout(() => void engine.worker.terminate(), TIMEOUT_MS);
    });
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
