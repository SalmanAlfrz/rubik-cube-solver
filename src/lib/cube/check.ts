import {
  EMPTY,
  FACES,
  faceOf,
  faceStart,
  isCenter,
  sizeOf,
  stickerPosition,
  type Face,
} from "./faces.ts";
import { movePermutation, parseMove } from "./moves.ts";

/**
 * A reason the cube cannot be solved, and where to look on the real cube. The
 * words for it are in src/i18n, one set per language.
 */
export type CubeIssue = {
  kind:
    | "size"
    | "empty"
    | "count"
    | "middle"
    | "centers"
    | "sameColor"
    | "opposite"
    | "mirrored"
    | "twice"
    | "sameWay"
    | "flipped"
    | "twisted"
    | "swapped"
    | "stickers";
  stickers: number[];
  faces: Face[];
  /** Colors of the piece or stickers this is about. */
  colors?: Face[];
  /** Colors that appear too often or not often enough, with how often. */
  counts?: Partial<Record<Face, number>>;
  /** How often each color should appear, or how many stickers are empty. */
  each?: number;
  /** The marked sticker has the first color but should have the second. */
  fix?: [Face, Face];
};

// Pieces of a 3x3, clockwise per corner, starting at the U/D (or F/B) sticker.
const CORNERS = [
  ["U8", "R0", "F2"],
  ["U6", "F0", "L2"],
  ["U0", "L0", "B2"],
  ["U2", "B0", "R2"],
  ["D2", "F8", "R6"],
  ["D0", "L8", "F6"],
  ["D6", "B8", "L6"],
  ["D8", "R8", "B6"],
];
const EDGES = [
  ["U5", "R1"],
  ["U7", "F1"],
  ["U3", "L1"],
  ["U1", "B1"],
  ["D5", "R7"],
  ["D1", "F7"],
  ["D3", "L7"],
  ["D7", "B7"],
  ["F5", "R3"],
  ["F3", "L5"],
  ["B5", "L3"],
  ["B3", "R5"],
];
const OPPOSITE: Record<Face, Face> = {
  U: "D",
  D: "U",
  R: "L",
  L: "R",
  F: "B",
  B: "F",
};

/** Places a 3x3 sticker name (corner or middle edge) on an n-sized cube. */
function place(n: number, name: string) {
  const at = Number(name[1]);
  const stretch = (i: number) => (i * (n - 1)) / 2;
  return (
    faceStart(n, name[0] as Face) +
    stretch(Math.floor(at / 3)) * n +
    stretch(at % 3)
  );
}

const pieceCache = new Map<string, number[][]>();
function pieces(n: number, kind: "corner" | "edge") {
  const key = kind + n;
  let list = pieceCache.get(key);
  if (!list) {
    list = (kind === "corner" ? CORNERS : EDGES).map((piece) =>
      piece.map((name) => place(n, name)),
    );
    pieceCache.set(key, list);
  }
  return list;
}

/** All stickers one sticker can travel to, found by turning every layer. */
export function orbit(n: number, start: number): number[] {
  const seen = new Set([start]);
  const queue = [start];
  const turns = FACES.flatMap((face) =>
    Array.from({ length: Math.floor(n / 2) }, (_, layer) =>
      movePermutation(n, parseMove(`${layer + 1}${face}`, n)!),
    ),
  );
  while (queue.length) {
    const at = queue.pop()!;
    for (const turn of turns) {
      const to = turn.indexOf(at);
      if (!seen.has(to)) {
        seen.add(to);
        queue.push(to);
      }
    }
  }
  return [...seen].sort((a, b) => a - b);
}

const wingCache = new Map<number, [number, number][]>();
/**
 * Edge pieces beside the middle on 4x4 and 5x5. The first sticker of each pair
 * always belongs to the same orbit, so the two colors read in that order tell
 * the 24 pieces apart.
 */
export function wings(n: number): [number, number][] {
  let list = wingCache.get(n);
  if (!list) {
    const partner = new Map<string, number[]>();
    for (let i = 0; i < 6 * n * n; i++) {
      const key = stickerPosition(n, i).join();
      partner.set(key, [...(partner.get(key) ?? []), i]);
    }
    list = orbit(n, faceStart(n, "U") + 1).map((i) => {
      const other = partner
        .get(stickerPosition(n, i).join())!
        .find((j) => j !== i)!;
      return [i, other];
    });
    wingCache.set(n, list);
  }
  return list;
}

export function countColors(state: string | string[]) {
  const counts: Record<string, number> = {
    U: 0,
    R: 0,
    F: 0,
    D: 0,
    L: 0,
    B: 0,
    [EMPTY]: 0,
  };
  for (const color of state) counts[color] = (counts[color] ?? 0) + 1;
  return counts;
}

export function parity(list: number[]) {
  let odd = 0;
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) if (list[i] > list[j]) odd ^= 1;
  return odd;
}

const unique = <T>(list: T[]) => [...new Set(list)];
const facesOf = (n: number, stickers: number[]) =>
  unique(stickers.map((i) => faceOf(n, i)));

/** Checks a full cube. An empty list means it can be solved. */
export function checkCube(state: string): CubeIssue[] {
  const n = sizeOf(state);
  if (!n) return [{ kind: "size", stickers: [], faces: [] }];
  const issues = findIssues(state, n);
  if (n > 3 || !issues.length || state.includes(EMPTY)) return issues;
  return guessMistake(state, n, issues) ?? issues;
}

/** Only yes or no, for trying many states. `checkCube` also says why. */
export function isPossible(state: string): boolean {
  const n = sizeOf(state);
  return n !== null && !findIssues(state, n).length;
}

/**
 * Looks for the single copying mistake that explains everything: one sticker
 * with the wrong color, or two stickers swapped. Null when several would fit.
 */
function guessMistake(
  state: string,
  n: number,
  issues: CubeIssue[],
): CubeIssue[] | null {
  const counts = countColors(state);
  const size = n * n;
  const over = FACES.filter((face) => counts[face] > size);
  const under = FACES.filter((face) => counts[face] < size);
  if (over.length > 1 || under.length > 1) return null;
  const list = [...state];
  const found: number[][] = [];
  const attempt = (stickers: number[]) => {
    if (!findIssues(list.join(""), n).length) found.push(stickers);
  };
  if (over.length) {
    if (counts[over[0]] !== size + 1) return null;
    for (let i = 0; i < list.length && found.length < 2; i++) {
      if (list[i] !== over[0] || isCenter(n, i)) continue;
      list[i] = under[0];
      attempt([i]);
      list[i] = over[0];
    }
  } else {
    for (let i = 0; i < list.length && found.length < 2; i++)
      for (let j = i + 1; j < list.length && found.length < 2; j++) {
        if (isCenter(n, i) || isCenter(n, j) || list[i] === list[j]) continue;
        [list[i], list[j]] = [list[j], list[i]];
        attempt([i, j]);
        [list[i], list[j]] = [list[j], list[i]];
      }
  }
  if (found.length !== 1) return null;
  const stickers = found[0];
  const colors = stickers.map((i) => state[i] as Face);
  const marked = { stickers, faces: facesOf(n, stickers) };
  return stickers.length === 1
    ? [{ ...issues[0], ...marked, fix: [colors[0], under[0]] }]
    : [{ kind: "stickers", colors, ...marked }];
}

/** Only the colors that do not appear `each` times, the frequent ones first. */
function wrongCounts(counts: Record<string, number>, each: number) {
  const wrong = [
    ...FACES.filter((face) => counts[face] > each),
    ...FACES.filter((face) => counts[face] < each),
  ];
  return Object.fromEntries(wrong.map((face) => [face, counts[face]]));
}

function countIssue(state: string, n: number): CubeIssue | null {
  const all = countColors(state);
  if (all[EMPTY])
    return { kind: "empty", each: all[EMPTY], stickers: [], faces: [] };
  const each = n * n;
  const counts = wrongCounts(all, each);
  if (!Object.keys(counts).length) return null;
  return { kind: "count", counts, each, stickers: [], faces: [] };
}

type PieceCheck = { places: number[]; turns: number[]; issues: CubeIssue[] };

/** Matches every corner or middle edge with the piece it must be. */
function matchPieces(
  state: string,
  n: number,
  kind: "corner" | "edge",
): PieceCheck {
  const list = pieces(n, kind);
  const home = list.map((piece) => piece.map((i) => faceOf(n, i)));
  const keyOf = (colors: string[]) => [...colors].sort().join("");
  const homeKeys = home.map(keyOf);
  const issues: CubeIssue[] = [];
  const places: number[] = [];
  const turns: number[] = [];
  const first = new Map<number, number>();
  list.forEach((stickers, slot) => {
    const colors = stickers.map((i) => state[i] as Face);
    const report = (kind: CubeIssue["kind"], more: number[] = []) => {
      const all = [...stickers, ...more];
      issues.push({ kind, colors, stickers: all, faces: facesOf(n, all) });
    };
    if (unique(colors).length < colors.length) return report("sameColor");
    if (colors.some((c) => colors.includes(OPPOSITE[c])))
      return report("opposite");
    const piece = homeKeys.indexOf(keyOf(colors));
    const turn = colors.indexOf(home[piece][0]);
    const length = stickers.length;
    if (!home[piece].every((c, i) => colors[(i + turn) % length] === c))
      return report("mirrored");
    const twin = first.get(piece);
    if (twin !== undefined) return report("twice", list[twin]);
    first.set(piece, slot);
    places.push(piece);
    turns.push(turn);
  });
  return { places, turns, issues };
}

function findIssues(state: string, n: number): CubeIssue[] {
  const count = countIssue(state, n);
  if (count) return [count];
  if (n % 2 === 1) {
    const wrong = FACES.filter(
      (face) => state[faceStart(n, face) + (n * n - 1) / 2] !== face,
    );
    if (wrong.length)
      return [
        {
          kind: "centers",
          stickers: wrong.map((f) => faceStart(n, f) + (n * n - 1) / 2),
          faces: wrong,
        },
      ];
  }
  const corners = matchPieces(state, n, "corner");
  const edges = n % 2 === 1 ? matchPieces(state, n, "edge") : null;
  const issues = [
    ...corners.issues,
    ...(edges?.issues ?? []),
    ...(n > 3 ? [...wingIssues(state, n), ...centerIssues(state, n)] : []),
  ];
  if (issues.length) return issues;

  const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
  const report = (
    kind: CubeIssue["kind"],
    piece: "corner" | "edge",
    slot: number,
  ) => {
    const stickers = pieces(n, piece)[Math.max(0, slot)];
    issues.push({ kind, stickers, faces: facesOf(n, stickers) });
  };
  if (edges && sum(edges.turns) % 2)
    report("flipped", "edge", edges.turns.findIndex(Boolean));
  if (sum(corners.turns) % 3)
    report("twisted", "corner", corners.turns.findIndex(Boolean));
  if (
    !issues.length &&
    edges &&
    parity(corners.places) !== parity(edges.places)
  )
    report(
      "swapped",
      "edge",
      edges.places.findIndex((piece, slot) => piece !== slot),
    );
  return issues;
}

function wingIssues(state: string, n: number): CubeIssue[] {
  const issues: CubeIssue[] = [];
  const first = new Map<string, number[]>();
  for (const stickers of wings(n)) {
    const colors = stickers.map((i) => state[i]) as Face[];
    const report = (kind: CubeIssue["kind"], more: number[] = []) => {
      const all = [...more, ...stickers];
      issues.push({ kind, colors, stickers: all, faces: facesOf(n, all) });
    };
    if (colors[0] === colors[1]) report("sameColor");
    else if (OPPOSITE[colors[0]] === colors[1]) report("opposite");
    else {
      const twin = first.get(colors.join(""));
      if (twin) report("sameWay", twin);
      else first.set(colors.join(""), [...stickers]);
    }
  }
  return issues;
}

const centerCache = new Map<number, number[][]>();
/** Groups of movable center stickers: 1 on a 4x4, 2 on a 5x5, 24 each. */
export function centerOrbits(n: number): number[][] {
  let list = centerCache.get(n);
  if (!list) {
    list = [orbit(n, n + 1)];
    if (n === 5) list.push(orbit(n, n + 2));
    centerCache.set(n, list);
  }
  return list;
}

function centerIssues(state: string, n: number): CubeIssue[] {
  for (const stickers of centerOrbits(n)) {
    const all = countColors(stickers.map((i) => state[i]));
    const over = FACES.filter((face) => all[face] > 4);
    if (!over.length) continue;
    const suspects = stickers.filter((i) => over.includes(state[i] as Face));
    return [
      {
        kind: "middle",
        counts: wrongCounts(all, 4),
        each: 4,
        stickers: suspects,
        faces: facesOf(n, suspects),
      },
    ];
  }
  return [];
}
