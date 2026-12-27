import {
  EMPTY,
  FACES,
  NORMALS,
  faceOf,
  faceStart,
  solvedState,
  stickerPosition,
  type Face,
  type Vec,
} from "./faces.ts";

export type Move = {
  text: string;
  face: Face;
  /** First and last layer that turn, counted from `face` starting at 0. */
  from: number;
  to: number;
  /** Quarter turns clockwise: 1, 2, or 3 (= counter-clockwise). */
  turns: 1 | 2 | 3;
  /** True for x, y, z: the whole cube turns and no layer moves. */
  whole: boolean;
};

const ALIAS: Record<string, Face> = {
  M: "L",
  E: "D",
  S: "F",
  x: "R",
  y: "U",
  z: "F",
};

/** Reads one move such as R, U', F2, Rw, 3Uw' or 2R. Null when it is unknown. */
export function parseMove(text: string, n: number): Move | null {
  const match = /^(\d?)([URFDLBMESxyzurfdlb])(w?)(2'?|')?$/.exec(text);
  if (!match) return null;
  const [, count, letter, wide, suffix] = match;
  const face = ALIAS[letter] ?? (letter.toUpperCase() as Face);
  const whole = "xyz".includes(letter);
  let from = 0;
  let to = 0;
  if (letter in ALIAS) {
    if (count || wide) return null;
    if (whole) to = n - 1;
    else if (n < 3) return null;
    else {
      from = 1;
      to = n - 2;
    }
  } else if (wide || letter !== letter.toUpperCase()) {
    to = (count ? Number(count) : 2) - 1;
  } else if (count) {
    from = to = Number(count) - 1;
  }
  if (from < 0 || to < from || to > n - 1) return null;
  const turns = !suffix ? 1 : suffix[0] === "2" ? 2 : 3;
  return { text, face, from, to, turns, whole };
}

/** Splits an algorithm into moves and accepts the quotes phones like to insert. */
export function splitMoves(algorithm: string): string[] {
  return algorithm
    .replace(/[()[\],]/g, " ")
    .replace(/[’‘`´′]/g, "'")
    .split(/\s+/)
    .filter(Boolean);
}

/** First move that is not valid on this cube size, or null. */
export const unknownMove = (moves: string[], n: number) =>
  moves.find((move) => !parseMove(move, n)) ?? null;

export function invertMove(text: string): string {
  if (/2'?$/.test(text)) return text.replace(/'$/, "");
  return text.endsWith("'") ? text.slice(0, -1) : `${text}'`;
}

export const invertMoves = (moves: string[]) =>
  [...moves].reverse().map(invertMove);

/** Clockwise quarter turn seen from the side `axis` points at. */
export function quarterTurn(p: Vec, axis: Vec): Vec {
  const [x, y, z] = p;
  if (axis[0]) return axis[0] > 0 ? [x, z, -y] : [x, -z, y];
  if (axis[1]) return axis[1] > 0 ? [-z, y, x] : [z, y, -x];
  return axis[2] > 0 ? [y, -x, z] : [-y, x, z];
}

/** Layer of a cubie counted from `face`, starting at 0. */
export function layerOf(n: number, position: Vec, face: Face) {
  const v = NORMALS[face];
  const depth = position[0] * v[0] + position[1] * v[1] + position[2] * v[2];
  return (n - 1 - depth) / 2;
}

const slotKey = (position: Vec, normal: Vec) =>
  `${position.join()}|${normal.join()}`;

const slotIndex = new Map<number, Map<string, number>>();
function slots(n: number) {
  let map = slotIndex.get(n);
  if (!map) {
    map = new Map();
    for (let i = 0; i < 6 * n * n; i++)
      map.set(slotKey(stickerPosition(n, i), NORMALS[faceOf(n, i)]), i);
    slotIndex.set(n, map);
  }
  return map;
}

const cache = new Map<string, Int16Array>();

/** Where each sticker comes from: next[i] = current[permutation[i]]. */
export function movePermutation(n: number, move: Move): Int16Array {
  const key = `${n}${move.face}${move.from}${move.to}${move.turns}`;
  const known = cache.get(key);
  if (known) return known;
  const index = slots(n);
  const result = Int16Array.from({ length: 6 * n * n }, (_, i) => i);
  const axis = NORMALS[move.face];
  for (let i = 0; i < result.length; i++) {
    let position = stickerPosition(n, i);
    const layer = layerOf(n, position, move.face);
    if (layer < move.from || layer > move.to) continue;
    let normal = NORMALS[faceOf(n, i)];
    for (let turn = 0; turn < move.turns; turn++) {
      position = quarterTurn(position, axis);
      normal = quarterTurn(normal, axis);
    }
    // Adding 0 turns -0 into 0 so the key matches.
    const clean = (v: Vec) => v.map((q) => q + 0) as Vec;
    result[index.get(slotKey(clean(position), clean(normal)))!] = i;
  }
  cache.set(key, result);
  return result;
}

export function applyMove(state: string, n: number, move: Move): string {
  const permutation = movePermutation(n, move);
  let next = "";
  for (let i = 0; i < permutation.length; i++) next += state[permutation[i]];
  return next;
}

/** Applies moves in order. Throws on notation this size does not know. */
export function applyMoves(state: string, n: number, moves: string[]): string {
  let current = state;
  for (const text of moves) {
    const move = parseMove(text, n);
    if (!move) throw new Error(`Notasi tidak dikenal: ${text}`);
    current = applyMove(current, n, move);
  }
  return current;
}

export const stateAfter = (n: number, moves: string[]) =>
  applyMoves(solvedState(n), n, moves);

/** Every face shows one color, whichever way the cube is held. */
export function isSolved(state: string, n: number): boolean {
  const size = n * n;
  for (let i = 0; i < state.length; i++)
    if (state[i] !== state[Math.floor(i / size) * size]) return false;
  return true;
}

/**
 * Color of each move tile: the center color of the side that turns, so a red
 * tile means "the side with the red center". Null when there is no such side
 * (inner layers, whole-cube turns, and even cubes without fixed centers).
 */
export function tileColors(
  n: number,
  start: string,
  moves: string[],
): (Face | null)[] {
  let state = start;
  return moves.map((text) => {
    const move = parseMove(text, n);
    if (!move) return null;
    const color = state[faceStart(n, move.face) + (n * n - 1) / 2];
    // The middle layer carries the centers along, just like the whole cube.
    state = applyMove(state, n, move);
    if (move.whole || move.from > 0 || n % 2 === 0) return null;
    return (FACES as readonly string[]).includes(color)
      ? (color as Face)
      : null;
  });
}

/** What a tile is drawn in. M, E and S are gray, since they turn no side. */
export const tileFill = (move: string, color: Face | null = null) =>
  color ?? (/^[MES]/.test(move) ? EMPTY : "U");
