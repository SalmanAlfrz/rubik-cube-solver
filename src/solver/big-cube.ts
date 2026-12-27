import {
  FACES,
  applyMoves,
  parity,
  solvedState,
  type Face,
} from "../lib/cube/index.ts";
import { centerTables, solveCenters } from "./centers.ts";
import { readCubies } from "./cubies.ts";
import { edgeTables, pairEdges, simplify } from "./edges.ts";
import { solveTwoPhase } from "./two-phase.ts";
import { twoPhaseTables } from "./two-phase-tables.ts";

/** Swaps two edge pairs of a 4x4 that cannot be swapped on a 3x3. */
const SWAP_EDGES = ["2R2", "U2", "2R2", "Uw2", "2R2", "Uw2"];

export function prepareBigCube(n: number) {
  centerTables();
  edgeTables(n);
  // The last part is solved like a 3x3.
  twoPhaseTables();
}

/** The 3x3 that a cube with finished centers and edges behaves like. */
function asThree(state: string, n: number) {
  const pick = [0, 1, n - 1];
  const small = solvedState(3)
    .split("")
    .map((_, i) => {
      const row = pick[Math.floor((i % 9) / 3)];
      return state[Math.floor(i / 9) * n * n + row * n + pick[i % 3]];
    });
  // Name every color after the side where its center is.
  const rename = Object.fromEntries(
    FACES.map((face, i) => [small[i * 9 + 4], face]),
  );
  return small.map((color) => rename[color] as Face).join("");
}

/** Two pieces trading places is impossible on a 3x3, but not on a 4x4. */
function isSwapped(state: string, n: number) {
  const { corners, edges } = readCubies(asThree(state, n));
  return parity(corners.at) !== parity(edges.at);
}

/** Solves a 4x4 or 5x5: centers first, then edges, then like a 3x3. */
export function solveBigCube(
  state: string,
  n: number,
  limitMs: number,
): string[] {
  const { moves, swapped } = pairEdges(
    state,
    n,
    solveCenters(state, n).slice(0, 12),
    (at) => isSwapped(at, n),
    SWAP_EDGES.length,
  );
  const paired = simplify([...moves, ...(swapped ? SWAP_EDGES : [])]);
  const three = asThree(applyMoves(state, n, paired), n);
  return simplify([...paired, ...solveTwoPhase(three, { limitMs })]);
}
