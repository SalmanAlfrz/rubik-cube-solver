import {
  TURNS,
  cornerMoves,
  edgeMoves,
  invertPieces,
  readCubies,
  rotated,
  type Cubies,
} from "./cubies.ts";
import {
  distances,
  rankPermutation,
  rankTurns,
  unrankPermutation,
  unrankTurns,
} from "./ranks.ts";

// Kociemba's two-phase algorithm for the 3x3.
//
// Phase 1 brings the cube to a state where every piece is turned the right way
// and the four middle-layer edges are in the middle layer. Phase 2 finishes it
// with only U, D and half turns. Longer first phases often allow much shorter
// second ones, so the search keeps going until the total is short enough.

const TWISTS = 2187;
const FLIPS = 2048;
const COMBOS = 495;
const PERMS = 40320;
/** Moves phase 2 may use: U U2 U' R2 F2 D D2 D' L2 B2. */
const PHASE_2 = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];

type Tables = ReturnType<typeof build>;
let tables: Tables | undefined;
/** Built once per process, in about a second. */
export const twoPhaseTables = () => (tables ??= build());

/** Which 4 of 12 slots hold middle-layer edges; 0 when all four are home. */
const comboMasks: number[] = [];
const comboRank = new Int16Array(4096);
for (let mask = 4095; mask >= 0; mask--) {
  let bits = 0;
  for (let i = 0; i < 12; i++) bits += (mask >> i) & 1;
  if (bits !== 4) continue;
  comboRank[mask] = comboMasks.length;
  comboMasks.push(mask);
}
/** Where the four edges first…first+3 are × 24 + their order. */
function rankSlice(edges: ArrayLike<number>, first = 8) {
  let mask = 0;
  const order: number[] = [];
  for (let slot = 0; slot < 12; slot++)
    if (edges[slot] >= first && edges[slot] < first + 4) {
      mask |= 1 << slot;
      order.push(edges[slot]);
    }
  return comboRank[mask] * 24 + rankPermutation(order);
}

/** Works out the six quarter turns and repeats them for halves and inverses. */
function moveTable(
  size: number,
  apply: (state: number) => (m: number) => number,
) {
  const table = new Uint16Array(size * 18);
  for (let state = 0; state < size; state++) {
    const to = apply(state);
    for (let m = 0; m < 18; m += 3) table[state * 18 + m] = to(m);
  }
  for (let state = 0; state < size; state++)
    for (let m = 0; m < 18; m += 3) {
      const half = table[table[state * 18 + m] * 18 + m];
      table[state * 18 + m + 1] = half;
      table[state * 18 + m + 2] = table[half * 18 + m];
    }
  return table;
}

function build() {
  const twist = moveTable(TWISTS, (state) => {
    const turn = unrankTurns(state, 8, 3);
    return (m) => {
      const { from, add } = cornerMoves[m];
      return rankTurns(
        from.map((s, i) => (turn[s] + add[i]) % 3),
        3,
      );
    };
  });
  const flip = moveTable(FLIPS, (state) => {
    const turn = unrankTurns(state, 12, 2);
    return (m) => {
      const { from, add } = edgeMoves[m];
      return rankTurns(
        from.map((s, i) => (turn[s] + add[i]) % 2),
        2,
      );
    };
  });
  const slice = moveTable(COMBOS * 24, (state) => {
    const mask = comboMasks[Math.floor(state / 24)];
    const order = unrankPermutation(state % 24, 4);
    const edges = new Array<number>(12).fill(0);
    let k = 0;
    for (let slot = 0; slot < 12; slot++)
      if ((mask >> slot) & 1) edges[slot] = 8 + order[k++];
    return (m) => rankSlice(edgeMoves[m].from.map((s) => edges[s]));
  });
  const corner = moveTable(PERMS, (state) => {
    const at = unrankPermutation(state, 8);
    return (m) => rankPermutation(cornerMoves[m].from.map((s) => at[s]));
  });
  const edge = new Uint16Array(PERMS * 10);
  for (let state = 0; state < PERMS; state++) {
    const at = unrankPermutation(state, 8);
    for (let i = 0; i < 10; i++)
      edge[state * 10 + i] = rankPermutation(
        edgeMoves[PHASE_2[i]].from.slice(0, 8).map((s) => at[s]),
      );
  }

  // The eight U and D edges are followed as two groups of four with the same
  // table as the middle-layer edges. This joins both groups for phase 2.
  const small = new Int8Array(COMBOS).fill(-1);
  const joined = new Uint16Array(70 * 24 * 24);
  let groups = 0;
  for (let i = 0; i < COMBOS; i++) {
    if (comboMasks[i] > 255) continue;
    small[i] = groups;
    for (let up = 0; up < 24; up++)
      for (let down = 0; down < 24; down++) {
        const order = [
          unrankPermutation(up, 4),
          unrankPermutation(down, 4).map((k) => k + 4),
        ];
        const next = [0, 0];
        const at = Array.from({ length: 8 }, (_, slot) => {
          const group = (comboMasks[i] >> slot) & 1 ? 0 : 1;
          return order[group][next[group]++];
        });
        joined[(groups * 24 + up) * 24 + down] = rankPermutation(at);
      }
    groups++;
  }

  const combo = (state: number, m: number) =>
    Math.floor(slice[state * 24 * 18 + m] / 24);
  const comboMove = new Uint16Array(COMBOS * 18);
  for (let i = 0; i < COMBOS; i++)
    for (let m = 0; m < 18; m++) comboMove[i * 18 + m] = combo(i, m);

  const twistCombo = distances(TWISTS * COMBOS, [0], 18, (s, m) => {
    const c = s % COMBOS;
    return twist[((s - c) / COMBOS) * 18 + m] * COMBOS + comboMove[c * 18 + m];
  });
  const flipCombo = distances(FLIPS * COMBOS, [0], 18, (s, m) => {
    const c = s % COMBOS;
    return flip[((s - c) / COMBOS) * 18 + m] * COMBOS + comboMove[c * 18 + m];
  });
  const twistFlip = distances(TWISTS * FLIPS, [0], 18, (s, m) => {
    const f = s & (FLIPS - 1);
    return twist[(s >> 11) * 18 + m] * FLIPS + flip[f * 18 + m];
  });
  const cornerSlice = distances(PERMS * 24, [0], 10, (s, m) => {
    const p = s % 24;
    return (
      corner[((s - p) / 24) * 18 + PHASE_2[m]] * 24 + slice[p * 18 + PHASE_2[m]]
    );
  });
  const edgeSlice = distances(PERMS * 24, [0], 10, (s, m) => {
    const p = s % 24;
    return edge[((s - p) / 24) * 10 + m] * 24 + slice[p * 18 + PHASE_2[m]];
  });
  return {
    twist,
    flip,
    slice,
    corner,
    edge,
    small,
    joined,
    twistCombo,
    flipCombo,
    twistFlip,
    cornerSlice,
    edgeSlice,
  };
}

/** One way of looking at the cube, and how to translate its solution back. */
type View = {
  twist: number;
  flip: number;
  slice: number;
  corner: number;
  /** Edges of the U and the D layer, ranked like the middle ones. */
  up: number;
  down: number;
  restore: (moves: number[]) => string[];
};

const INVERSE_TURN = [2, 1, 0];

function views(state: string): View[] {
  return [[], ["x", "y"], ["y'", "x'"]].flatMap((whole) => {
    const { state: held, face } = rotated(state, whole);
    const cubies = readCubies(held);
    const name = (m: number) => face[Math.floor(m / 3)] + TURNS[m % 3];
    const inverse: Cubies = {
      corners: invertPieces(cubies.corners, 3),
      edges: invertPieces(cubies.edges, 2),
    };
    const view = (c: Cubies, restore: View["restore"]): View => ({
      twist: rankTurns(c.corners.turn, 3),
      flip: rankTurns(c.edges.turn, 2),
      slice: rankSlice(c.edges.at),
      corner: rankPermutation(c.corners.at),
      up: rankSlice(c.edges.at, 0),
      down: rankSlice(c.edges.at, 4),
      restore,
    });
    return [
      view(cubies, (moves) => moves.map(name)),
      view(inverse, (moves) =>
        [...moves]
          .reverse()
          .map((m) => name(m - (m % 3) + INVERSE_TURN[m % 3])),
      ),
    ];
  });
}

/** Skips a second turn of one side, and orders turns of opposite sides. */
const follows = (last: number, face: number) =>
  last < 0 || (face !== last && face !== last - 3);

export type TwoPhaseOptions = {
  /** Good enough: stop searching at this many moves… */
  target?: number;
  /** …but use at least this long to look for something shorter. */
  polishMs?: number;
  /** Give up improving after this long and return the best found. */
  limitMs?: number;
};

/** Moves that solve a valid 3x3 state. */
export function solveTwoPhase(
  state: string,
  { target = 20, polishMs = 120, limitMs = 1500 }: TwoPhaseOptions = {},
): string[] {
  const {
    twist: twistMove,
    flip: flipMove,
    slice: sliceMove,
    corner: cornerMove,
    edge: edgeMove,
    small,
    joined,
    twistCombo,
    flipCombo,
    twistFlip,
    cornerSlice,
    edgeSlice,
  } = twoPhaseTables();
  const started = performance.now();
  const list = views(state);
  const path = new Int8Array(40);
  let best: { view: View; moves: number[] } | undefined;
  let bestLength = 31;
  let nodes = 0;
  let stopped = false;
  let view = list[0];

  function timeUp() {
    const elapsed = performance.now() - started;
    return (
      best !== undefined &&
      (elapsed > limitMs || (bestLength <= target && elapsed > polishMs))
    );
  }

  function phase2(
    corner: number,
    edge: number,
    slice: number,
    last: number,
    length: number,
    left: number,
  ): boolean {
    if (left === 0) return corner === 0 && edge === 0 && slice === 0;
    for (let i = 0; i < 10; i++) {
      const m = PHASE_2[i];
      const face = (m / 3) | 0;
      if (!follows(last, face)) continue;
      const c = cornerMove[corner * 18 + m];
      const s = sliceMove[slice * 18 + m];
      if (cornerSlice[c * 24 + s] >= left) continue;
      const e = edgeMove[edge * 10 + i];
      if (edgeSlice[e * 24 + s] >= left) continue;
      path[length] = m;
      if (phase2(c, e, s, face, length + 1, left - 1)) return true;
    }
    return false;
  }

  function finish(length: number, slice: number) {
    let { corner: corners, up, down } = view;
    for (let i = 0; i < length; i++) {
      const m = path[i];
      corners = cornerMove[corners * 18 + m];
      up = sliceMove[up * 18 + m];
      down = sliceMove[down * 18 + m];
    }
    const group = small[(up / 24) | 0];
    const edge = joined[(group * 24 + (up % 24)) * 24 + (down % 24)];
    const least = Math.max(
      cornerSlice[corners * 24 + slice],
      edgeSlice[edge * 24 + slice],
    );
    const last = length ? (path[length - 1] / 3) | 0 : -1;
    const most = Math.min(bestLength - 1 - length, length < 8 ? 13 : 10);
    for (let left = least; left <= most; left++)
      if (phase2(corners, edge, slice, last, length, left)) {
        bestLength = length + left;
        best = { view, moves: [...path.slice(0, bestLength)] };
        return;
      }
  }

  function phase1(
    twist: number,
    flip: number,
    slice: number,
    last: number,
    length: number,
    left: number,
  ) {
    if (left === 0) {
      // Ending on a phase 2 move only repeats a shorter first phase.
      if (length && PHASE_2.includes(path[length - 1])) return;
      finish(length, slice);
      if (timeUp()) stopped = true;
      return;
    }
    if ((++nodes & 4095) === 0 && timeUp()) stopped = true;
    for (let m = 0; m < 18 && !stopped; m++) {
      const face = (m / 3) | 0;
      if (!follows(last, face)) {
        m += 2;
        continue;
      }
      const w = twistMove[twist * 18 + m];
      const s = sliceMove[slice * 18 + m];
      const combo = (s / 24) | 0;
      if (twistCombo[w * COMBOS + combo] >= left) continue;
      const f = flipMove[flip * 18 + m];
      if (flipCombo[f * COMBOS + combo] >= left) continue;
      if (twistFlip[w * FLIPS + f] >= left) continue;
      path[length] = m;
      phase1(w, f, s, face, length + 1, left - 1);
    }
  }

  for (let depth = 0; depth < bestLength && !stopped; depth++)
    for (view of list) {
      if (stopped || depth >= bestLength) break;
      const combo = (view.slice / 24) | 0;
      const least = Math.max(
        twistCombo[view.twist * COMBOS + combo],
        flipCombo[view.flip * COMBOS + combo],
        twistFlip[view.twist * FLIPS + view.flip],
      );
      if (least <= depth)
        phase1(view.twist, view.flip, view.slice, -1, 0, depth);
    }
  if (!best) throw new Error("No solution: the cube state is not valid.");
  return best.view.restore(best.moves);
}
