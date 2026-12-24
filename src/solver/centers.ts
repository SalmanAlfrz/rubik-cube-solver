import {
  FACES,
  applyMove,
  centerOrbits,
  faceOf,
  faceStart,
  movePermutation,
  parity,
  parseMove,
  solvedState,
  wings,
  type Face,
} from "../lib/cube/index.ts";
import { TURNS } from "./cubies.ts";
import { distances } from "./ranks.ts";

// First half of solving a 4x4 or 5x5: give every side one center color.
//
// White and yellow go to the top and bottom first, in any order. Then red and
// orange go to the left and right, and finally every side gets its own color.
// Each step allows fewer moves, so that it keeps what is already done. A 5x5 has
// two kinds of center stickers, next to the corners and next to the edges, that
// take turns in the first two steps and finish together.
//
// A table tells how far a cube is from the goal of a step. The search follows
// many cubes at once, always those that promise the fewest moves in total.

/** Outer turns, turns of two layers, and turns of the middle layer. */
const MOVES = [
  ...["", "w"].flatMap((wide) => FACES.map((face) => face + wide)),
  ...["3U", "3R", "3F"],
].flatMap((layer) => TURNS.map((turn) => layer + turn));
const layerOf = (move: number) => Math.floor(move / 3);
const isWide = (move: number) => move >= 18 && move < 36;
const isMiddle = (move: number) => move >= 36;
const isHalf = (move: number) => move % 3 === 1;
/** Turns around the axis from top to bottom. */
const isLevel = (move: number) => /[UD]/.test(MOVES[move]);
const pickMoves = (allowed: (move: number) => boolean) =>
  MOVES.flatMap((_, move) => (allowed(move) ? [move] : []));

// Center stickers are bits: 0-7 front and back, 8-15 right and left, 16-23 top
// and bottom. A mask says which of them have a certain color.
const BIT_ORDER: Face[] = ["F", "B", "R", "L", "U", "D"];
const AXES = 0;
const SIDES = 1;
const OWN = 2;
const COLORS_OF = ["UD", "RL", "URF"];

/** The 70 ways to choose 4 of 8. */
const fours: number[] = [];
const fourRank = new Int16Array(256);
for (let value = 0; value < 256; value++) {
  let bits = 0;
  for (let i = 0; i < 8; i++) bits += (value >> i) & 1;
  if (bits === 4) fourRank[value] = fours.push(value) - 1;
}

/** The 24 ways to hold a cube: the color on each side, in FACES order. */
const HOLDS: string[] = [];
(function visit(state: string) {
  const colors = FACES.map((_, i) => state[i * 9 + 4]).join("");
  if (HOLDS.includes(colors)) return;
  HOLDS.push(colors);
  for (const whole of ["x", "y"])
    visit(applyMove(state, 3, parseMove(whole, 3)!));
})(solvedState(3));
/** What a middle layer turn does to the six fixed centers of a 5x5. */
const holdMoves = HOLDS.map((colors, hold) =>
  MOVES.map((text, move) => {
    if (!isMiddle(move)) return hold;
    const state = [...colors].map((color) => color.repeat(9)).join("");
    const turned = applyMove(state, 3, parseMove(text.replace("3", "2"), 3)!);
    return HOLDS.indexOf(FACES.map((_, i) => turned[i * 9 + 4]).join(""));
  }),
);
/** Where the white and yellow centers are: 0 top and bottom, 1 or 2 elsewhere. */
const holdAxis = HOLDS.map((colors) => colors.indexOf("U") % 3);
const holdSide = HOLDS.map((colors) => ("RL".includes(colors[1]) ? 0 : 1));
/** One bit per axis: is this center on the opposite side? */
const holdOwn = HOLDS.map((colors) =>
  [2, 1, 0].reduce(
    (bits, face, axis) =>
      colors[face] === FACES[face] ? bits : bits | (1 << axis),
    0,
  ),
);

type Node = {
  /** Masks for each kind of sticker: which are white or yellow, red or orange,
   * and white, red or green. */
  corner: number[];
  edge: number[];
  /** 1 when the edge pieces need an odd number of swaps. Only a quarter turn of
   * two layers changes that, so it has to be right before those run out. */
  odd: number;
  hold: number;
  before: Node | null;
  move: number;
  length: number;
};

type Step = { moves: number[]; left: (node: Node, move: number) => number };

const sortedStickers = (n: number, kind: number) =>
  [...centerOrbits(n)[kind]].sort(
    (a, b) =>
      BIT_ORDER.indexOf(faceOf(n, a)) - BIT_ORDER.indexOf(faceOf(n, b)) ||
      a - b,
  );

/** Per move: where the bits of each of the three bytes go. */
function bitMoves(n: number, kind: number) {
  const stickers = sortedStickers(n, kind);
  const bits = new Int32Array(MOVES.length * 768);
  MOVES.forEach((text, move) => {
    const permutation = movePermutation(n, parseMove(text, n)!);
    const to = new Array<number>(24);
    stickers.forEach((sticker, bit) => {
      to[stickers.indexOf(permutation[sticker])] = bit;
    });
    for (let byte = 0; byte < 3; byte++)
      for (let value = 0; value < 256; value++)
        for (let i = 0; i < 8; i++)
          if ((value >> i) & 1)
            bits[move * 768 + byte * 256 + value] |= 1 << to[byte * 8 + i];
  });
  return bits;
}

const turnMask = (bits: Int32Array, mask: number, move: number) =>
  bits[move * 768 + (mask & 255)] |
  bits[move * 768 + 256 + ((mask >> 8) & 255)] |
  bits[move * 768 + 512 + (mask >> 16)];

const turnOdd = (odd: number, move: number) =>
  isWide(move) && !isHalf(move) ? 1 - odd : odd;

function build() {
  const corner = bitMoves(5, 0);
  const edge = bitMoves(5, 1);
  const halves = (move: number) =>
    (!isWide(move) && !isMiddle(move)) || isHalf(move);

  // White and yellow to the top and bottom.
  const any = pickMoves(() => true);
  const cornerAxes = distances(
    1 << 24,
    [0xff0000],
    36,
    (mask, i) => turnMask(corner, mask, any[i]),
    735471,
  );
  // The same next to the edges, together with the fixed centers.
  const keepAxes = pickMoves((m) => halves(m) || isMiddle(m) || isLevel(m));
  const axisMoves = [0, 1, 2].map((axis) =>
    keepAxes.map((m) => holdAxis[holdMoves[holdAxis.indexOf(axis)][m]]),
  );
  const edgeAxes = distances(
    3 << 24,
    [0xff0000],
    keepAxes.length,
    (state, i) =>
      turnMask(edge, state & 0xffffff, keepAxes[i]) |
      (axisMoves[state >> 24][i] << 24),
    735471 * 3,
  );

  // Red and orange to the left and right.
  const level = pickMoves((m) => halves(m) || isLevel(m));
  const cornerSides = distances(
    1 << 17,
    [0xff00],
    level.length,
    (state, i) =>
      turnMask(corner, state & 0xffff, level[i]) |
      (turnOdd(state >> 16, level[i]) << 16),
    12870 * 2,
  );
  const keepSides = pickMoves((m) => halves(m) || (isMiddle(m) && isLevel(m)));
  const edgeSides = distances(
    1 << 17,
    [0xff00],
    keepSides.length,
    (state, i) => {
      const m = keepSides[i];
      const swap = isMiddle(m) && !isHalf(m) ? 0x10000 : 0;
      return turnMask(edge, state & 0xffff, m) | ((state & 0x10000) ^ swap);
    },
    12870 * 2,
  );

  // Every side its own color. A 4x4 fits in one table; for a 5x5 each pair of
  // opposite sides has its own, which counts both kinds of stickers.
  const last = pickMoves(halves);
  const rank = (mask: number) =>
    (fourRank[mask >> 16] * 70 + fourRank[(mask >> 8) & 255]) * 70 +
    fourRank[mask & 255];
  const outerAndWide = last.filter((m) => !isMiddle(m));
  const cornerOwn = distances(
    70 ** 3,
    [rank(0x0f0f0f)],
    outerAndWide.length,
    (state, i) =>
      rank(
        turnMask(
          corner,
          (fours[Math.floor(state / 4900)] << 16) |
            (fours[Math.floor(state / 70) % 70] << 8) |
            fours[state % 70],
          outerAndWide[i],
        ),
      ),
  );
  const solvedHold = HOLDS.indexOf(FACES.join(""));
  const pairOwn = [0, 1, 2].map((axis) => {
    const shift = axis * 8;
    const byte = (bits: Int32Array, four: number, m: number) =>
      fourRank[(turnMask(bits, fours[four] << shift, m) >> shift) & 255];
    const goal = fourRank[0x0f];
    return distances(
      9800,
      [(goal * 70 + goal) * 2],
      last.length,
      (state, i) => {
        const pair = state >> 1;
        const swap = (holdOwn[holdMoves[solvedHold][last[i]]] >> axis) & 1;
        return (
          ((byte(corner, Math.floor(pair / 70), last[i]) * 70 +
            byte(edge, pair % 70, last[i])) <<
            1) |
          ((state & 1) ^ swap)
        );
      },
    );
  });

  const steps: Record<string, Step> = {
    cornerAxes: {
      moves: any,
      left: (node, m) => cornerAxes[turnMask(corner, node.corner[AXES], m)],
    },
    edgeAxes: {
      moves: keepAxes,
      left: (node, m) =>
        edgeAxes[
          turnMask(edge, node.edge[AXES], m) |
            (holdAxis[holdMoves[node.hold][m]] << 24)
        ],
    },
    cornerSides: {
      moves: level,
      left: (node, m) =>
        cornerSides[
          (turnMask(corner, node.corner[SIDES], m) & 0xffff) |
            (turnOdd(node.odd, m) << 16)
        ],
    },
    edgeSides: {
      moves: keepSides,
      left: (node, m) =>
        edgeSides[
          (turnMask(edge, node.edge[SIDES], m) & 0xffff) |
            (holdSide[holdMoves[node.hold][m]] << 16)
        ],
    },
    cornerOwn: {
      moves: last,
      left: (node, m) => cornerOwn[rank(turnMask(corner, node.corner[OWN], m))],
    },
    own: {
      moves: last,
      left: (node, m) => {
        const a = turnMask(corner, node.corner[OWN], m);
        const b = turnMask(edge, node.edge[OWN], m);
        const flips = holdOwn[holdMoves[node.hold][m]];
        let total = 0;
        for (let axis = 0; axis < 3; axis++) {
          const pair =
            fourRank[(a >> (axis * 8)) & 255] * 70 +
            fourRank[(b >> (axis * 8)) & 255];
          total += pairOwn[axis][(pair << 1) | ((flips >> axis) & 1)];
        }
        return total;
      },
    },
  };
  return { corner, edge, steps };
}

let tables: ReturnType<typeof build> | undefined;
export const centerTables = () => (tables ??= build());

/** 1 when the edge pieces need an odd number of swaps. */
function edgeParity(state: string, n: number) {
  const list = wings(n);
  const home = list.map(([a, b]) => faceOf(n, a) + faceOf(n, b));
  return parity(list.map(([a, b]) => home.indexOf(state[a] + state[b])));
}

/** Several short ways to finish the centers, as lists of moves. */
export function solveCenters(state: string, n: number, width = 400) {
  const { steps } = centerTables();
  const odd = edgeParity(state, n);
  const read = (kind: number, rename: Record<string, string>) => {
    const stickers = sortedStickers(n, kind);
    return COLORS_OF.map((colors) =>
      stickers.reduce(
        (mask, sticker, bit) =>
          colors.includes(rename[state[sticker]]) ? mask | (1 << bit) : mask,
        0,
      ),
    );
  };
  // The colors may end up on any side, as long as they fit together.
  let beam = HOLDS.map((colors): Node => {
    const rename = Object.fromEntries(
      FACES.map((face, i) => [colors[i], face]),
    );
    const fixed = FACES.map(
      (face) => rename[state[faceStart(n, face) + (n * n - 1) / 2]],
    );
    return {
      corner: read(0, rename),
      edge: n === 5 ? read(1, rename) : [],
      odd,
      hold: n === 5 ? HOLDS.indexOf(fixed.join("")) : 0,
      before: null,
      move: -1,
      length: 0,
    };
  });
  const order =
    n === 4
      ? [steps.cornerAxes, steps.cornerSides, steps.cornerOwn]
      : [
          steps.cornerAxes,
          steps.edgeAxes,
          steps.cornerSides,
          steps.edgeSides,
          steps.own,
        ];
  order.forEach((step, i) => {
    beam = finish(beam, step, n, width, i === order.length - 1);
  });
  return beam.sort((a, b) => a.length - b.length).map(pathOf);
}

function pathOf(node: Node): string[] {
  const moves: string[] = [];
  for (let at: Node | null = node; at?.before; at = at.before)
    moves.push(MOVES[at.move]);
  return moves.reverse();
}

/** Follows the best cubes until some of them reach the goal of this step. */
function finish(
  start: Node[],
  step: Step,
  n: number,
  width: number,
  isLast: boolean,
): Node[] {
  const { corner, edge } = centerTables();
  const moves = n === 4 ? step.moves.filter((m) => !isMiddle(m)) : step.moves;
  const done: Node[] = [];
  const seen = new Set<string>();
  let open: Node[] = [];
  // U2 twice changes nothing, so this asks for the cube as it is.
  const half = MOVES.indexOf("U2");
  const isDone = (node: Node) => step.left(turned(node, half), half) === 0;
  for (const node of start) (isDone(node) ? done : open).push(node);
  // Cubes that arrive one move later may turn out better further on.
  for (let late = done.length ? 1 : 0; late < 2;) {
    const byLength: number[][] = Array.from({ length: 200 }, () => []);
    open.forEach((node, parent) => {
      for (const move of moves) {
        // Two turns of the same layers in a row are really one turn.
        if (node.move >= 0 && layerOf(move) === layerOf(node.move)) continue;
        byLength[node.length + step.left(node, move)].push(
          parent * MOVES.length + move,
        );
      }
    });
    const next: Node[] = [];
    for (const codes of byLength) {
      // Spread the choice over all parents instead of taking the first ones.
      const stride = Math.max(1, codes.length / (width - next.length));
      for (let i = 0; i < codes.length && next.length < width; i += stride) {
        const code = codes[Math.floor(i)];
        const move = code % MOVES.length;
        const before = open[Math.floor(code / MOVES.length)];
        const node = turned(before, move);
        const arrived = step.left(before, move) === 0;
        // Finished centers all look alike; the edges still tell them apart.
        const key = `${node.corner} ${node.edge} ${node.odd} ${node.hold}`;
        if (seen.has(key) && !(arrived && isLast)) continue;
        seen.add(key);
        (arrived ? done : next).push(node);
      }
      if (next.length >= width) break;
    }
    if (!next.length && !done.length)
      throw new Error("No solution for the centers.");
    open = next;
    if (done.length) late++;
  }
  return done;

  function turned(before: Node, move: number): Node {
    return {
      corner: before.corner.map((mask) => turnMask(corner, mask, move)),
      edge: before.edge.map((mask) => turnMask(edge, mask, move)),
      odd: turnOdd(before.odd, move),
      hold: holdMoves[before.hold][move],
      before,
      move,
      length: before.length + 1,
    };
  }
}
