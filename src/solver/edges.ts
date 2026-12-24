import {
  FACES,
  applyMoves,
  faceOf,
  movePermutation,
  parseMove,
  stickerPosition,
  wings,
  type Face,
} from "../lib/cube/index.ts";
import { OUTER, TURNS } from "./cubies.ts";

// Second half of solving a 4x4 or 5x5: bring edge pieces of the same colors
// together, without disturbing the centers.
//
// Every trick here turns two layers, does something with the outer layers, and
// turns the two layers back: Uw (R U R') Uw'. Up to two outer turns before a
// trick choose which pieces it joins; those need no undoing, because the cube
// is solved like a 3x3 afterwards.
//
// The 24 edge pieces that are not in the middle are numbered 0 to 23. Each has a
// place, and in that place a wish: the piece that would fit its neighbor. On a
// 5x5 the neighbor is the middle piece, on a 4x4 it is the other half.

type Trick = {
  moves: string[];
  /** Places, as bits, whose piece and wish get parted. */
  parts: number;
};
type Shift = { moves: string[]; pieces: Uint8Array; wishes: Uint8Array };
type Tables = {
  /** Per place: sticker of the piece, its other sticker, and the partner place. */
  places: { sticker: number; other: number; middle: number[]; twin: number }[];
  /** Number of the piece with these two colors, in this order. */
  numbers: Map<string, number>;
  setups: Shift[];
  tricks: Trick[];
  /** Which tricks bring the piece at place p next to wish w: joins[p * 24 + w]. */
  joins: number[][];
};

const tables = new Map<number, Tables>();
export function edgeTables(n: number): Tables {
  let known = tables.get(n);
  if (!known) tables.set(n, (known = build(n)));
  return known;
}

function build(n: number): Tables {
  const position = (sticker: number) => stickerPosition(n, sticker);
  const list = wings(n);
  const facesOf = ([a, b]: [number, number]) => faceOf(n, a) + faceOf(n, b);
  const places = list.map((pair) => {
    const [sticker, other] = pair;
    const twin = list.findIndex(
      ([a, b]) =>
        faceOf(n, a) === faceOf(n, other) &&
        faceOf(n, b) === faceOf(n, sticker),
    );
    // Middle edge stickers on the same two sides, on odd cubes only.
    const at = position(sticker).map((x) => (Math.abs(x) === n - 1 ? x : 0));
    const middle = [sticker, other].map((s) => {
      const start = Math.floor(s / (n * n)) * n * n;
      for (let i = start; i < start + n * n; i++)
        if (position(i).join() === at.map((x) => x + 0).join()) return i;
      return -1;
    });
    return { sticker, other, middle, twin };
  });
  const numbers = new Map(list.map((pair, i) => [facesOf(pair), i]));
  const placeOf = new Map(places.map((p, i) => [p.sticker, i]));
  const middleOf = new Map(places.map((p, i) => [p.middle[0], i]));

  function shift(moves: string[]): Shift {
    let permutation = Int16Array.from({ length: 6 * n * n }, (_, i) => i);
    for (const text of moves) {
      const step = movePermutation(n, parseMove(text, n)!);
      permutation = step.map((from) => permutation[from]);
    }
    const pieces = Uint8Array.from(places, (p) =>
      placeOf.get(permutation[p.sticker])!,
    );
    const wishes = Uint8Array.from(places, (p, i) =>
      n % 2
        ? middleOf.get(permutation[p.middle[0]])!
        : places[pieces[places[i].twin]].twin,
    );
    return { moves, pieces, wishes };
  }

  const setups = [
    shift([]),
    ...OUTER.map((move) => shift([move])),
    ...OUTER.flatMap((a) =>
      OUTER.flatMap((b) => {
        const [i, j] = [
          FACES.indexOf(a[0] as Face),
          FACES.indexOf(b[0] as Face),
        ];
        // Opposite sides commute, so one order is enough.
        return i === j || (i % 3 === j % 3 && i > j) ? [] : [shift([a, b])];
      }),
    ),
  ];

  const inverse = (move: string) =>
    move.endsWith("2") ? move : move.endsWith("'") ? move[0] : `${move}'`;
  const quarter = ["", "'"];
  const tricks: Trick[] = [];
  const joins: number[][] = Array.from({ length: 576 }, () => []);
  const effects = new Set<string>();
  const add = (moves: string[]) => {
    const { pieces, wishes } = shift(moves);
    const parted = [...places.keys()].filter((i) => pieces[i] !== wishes[i]);
    const effect = parted
      .map((i) => `${pieces[i]}-${wishes[i]}`)
      .sort()
      .join();
    if (!effect || effects.has(effect)) return;
    effects.add(effect);
    let parts = 0;
    for (const i of parted) {
      joins[pieces[i] * 24 + wishes[i]].push(tricks.length);
      parts |= 1 << wishes[i];
    }
    tricks.push({ moves, parts });
  };
  // On a 4x4, turning two layers from above or from below is the same trick.
  const bases = n % 2 ? FACES : FACES.slice(0, 3);
  const wrap = (inner: (sides: Face[], ends: Face[]) => string[][]) => {
    for (const base of bases) {
      const axis = FACES.indexOf(base) % 3;
      const ends = [FACES[axis], FACES[axis + 3]];
      const sides = FACES.filter((face) => !ends.includes(face));
      for (const moves of inner(sides, ends))
        for (const turn of TURNS)
          add([
            `${base}w${turn}`,
            ...moves,
            `${base}w${turn === "2" ? "2" : turn ? "" : "'"}`,
          ]);
    }
  };
  const endTurns = (ends: Face[]) =>
    ends.flatMap((end) => TURNS.map((turn) => end + turn));
  wrap((sides, ends) =>
    sides.flatMap((side) =>
      TURNS.flatMap((turn) =>
        endTurns(ends).map((end) => [side + turn, end, inverse(side + turn)]),
      ),
    ),
  );
  // R F' U R' F flips one edge; needed when the last few are left.
  wrap((sides, ends) =>
    sides.flatMap((a) =>
      sides
        .filter((b) => FACES.indexOf(a) % 3 !== FACES.indexOf(b) % 3)
        .flatMap((b) =>
          quarter.flatMap((s) =>
            quarter.flatMap((t) =>
              endTurns(ends).map((end) => [
                a + s,
                b + t,
                end,
                inverse(a + s),
                inverse(b + t),
              ]),
            ),
          ),
        ),
    ),
  );
  return { places, numbers, setups, tricks, joins };
}

type Node = {
  /** How many of the 24 places have their wish. */
  joined: number;
  /** Worked out only when it is this cube's turn. */
  moves: () => string[];
};

const countBits = (bits: number) => {
  let count = 0;
  for (; bits; bits &= bits - 1) count++;
  return count;
};

/** All edges are paired. `swapped` tells whether two of them trade places. */
export type PairedEdges = { moves: string[]; swapped: boolean };

/**
 * Joins all edges after one of the given beginnings and returns the shortest
 * result found, beginning included. `extra` is the price of a leftover swap.
 */
export function pairEdges(
  state: string,
  n: number,
  beginnings: string[][],
  isSwapped: (state: string) => boolean,
  extra: number,
  width = 6,
): PairedEdges {
  const { places, numbers, setups, tricks, joins } = edgeTables(n);
  const byLength: Node[][] = [];
  const keep = (length: number, node: Node) => {
    const list = (byLength[length] ??= []);
    const at = list.findIndex((other) => other.joined < node.joined);
    list.splice(at < 0 ? list.length : at, 0, node);
    if (list.length > width) list.pop();
  };
  // Colors are read as they are, so the numbers only have to be consistent.
  const read = (moves: string[]) => {
    const at = applyMoves(state, n, moves);
    const number = (a: number, b: number) => numbers.get(at[a] + at[b])!;
    const pieces = places.map((p) => number(p.sticker, p.other));
    const wishes = places.map((p) =>
      n % 2
        ? number(p.middle[0], p.middle[1])
        : number(places[p.twin].other, places[p.twin].sticker),
    );
    return { at, pieces, wishes };
  };
  for (const moves of beginnings) {
    const { pieces, wishes } = read(moves);
    const joined = pieces.filter((piece, i) => piece === wishes[i]).length;
    keep(moves.length, { joined, moves: () => moves });
  }

  let best: (PairedEdges & { cost: number }) | undefined;
  const gains = new Uint8Array(tricks.length);
  const wishPlace = new Uint8Array(24);
  for (let length = 0; length < byLength.length; length++) {
    // The shortest trick takes five moves.
    if (best && length + 5 >= best.cost) break;
    for (const node of byLength[length] ?? []) {
      const moves = node.moves();
      const { at, pieces, wishes } = read(moves);
      if (node.joined === 24) {
        const swapped = isSwapped(at);
        const cost = moves.length + (swapped ? extra : 0);
        if (!best || cost < best.cost) best = { moves, swapped, cost };
        continue;
      }
      const lastLayer = moves.at(-1)?.slice(0, 2);
      for (const setup of setups) {
        let whole = 0;
        for (let i = 0; i < 24; i++) wishPlace[wishes[setup.wishes[i]]] = i;
        const touched: number[] = [];
        for (let i = 0; i < 24; i++) {
          const wanted = wishPlace[pieces[setup.pieces[i]]];
          if (wanted === i) {
            whole |= 1 << i;
            continue;
          }
          for (const trick of joins[i * 24 + wanted])
            if (gains[trick]++ === 0) touched.push(trick);
        }
        for (const index of touched) {
          const trick = tricks[index];
          const gain = gains[index] - countBits(trick.parts & whole);
          gains[index] = 0;
          if (gain <= 0) continue;
          const joined = node.joined + gain;
          const merges =
            !setup.moves.length && lastLayer === trick.moves[0].slice(0, 2);
          const total =
            length + setup.moves.length + trick.moves.length - (merges ? 1 : 0);
          const list = byLength[total];
          if (list?.length === width && list[width - 1].joined >= joined)
            continue;
          if (best && total >= best.cost) continue;
          keep(total, {
            joined,
            moves: () => simplify([...moves, ...setup.moves, ...trick.moves]),
          });
        }
      }
    }
  }
  if (!best) throw new Error("No solution for the edges.");
  return best;
}

/** Joins turns of the same layers: U U becomes U2, and U U' disappears. */
export function simplify(moves: string[]): string[] {
  const result: { layer: string; turns: number }[] = [];
  const axis = (layer: string) =>
    FACES.indexOf(layer.replace(/[^URFDLB]/g, "") as Face) % 3;
  for (const text of moves) {
    const [, layer, suffix] = /^(\d?[URFDLB]w?)(.*)$/.exec(text)!;
    const turns = suffix === "2" ? 2 : suffix === "'" ? 3 : 1;
    // Turns around the same axis may change places, so look past them.
    let at = result.length - 1;
    while (
      at >= 0 &&
      result[at].layer !== layer &&
      axis(result[at].layer) === axis(layer)
    )
      at--;
    if (at >= 0 && result[at].layer === layer) {
      result[at].turns = (result[at].turns + turns) % 4;
      if (!result[at].turns) result.splice(at, 1);
    } else result.push({ layer, turns });
  }
  return result.map(({ layer, turns }) => layer + ["", "", "2", "'"][turns]);
}
