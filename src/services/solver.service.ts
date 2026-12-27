import "server-only";
import { Worker } from "node:worker_threads";
import { checkCube, sizeOf, type CubeIssue, type CubeSize } from "@/lib/cube";
import type { SolveMethod } from "@/lib/types";
import type { Solution } from "@/solver";
import type { SolverReply, SolverRequest } from "@/solver/worker";

/** The longest one cube may take before its thread is stopped. */
const TIMEOUT_MS = 30_000;

/** Too many cubes are waiting for the solver. */
export class SolverBusyError extends Error {}

type Job = {
  cubeState: string;
  method: SolveMethod;
  resolve: (solution: Solution) => void;
  reject: (error: Error) => void;
};
type Engine = {
  worker: Worker;
  /** Resolves once the tables are built, or the thread has stopped. */
  ready: Promise<void>;
  /** The cube being solved now, and those after it. */
  current: Job | null;
  waiting: Job[];
  timer?: NodeJS.Timeout;
};

// Big cubes take longer, so they have their own thread and never hold up a 3x3.
// `queue` is how many may wait, and `searchMs` how long the search for a shorter
// way goes on. With more than two waiting that gets much shorter, which costs
// about one move and keeps the longest wait around 15 seconds.
const THREADS = {
  small: { sizes: [3, 2], queue: 30, searchMs: 2000 },
  big: { sizes: [4, 5], queue: 10, searchMs: 1000 },
} satisfies Record<
  string,
  { sizes: CubeSize[]; queue: number; searchMs: number }
>;
const BUSY_SEARCH_MS = 300;
type Thread = keyof typeof THREADS;
const threadFor = (size: CubeSize): Thread => (size > 3 ? "big" : "small");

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
    workerData: { sizes: THREADS[name].sizes },
  });
  let markReady = () => {};
  const engine: Engine = {
    worker,
    ready: new Promise((resolve) => (markReady = resolve)),
    current: null,
    waiting: [],
  };
  // Only the cube that was being solved is lost; the others get a new thread.
  const stop = (error: Error) => {
    if (engines[name] !== engine) return;
    delete engines[name];
    clearTimeout(engine.timer);
    engine.current?.reject(error);
    engine.current = null;
    markReady();
    if (!engine.waiting.length) return;
    const fresh = startThread(name);
    fresh.waiting = engine.waiting;
    solveNext(name, fresh);
  };
  worker.on("message", (reply: SolverReply) => {
    if (reply === "ready") return markReady();
    const job = engine.current;
    engine.current = null;
    clearTimeout(engine.timer);
    if (reply.solution) job?.resolve(reply.solution);
    else job?.reject(new Error("The solver could not solve this cube."));
    solveNext(name, engine);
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

/** Gets the solver for one size going; resolves once its tables are built. */
export const prepareSolverFor = (size: CubeSize) =>
  startThread(threadFor(size)).ready;

/** Hands the thread its next cube. Time spent in line never counts. */
function solveNext(name: Thread, engine: Engine) {
  const job = engine.current ? undefined : engine.waiting.shift();
  if (!job) return;
  engine.current = job;
  const { cubeState, method } = job;
  const limitMs =
    engine.waiting.length > 2 ? BUSY_SEARCH_MS : THREADS[name].searchMs;
  engine.worker.postMessage({
    cubeState,
    method,
    limitMs,
  } satisfies SolverRequest);
  // Building the tables can take long on a slow computer. Stopping the thread
  // then would only start that over, so the limit counts from there.
  engine.ready.then(() => {
    if (engine.current === job)
      engine.timer = setTimeout(
        () => void engine.worker.terminate(),
        TIMEOUT_MS,
      );
  });
}

function ask(cubeState: string, method: SolveMethod): Promise<Solution> {
  const name = threadFor(sizeOf(cubeState) ?? 3);
  const engine = startThread(name);
  if (engine.waiting.length >= THREADS[name].queue) throw new SolverBusyError();
  return new Promise<Solution>((resolve, reject) => {
    engine.waiting.push({ cubeState, method, resolve, reject });
    solveNext(name, engine);
  });
}

export type SolveResult =
  | { issues: CubeIssue[] }
  | { solution: Solution & { moveCount: number; elapsedMs: number } };

/** Checks a cube and finds its solution, or tells why there is none. */
export async function solve(
  cubeState: string,
  method: SolveMethod,
): Promise<SolveResult> {
  const issues = checkCube(cubeState);
  if (issues.length) return { issues };
  const started = performance.now();
  const solution = await ask(cubeState, method);
  return {
    solution: {
      ...solution,
      moveCount: solution.moves.length,
      elapsedMs: Math.round(performance.now() - started),
    },
  };
}
