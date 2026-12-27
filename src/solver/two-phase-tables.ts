import { cornerMoves, edgeMoves } from "./cubies.ts";
import {
  pairDistances,
  rankPermutation,
  rankTurns,
  unrankPermutation,
  unrankTurns,
} from "./ranks.ts";

// The tables of the two-phase algorithm: what each move does to each part of the
// cube, and how far every state of a part is from the end. two-phase.ts explains
// the algorithm and searches with them.

export const TWISTS = 2187;
export const FLIPS = 2048;
export const COMBOS = 495;
const PERMS = 40320;

// Moves 0–17 are the outer turns U U2 U' R R2 R' F … Moves 18–20 turn U one way
// and D the other way, 21–23 do that with R and L, and 24–26 with F and B.
export const WIDTH = 27;
/** The side a move turns; 6, 7 and 8 are the slices. */
export const sideOf = (m: number) => (m / 3) | 0;
/** Moves phase 2 may use: U U2 U' R2 F2 D D2 D' L2 B2 and the same as slices. */
export const PHASE_2 = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16, 18, 19, 20, 22, 25];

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
export function rankSlice(edges: ArrayLike<number>, first = 8) {
  let mask = 0;
  const order: number[] = [];
  for (let slot = 0; slot < 12; slot++)
    if (edges[slot] >= first && edges[slot] < first + 4) {
      mask |= 1 << slot;
      order.push(edges[slot]);
    }
  return comboRank[mask] * 24 + rankPermutation(order);
}

/** Adds half turns, inverses and slices to a table with the six quarter turns. */
function completeMoves(table: Uint16Array) {
  for (let at = 0; at < table.length; at += WIDTH)
    for (let m = 0; m < 18; m += 3) {
      const half = table[table[at + m] * WIDTH + m];
      table[at + m + 1] = half;
      table[at + m + 2] = table[half * WIDTH + m];
    }
  addSlices(table);
  return table;
}
function addSlices(table: Uint16Array) {
  for (let at = 0; at < table.length; at += WIDTH)
    for (let axis = 0; axis < 3; axis++)
      for (let k = 0; k < 3; k++) {
        const one = table[at + axis * 3 + k];
        table[at + 18 + axis * 3 + k] = table[one * WIDTH + axis * 3 + 11 - k];
      }
}

function moveTable(
  size: number,
  apply: (state: number) => (m: number) => number,
) {
  const table = new Uint16Array(size * WIDTH);
  for (let state = 0; state < size; state++) {
    const to = apply(state);
    for (let m = 0; m < 18; m += 3) table[state * WIDTH + m] = to(m);
  }
  return completeMoves(table);
}

/** Where every coordinate goes with every move. The same for all engines. */
function buildMoves() {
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
  const combo = new Uint16Array(COMBOS * WIDTH);
  for (let i = 0; i < COMBOS; i++)
    for (let m = 0; m < WIDTH; m++)
      combo[i * WIDTH + m] = Math.floor(slice[i * 24 * WIDTH + m] / 24);
  const corner = moveTable(PERMS, (state) => {
    const at = unrankPermutation(state, 8);
    return (m) => rankPermutation(cornerMoves[m].from.map((s) => at[s]));
  });
  // The U and D edges only stay among themselves with the moves of phase 2.
  const edge = new Uint16Array(PERMS * WIDTH);
  for (let state = 0; state < PERMS; state++) {
    const at = unrankPermutation(state, 8);
    for (const m of PHASE_2)
      if (m < 18)
        edge[state * WIDTH + m] = rankPermutation(
          edgeMoves[m].from.slice(0, 8).map((s) => at[s]),
        );
  }
  addSlices(edge);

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
  return { twist, flip, slice, combo, corner, edge, small, joined };
}
let moveTables: ReturnType<typeof buildMoves> | undefined;
export const allMoves = () => (moveTables ??= buildMoves());

/**
 * Phase 1 has 2.2 billion states, but turning or mirroring the cube around the
 * axis of phase 1 makes 16 of them alike. This numbers the 64430 kinds of flip
 * and combo, and tells how to get from any of them to the first of its kind.
 */
function buildSymmetries() {
  const { twist, flip, combo } = allMoves();
  // Three ways to look at the cube that together make all 16: a quarter turn,
  // upside down, and in a mirror. Each lists where the sides U R F D L B go.
  const ways = [
    { to: [0, 2, 4, 3, 5, 1], mirror: false },
    { to: [3, 4, 2, 0, 1, 5], mirror: false },
    { to: [0, 4, 2, 3, 1, 5], mirror: true },
  ].map(
    ({ to, mirror }) =>
      (m: number) =>
        to[sideOf(m)] * 3 + (mirror ? 2 - (m % 3) : m % 3),
  );
  /** What each state looks like each way: the same moves, seen that way. */
  const seen = (size: number, step: (state: number, m: number) => number) => {
    const maps = ways.map(() => new Int32Array(size).fill(-1));
    for (const map of maps) map[0] = 0;
    const queue = new Int32Array(size);
    for (let read = 0, end = 1; read < end; read++)
      for (let m = 0; m < 18; m += 3) {
        const next = step(queue[read], m);
        if (maps[0][next] >= 0) continue;
        maps.forEach((map, i) => {
          map[next] = step(map[queue[read]], ways[i](m));
        });
        queue[end++] = next;
      }
    /** All 16 looks of a state. */
    return (state: number) => {
      const looks: number[] = [];
      for (let i = 0; i < 16; i++)
        looks.push(
          i & 3
            ? maps[0][looks[i - 1]]
            : i & 4
              ? maps[1][looks[i - 4]]
              : i
                ? maps[2][looks[i - 8]]
                : state,
        );
      return looks;
    };
  };
  const looksOfPair = seen(
    FLIPS * COMBOS,
    (state, m) =>
      flip[((state / COMBOS) | 0) * WIDTH + m] * COMBOS +
      combo[(state % COMBOS) * WIDTH + m],
  );
  const looksOfTwist = seen(TWISTS, (state, m) => twist[state * WIDTH + m]);

  /** Per flip and combo: its kind × 16 + the way it is seen. */
  const kind = new Int32Array(FLIPS * COMBOS).fill(-1);
  /** The first state of each kind, and the ways it looks like itself. */
  const examples: number[] = [];
  const same: number[][] = [];
  for (let state = 0; state < kind.length; state++) {
    if (kind[state] >= 0) continue;
    const looks = looksOfPair(state);
    looks.forEach((look, way) => {
      if (kind[look] < 0) kind[look] = examples.length * 16 + way;
    });
    same.push([...looks.keys()].filter((way) => way && looks[way] === state));
    examples.push(state);
  }
  /** A twist seen each way, and back from there. */
  const seenTwist = new Uint16Array(TWISTS * 16);
  const backTwist = new Uint16Array(TWISTS * 16);
  for (let state = 0; state < TWISTS; state++)
    looksOfTwist(state).forEach((look, way) => {
      seenTwist[state * 16 + way] = look;
      backTwist[look * 16 + way] = state;
    });
  return { kind, examples, same, seenTwist, backTwist };
}
let symmetryTables: ReturnType<typeof buildSymmetries> | undefined;
export const symmetries = () => (symmetryTables ??= buildSymmetries());

/**
 * The distance to the end of phase 1 of every state up to `far` moves away, in
 * two bits: the distance modulo 3, or 3 for everything further. A move changes
 * the distance by at most one, so that is enough to follow it.
 */
function phase1Distances(moves: number[], far: number) {
  const { twist, flip, combo } = allMoves();
  const { kind, examples, same, seenTwist, backTwist } = symmetries();
  const table = new Uint8Array(Math.ceil((examples.length * TWISTS) / 4));
  table.fill(255);
  let frontier: number[] = [0];
  const mark = (at: number, step: number, next: number[]) => {
    const shift = (at & 3) * 2;
    if (((table[at >> 2] >> shift) & 3) !== 3) return;
    table[at >> 2] ^= (3 ^ (step % 3)) << shift;
    if (step < far - 1) next.push(at);
  };
  mark(0, 0, []);
  for (let step = 1; step < far; step++) {
    const next: number[] = [];
    for (const at of frontier) {
      const example = examples[(at / TWISTS) | 0];
      const w = (at % TWISTS) * WIDTH;
      const f = ((example / COMBOS) | 0) * WIDTH;
      const c = (example % COMBOS) * WIDTH;
      for (let i = 0; i < moves.length; i++) {
        const m = moves[i];
        const k = kind[flip[f + m] * COMBOS + combo[c + m]];
        const back = backTwist[twist[w + m] * 16 + (k & 15)];
        const first = (k >> 4) * TWISTS;
        mark(first + back, step, next);
        for (const way of same[k >> 4])
          mark(first + seenTwist[back * 16 + way], step, next);
      }
    }
    frontier = next;
  }
  return table;
}

/** What limits the search. Depends on which moves a solution may use. */
function buildEngine(slices: boolean) {
  const { twist, flip, combo, slice, corner, edge } = allMoves();
  // With slices, this counts on all three of them. Allowing more moves than a
  // solution may use keeps the limits right, and one engine fits every view.
  const moves = [...Array(slices ? 27 : 18).keys()];
  const second = PHASE_2.filter((m) => moves.includes(m));
  const far = slices ? 8 : 9;
  // In phase 2 the four middle-layer edges are home, in one of 24 orders.
  const order = slice.subarray(0, 24 * WIDTH);
  return {
    moves,
    far,
    phase1: phase1Distances(moves, far),
    twistCombo: pairDistances(twist, combo, WIDTH, moves),
    flipCombo: pairDistances(flip, combo, WIDTH, moves),
    cornerSlice: pairDistances(corner, order, WIDTH, second),
    edgeSlice: pairDistances(edge, order, WIDTH, second),
  };
}
type Engine = ReturnType<typeof buildEngine>;
const engines: { plain?: Engine; slices?: Engine } = {};
/** Built once per process, in a few seconds. */
export const twoPhaseTables = () => (engines.plain ??= buildEngine(false));
export const mSliceTables = () => (engines.slices ??= buildEngine(true));
