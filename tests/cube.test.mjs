import test from "node:test";
import assert from "node:assert/strict";
import {
  EMPTY,
  SIZES,
  applyMoves,
  centerOrbits,
  checkCube,
  invertMoves,
  isCenter,
  isSolved,
  parseMove,
  scramble,
  solvedState,
  splitMoves,
  stateAfter,
  tileColors,
  wings,
} from "../src/lib/cube/index.ts";

const swap = (state, i, j) => {
  const list = [...state];
  [list[i], list[j]] = [list[j], list[i]];
  return list.join("");
};

test("a known turn moves the right stickers", () => {
  assert.equal(
    stateAfter(3, ["R"]),
    "UUFUUFUUFRRRRRRRRRFFDFFDFFDDDBDDBDDBLLLLLLLLLUBBUBBUBB",
  );
  assert.equal(
    stateAfter(3, splitMoves("R U R’ U’ ".repeat(6))),
    solvedState(3),
  );
  assert.ok(isSolved(stateAfter(4, ["x", "y'"]), 4));
});

test("notation follows the cube size", () => {
  assert.equal(parseMove("M", 2), null);
  assert.equal(parseMove("3Rw", 2), null);
  assert.equal(parseMove("0R", 3), null);
  assert.equal(parseMove("Q", 3), null);
  assert.deepEqual(
    [parseMove("3Rw2", 5).from, parseMove("3Rw2", 5).to],
    [0, 2],
  );
  assert.deepEqual(tileColors(3, solvedState(3), ["R", "x", "U", "M"]), [
    "R",
    null,
    "F",
    null,
  ]);
  // M and wide turns through the middle carry the centers along.
  assert.deepEqual(tileColors(3, solvedState(3), ["M", "D2", "M'", "D"]), [
    null,
    "F",
    null,
    "D",
  ]);
  assert.deepEqual(tileColors(5, solvedState(5), ["3Rw", "U"]), ["R", "F"]);
});

test("every size has the pieces a real cube has", () => {
  for (const n of [4, 5]) {
    assert.equal(wings(n).length, 24);
    assert.deepEqual(
      centerOrbits(n).map((group) => group.length),
      n === 4 ? [24] : [24, 24],
    );
  }
});

test("scrambled cubes are valid and undo cleanly", () => {
  for (const n of SIZES)
    for (let i = 0; i < 40; i++) {
      const moves = scramble(n);
      const state = stateAfter(n, moves);
      assert.deepEqual(checkCube(state), [], `${n}: ${moves.join(" ")}`);
      assert.equal(applyMoves(state, n, invertMoves(moves)), solvedState(n));
    }
});

test("even cubes are valid whichever way they are held", () => {
  for (const n of [2, 4])
    for (const turn of ["x", "y", "z2", "x'"])
      assert.deepEqual(checkCube(stateAfter(n, [...scramble(n), turn])), []);
});

test("copying mistakes are caught and pointed at", () => {
  for (const n of SIZES) {
    let wrongPlace = 0;
    for (let round = 0; round < 60; round++) {
      const state = stateAfter(n, scramble(n));
      const total = state.length;
      let i, j;
      do {
        i = Math.floor(Math.random() * total);
        j = Math.floor(Math.random() * total);
      } while (state[i] === state[j] || isCenter(n, i) || isCenter(n, j));
      const swapped = swap(state, i, j);
      const issues = checkCube(swapped);
      // On big cubes some swaps give another cube that really exists: two center
      // stickers, or two edge pieces that share their other color.
      const centers = n > 3 ? centerOrbits(n) : [];
      const edges = n > 3 ? wings(n) : [];
      const other = (at, side) =>
        state[edges.find((edge) => edge[side] === at)?.[1 - side]];
      const possible =
        centers.some((g) => g.includes(i) && g.includes(j)) ||
        [0, 1].some((side) => {
          const color = other(i, side);
          return color !== undefined && color === other(j, side);
        });
      assert.equal(issues.length === 0, possible, `${n}x${n} ${i} ${j}`);
      if (issues[0]?.kind === "stickers") {
        const [a, b] = issues[0].stickers;
        const fixed = swap(swapped, a, b);
        if (checkCube(fixed).length) wrongPlace++;
      }
      const list = [...state];
      list[i] = state[j];
      assert.ok(checkCube(list.join("")).length, "one wrong color");
    }
    assert.equal(wrongPlace, 0);
  }
});

test("empty stickers and unknown sizes are explained", () => {
  const [empty] = checkCube(EMPTY + solvedState(3).slice(1));
  assert.deepEqual([empty.kind, empty.each], ["empty", 1]);
  assert.equal(checkCube("UUU")[0].kind, "size");
});
