import type { InputMode, SolveMethod } from "@/lib/types";

/** Address of the solution page for a cube, so a refresh keeps the cube. */
export const solutionLink = (
  cubeState: string,
  mode: InputMode,
  method: SolveMethod,
) =>
  `/solusi?rubik=${cubeState}${mode === "camera" ? "&cara=kamera" : ""}${method === "m-slice" ? "&rumus=m-slice" : ""}`;
