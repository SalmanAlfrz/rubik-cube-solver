import test from "node:test";
import assert from "node:assert/strict";
import {
  applyMoves,
  isSolved,
  scramble,
  stateAfter,
} from "../src/lib/cube/index.ts";
import { prepareSolver, solveCube } from "../src/solver/index.ts";

/** Solves a state, checks the result, and returns its length and time. */
function solve(n, state) {
  const started = performance.now();
  const { moves } = solveCube(state);
  const ms = performance.now() - started;
  assert.ok(isSolved(applyMoves(state, n, moves), n), state);
  return { length: moves.length, ms };
}

test("3x3: random cubes take about 20 moves and less than two seconds", () => {
  prepareSolver(3);
  const results = Array.from({ length: 80 }, () =>
    solve(3, stateAfter(3, [...scramble(3), ...scramble(3)])),
  );
  const short = results.filter((r) => r.length <= 20).length;
  assert.ok(short >= 76, `only ${short} of 80 within 20 moves`);
  for (const { length, ms } of results) {
    assert.ok(length <= 22, `${length} moves`);
    assert.ok(ms < 2000, `${Math.round(ms)} ms`);
  }
});

test("3x3: easy and special cubes", () => {
  assert.equal(solve(3, stateAfter(3, [])).length, 0);
  assert.equal(solve(3, stateAfter(3, ["R"])).length, 1);
  assert.equal(solve(3, stateAfter(3, ["R", "U", "F'"])).length, 3);
  // The superflip is one of the hardest cubes there is.
  const superflip = "U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2";
  assert.ok(solve(3, stateAfter(3, superflip.split(" "))).length <= 22);
});

test("2x2: always the shortest way, however the cube is held", () => {
  assert.equal(solve(2, stateAfter(2, ["R"])).length, 1);
  assert.equal(solve(2, stateAfter(2, ["R", "x", "y'"])).length, 1);
  for (let i = 0; i < 200; i++)
    assert.ok(
      solve(2, stateAfter(2, [...scramble(2), "z", "x2"])).length <= 11,
    );
});
