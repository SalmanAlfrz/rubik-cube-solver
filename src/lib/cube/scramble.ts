import type { CubeSize } from "./faces.ts";

const AXIS = ["U", "D", "R", "L", "F", "B"] as const;
const LENGTH: Record<CubeSize, number> = { 2: 10, 3: 20, 4: 40, 5: 60 };

/**
 * A random list of moves without wasted turns: never the same side twice in a
 * row, and never a side, its opposite, then the first side again.
 */
export function scramble(n: CubeSize = 3, random = Math.random): string[] {
  const pick = (max: number) => Math.floor(random() * max);
  const sides = n === 2 ? ["U", "R", "F"] : AXIS;
  const moves: string[] = [];
  let last = -1;
  let beforeLast = -1;
  while (moves.length < LENGTH[n]) {
    const side = pick(sides.length);
    if (side === last) continue;
    const axis = (i: number) => (n === 2 ? i : i >> 1);
    if (axis(side) === axis(last) && axis(last) === axis(beforeLast)) continue;
    const wide = n > 3 && pick(2) ? "w" : "";
    moves.push(sides[side] + wide + ["", "'", "2"][pick(3)]);
    beforeLast = last;
    last = side;
  }
  return moves;
}
