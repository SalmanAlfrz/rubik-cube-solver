import { FACES, solvedState, type Face } from "../lib/cube/index.ts";
import { CORNERS, OUTER, cornerMoves, readCubies } from "./cubies.ts";
import {
  distances,
  rankPermutation,
  rankTurns,
  unrankPermutation,
  unrankTurns,
} from "./ranks.ts";

// The 2x2 is small enough to know the shortest solution of every state. The
// corner at the back, bottom left stays put, so U, R and F reach everything:
// 7! orders × 3^6 twists.

const ORDERS = 5040;
const TWISTS = 729;
const FIXED = 6;
const FREE = [0, 1, 2, 3, 4, 5, 7];
const MOVES = OUTER.flatMap((text, m) => ("URF".includes(text[0]) ? [m] : []));
const OPPOSITE: Record<Face, Face> = {
  U: "D",
  D: "U",
  R: "L",
  L: "R",
  F: "B",
  B: "F",
};

let tables: ReturnType<typeof build> | undefined;
export const twoByTwoTables = () => (tables ??= build());

function build() {
  const order = new Uint16Array(ORDERS * 9);
  const twist = new Uint16Array(TWISTS * 9);
  const index = (slot: number) => FREE.indexOf(slot);
  for (let state = 0; state < ORDERS; state++) {
    const at = unrankPermutation(state, 7);
    MOVES.forEach((m, i) => {
      const { from } = cornerMoves[m];
      order[state * 9 + i] = rankPermutation(
        FREE.map((slot) => at[index(from[slot])]),
      );
    });
  }
  for (let state = 0; state < TWISTS; state++) {
    const turn = unrankTurns(state, 7, 3);
    MOVES.forEach((m, i) => {
      const { from, add } = cornerMoves[m];
      twist[state * 9 + i] = rankTurns(
        FREE.map((slot) => (turn[index(from[slot])] + add[slot]) % 3),
        3,
      );
    });
  }
  const distance = distances(ORDERS * TWISTS, [0], 9, (s, i) => {
    const t = s % TWISTS;
    return order[((s - t) / TWISTS) * 9 + i] * TWISTS + twist[t * 9 + i];
  });
  return { order, twist, distance };
}

/** The shortest solution, at most 11 moves. */
export function solveTwoByTwo(state: string): string[] {
  const { order, twist, distance } = twoByTwoTables();
  // Put the 2x2 corners on a 3x3, named after the corner that stays put.
  const at = (sticker: number) => {
    const row = Math.floor((sticker % 9) / 3) / 2;
    const col = ((sticker % 9) % 3) / 2;
    return state[Math.floor(sticker / 9) * 4 + row * 2 + col] as Face;
  };
  const rename = {} as Record<Face, Face>;
  for (const sticker of CORNERS[FIXED]) {
    const home = FACES[Math.floor(sticker / 9)];
    rename[at(sticker)] = home;
    rename[OPPOSITE[at(sticker)]] = OPPOSITE[home];
  }
  const full = [...solvedState(3)];
  for (const sticker of CORNERS.flat()) full[sticker] = rename[at(sticker)];

  const { corners } = readCubies(full.join(""));
  let o = rankPermutation(FREE.map((slot) => FREE.indexOf(corners.at[slot])));
  let t = rankTurns(
    FREE.map((slot) => corners.turn[slot]),
    3,
  );
  const moves: string[] = [];
  let left = distance[o * TWISTS + t];
  if (left < 0) throw new Error("No solution: the cube state is not valid.");
  while (left > 0)
    for (let i = 0; i < 9; i++) {
      const nextOrder = order[o * 9 + i];
      const nextTwist = twist[t * 9 + i];
      if (distance[nextOrder * TWISTS + nextTwist] !== left - 1) continue;
      [o, t] = [nextOrder, nextTwist];
      moves.push(OUTER[MOVES[i]]);
      left--;
      break;
    }
  return moves;
}
