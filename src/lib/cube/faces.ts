// Shared cube vocabulary. A cube state is text: six faces in the order U R F D L B
// (atas, kanan, depan, bawah, kiri, belakang), each read from top-left to
// bottom-right. A letter names a color by the face it belongs to when white is
// on top and green in front; "." is an empty sticker.

export const FACES = ["U", "R", "F", "D", "L", "B"] as const;
export type Face = (typeof FACES)[number];

export const SIZES = [2, 3, 4, 5] as const;
export type CubeSize = (typeof SIZES)[number];

export const EMPTY = ".";
/** A sticker that a lesson leaves out of the picture. */
export const HIDDEN = "-";

export const FACE_NAMES: Record<Face, string> = {
  U: "Atas",
  R: "Kanan",
  F: "Depan",
  D: "Bawah",
  L: "Kiri",
  B: "Belakang",
};

export const COLORS: Record<
  Face,
  { name: string; letter: string; hex: string; ink: string }
> = {
  U: { name: "Putih", letter: "P", hex: "#FFFFFF", ink: "#000000" },
  R: { name: "Merah", letter: "M", hex: "#B71234", ink: "#FFFFFF" },
  F: { name: "Hijau", letter: "H", hex: "#009B48", ink: "#000000" },
  D: { name: "Kuning", letter: "K", hex: "#FFD500", ink: "#000000" },
  L: { name: "Oranye", letter: "O", hex: "#FF5800", ink: "#000000" },
  B: { name: "Biru", letter: "B", hex: "#0046AD", ink: "#FFFFFF" },
};

/** What a sticker without a color looks like on the drawn cubes. */
export const EMPTY_HEX = "#6B6E72";
export const HIDDEN_HEX = "#4A4D51";

/** Order in which colors are offered: light to dark, opposites side by side. */
export const PALETTE: Face[] = ["U", "D", "R", "L", "B", "F"];

/** Order in which people fill the faces: around the cube, then top and bottom. */
export const FILL_ORDER: Face[] = ["F", "R", "B", "L", "U", "D"];

export type Vec = [number, number, number];

export const NORMALS: Record<Face, Vec> = {
  U: [0, 1, 0],
  R: [1, 0, 0],
  F: [0, 0, 1],
  D: [0, -1, 0],
  L: [-1, 0, 0],
  B: [0, 0, -1],
};

/** Directions "right" and "up" on each face, the way that face is read. */
export const AXES: Record<Face, [Vec, Vec]> = {
  U: [
    [1, 0, 0],
    [0, 0, -1],
  ],
  D: [
    [1, 0, 0],
    [0, 0, 1],
  ],
  F: [
    [1, 0, 0],
    [0, 1, 0],
  ],
  B: [
    [-1, 0, 0],
    [0, 1, 0],
  ],
  R: [
    [0, 0, -1],
    [0, 1, 0],
  ],
  L: [
    [0, 0, 1],
    [0, 1, 0],
  ],
};

export const isFace = (value: string): value is Face =>
  (FACES as readonly string[]).includes(value);

export const isCubeSize = (value: number): value is CubeSize =>
  (SIZES as readonly number[]).includes(value);

/** Size of the cube a state text describes, or null when no size fits. */
export function sizeOf(state: string): CubeSize | null {
  return SIZES.find((n) => state.length === 6 * n * n) ?? null;
}

export const faceOf = (n: number, index: number): Face =>
  FACES[Math.floor(index / (n * n))];

export const faceStart = (n: number, face: Face) => FACES.indexOf(face) * n * n;

/** The middle sticker of a face on odd cubes. It never moves. */
export const isCenter = (n: number, index: number) =>
  n % 2 === 1 && index % (n * n) === (n * n - 1) / 2;

/** Cubie position of a sticker, in steps from -(n-1) to n-1 on each axis. */
export function stickerPosition(n: number, index: number): Vec {
  const face = faceOf(n, index);
  const row = Math.floor((index % (n * n)) / n);
  const col = index % n;
  const m = n - 1;
  const a = 2 * col - m;
  const b = m - 2 * row;
  const [right, up] = AXES[face];
  const normal = NORMALS[face];
  return [0, 1, 2].map((i) => right[i] * a + up[i] * b + normal[i] * m) as Vec;
}

export const solvedState = (n: number) =>
  FACES.map((face) => face.repeat(n * n)).join("");
