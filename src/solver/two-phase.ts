import type { Face } from "../lib/cube/index.ts";
import {
  TURNS,
  invertPieces,
  readCubies,
  rotated,
  type Cubies,
} from "./cubies.ts";
import { rankPermutation, rankTurns } from "./ranks.ts";
import {
  COMBOS,
  PHASE_2,
  TWISTS,
  WIDTH,
  allMoves,
  mSliceTables,
  rankSlice,
  sideOf,
  symmetries,
  twoPhaseTables,
} from "./two-phase-tables.ts";

// Kociemba's two-phase algorithm for the 3x3, with or without M moves.
//
// Phase 1 brings the cube to a state where every piece is turned the right way
// and the four middle-layer edges are in the middle layer. Phase 2 finishes it
// with only U, D and half turns. Longer first phases often allow much shorter
// second ones, so the search keeps going until it runs out of time or has tried
// everything shorter than the best way it knows.
//
// The search never moves the centers. To it, M is a turn of R and one of L that
// count as one move; `written` turns that into the M people do with their hands.

/** Skips a second turn of one side, and orders turns of opposite sides. */
function follows(last: number, side: number) {
  if (last < 0) return true;
  if (last < 6 && side < 6) return side !== last && side !== last - 3;
  // A slice next to a turn of one of its own sides is the same as two turns.
  const axis = (s: number) => (s < 6 ? s % 3 : s - 6);
  return axis(last) !== axis(side);
}

/** The moves of one search, listed by the side that turned before. */
function moveLists(slices: number[]) {
  const after = (moves: number[]) =>
    [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8].map((last) =>
      Uint8Array.from(moves.filter((m) => follows(last, sideOf(m)))),
    );
  const all = [...Array(18).keys(), ...slices];
  return {
    first: after(all),
    // Ending phase 1 on a phase 2 move only repeats a shorter first phase.
    ending: after(all.filter((m) => !PHASE_2.includes(m))),
    second: after(all.filter((m) => PHASE_2.includes(m))),
  };
}
const PLAIN = moveLists([]);
/** By the axis that M turns around. */
const WITH_M = [0, 1, 2].map((axis) =>
  moveLists([0, 1, 2].map((k) => 18 + axis * 3 + k)),
);

/** A turn of one side, or of M: 1, 2 or 3 quarters. */
type Turn = { side: Face | "M"; quarters: number };

const RING: (Face | "M")[] = ["U", "F", "D", "B"];
/**
 * Writes turns the way hands do them. M carries the centers along: the white
 * center on top goes to the front, so what turned U before turns F afterwards.
 */
function written(turns: Turn[]): string[] {
  let carried = 0;
  return turns.map(({ side, quarters }) => {
    const at = RING.indexOf(side);
    const name = at < 0 ? side : RING[(at + carried) % 4];
    if (side === "M") carried += quarters;
    return name + TURNS[quarters - 1];
  });
}

/** One way of looking at the cube, and how to translate its solution back. */
type View = {
  lists: typeof PLAIN;
  /** The original side behind each side of this view. */
  face: Face[];
  twist: number;
  flip: number;
  slice: number;
  corner: number;
  /** Edges of the U and the D layer, ranked like the middle ones. */
  up: number;
  down: number;
  restore: (moves: number[]) => string[];
};

function views(state: string, mSlice: boolean): View[] {
  return [[], ["x", "y"], ["y'", "x'"]].flatMap((whole) => {
    const { state: held, face } = rotated(state, whole);
    const axis = face.findIndex((side) => side === "R" || side === "L");
    const cubies = readCubies(held);
    const turn = (m: number): Turn => {
      const quarters = (m % 3) + 1;
      if (m < 18) return { side: face[Math.floor(m / 3)], quarters };
      return {
        side: "M",
        quarters: face[axis] === "R" ? quarters : 4 - quarters,
      };
    };
    const inverse: Cubies = {
      corners: invertPieces(cubies.corners, 3),
      edges: invertPieces(cubies.edges, 2),
    };
    const view = (c: Cubies, restore: View["restore"]): View => ({
      lists: mSlice ? WITH_M[axis] : PLAIN,
      face,
      twist: rankTurns(c.corners.turn, 3),
      flip: rankTurns(c.edges.turn, 2),
      slice: rankSlice(c.edges.at),
      corner: rankPermutation(c.corners.at),
      up: rankSlice(c.edges.at, 0),
      down: rankSlice(c.edges.at, 4),
      restore,
    });
    return [
      view(cubies, (moves) => written(moves.map(turn))),
      view(inverse, (moves) =>
        written(
          moves
            .map(turn)
            .reverse()
            .map(({ side, quarters }) => ({ side, quarters: 4 - quarters })),
        ),
      ),
    ];
  });
}

/** What every move of one view is called in another one. */
const translation = (from: View, to: View) =>
  Uint8Array.from({ length: WIDTH }, (_, m) => {
    const side = to.face.indexOf(from.face[sideOf(m) % 6]);
    if (m < 18) return side * 3 + (m % 3);
    // A slice is named after U, R or F: seen from behind it turns the other way.
    return 18 + (side % 3) * 3 + (side < 3 ? m % 3 : 2 - (m % 3));
  });

export type TwoPhaseOptions = {
  /** Also use M, the layer between left and right. */
  mSlice?: boolean;
  /** Return the best way found after this long. */
  limitMs?: number;
};

/** Moves that solve a valid 3x3 state, as few as can be found in the time. */
export function solveTwoPhase(
  state: string,
  { mSlice = false, limitMs = 1000 }: TwoPhaseOptions = {},
): string[] {
  const list = views(state, mSlice);
  const {
    far,
    moves,
    phase1: distance,
    ...limits
  } = mSlice ? mSliceTables() : twoPhaseTables();
  const { cornerSlice, edgeSlice, twistCombo, flipCombo } = limits;
  const { kind, backTwist } = symmetries();
  const {
    twist: twistMove,
    flip: flipMove,
    slice: sliceMove,
    combo: comboMove,
    corner: cornerMove,
    edge: edgeMove,
    small,
    joined,
  } = allMoves();
  // The distance of a state, from that of its neighbor and the two bits.
  const nextDistance = new Uint8Array((far + 1) * 4).fill(far);
  for (let from = 0; from <= far; from++)
    for (let to = Math.max(0, from - 1); to < Math.min(far, from + 2); to++)
      nextDistance[from * 4 + (to % 3)] = to;
  const started = performance.now();
  const path = new Uint8Array(40);
  let best: { view: View; moves: number[] } | undefined;
  let bestLength = 31;
  /** The most moves that are still worth finding. */
  let longest = 30;
  let nodes = 0;
  let stopped = false;
  let view = list[0];

  /** The two bits of a phase 1 state. */
  function bits(twist: number, flip: number, combo: number) {
    const k = kind[flip * COMBOS + combo];
    const at = (k >> 4) * TWISTS + backTwist[twist * 16 + (k & 15)];
    return (distance[at >> 2] >> ((at & 3) * 2)) & 3;
  }

  /** The distance of a view, by walking to the end of phase 1. */
  function distanceOf({ twist, flip, slice }: View) {
    let combo = (slice / 24) | 0;
    let bit = bits(twist, flip, combo);
    if (bit === 3) return far;
    let steps = 0;
    for (; twist || flip || combo; steps++) {
      const closer = moves.find(
        (m) =>
          bits(
            twistMove[twist * WIDTH + m],
            flipMove[flip * WIDTH + m],
            comboMove[combo * WIDTH + m],
          ) ===
          (bit + 2) % 3,
      )!;
      twist = twistMove[twist * WIDTH + closer];
      flip = flipMove[flip * WIDTH + closer];
      combo = comboMove[combo * WIDTH + closer];
      bit = (bit + 2) % 3;
    }
    return steps;
  }

  // A solution also ends phase 1 of the two other directions, so close to the
  // end those have to be near as well. This follows them along the path, up to
  // `known` moves.
  const others = [0, 1].map(() => ({
    known: 0,
    names: new Uint8Array(WIDTH),
    twist: new Uint16Array(40),
    flip: new Uint16Array(40),
    combo: new Uint16Array(40),
    away: new Uint8Array(40),
  }));

  function look(index: number) {
    view = list[index];
    others.forEach((other, i) => {
      const from = (index + 2 + 2 * i) % 6;
      other.known = 0;
      other.names = translation(view, list[from]);
      other.twist[0] = list[from].twist;
      other.flip[0] = list[from].flip;
      other.combo[0] = (list[from].slice / 24) | 0;
      other.away[0] = away[from];
    });
  }

  /** Whether another direction is at most `left` moves away after `length`. */
  function isNear(other: (typeof others)[0], length: number, left: number) {
    const { names, twist, flip, combo, away } = other;
    let at = Math.min(other.known, length - 1);
    for (; at < length; at++) {
      const m = names[path[at]];
      const w = twistMove[twist[at] * WIDTH + m];
      const f = flipMove[flip[at] * WIDTH + m];
      const c = comboMove[combo[at] * WIDTH + m];
      twist[at + 1] = w;
      flip[at + 1] = f;
      combo[at + 1] = c;
      away[at + 1] = nextDistance[away[at] * 4 + bits(w, f, c)];
    }
    other.known = at;
    return away[at] <= left;
  }

  const usesM = (length: number) =>
    path.subarray(0, length).some((m) => m >= 18);
  /** Shorter, or as short but with the M moves that were asked for. */
  const isBetter = (length: number) => length < bestLength || usesM(length);

  function phase2(
    corner: number,
    edge: number,
    slice: number,
    last: number,
    length: number,
    left: number,
  ): boolean {
    if (left === 0)
      return corner === 0 && edge === 0 && slice === 0 && isBetter(length);
    const moves = view.lists.second[last + 1];
    for (let i = 0; i < moves.length; i++) {
      const m = moves[i];
      const c = cornerMove[corner * WIDTH + m];
      const s = sliceMove[slice * WIDTH + m];
      if (cornerSlice[c * 24 + s] >= left) continue;
      const e = edgeMove[edge * WIDTH + m];
      if (edgeSlice[e * 24 + s] >= left) continue;
      path[length] = m;
      if (phase2(c, e, s, sideOf(m), length + 1, left - 1)) return true;
    }
    return false;
  }

  function finish(corner: number, slice: number, length: number) {
    const most = Math.min(longest - length, length < 8 ? 13 : 10);
    const least = cornerSlice[corner * 24 + slice];
    if (least > most) return;
    let { up, down } = view;
    for (let i = 0; i < length; i++) {
      up = sliceMove[up * WIDTH + path[i]];
      down = sliceMove[down * WIDTH + path[i]];
    }
    const group = small[(up / 24) | 0];
    const edge = joined[(group * 24 + (up % 24)) * 24 + (down % 24)];
    const last = length ? sideOf(path[length - 1]) : -1;
    for (
      let left = Math.max(least, edgeSlice[edge * 24 + slice]);
      left <= most;
      left++
    )
      if (phase2(corner, edge, slice, last, length, left)) {
        bestLength = length + left;
        longest = mSlice && !usesM(bestLength) ? bestLength : bestLength - 1;
        best = { view, moves: [...path.slice(0, bestLength)] };
        return;
      }
  }

  function phase1(
    twist: number,
    flip: number,
    combo: number,
    corner: number,
    slice: number,
    away: number,
    last: number,
    length: number,
    left: number,
  ) {
    if ((++nodes & 1023) === 0 && best)
      stopped = performance.now() - started > limitMs;
    const { first, ending } = view.lists;
    const moves = (left === 1 ? ending : first)[last + 1];
    for (let i = 0; i < moves.length && !stopped; i++) {
      const m = moves[i];
      const w = twistMove[twist * WIDTH + m];
      const c = comboMove[combo * WIDTH + m];
      if (twistCombo[w * COMBOS + c] >= left) continue;
      const f = flipMove[flip * WIDTH + m];
      if (flipCombo[f * COMBOS + c] >= left) continue;
      const to = nextDistance[away * 4 + bits(w, f, c)];
      if (to >= left) continue;
      path[length] = m;
      for (const other of others)
        if (other.known > length) other.known = length;
      const rest = longest - length - 1;
      if (
        left > 1 &&
        rest < far &&
        !others.every((other) => isNear(other, length + 1, rest))
      )
        continue;
      const p = cornerMove[corner * WIDTH + m];
      const s = sliceMove[slice * WIDTH + m];
      if (left === 1) finish(p, s, length + 1);
      else phase1(w, f, c, p, s, to, sideOf(m), length + 1, left - 1);
    }
  }

  const away = list.map(distanceOf);
  // A first phase as long as the best way known has nothing left to improve.
  for (let depth = 0; depth <= longest && !stopped; depth++)
    for (let i = 0; i < list.length && !stopped && depth <= longest; i++) {
      if (away[i] > depth) continue;
      look(i);
      const { twist, flip, slice, corner } = view;
      const combo = (slice / 24) | 0;
      if (!depth) finish(corner, slice, 0);
      else phase1(twist, flip, combo, corner, slice, away[i], -1, 0, depth);
    }
  if (!best) throw new Error("No solution: the cube state is not valid.");
  return best.view.restore(best.moves);
}
