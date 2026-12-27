import { COLORS, FACES, type Face } from "./cube/index.ts";

// Reads sticker colors from camera pixels. Everything runs in the browser; no
// picture ever leaves the device.

export type Rgb = [number, number, number];
export type Lab = [number, number, number];
/** What each color looks like right now. */
export type References = Record<Face, Lab>;

const linear = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

const labOf = ([R, G, B]: Rgb): Lab => {
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const toLinear = (rgb: Rgb) => rgb.map(linear) as Rgb;

/** sRGB to CIE Lab, where equal distances look about equally different. */
export const toLab = (rgb: Rgb): Lab => labOf(toLinear(rgb));

/** Light changes brightness far more than hue, so brightness counts less. */
export const distance = (a: Lab, b: Lab) =>
  Math.hypot((a[0] - b[0]) * 0.45, a[1] - b[1], a[2] - b[2]);

/** The sticker colors in good light. */
const PLAIN = Object.fromEntries(
  FACES.map((face) => [
    face,
    toLinear(
      [1, 3, 5].map((i) =>
        parseInt(COLORS[face].hex.slice(i, i + 2), 16),
      ) as Rgb,
    ),
  ]),
) as Record<Face, Rgb>;

/**
 * What the six colors look like in the light that these centers were seen in.
 * A lamp takes away the same part of red, green and blue from every sticker, so
 * a few known colors tell what the others will be.
 */
export function colorsInLight(centers: Partial<Record<Face, Rgb>>): References {
  const known = FACES.filter((face) => centers[face]);
  const seen = known.map((face) => toLinear(centers[face]!));
  const total = (list: Rgb[], c: number) =>
    list.reduce((sum, rgb) => sum + rgb[c], 0);
  const channels = [0, 1, 2].map((c) => ({
    seen: total(seen, c),
    plain: total(
      known.map((face) => PLAIN[face]),
      c,
    ),
  }));
  const all = channels.reduce((sum, c) => sum + c.plain, 0);
  const overall = all ? channels.reduce((sum, c) => sum + c.seen, 0) / all : 1;
  // Green says little about red light: lean on the overall brightness then.
  const light = channels.map((c) => (c.seen + 0.2 * overall) / (c.plain + 0.2));
  return Object.fromEntries(
    FACES.map((face) => [
      face,
      labOf(PLAIN[face].map((v, c) => v * light[c]) as Rgb),
    ]),
  ) as References;
}

/** The cube color a sticker looks like most. */
export function readColor(rgb: Rgb, colors: References): Face {
  const lab = toLab(rgb);
  const far = (face: Face) => distance(lab, colors[face]);
  return FACES.reduce((best, face) => (far(face) < far(best) ? face : best));
}

/** What the aiming square shows: nine colors, and whether that is a cube. */
export type View = { cells: Rgb[]; cube: boolean };

type Pixels = { data: Uint8ClampedArray; width: number };
type Spot = { x: number; y: number; w: number; h: number };

const brightness = (r: number, g: number, b: number) =>
  0.299 * r + 0.587 * g + 0.114 * b;
const median = (values: number[]) =>
  values.sort((a, b) => a - b)[values.length >> 1];

/** Middle value per channel, so a glint or a finger edge does not count. */
function spotColor({ data, width }: Pixels, spot: Spot) {
  const channels: [number[], number[], number[]] = [[], [], []];
  // Every other pixel says enough, and phones have to do this ten times a second.
  for (let y = Math.round(spot.y); y < spot.y + spot.h; y += 2)
    for (let x = Math.round(spot.x); x < spot.x + spot.w; x += 2) {
      const at = (y * width + x) * 4;
      channels.forEach((list, c) => list.push(data[at + c]));
    }
  const rgb = channels.map(median) as Rgb;
  const light = brightness(...rgb);
  return {
    rgb,
    // One color all over, apart from a logo or a glint. The lists are sorted now.
    even: channels.every((list) => {
      const share = (part: number) => list[Math.floor(list.length * part)];
      return share(0.8) - share(0.2) < 16 + light * 0.18;
    }),
  };
}

/**
 * Whether a gap runs between two cells: a narrow line that is darker than what
 * is next to it. On a cube without stickers it is only a little darker.
 */
function hasGap({ data, width }: Pixels, spot: Spot, across: "x" | "y") {
  const [steps, depth] = across === "x" ? [spot.w, spot.h] : [spot.h, spot.w];
  const profile: number[] = [];
  for (let step = 0; step < steps; step++) {
    let sum = 0;
    for (let d = 0; d < depth; d++) {
      const x = Math.round(spot.x) + (across === "x" ? step : d);
      const y = Math.round(spot.y) + (across === "x" ? d : step);
      const at = (y * width + x) * 4;
      sum += brightness(data[at], data[at + 1], data[at + 2]);
    }
    profile.push(sum / depth);
  }
  // In a dark room the picture is grainy, and grain is not a gap.
  const grain = median(
    profile.slice(1).map((light, i) => Math.abs(light - profile[i])),
  );
  const reach = Math.round(steps / 4);
  return profile.some((light, i) => {
    if (i < reach || i >= steps - reach) return false;
    const before = Math.max(...profile.slice(i - reach, i));
    const after = Math.max(...profile.slice(i + 1, i + reach + 1));
    return light < Math.min(before, after) * 0.95 - 1 - grain * 4;
  });
}

/** Reads the middle of the picture, as large as `part` of it. */
function readSquare(pixels: Pixels, part: number) {
  const cell = (pixels.width * part) / 3;
  const start = (pixels.width * (1 - part)) / 2;
  const spots = Array.from({ length: 9 }, (_, i) => {
    // A larger part of the center, which often has a logo on it.
    const size = cell * (i === 4 ? 0.5 : 0.36);
    return spotColor(pixels, {
      x: start + cell * ((i % 3) + 0.5) - size / 2,
      y: start + cell * (Math.floor(i / 3) + 0.5) - size / 2,
      w: size,
      h: size,
    });
  });
  const cells = spots.map((spot) => spot.rgb);
  const labs = cells.map(toLab);
  const long = Math.round(cell * 0.56);
  const short = Math.round(cell * 0.3);
  /** Gaps between the three cells of a row ("x") or a column ("y"). */
  const gaps = (at: number, across: "x" | "y") =>
    [1, 2].filter((line) => {
      const from = start + cell * line - long / 2;
      const along = start + cell * (at + 0.5) - short / 2;
      const [next, step] =
        across === "x" ? [at * 3 + line, 1] : [line * 3 + at, 3];
      const spot =
        across === "x"
          ? { x: from, y: along, w: long, h: short }
          : { x: along, y: from, w: short, h: long };
      return (
        distance(labs[next], labs[next - step]) > 30 ||
        hasGap(pixels, spot, across)
      );
    }).length;
  const lines = [0, 1, 2].flatMap((at) => [gaps(at, "x"), gaps(at, "y")]);
  const borders = lines.reduce((sum, n) => sum + n, 0);
  const even = spots.filter((spot) => spot.even).length;
  // A row without any gap is the table next to the cube, not a part of it.
  const cube = even >= 8 && borders >= 9 && lines.every((n) => n > 0);
  return { cells, cube, score: even + borders };
}

/**
 * Reads a square picture of one side. A wall or a hand can have the right
 * color, but only a cube shows nine even patches with gaps between them.
 */
export function readView(pixels: Pixels): View {
  // Nobody fills the square exactly, so a cube further away counts as well.
  const squares = [1, 0.87, 0.75].map((part) => readSquare(pixels, part));
  const cubes = squares.filter((square) => square.cube);
  const { cells, cube } = cubes.length
    ? cubes.reduce((best, next) => (next.score > best.score ? next : best))
    : squares[0];
  return { cells, cube };
}

/** Sides of the small picture that gets read, in pixels. */
const VIEW = 240;

/**
 * Reads the aiming square of a video that fills `box` like `object-fit: cover`.
 * The square is centered, and `aim` of the box height tall.
 */
export function readCamera(
  video: HTMLVideoElement,
  box: { width: number; height: number },
  aim: number,
  context: CanvasRenderingContext2D,
): View | null {
  const { videoWidth: vw, videoHeight: vh } = video;
  if (!vw || !vh || !box.height) return null;
  const side = (box.height * aim) / Math.max(box.width / vw, box.height / vh);
  context.canvas.width = context.canvas.height = VIEW;
  context.drawImage(
    video,
    (vw - side) / 2,
    (vh - side) / 2,
    side,
    side,
    0,
    0,
    VIEW,
    VIEW,
  );
  return readView(context.getImageData(0, 0, VIEW, VIEW));
}
