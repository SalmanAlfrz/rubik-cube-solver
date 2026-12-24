import { COLORS, FACES, type Face } from "./cube/index.ts";

// Reads sticker colors from camera pixels. Everything runs in the browser; no
// picture ever leaves the device.

export type Rgb = [number, number, number];
type Lab = [number, number, number];
export type References = Partial<Record<Face, Lab>>;

const linear = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

/** sRGB to CIE Lab, where equal distances look about equally different. */
export function toLab([r, g, b]: Rgb): Lab {
  const [R, G, B] = [linear(r), linear(g), linear(b)];
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

const hexToRgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const STANDARD = Object.fromEntries(
  FACES.map((face) => [face, toLab(hexToRgb(COLORS[face].hex))]),
) as Record<Face, Lab>;

/** Light changes brightness far more than hue, so brightness counts less. */
const distance = (a: Lab, b: Lab) =>
  Math.hypot((a[0] - b[0]) * 0.45, a[1] - b[1], a[2] - b[2]);

export type Reading = { color: Face; sure: boolean };

/** Nearest cube color. `sure` is false when a second color is almost as near. */
export function readColor(rgb: Rgb, learned: References = {}): Reading {
  const lab = toLab(rgb);
  const ranked = FACES.map((face) => ({
    face,
    d: distance(lab, learned[face] ?? STANDARD[face]),
  })).sort((a, b) => a.d - b.d);
  const [best, second] = ranked;
  return { color: best.face, sure: second.d - best.d > 9 && best.d < 60 };
}

/** Middle value per channel, so a glint or a finger edge does not count. */
export function medianRgb(pixels: Uint8ClampedArray): Rgb {
  const channel = (offset: number) => {
    const values: number[] = [];
    for (let i = offset; i < pixels.length; i += 4) values.push(pixels[i]);
    return values.sort((a, b) => a - b)[values.length >> 1];
  };
  return [channel(0), channel(1), channel(2)];
}

/**
 * Samples a 3x3 grid from a video that fills `box` like `object-fit: cover`,
 * with the aiming square centered and `aim` of the box height tall.
 */
export function sampleGrid(
  video: HTMLVideoElement,
  box: { width: number; height: number },
  aim: number,
): Rgb[] {
  const { videoWidth: vw, videoHeight: vh } = video;
  const scale = Math.max(box.width / vw, box.height / vh);
  const side = (box.height * aim) / scale;
  const cell = side / 3;
  const spot = Math.max(4, Math.round(cell * 0.36));
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = spot;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return [];
  return Array.from({ length: 9 }, (_, i) => {
    const x = vw / 2 - side / 2 + cell * ((i % 3) + 0.5) - spot / 2;
    const y = vh / 2 - side / 2 + cell * (Math.floor(i / 3) + 0.5) - spot / 2;
    context.drawImage(video, x, y, spot, spot, 0, 0, spot, spot);
    return medianRgb(context.getImageData(0, 0, spot, spot).data);
  });
}
