import {
  COLORS,
  EMPTY,
  FACES,
  FACE_NAMES,
  faceOf,
  faceStart,
  isCenter,
  isFace,
  sizeOf,
  stickerPosition,
  type Face,
} from "./faces.ts";
import { joinWords } from "./describe.ts";
import { movePermutation, parseMove } from "./moves.ts";

/** A reason the cube cannot be solved, and where to look on the real cube. */
export type CubeIssue = {
  title: string;
  advice: string;
  stickers: number[];
  faces: Face[];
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

const colorName = (color: string) =>
  isFace(color) ? COLORS[color].name.toLowerCase() : "kosong";
const sideName = (face: Face) => FACE_NAMES[face].toLowerCase();
const unique = <T>(list: T[]) => [...new Set(list)];
const facesOf = (n: number, stickers: number[]) =>
  unique(stickers.map((i) => faceOf(n, i)));

/** Checks a full cube. An empty list means it can be solved. */
export function checkCube(state: string): CubeIssue[] {
  const n = sizeOf(state);
  if (!n)
    return [
      {
        title: "Ukuran kubus tidak dikenal",
        advice: "Pilih ukuran 2x2, 3x3, 4x4, atau 5x5, lalu isi lagi.",
        stickers: [],
        faces: [],
      },
    ];
  const issues = findIssues(state, n);
  if (n > 3 || !issues.length || state.includes(EMPTY)) return issues;
  return guessMistake(state, n, issues) ?? issues;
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
  const faces = facesOf(n, stickers);
  if (stickers.length === 1)
    return [
      {
        title: issues[0].title,
        advice: `Stiker ${colorName(state[stickers[0]])} yang ditandai di sisi ${sideName(faces[0])} kemungkinan besar seharusnya ${colorName(under[0])}. Cocokkan dengan kubus aslimu.`,
        stickers,
        faces,
      },
    ];
  return [
    {
      title: `Stiker ${colorName(state[stickers[0]])} dan ${colorName(state[stickers[1]])} sepertinya tertukar`,
      advice: `Dengan warna sekarang kubus ini mustahil diselesaikan. Periksa dua stiker yang ditandai di sisi ${joinWords(faces.map(sideName))}, lalu cocokkan dengan kubus aslimu.`,
      stickers,
      faces,
    },
  ];
}

function countIssue(state: string, n: number): CubeIssue | null {
  const counts = countColors(state);
  if (counts[EMPTY])
    return {
      title: `Masih ada ${counts[EMPTY]} stiker kosong`,
      advice: "Isi semua stiker dulu.",
      stickers: [],
      faces: [],
    };
  const size = n * n;
  const over = FACES.filter((face) => counts[face] > size);
  const under = FACES.filter((face) => counts[face] < size);
  if (!over.length) return null;
  const upper = joinWords(
    over.map((face) => `${COLORS[face].name} ada ${counts[face]}`),
  );
  const lower = joinWords(
    under.map((face) => `${colorName(face)} baru ${counts[face]}`),
  );
  return {
    title: `${upper}, ${lower}`,
    advice: `Tiap warna harus muncul tepat ${size} kali. Cari stiker ${joinWords(over.map(colorName))} yang seharusnya ${joinWords(under.map(colorName))}.`,
    stickers: [],
    faces: [],
  };
}

type PieceCheck = { places: number[]; turns: number[]; issues: CubeIssue[] };

/** Matches every corner or middle edge with the piece it must be. */
function matchPieces(
  state: string,
  n: number,
  kind: "corner" | "edge",
): PieceCheck {
  const list = pieces(n, kind);
  const word = kind === "corner" ? "sudut" : "tepi";
  const home = list.map((piece) => piece.map((i) => faceOf(n, i)));
  const keyOf = (colors: string[]) => [...colors].sort().join("");
  const homeKeys = home.map(keyOf);
  const issues: CubeIssue[] = [];
  const places: number[] = [];
  const turns: number[] = [];
  const first = new Map<number, number>();
  list.forEach((stickers, slot) => {
    const colors = stickers.map((i) => state[i]);
    const faces = facesOf(n, stickers);
    const names = joinWords(colors.map(colorName));
    const advice = `Cocokkan lagi stiker yang ditandai di sisi ${joinWords(faces.map(sideName))} dengan kubus aslimu.`;
    const report = (title: string, extra = "", more: number[] = []) =>
      issues.push({
        title,
        advice: extra + advice,
        stickers: [...stickers, ...more],
        faces: facesOf(n, [...stickers, ...more]),
      });
    if (unique(colors).length < colors.length)
      return report(
        `Satu keping ${word} punya warna ${names}`,
        "Satu keping tidak pernah punya dua stiker sewarna. ",
      );
    const clash = colors.find((c) => colors.includes(OPPOSITE[c as Face]));
    if (clash)
      return report(
        `${COLORS[clash as Face].name} dan ${colorName(OPPOSITE[clash as Face])} bertemu di satu keping ${word}`,
        "Di kubus asli dua warna itu selalu berseberangan. ",
      );
    const piece = homeKeys.indexOf(keyOf(colors));
    const turn = colors.indexOf(home[piece][0]);
    const length = stickers.length;
    if (!home[piece].every((c, i) => colors[(i + turn) % length] === c))
      return report(`Urutan warna keping sudut ${names} terbalik`);
    const twin = first.get(piece);
    if (twin !== undefined)
      return report(`Keping ${names} muncul dua kali`, "", list[twin]);
    first.set(piece, slot);
    places.push(piece);
    turns.push(turn);
  });
  return { places, turns, issues };
}

const REBUILT =
  " Kalau semua sudah cocok, kemungkinan kubusmu pernah dibongkar dan dipasang tidak pada tempatnya.";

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
          title: "Warna pusat tidak sesuai",
          advice:
            "Pegang kubus dengan pusat putih di atas dan pusat hijau di depan, lalu isi ulang sisi yang ditandai.",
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
  const point = (kind: "corner" | "edge", slot: number) => {
    const stickers = pieces(n, kind)[Math.max(0, slot)];
    const faces = facesOf(n, stickers);
    return {
      stickers,
      faces,
      advice: `Mulai periksa dari keping yang ditandai di sisi ${joinWords(faces.map(sideName))}.${REBUILT}`,
    };
  };
  if (edges && sum(edges.turns) % 2)
    issues.push({
      title: "Ada satu keping tepi yang terbalik",
      ...point("edge", edges.turns.findIndex(Boolean)),
    });
  if (sum(corners.turns) % 3)
    issues.push({
      title: "Ada satu keping sudut yang terpuntir",
      ...point("corner", corners.turns.findIndex(Boolean)),
    });
  if (
    !issues.length &&
    edges &&
    parity(corners.places) !== parity(edges.places)
  )
    issues.push({
      title: "Ada dua keping yang tertukar tempat",
      ...point(
        "edge",
        edges.places.findIndex((piece, slot) => piece !== slot),
      ),
    });
  return issues;
}

function wingIssues(state: string, n: number): CubeIssue[] {
  const issues: CubeIssue[] = [];
  const first = new Map<string, number[]>();
  for (const stickers of wings(n)) {
    const colors = stickers.map((i) => state[i]) as Face[];
    const faces = facesOf(n, stickers);
    const names = joinWords(colors.map(colorName));
    const advice = `Cocokkan lagi stiker yang ditandai di sisi ${joinWords(faces.map(sideName))} dengan kubus aslimu.`;
    if (colors[0] === colors[1])
      issues.push({
        title: `Satu keping tepi punya warna ${names}`,
        advice: `Satu keping tidak pernah punya dua stiker sewarna. ${advice}`,
        stickers: [...stickers],
        faces,
      });
    else if (OPPOSITE[colors[0]] === colors[1])
      issues.push({
        title: `${COLORS[colors[0]].name} dan ${colorName(colors[1])} bertemu di satu keping tepi`,
        advice: `Di kubus asli dua warna itu selalu berseberangan. ${advice}`,
        stickers: [...stickers],
        faces,
      });
    else {
      const twin = first.get(colors.join(""));
      if (twin)
        issues.push({
          title: `Dua keping tepi ${names} arahnya sama`,
          advice: `Dua keping tepi sewarna selalu saling bercermin. ${advice}`,
          stickers: [...twin, ...stickers],
          faces: facesOf(n, [...twin, ...stickers]),
        });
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
    const counts = countColors(stickers.map((i) => state[i]));
    const over = FACES.filter((face) => counts[face] > 4);
    if (!over.length) continue;
    const under = FACES.filter((face) => counts[face] < 4);
    const suspects = stickers.filter((i) => over.includes(state[i] as Face));
    return [
      {
        title: `Bagian tengah: ${joinWords(over.map((f) => `${colorName(f)} ada ${counts[f]}`))}, ${joinWords(under.map((f) => `${colorName(f)} baru ${counts[f]}`))}`,
        advice: `Di bagian tengah, stiker yang ditandai harus berjumlah 4 untuk tiap warna. Cari yang seharusnya ${joinWords(under.map(colorName))}.`,
        stickers: suspects,
        faces: facesOf(n, suspects),
      },
    ];
  }
  return [];
}
