import {
  AXES,
  EMPTY,
  FACES,
  NORMALS,
  faceStart,
  isPossible,
  type Face,
  type Vec,
} from "./cube/index.ts";
import {
  change,
  colorsInLight,
  distance,
  distanceTo,
  readColor,
  toLab,
  type Lab,
  type References,
  type Rgb,
  type View,
} from "./scan.ts";

// Follows a cube in front of the camera: which side it shows, when that side
// is still enough to keep, which way to turn next, and what the whole cube is.

/** How the cube is held, seen from the camera: this side in front, that on top. */
export type Pose = { front: Face; up: Face };
/** The way the front of the cube moves in the picture. */
export type Turn = "left" | "right" | "up" | "down";

const TURNS: Turn[] = ["left", "down", "right", "up"];
const START: Face = "F";
/** Shows all six sides, however the cube is held when it starts. */
const ALL_ROUND: Turn[] = ["left", "left", "down", "left", "left"];
/** Turns in a row that may bring a side we know before we go all round. */
const PATIENCE = 2;
/** A side has to stay still this long before it is kept, in ms. */
const HOLD = 600;
/** A few bad pictures in between do not count as moving, in ms. */
const BLINK = 350;

const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const faceAt = (v: Vec) => FACES.find((face) => dot(NORMALS[face], v) === 1)!;
const opposite = (face: Face) => faceAt(NORMALS[face].map((v) => -v) as Vec);
const rightOf = ({ front, up }: Pose) =>
  faceAt(cross(NORMALS[up], NORMALS[front]));
/** How a side is held when its stickers are read from top left. */
const upright = (front: Face): Pose => ({ front, up: faceAt(AXES[front][1]) });

export function turnPose(pose: Pose, turn: Turn): Pose {
  if (turn === "left") return { front: rightOf(pose), up: pose.up };
  if (turn === "right") return { front: opposite(rightOf(pose)), up: pose.up };
  if (turn === "up") return { front: opposite(pose.up), up: pose.front };
  return { front: pose.up, up: opposite(pose.front) };
}

/** The first of the fewest turns that show every missing side. */
export function nextTurn(pose: Pose, missing: Face[]): Turn | null {
  const reach = (from: Pose, left: Face[], turns: number): Turn[] | null => {
    const open = left.filter((face) => face !== from.front);
    if (!open.length) return [];
    if (open.length > turns) return null;
    for (const turn of TURNS) {
      const rest = reach(turnPose(from, turn), open, turns - 1);
      if (rest) return [turn, ...rest];
    }
    return null;
  };
  for (let turns = 0; ; turns++) {
    const way = reach(pose, missing, turns);
    if (way) return way[0] ?? null;
  }
}

const around = (front: Face) =>
  FACES.filter((face) => dot(NORMALS[face], NORMALS[front]) === 0);

type Ups = Partial<Record<Face, Face>>;
/** The side in front, and how likely each side is to be on top of it. */
type Hold = {
  front: Face;
  ups: Partial<Record<Face, number>>;
  /** For each of those: what was on top of the sides kept before, if so. */
  past: Partial<Record<Face, Ups>>;
};

const poseOf = ({ front, ups }: Pick<Hold, "front" | "ups">): Pose => ({
  front,
  up: around(front).reduce((best, up) =>
    (ups[up] ?? 0) > (ups[best] ?? 0) ? up : best,
  ),
});

/**
 * What another side in front says about the way the cube is held. Most people
 * hold it as asked and turn it as told, but not always. One surprise can mean
 * either; the sides after it tell which.
 */
function follow(hold: Hold | null, told: Turn | null, front: Face): Hold {
  if (hold?.front === front) return hold;
  const ups: Hold["ups"] = {};
  const past: Hold["past"] = {};
  const likeliest: Hold["ups"] = {};
  const add = (up: Face, weight: number, before: Ups = {}) => {
    ups[up] = (ups[up] ?? 0) + weight;
    if (weight <= (likeliest[up] ?? 0)) return;
    likeliest[up] = weight;
    past[up] = before;
  };
  if (!hold)
    for (const up of around(front))
      add(up, up === upright(front).up ? 0.85 : 0.05);
  else
    for (const up of around(hold.front))
      for (const turn of TURNS) {
        const once = turnPose({ front: hold.front, up }, turn);
        const twice = turnPose(once, turn);
        const weight = hold.ups[up] ?? 0;
        const before = hold.past[up];
        if (once.front === front)
          add(once.up, weight * (turn === told ? 0.8 : 0.06), before);
        if (twice.front === front) add(twice.up, weight * 0.01, before);
      }
  const total = Object.values(ups).reduce((sum, weight) => sum + weight, 0);
  for (const up of around(front)) ups[up] = (ups[up] ?? 0) / total;
  return { front, ups, past };
}

/** A side that came in front, after which turn, and whether it was new. */
type Step = { front: Face; told: Turn | null; isNew: boolean };

function advance(hold: Hold | null, { front, told, isNew }: Step): Hold {
  const next = follow(hold, told, front);
  if (!isNew) return next;
  const past: Hold["past"] = {};
  for (const up of around(front)) past[up] = { ...next.past[up], [front]: up };
  return { ...next, past };
}

/** Where each sticker of a side held with `up` on top belongs on that side. */
export function placesOn(front: Face, up: Face): number[] {
  const right = NORMALS[rightOf({ front, up })];
  const [alongRow, alongColumn] = AXES[front];
  return Array.from({ length: 9 }, (_, i) => {
    const at = [0, 1, 2].map(
      (k) =>
        right[k] * ((i % 3) - 1) + NORMALS[up][k] * (1 - Math.floor(i / 3)),
    ) as Vec;
    return (1 - dot(at, alongColumn)) * 3 + dot(at, alongRow) + 1;
  });
}

/** The middle cell on the edge of a side that touches another side. */
function cellToward(front: Face, up: Face, other: Face) {
  if (other === up) return 1;
  if (other === opposite(up)) return 7;
  return other === rightOf({ front, up }) ? 5 : 3;
}

/** One side as the camera saw it, and the side that was on top then. */
export type Shot = { cells: Rgb[]; up: Face };
export type Sides = Partial<Record<Face, Shot>>;

export type Scan = {
  /** Null until the first side is known. */
  hold: Hold | null;
  /** How it got there. */
  path: Step[];
  sides: Sides;
  /** How many times a side was kept, also when it was scanned again. */
  kept: number;
  /** Turns since then that only showed sides we already have. Once that is too
   * many, it counts every turn, to go all round. */
  idle: number;
  /** The side in the aiming square, and how long it has been still, 0 to 1. */
  live: {
    face: Face;
    /** Evened out over the last pictures, so grain does not count. */
    cells: Rgb[];
    since: number;
    seen: number;
    held: number;
  } | null;
};
export type ScanAction =
  | { type: "frame"; view: View | null; now: number }
  /** Keep what the camera shows, steady or not. */
  | { type: "take"; view: View | null }
  | { type: "redo"; face: Face }
  | { type: "restart" };

export const NEW_SCAN: Scan = {
  hold: null,
  path: [],
  sides: {},
  kept: 0,
  idle: 0,
  live: null,
};

export const missingSides = (sides: Sides) =>
  FACES.filter((face) => !sides[face]);

/**
 * What to do next: which way to turn, and how the cube is held after it. When
 * `lost`, the cube is not held the way we think, so `to` is only a guess.
 */
export function guidance({ hold, sides, idle }: Scan): {
  from: Pose | null;
  turn: Turn | null;
  to: Pose;
  lost: boolean;
} {
  const lost = idle >= PATIENCE;
  if (!hold) return { from: null, turn: null, to: upright(START), lost };
  const from = poseOf(hold);
  const turn = !sides[from.front]
    ? null
    : lost
      ? ALL_ROUND[(idle - PATIENCE) % ALL_ROUND.length]
      : nextTurn(from, missingSides(sides));
  return { from, turn, to: turn ? turnPose(from, turn) : from, lost };
}

/** The colors of this cube in this light, from the centers seen so far. */
export function learnedColors(sides: Sides): References {
  const centers = Object.fromEntries(
    FACES.flatMap((face) =>
      sides[face] ? [[face, sides[face].cells[4]]] : [],
    ),
  ) as Partial<Record<Face, Rgb>>;
  const colors = colorsInLight(centers);
  for (const face of FACES)
    if (centers[face]) colors[face] = [toLab(centers[face])];
  return colors;
}

/** The nine colors in the aiming square right now, as they are held. */
export function liveColors({ sides, live }: Scan): Face[] | null {
  if (!live) return null;
  // Its own center was seen in the same light as the stickers around it.
  const shot = { cells: live.cells, up: live.face };
  const colors = learnedColors({ ...sides, [live.face]: shot });
  return live.cells.map((rgb, i) =>
    i === 4 ? live.face : readColor(rgb, colors),
  );
}

/** The side a center belongs to. In doubt it is the one we asked for. */
function sideWith(
  center: Rgb,
  scan: Scan,
  trust: number,
  from: readonly Face[] = FACES,
): Face {
  const lab = toLab(center);
  const colors = learnedColors(scan.sides);
  const wanted = guidance(scan).to.front;
  const far = (face: Face) =>
    distanceTo(lab, colors[face]) -
    (face === wanted && !scan.sides[face] ? trust : 0);
  return from.reduce((best, face) => (far(face) < far(best) ? face : best));
}

const apart = (a: Rgb[], b: Rgb[]) =>
  a.map((rgb, i) => change(toLab(rgb), toLab(b[i])));
const isSteady = (before: Rgb[], now: Rgb[]) =>
  apart(before, now).every((d) => d < 14);
const blend = (before: Rgb[], now: Rgb[]) =>
  before.map((rgb, i) => rgb.map((v, c) => v * 0.7 + now[i][c] * 0.3) as Rgb);

/** Turns a side a quarter, as if the cube rolled in front of the camera. */
const rolled = (cells: Rgb[]) =>
  cells.map((_, i) => cells[(2 - (i % 3)) * 3 + Math.floor(i / 3)]);

/** From where on two stickers differ. In the dark all colors lie closer. */
const limitOf = (cells: Rgb[]) =>
  Math.max(9, Math.max(...cells.map((rgb) => toLab(rgb)[0])) * 0.2);

/** Has more than one color, so it can be told from every other side. */
const hasPattern = (cells: Rgb[]) =>
  cells.some((rgb) => change(toLab(rgb), toLab(cells[4])) > limitOf(cells));

/** How many stickers differ between two pictures, however the side is held. */
function differences(kept: Rgb[], now: Rgb[]) {
  const limit = limitOf(kept);
  let cells = now;
  let least = 9;
  for (let quarter = 0; quarter < 4; quarter++, cells = rolled(cells))
    least = Math.min(least, apart(kept, cells).filter((d) => d > limit).length);
  return least;
}

/** The side in the aiming square. */
function sideInView(cells: Rgb[], scan: Scan): Face {
  const { hold, sides } = scan;
  // While the last side is still there, a change of light must not turn it
  // into the side that comes next.
  const last = hold && sides[hold.front];
  if (last && apart(last.cells, cells).filter((d) => d < 14).length >= 8)
    return hold.front;
  const face = sideWith(cells[4], scan, 12);
  const known = sides[face];
  if (known && differences(known.cells, cells) < 4) return face;
  // In poor light two centers can look the same, but the other stickers tell
  // which side this is. `readCube` names the centers later.
  const seen = FACES.find((other) => {
    const shot = sides[other];
    // Without a pattern, red could pass for the orange side forever.
    return (
      shot &&
      (known || hasPattern(shot.cells)) &&
      differences(shot.cells, cells) < 2
    );
  });
  if (seen) return seen;
  return known ? sideWith(cells[4], scan, 30, missingSides(sides)) : face;
}

/** Every new side can tell that the ones before it were held another way. */
function sidesAsHeld(sides: Sides, hold: Hold): Sides {
  const ups = hold.past[poseOf(hold).up] ?? {};
  const held: Sides = {};
  for (const face of FACES) {
    const shot = sides[face];
    if (shot) held[face] = { ...shot, up: ups[face] ?? shot.up };
  }
  return held;
}

function keep(scan: Scan, face: Face, cells: Rgb[]): Scan {
  const { turn: told, lost } = guidance(scan);
  const isNew = !scan.sides[face];
  // The camera goes on looking at a side that was just kept.
  if (!isNew && scan.hold?.front === face) return scan;
  const step = { front: face, told, isNew };
  const hold = advance(scan.hold, step);
  const shot = scan.sides[face] ?? { cells, up: poseOf(hold).up };
  return {
    ...scan,
    hold,
    path: [...scan.path, step],
    kept: scan.kept + (isNew ? 1 : 0),
    idle: isNew && !lost ? 0 : scan.idle + 1,
    sides: sidesAsHeld({ ...scan.sides, [face]: shot }, hold),
  };
}

export function scanReducer(scan: Scan, action: ScanAction): Scan {
  if (action.type === "restart") return NEW_SCAN;
  if (action.type === "redo") {
    const sides = { ...scan.sides };
    delete sides[action.face];
    return { ...scan, sides, idle: 0, live: null };
  }
  const { view } = action;
  if (!missingSides(scan.sides).length) return scan;
  if (action.type === "take") {
    if (!view) return scan;
    const seen = sideWith(view.cells[4], scan, 30);
    const face = scan.sides[seen] ? guidance(scan).to.front : seen;
    return { ...keep(scan, face, view.cells), live: null };
  }
  const { live } = scan;
  if (!view?.cube)
    return live && action.now - live.seen > BLINK
      ? { ...scan, live: null }
      : scan;

  const { cells } = view;
  const face = sideInView(cells, scan);
  const same = live?.face === face && isSteady(live.cells, cells);
  const since = same ? live.since : action.now;
  const held = Math.min(1, (action.now - since) / HOLD);
  const even = same ? blend(live.cells, cells) : cells;
  const next = {
    ...scan,
    live: { face, cells: even, since, seen: action.now, held },
  };
  return held < 1 ? next : keep(next, face, even);
}

/** The colors of a side in reading order, as far as the light is known. */
export function sideColors(sides: Sides, face: Face): Face[] | null {
  const shot = sides[face];
  if (!shot) return null;
  const learned = learnedColors(sides);
  const colors: Face[] = [];
  placesOn(face, shot.up).forEach((place, i) => {
    colors[place] = i === 4 ? face : readColor(shot.cells[i], learned);
  });
  return colors;
}

/** What a side looks like from the camera; unknown stickers are empty. */
export function sideAsHeld(
  sides: Sides,
  { front, up }: Pose,
): (Face | typeof EMPTY)[] {
  const colors = sideColors(sides, front);
  return placesOn(front, up).map(
    (place) => colors?.[place] ?? (place === 4 ? front : EMPTY),
  );
}

/** Every order of a short list. */
const orders = <T>(list: T[]): T[][] =>
  list.length < 2
    ? [list]
    : list.flatMap((item, i) =>
        orders(list.filter((_, j) => j !== i)).map((rest) => [item, ...rest]),
      );

type Names = Record<Face, Face>;

/**
 * Names the six centers all at once, the likeliest ways first. Red can pass for
 * orange as long as the real orange has not been seen; next to each other they
 * are easier to tell apart.
 */
function nameCenters(sides: Record<Face, Shot>): Names[] {
  const centers = Object.fromEntries(
    FACES.map((face) => [face, sides[face].cells[4]]),
  ) as Record<Face, Rgb>;
  const colors = colorsInLight(centers);
  const labs = FACES.map((face) => toLab(centers[face]));
  const cost = (names: Face[]) =>
    names.reduce(
      (sum, name, i) =>
        sum + distanceTo(labs[i], colors[name]) + (name === FACES[i] ? 0 : 5),
      0,
    );
  return orders([...FACES])
    .map((names) => ({ names, cost: cost(names) }))
    .sort((a, b) => a.cost - b.cost)
    .slice(0, 3)
    .map(
      ({ names }) =>
        Object.fromEntries(FACES.map((face, i) => [face, names[i]])) as Names,
    );
}

const mean = (labs: Lab[]) =>
  [0, 1, 2, 3].map((k) => {
    const known = labs.flatMap((lab) => lab[k] ?? []);
    return known.length
      ? known.reduce((sum, v) => sum + v, 0) / known.length
      : null;
  }) as Lab;

/** Gives every color to exactly nine stickers, at the least total distance. */
function shareColors(labs: Lab[]): { colors: Face[]; far: number[][] } {
  const isCenter = (i: number) => i % 9 === 4;
  let references = FACES.map((_, f) => labs[f * 9 + 4]);
  let names: number[] = [];
  let far: number[][] = [];
  for (let round = 0; round < 4; round++) {
    far = labs.map((lab) => references.map((to) => distance(lab, to)));
    const room = FACES.map(() => 8);
    names = labs.map((_, i) => (isCenter(i) ? Math.floor(i / 9) : -1));
    const pairs = labs.flatMap((_, i) =>
      isCenter(i) ? [] : FACES.map((_, f) => [i, f]),
    );
    pairs.sort(([i, f], [j, g]) => far[i][f] - far[j][g]);
    for (const [i, f] of pairs)
      if (names[i] < 0 && room[f]) {
        names[i] = f;
        room[f]--;
      }
    // First come, first served is not always best: trade until nothing helps.
    for (let traded = true; traded;) {
      traded = false;
      for (let i = 0; i < 54; i++)
        for (let j = i + 1; j < 54; j++) {
          const [a, b] = [names[i], names[j]];
          if (a === b || isCenter(i) || isCenter(j)) continue;
          if (far[i][b] + far[j][a] < far[i][a] + far[j][b] - 1e-6) {
            [names[i], names[j]] = [b, a];
            traded = true;
          }
        }
    }
    references = FACES.map((_, f) =>
      mean(labs.filter((_, i) => names[i] === f)),
    );
  }
  return { colors: names.map((f) => FACES[f]), far };
}

/** A cube put together from its sides, and other ways to read the same. */
function assemble(seen: Record<Face, Shot>, names: Names, path: Step[]) {
  const shots = {} as Record<Face, Shot>;
  for (const face of FACES)
    shots[names[face]] = { cells: seen[face].cells, up: names[seen[face].up] };

  // With another name for a side, the same turns mean another way of holding.
  const hold = path.reduce<Hold | null>(
    (hold, step) => advance(hold, { ...step, front: names[step.front] }),
    null,
  );
  const ways: Ups[] = hold
    ? around(hold.front)
        .sort((a, b) => (hold.ups[b] ?? 0) - (hold.ups[a] ?? 0))
        .map((up) => hold.past[up] ?? {})
    : [{}];
  // The side on top of each side, the likeliest way first. A swapped pair of
  // names can leave a side with itself on top.
  const tops = ways.map((way) =>
    FACES.map((face) => {
      const up = way[face] ?? shots[face].up;
      return around(face).includes(up) ? up : upright(face).up;
    }),
  );
  const ups = tops[0];
  const labs = FACES.flatMap((face) => shots[face].cells.map(toLab));
  const { colors, far } = shareColors(labs);
  // Where each cell belongs in the state, when the sides are held like this.
  const spots = (held: Face[]) =>
    FACES.flatMap((face, f) =>
      placesOn(face, held[f]).map((place) => faceStart(3, face) + place),
    );
  const build = (list: Face[], to: number[]) => {
    const state: Face[] = [];
    list.forEach((color, i) => (state[to[i]] = color));
    return state.join("");
  };
  const asHeld = spots(ups);

  /** Trades two stickers that could just as well be each other's color. */
  function traded(): string | undefined {
    type Swap = { i: number; j: number; cost: number };
    const swaps: Swap[] = [];
    for (let i = 0; i < 54; i++)
      for (let j = i + 1; j < 54; j++) {
        if (colors[i] === colors[j] || i % 9 === 4 || j % 9 === 4) continue;
        const [a, b] = [FACES.indexOf(colors[i]), FACES.indexOf(colors[j])];
        const cost = far[i][b] + far[j][a] - far[i][a] - far[j][b];
        if (cost < 40) swaps.push({ i, j, cost });
      }
    swaps.sort((a, b) => a.cost - b.cost);
    // One pair, or two of the likeliest, whichever is the smallest change.
    const likely = swaps.slice(0, 40);
    const fixes = [
      ...swaps.slice(0, 60).map((swap) => [swap]),
      ...likely.flatMap((a, n) =>
        likely
          .slice(n + 1)
          .filter((b) => new Set([a.i, a.j, b.i, b.j]).size === 4)
          .map((b) => [a, b]),
      ),
    ];
    const price = (fix: Swap[]) => fix.reduce((sum, { cost }) => sum + cost, 0);
    fixes.sort((a, b) => price(a) - price(b));
    for (const fix of fixes) {
      const list = [...colors];
      for (const { i, j } of fix) [list[i], list[j]] = [list[j], list[i]];
      const state = build(list, asHeld);
      if (isPossible(state)) return state;
    }
  }

  /**
   * The colors are fine, but some sides were turned another way: as few as
   * possible. Two stickers that meet at an edge tell early that it is wrong.
   */
  function rolledSides(): string | undefined {
    const search = (
      held: Face[],
      edges: (string | null)[],
      rolls: number,
    ): string | undefined => {
      const f = held.length;
      if (f === FACES.length) {
        const state = rolls ? "" : build(colors, spots(held));
        return state && isPossible(state) ? state : undefined;
      }
      for (const up of around(FACES[f])) {
        const left = rolls - (up === ups[f] ? 0 : 1);
        if (left < 0) continue;
        const met = FACES.slice(0, f)
          .filter((other) => other !== opposite(FACES[f]))
          .map((other) => {
            const g = FACES.indexOf(other);
            const here = colors[f * 9 + cellToward(FACES[f], up, other)];
            const there = colors[g * 9 + cellToward(other, held[g], FACES[f])];
            return here === there || here === opposite(there)
              ? null
              : [here, there].sort().join("");
          });
        // Every edge has two colors that touch, and there is one of each.
        const all = [...edges, ...met];
        if (met.includes(null) || new Set(all).size < all.length) continue;
        const state = search([...held, up], all, left);
        if (state) return state;
      }
    };
    for (let rolls = 1; rolls <= FACES.length; rolls++) {
      const state = search([], [], rolls);
      if (state) return state;
    }
  }

  const plain = tops.map((held) => build(colors, spots(held)));
  return { plain, rolledSides, traded };
}

/**
 * The whole cube from its six sides. Each color belongs on nine stickers, and
 * few arrangements of stickers are a cube that exists. That corrects most
 * misread stickers, and sides that were held another way than we asked.
 */
export function readCube(seen: Record<Face, Shot>, path: Step[] = []): string {
  const ways = nameCenters(seen).map((names) => assemble(seen, names, path));
  // The smallest correction that gives a real cube.
  const real = ways.flatMap(({ plain }) => plain).find(isPossible);
  if (real) return real;
  for (const { rolledSides, traded } of ways) {
    const state = rolledSides() ?? traded();
    if (state) return state;
  }
  return ways[0].plain[0];
}
