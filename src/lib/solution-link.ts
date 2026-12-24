import type { InputMode } from "@/lib/types";

/** Address of the solution page for a cube, so a refresh keeps the cube. */
export const solutionLink = (cubeState: string, mode: InputMode) =>
  `/solusi?kubus=${cubeState}${mode === "camera" ? "&cara=kamera" : ""}`;
