import {
  FACES,
  applyMove,
  movePermutation,
  parseMove,
  type Face,
} from "../lib/cube/index.ts";

// A cube seen as pieces: which piece sits in each slot, and how it is turned.
// Everything is derived from the sticker moves in lib/cube, so both views of
// the cube always agree.

export const TURNS = ["", "2", "'"] as const;
/** The 18 outer turns: U U2 U' R R2 R' F … in FACES order. */
export const OUTER = FACES.flatMap((face) => TURNS.map((turn) => face + turn));

const face3 = (face: Face) => FACES.indexOf(face) * 9;
const read = (names: string) =>
  names
    .split(" ")
    .map((piece) =>
      piece
        .match(/[URFDLB]\d/g)!
        .map((name) => face3(name[0] as Face) + Number(name[1])),
    );
// Corners clockwise from their U/D sticker; edges from their U/D (or F/B) one.
export const CORNERS = read(
  "U8R0F2 U6F0L2 U0L0B2 U2B0R2 D2F8R6 D0L8F6 D6B8L6 D8R8B6",
);
export const EDGES = read(
  "U5R1 U7F1 U3L1 U1B1 D5R7 D1F7 D3L7 D7B7 F5R3 F3L5 B5L3 B3R5",
);

export type Pieces = { at: number[]; turn: number[] };
export type Cubies = { corners: Pieces; edges: Pieces };

const homeFace = (sticker: number) => FACES[Math.floor(sticker / 9)];

function readPieces(state: string, slots: number[][]): Pieces {
  const home = slots.map((slot) => slot.map(homeFace));
  const at: number[] = [];
  const turn: number[] = [];
  for (const slot of slots) {
    const colors = slot.map((i) => state[i]);
    const piece = home.findIndex((h) =>
      h.every((color) => colors.includes(color)),
    );
    if (piece < 0) throw new Error("Unknown piece.");
    at.push(piece);
    turn.push(colors.indexOf(home[piece][0]));
  }
  return { at, turn };
}

export const readCubies = (state: string): Cubies => ({
  corners: readPieces(state, CORNERS),
  edges: readPieces(state, EDGES),
});

/** How one move carries pieces: slot s receives slot from[s], turned by add[s]. */
export type PieceMove = { from: number[]; add: number[] };

function pieceMove(permutation: Int16Array, slots: number[][]): PieceMove {
  const from: number[] = [];
  const add: number[] = [];
  for (const slot of slots) {
    const source = permutation[slot[0]];
    const s = slots.findIndex((other) => other.includes(source));
    const k = slots[s].indexOf(source);
    from.push(s);
    add.push((slot.length - k) % slot.length);
  }
  return { from, add };
}

export const cornerMoves = OUTER.map((text) =>
  pieceMove(movePermutation(3, parseMove(text, 3)!), CORNERS),
);
export const edgeMoves = OUTER.map((text) =>
  pieceMove(movePermutation(3, parseMove(text, 3)!), EDGES),
);

export function movePieces(p: Pieces, move: PieceMove, mod: number): Pieces {
  return {
    at: move.from.map((s) => p.at[s]),
    turn: move.from.map((s, i) => (p.turn[s] + move.add[i]) % mod),
  };
}

export function invertPieces(p: Pieces, mod: number): Pieces {
  const at: number[] = [];
  const turn: number[] = [];
  p.at.forEach((piece, slot) => {
    at[piece] = slot;
    turn[piece] = (mod - p.turn[slot]) % mod;
  });
  return { at, turn };
}

/**
 * The same cube held another way, with colors renamed so the centers are home
 * again. `face[i]` is the original side behind side i of the new cube.
 */
export function rotated(state: string, whole: string[]) {
  let turned = state;
  for (const text of whole) turned = applyMove(turned, 3, parseMove(text, 3)!);
  const face = FACES.map((_, i) => turned[i * 9 + 4] as Face);
  const rename = Object.fromEntries(face.map((f, i) => [f, FACES[i]]));
  return { state: [...turned].map((c) => rename[c]).join(""), face };
}
