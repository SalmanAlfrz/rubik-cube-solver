import test from "node:test";
import assert from "node:assert/strict";
import {
  COLORS,
  FACES,
  faceStart,
  scramble as anyScramble,
  stateAfter,
} from "../src/lib/cube/index.ts";
import {
  NEW_SCAN,
  guidance,
  liveColors,
  missingSides,
  nextTurn,
  placesOn,
  readCube,
  scanReducer,
  sideColors,
  turnPose,
} from "../src/lib/scan-cube.ts";
import { readView } from "../src/lib/scan.ts";

const SIZE = 240;
/** The same numbers every run, so a failure can be repeated. */
function dice(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}
const shuffle = dice(11);
const scramble = (n, random = shuffle) => anyScramble(n, random);
const hex = (face) =>
  [1, 3, 5].map((i) => parseInt(COLORS[face].hex.slice(i, i + 2), 16));

/** What a camera shows of a side: uneven, noisy, and a bit off. */
function picture(colors, { light = [1, 1, 1], random = dice(1), ...how } = {}) {
  const {
    gap = 0.05,
    fill = 0.92,
    x = 0,
    y = 0,
    shade = 0.15,
    noise = 8,
  } = how;
  const { width = 240, stickers: stuck = true } = how;
  const data = new Uint8ClampedArray(width * width * 4);
  const cell = (width * fill) / 3;
  const stickers = colors.map(hex);
  const [table, plastic] = [
    [140, 135, 128],
    [28, 28, 30],
  ];
  const across = Array.from(
    { length: width },
    (_, i) => (i - width / 2) / cell + 1.5,
  );
  const nearEdge = (at) => at % 1 < gap || at % 1 > 1 - gap;
  for (let row = 0; row < width; row++)
    for (let col = 0; col < width; col++) {
      const u = across[col] - x / cell;
      const v = across[row] - y / cell;
      const color =
        u < 0 || u >= 3 || v < 0 || v >= 3
          ? table
          : nearEdge(u) || nearEdge(v)
            ? stuck
              ? plastic
              : // No stickers: only a thin shadow between the pieces.
                stickers[Math.floor(v) * 3 + Math.floor(u)].map((c) => c * 0.75)
            : stickers[Math.floor(v) * 3 + Math.floor(u)];
      const bright = 1 - shade * (col / width) + (random() - 0.5) * 0.04;
      for (let c = 0; c < 3; c++)
        data[(row * width + col) * 4 + c] =
          (color[c] * 0.88 + 14) * light[c] * bright + (random() - 0.5) * noise;
    }
  return { data, width };
}

/** The colors in the picture when a cube is held this way. */
const seenFrom = (state, { front, up }) =>
  placesOn(front, up).map((place) => state[faceStart(3, front) + place]);

const LIGHTS = {
  daylight: { light: [1, 1, 1] },
  "warm lamp": { light: [1, 0.86, 0.66] },
  "cold screen": { light: [0.84, 0.95, 1.08] },
  dim: { light: [0.5, 0.48, 0.45], noise: 14 },
  "dim and warm": { light: [0.55, 0.42, 0.3], noise: 14 },
};

/** Shows a cube to the scanner and does what it says, like a person would. */
function scanCube(state, how, { start = { front: "F", up: "U" }, slip } = {}) {
  const random = dice(7);
  let scan = NEW_SCAN;
  let pose = start;
  let now = 0;
  const turns = [];
  while (missingSides(scan.sides).length) {
    assert.ok(turns.length < 16, "the guide goes in circles");
    const views = [0, 1, 2].map((x) =>
      readView(
        picture(seenFrom(state, pose), {
          random,
          width: 120,
          x: x / 2,
          ...how,
        }),
      ),
    );
    for (let i = 0; i < 9; i++, now += 100)
      scan = scanReducer(scan, { type: "frame", view: views[i % 3], now });
    const { turn } = guidance(scan);
    if (!turn) continue;
    turns.push(turn);
    pose = turnPose(pose, slip?.[turns.length] ?? turn);
    scan = scanReducer(scan, { type: "frame", view: null, now: (now += 400) });
  }
  return { scan, turns };
}

test("five quarter turns show all six sides", () => {
  let pose = { front: "F", up: "U" };
  const shown = [pose.front];
  const turns = [];
  for (;;) {
    const turn = nextTurn(
      pose,
      FACES.filter((face) => !shown.includes(face)),
    );
    if (!turn) break;
    turns.push(turn);
    pose = turnPose(pose, turn);
    shown.push(pose.front);
  }
  assert.deepEqual(turns, ["left", "left", "down", "left", "left"]);
  assert.deepEqual(shown, ["F", "R", "B", "U", "L", "D"]);
});

test("a turn and the turn back end where they started", () => {
  for (const front of FACES)
    for (const up of FACES) {
      const axis = FACES.indexOf(front) % 3 === FACES.indexOf(up) % 3;
      if (axis) continue;
      const pose = { front, up };
      assert.deepEqual(turnPose(turnPose(pose, "left"), "right"), pose);
      assert.deepEqual(turnPose(turnPose(pose, "up"), "down"), pose);
    }
});

test("the scanner reads a cube in every kind of light", () => {
  for (const [name, how] of Object.entries(LIGHTS))
    for (let i = 0; i < 4; i++) {
      const state = stateAfter(3, scramble(3));
      const { scan, turns } = scanCube(state, how);
      assert.equal(turns.length, 5, name);
      assert.equal(readCube(scan.sides, scan.path), state, `${name}, ${state}`);
    }
});

test("a side is kept only when it holds still, and only once", () => {
  const state = stateAfter(3, scramble(3));
  const front = seenFrom(state, { front: "F", up: "U" });
  const show = (scan, x, now) =>
    scanReducer(scan, {
      type: "frame",
      view: readView(picture(front, { x })),
      now,
    });
  let scan = show(show(NEW_SCAN, 0, 0), 0, 500);
  assert.equal(scan.live.face, "F");
  assert.equal(missingSides(scan.sides).length, 6);
  scan = show(scan, 0, 650);
  assert.deepEqual(Object.keys(scan.sides), ["F"]);
  assert.deepEqual(sideColors(scan.sides, "F")[4], "F");
  assert.deepEqual(guidance(scan), {
    from: { front: "F", up: "U" },
    turn: "left",
    to: { front: "R", up: "U" },
    lost: false,
  });
  // Still the same side: nothing new to keep.
  scan = show(show(scan, 0, 1300), 0, 2600);
  assert.deepEqual(Object.keys(scan.sides), ["F"]);
  // Scanning it again starts over for this side.
  scan = scanReducer(scan, { type: "redo", face: "F" });
  assert.equal(guidance(scan).turn, null);
  assert.equal(guidance(scan).to.front, "F");
  scan = show(show(scan, 0, 3000), 0, 3700);
  assert.deepEqual(Object.keys(scan.sides), ["F"]);
  assert.equal(scan.kept, 2);
});

test("a wall, a hand or half a cube is not a side", () => {
  const random = dice(3);
  const flat = (color) => ({
    width: SIZE,
    data: Uint8ClampedArray.from({ length: SIZE * SIZE * 4 }, (_, i) => {
      const down = Math.floor(i / 4 / SIZE) / SIZE;
      return color[i % 4] * (1 - down * 0.3) + (random() - 0.5) * 24;
    }),
  });
  for (const color of [
    [235, 233, 228],
    [205, 160, 135],
    [30, 90, 190],
    [48, 44, 40],
  ])
    assert.equal(readView(flat([...color, 255])).cube, false);
  const state = stateAfter(3, scramble(3));
  const front = seenFrom(state, { front: "F", up: "U" });
  assert.equal(readView(picture(front)).cube, true);
  for (const x of [40, 50, 60, 70, 80])
    assert.equal(readView(picture(front, { x })).cube, false, `${x} px off`);
  assert.equal(readView(picture(front, { fill: 0.5 })).cube, false);
});

test("one color all over still counts as a cube, even with thin gaps", () => {
  for (const face of FACES)
    for (const how of Object.values(LIGHTS)) {
      const view = readView(
        picture(Array(9).fill(face), { ...how, gap: 0.02 }),
      );
      assert.equal(view.cube, true, face);
    }
});

test("a cube without stickers is read as well, also from further away", () => {
  for (const [name, light] of Object.entries(LIGHTS))
    for (const fill of [0.72, 0.8, 0.88, 0.96]) {
      const how = { ...light, fill, stickers: false, gap: 0.03 };
      for (const face of FACES)
        assert.ok(
          readView(picture(Array(9).fill(face), how)).cube,
          `${name}, ${face}, ${fill} of the square`,
        );
    }
  const state = stateAfter(3, scramble(3));
  const how = { stickers: false, gap: 0.03, fill: 0.78, width: 180 };
  assert.equal(readCube(scanCube(state, how).scan.sides), state);
});

test("turning the wrong way does not spoil the cube", () => {
  const wrong = { left: "right", right: "left", up: "down", down: "up" };
  for (let step = 1; step <= 5; step++) {
    const state = stateAfter(3, scramble(3));
    const planned = scanCube(state, {}).turns[step - 1];
    const { scan } = scanCube(state, {}, { slip: { [step]: wrong[planned] } });
    assert.equal(
      readCube(scan.sides, scan.path),
      state,
      `slip at turn ${step}`,
    );
  }
});

test("any side can come first, held any way", () => {
  for (const front of FACES)
    for (const up of FACES) {
      if (FACES.indexOf(front) % 3 === FACES.indexOf(up) % 3) continue;
      const state = stateAfter(3, scramble(3));
      const start = { front, up };
      const { scan } = scanCube(state, LIGHTS["warm lamp"], { start });
      assert.equal(
        readCube(scan.sides, scan.path),
        state,
        `${front} with ${up} on top`,
      );
    }
});

test("another start and a wrong turn together are fine as well", () => {
  // Red comes when orange is expected, and in warm light it can pass for it.
  // It must not be kept twice, nor spoil how the sides before it were held.
  const wrong = { left: "right", right: "left", up: "down", down: "up" };
  for (const up of ["U", "R", "D"])
    for (let step = 1; step <= 5; step++) {
      const state = stateAfter(3, scramble(3));
      const start = { front: "B", up };
      const planned = scanCube(state, {}, { start }).turns[step - 1];
      const { scan } = scanCube(state, LIGHTS["warm lamp"], {
        start,
        slip: { [step]: wrong[planned] },
      });
      assert.equal(
        readCube(scan.sides, scan.path),
        state,
        `${up} on top, slip at turn ${step}`,
      );
    }
});

test("in poor light the guide still ends, whatever side comes first", () => {
  const solved = FACES.map((face) => face.repeat(9)).join("");
  for (const how of Object.values(LIGHTS))
    assert.equal(readCube(scanCube(solved, how).scan.sides), solved);
  // Held in ways where the guide used to go in circles.
  for (const [front, up] of ["FR", "DR", "DB", "BR", "LD"])
    for (let i = 0; i < 2; i++) {
      const { scan } = scanCube(
        stateAfter(3, scramble(3)),
        LIGHTS["dim and warm"],
        { start: { front, up } },
      );
      assert.deepEqual(missingSides(scan.sides), []);
    }
});

test("a shaky picture does not change what to do", () => {
  const state = stateAfter(3, scramble(3));
  const random = dice(5);
  const view = (pose, cube) => ({
    ...readView(picture(seenFrom(state, pose), { random, width: 120 })),
    cube,
  });
  let pose = { front: "F", up: "U" };
  let scan = NEW_SCAN;
  let now = 0;
  const show = (cube) =>
    (scan = scanReducer(scan, {
      type: "frame",
      view: view(pose, cube),
      now: (now += 100),
    }));
  for (let i = 0; i < 8; i++) show(true);
  const told = guidance(scan);
  // The same side, the next one for a moment, nothing, and back again.
  for (let round = 0; round < 6; round++) {
    pose = round % 2 ? turnPose({ front: "F", up: "U" }, told.turn) : pose;
    for (const cube of [true, false, true, true, false, false, false, false])
      show(cube);
    pose = { front: "F", up: "U" };
    assert.deepEqual(guidance(scan), told);
  }
  assert.equal(scan.kept, 1);
});

test("without help from the camera the button still works", () => {
  const state = stateAfter(3, scramble(3));
  let pose = { front: "F", up: "U" };
  let scan = NEW_SCAN;
  while (missingSides(scan.sides).length) {
    // Out of focus: no gaps to see, so nothing is kept by itself.
    const view = readView(picture(seenFrom(state, pose), { gap: 0 }));
    scan = scanReducer(scan, { type: "take", view: { ...view, cube: false } });
    const { turn } = guidance(scan);
    if (turn) pose = turnPose(pose, turn);
  }
  assert.equal(readCube(scan.sides, scan.path), state);
});

test("orange next to red stays orange, on a real cube in front of a webcam", () => {
  // Measured in a picture: orange on top, a pink reflection at the bottom.
  const cells = [
    [244, 86, 55],
    [161, 9, 27],
    [248, 88, 57],
    [254, 90, 63],
    [195, 18, 48],
    [196, 31, 51],
    [233, 82, 111],
    [235, 93, 123],
    [241, 97, 127],
  ];
  const view = { cube: true, cells };
  const green = { cube: true, cells: Array(9).fill([40, 170, 85]) };
  const alone = scanReducer(NEW_SCAN, { type: "frame", view, now: 0 });
  assert.equal(liveColors(alone).join(""), "LRLLRRRRR");
  // The same after the green side, like the guide asks.
  let scan = scanReducer(NEW_SCAN, { type: "take", view: green });
  scan = scanReducer(scan, { type: "frame", view, now: 0 });
  assert.equal(liveColors(scan).join(""), "LRLLRRRRR");
});

test("red is red from the first side on, also on a webcam with deep colors", () => {
  // Measured in a picture, at a moment when no red or orange center was seen.
  const green = [
    [238, 31, 16],
    [0, 117, 56],
    [0, 116, 52],
    [210, 203, 0],
    [0, 130, 64],
    [0, 123, 60],
    [233, 238, 21],
    [0, 148, 94],
    [1, 141, 79],
  ];
  const view = { cube: true, cells: green };
  let scan = scanReducer(NEW_SCAN, { type: "frame", view, now: 0 });
  assert.equal(liveColors(scan).join(""), "RFFDFFDFF");
  scan = scanReducer(NEW_SCAN, { type: "take", view });
  assert.equal(sideColors(scan.sides, "F").join(""), "RFFDFFDFF");
  // The orange of that webcam stays orange, in all the light that it got.
  for (const orange of [
    [255, 65, 0],
    [255, 84, 0],
    [250, 115, 39],
    [254, 106, 2],
  ]) {
    const cells = green.map((rgb, i) => (i === 0 ? orange : rgb));
    const { sides } = scanReducer(NEW_SCAN, {
      type: "take",
      view: { cube: true, cells },
    });
    assert.equal(sideColors(sides, "F")[0], "L", orange.join(","));
  }
});

test("the plastic of a cube without stickers is told apart, also with a shine", () => {
  const plastic = {
    U: [232, 236, 240],
    R: [195, 18, 48],
    F: [40, 180, 85],
    D: [214, 234, 84],
    L: [248, 88, 57],
    B: [20, 85, 190],
  };
  const random = dice(9);
  for (let n = 0; n < 40; n++) {
    const state = stateAfter(3, scramble(3, random));
    const sides = {};
    for (const [front, up] of ["FU", "RU", "BU", "UR", "LD", "DB"]) {
      // One row catches the light of the screen: brighter and a bit blue.
      const row = Math.floor(random() * 3);
      const cells = seenFrom(state, { front, up }).map((face, i) =>
        plastic[face].map((v, c) =>
          Math.floor(i / 3) === row
            ? v + (255 - v) * [0.12, 0.14, 0.2][c]
            : v * (0.85 + random() * 0.15),
        ),
      );
      sides[front] = { cells, up };
    }
    assert.equal(readCube(sides), state);
  }
});
