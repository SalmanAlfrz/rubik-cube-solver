import type { Face } from "@/lib/cube";

/** Which side lies above, right, below, and left of each side as you hold it. */
export const NEIGHBORS: Record<Face, [Face, Face, Face, Face]> = {
  F: ["U", "R", "D", "L"],
  R: ["U", "B", "D", "F"],
  B: ["U", "L", "D", "R"],
  L: ["U", "F", "D", "B"],
  U: ["B", "R", "F", "L"],
  D: ["F", "R", "B", "L"],
};

/** Camera angle [yaw, pitch] that brings a side to the front. */
export const SIDE_LOOKS: Record<Face, [number, number]> = {
  F: [-0.5, 0.42],
  R: [-2.07, 0.42],
  B: [-3.64, 0.42],
  L: [1.07, 0.42],
  U: [-0.4, 1.05],
  D: [-0.4, -1.05],
};
