"use client";

import { useSyncExternalStore } from "react";
import { EMPTY, isCubeSize, isFace, sizeOf, type CubeSize } from "@/lib/cube";
import type { InputMode } from "@/lib/types";

// Work in progress lives in this browser tab only: the half-filled cube and
// the last solution, so going back or refreshing never loses them.
const DRAFT = "rubik:draft";
const SOLUTION = "rubik:solution";

export type Draft = { size: CubeSize; state: string; mode: InputMode };
export type Solution = {
  cubeState: string;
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

export const saveSolution = (solution: Solution) => write(SOLUTION, solution);

export function readSolution(cubeState: string): Solution | null {
  try {
    const solution = JSON.parse(read(SOLUTION) ?? "null") as Solution | null;
    return solution?.cubeState === cubeState ? solution : null;
  } catch {
    return null;
  }
}
