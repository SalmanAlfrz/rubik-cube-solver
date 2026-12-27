"use client";

import { useSyncExternalStore } from "react";
import { EMPTY, isCubeSize, isFace, sizeOf, type CubeSize } from "@/lib/cube";
import type { InputMode, SolveMethod } from "@/lib/types";

// Work in progress lives in this browser tab only: the half-filled cube and
// its solutions, so going back or refreshing never loses them.
const DRAFT = "rubik:draft";
const SOLUTIONS = "rubik:solutions";
const METHOD = "rubik:method";

export type Draft = { size: CubeSize; state: string; mode: InputMode };
export type Solution = {
  cubeState: string;
  method: SolveMethod;
  moves: string[];
  solverVersion: string;
};

function read(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be off. The app works without it.
  }
}

const never = () => () => {};
/** The stored text, or undefined while the page is still server HTML. */
function useStored(key: string): string | null | undefined {
  return useSyncExternalStore<string | null | undefined>(
    never,
    () => read(key),
    () => undefined,
  );
}

export const saveDraft = (draft: Draft) => write(DRAFT, draft);

/** Undefined on the server, null when nothing usable is stored. */
export function useDraft(): Draft | null | undefined {
  const text = useStored(DRAFT);
  if (!text) return text === undefined ? undefined : null;
  try {
    const draft = JSON.parse(text) as Draft;
    const valid =
      isCubeSize(draft.size) &&
      sizeOf(draft.state) === draft.size &&
      [...draft.state].every((c) => c === EMPTY || isFace(c));
    return valid
      ? { ...draft, mode: draft.mode === "camera" ? "camera" : "manual" }
      : null;
  } catch {
    return null;
  }
}

/** The solutions of one cube, one for each method. */
function solutionsOf(cubeState: string): Solution[] {
  try {
    const stored = JSON.parse(read(SOLUTIONS) ?? "[]") as Solution[];
    return stored.filter((solution) => solution.cubeState === cubeState);
  } catch {
    return [];
  }
}
export const readSolution = (cubeState: string, method: SolveMethod) =>
  solutionsOf(cubeState).find((solution) => solution.method === method);

/** Keeps a solution, and forgets those of the cube before it. */
export const saveSolution = (solution: Solution) =>
  write(SOLUTIONS, [
    ...solutionsOf(solution.cubeState).filter(
      ({ method }) => method !== solution.method,
    ),
    solution,
  ]);

/** The method chosen last, for the next cube. */
export const saveMethod = (method: SolveMethod) => write(METHOD, method);
export const readMethod = (): SolveMethod =>
  read(METHOD) === JSON.stringify("m-slice") ? "m-slice" : "normal";
