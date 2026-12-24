import {
  HIDDEN,
  solvedState,
  stickerPosition,
  type CubeSize,
} from "./faces.ts";

type Test = (p: readonly number[], outer: number, m: number) => boolean;

// Which pieces stay colored. White starts on top, so "lapis 1" is the white
// layer; `outer` counts how many sides a piece touches (1 center, 2 edge, 3 corner).
const TESTS = {
  pusat: (_, outer) => outer === 1,
  tepi: (_, outer) => outer === 2,
  sudut: (_, outer) => outer === 3,
  "lapis-1": (p, outer, m) => p[1] === m || outer === 1,
  "lapis-2": (p, outer) => p[1] >= 0 || outer === 1,
  "palang-putih": (p, outer, m) => outer === 1 || (p[1] === m && outer === 2),
  "palang-kuning": (p, outer, m) => !(p[1] === -m && outer === 3),
  "hanya-1": (p, _, m) => p[1] === m,
  "hanya-2": (p) => p[1] === 0,
  "hanya-3": (p, _, m) => p[1] === -m,
} satisfies Record<string, Test>;

export type MaskName = keyof typeof TESTS;
export const MASKS = Object.keys(TESTS) as MaskName[];
export const isMask = (name: string): name is MaskName => name in TESTS;

/** A solved cube where only the pieces a lesson talks about have color. */
export function maskedState(mask: MaskName | null, n: CubeSize = 3): string {
  const solved = solvedState(n);
  if (!mask) return solved;
  const test: Test = TESTS[mask];
  return [...solved]
    .map((color, i) => {
      const p = stickerPosition(n, i);
      const outer = p.filter((q) => Math.abs(q) === n - 1).length;
      return test(p, outer, n - 1) ? color : HIDDEN;
    })
    .join("");
}
