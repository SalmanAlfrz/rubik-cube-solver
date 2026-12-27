import test from "node:test";
import assert from "node:assert/strict";
import {
  applyMoves,
  checkCube,
  isSolved,
  scramble,
  stateAfter,
} from "../src/lib/cube/index.ts";
import { prepareSolver, solveCube } from "../src/solver/index.ts";

for (const [n, cubes, longest] of [
  [4, 20, 75],
  [5, 8, 115],
])
  test(`${n}x${n}: random cubes are solved in reasonable time`, () => {
    prepareSolver(n);
    for (let i = 0; i < cubes; i++) {
      // A 4x4 has no fixed centers, so people may hold it any way they like.
      const hold = n === 4 ? [["x"], ["y2", "z"], []][i % 3] : [];
      const state = stateAfter(n, [...scramble(n), ...hold]);
      assert.deepEqual(checkCube(state), []);
      const started = performance.now();
      const { moves } = solveCube(state, { limitMs: 100 });
      const ms = performance.now() - started;
      assert.ok(isSolved(applyMoves(state, n, moves), n), state);
      assert.ok(moves.length <= longest, `${moves.length} moves`);
      assert.ok(ms < 10_000, `${Math.round(ms)} ms`);
    }
  });

test("4x4: cubes that only need a parity fix", () => {
  // One flipped edge, and two edges that trade places: impossible on a 3x3.
  for (const moves of [
    ["2R"],
    ["Uw"],
    ["2R2", "U2", "2R2", "Uw2", "2R2", "Uw2"],
  ]) {
    const state = stateAfter(4, moves);
    const solution = solveCube(state).moves;
    assert.ok(isSolved(applyMoves(state, 4, solution), 4));
  }
  assert.deepEqual(solveCube(stateAfter(5, [])).moves, []);
});
