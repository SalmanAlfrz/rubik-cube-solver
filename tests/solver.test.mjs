import test from "node:test";
import assert from "node:assert/strict";
import {
  applyMoves,
  isSolved,
  scramble,
  splitMoves,
  stateAfter,
} from "../src/lib/cube/index.ts";
import { prepareSolver, solveCube } from "../src/solver/index.ts";

/** Solves a state, checks the result, and returns the moves and the time. */
function solve(n, state, options) {
  const started = performance.now();
  const { moves } = solveCube(state, options);
  const ms = performance.now() - started;
  assert.ok(isSolved(applyMoves(state, n, moves), n), state);
  return { moves, length: moves.length, ms };
}
const average = (results) =>
  results.reduce((sum, { length }) => sum + length, 0) / results.length;

// The app searches longer than this and finds shorter ways still.
const limitMs = 300;
const cubes = Array.from({ length: 30 }, () =>
  stateAfter(3, [...scramble(3), ...scramble(3)]),
);

test("3x3: random cubes take about 19 moves, within the given time", () => {
  prepareSolver(3);
  const results = cubes.map((state) => solve(3, state, { limitMs }));
  assert.ok(average(results) < 19.6, `${average(results)} moves on average`);
  for (const { moves, length, ms } of results) {
    assert.ok(length <= 21, `${length} moves`);
    assert.ok(ms < limitMs + 1500, `${Math.round(ms)} ms`);
    assert.ok(moves.every((move) => /^[URFDLB][2']?$/.test(move)));
  }
});

test("3x3 with M: random cubes take fewer moves, and use M", () => {
  prepareSolver(3, "m-slice");
  const results = cubes.map((state) =>
    solve(3, state, { limitMs, method: "m-slice" }),
  );
  assert.ok(average(results) < 19.1, `${average(results)} moves on average`);
  for (const { moves, length } of results) {
    // One in a thousand takes 21 on a slow computer; the average is what counts.
    assert.ok(length <= 21, `${length} moves`);
    assert.ok(moves.every((move) => /^[URFDLBM][2']?$/.test(move)));
  }
  // Without one only when that is shorter than anything found with M.
  const withM = results.filter(({ moves }) =>
    moves.some((move) => move.startsWith("M")),
  );
  assert.ok(withM.length >= 25, `only ${withM.length} of 30 use M`);
});

test("3x3: a few turns take no more than that to undo", () => {
  // Fails as soon as the search skips something that it should not.
  for (let i = 0; i < 40; i++) {
    const turns = scramble(3).slice(0, 8);
    assert.ok(solve(3, stateAfter(3, turns)).length <= 8, turns.join(" "));
    for (const at of [2, 5]) turns[at] = ["M", "M2", "M'"][(i + at) % 3];
    // M carries the centers along. Turn the whole cube until they are back.
    const state = ["", "x", "x2", "x'"]
      .map((whole) => stateAfter(3, [...turns, ...splitMoves(whole)]))
      .find((held) => held[4] === "U" && held[22] === "F");
    const { length } = solve(3, state, { method: "m-slice" });
    assert.ok(length <= 8, turns.join(" "));
  }
});

test("3x3: easy and special cubes", () => {
  assert.equal(solve(3, stateAfter(3, [])).length, 0);
  assert.equal(solve(3, stateAfter(3, ["R"])).length, 1);
  assert.equal(solve(3, stateAfter(3, ["R", "U", "F'"])).length, 3);
  const opposite = stateAfter(3, ["R", "L'"]);
  assert.equal(solve(3, opposite).length, 2);
  assert.deepEqual(solve(3, opposite, { method: "m-slice" }).moves, ["M'"]);
  // The superflip is one of the hardest cubes there is.
  const superflip = "U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2";
  const hardest = stateAfter(3, splitMoves(superflip));
  assert.ok(solve(3, hardest, { limitMs }).length <= 22);
});

test("2x2: always the shortest way, however the cube is held", () => {
  assert.equal(solve(2, stateAfter(2, ["R"])).length, 1);
  assert.equal(solve(2, stateAfter(2, ["R", "x", "y'"])).length, 1);
  for (let i = 0; i < 200; i++)
    assert.ok(
      solve(2, stateAfter(2, [...scramble(2), "z", "x2"])).length <= 11,
    );
});
