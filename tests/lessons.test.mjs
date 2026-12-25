import test from "node:test";
import assert from "node:assert/strict";
import { lessonSeed } from "../src/db/seed/lessons.ts";
import { patternSeed } from "../src/db/seed/patterns.ts";
import { demoSetup, parseLesson } from "../src/lib/lesson-content.ts";
import {
  applyMoves,
  isSolved,
  maskedState,
  splitMoves,
  stateAfter,
  unknownMove,
} from "../src/lib/cube/index.ts";

test("every seeded lesson parses, and its demos end where they should", () => {
  assert.equal(lessonSeed.length, 9);
  let demos = 0;
  for (const lesson of lessonSeed) {
    const { blocks, problems } = parseLesson(lesson.content);
    assert.deepEqual(problems, [], lesson.slug);
    assert.ok(blocks.length > 2, lesson.slug);
    for (const block of blocks) {
      if (block.type !== "demo") continue;
      demos++;
      const { start, moves } = demoSetup(block.demo);
      const end = applyMoves(start, 3, moves);
      const goal = applyMoves(maskedState(block.demo.mask), 3, block.demo.hold);
      assert.equal(end, goal, lesson.slug);
    }
  }
  assert.equal(demos, 20);
});

test("a broken lesson says which line is wrong", () => {
  const { problems } = parseLesson(
    "Halo\n\n:::peraga\nsorot: hidung\ngerakan: R Q\n:::\n\n:::gambar\n:::\n\n:::peraga\nulang: 99",
  );
  assert.deepEqual(
    problems.map(({ line, key, value }) => [line, key, value]),
    [
      [4, "mask", "hidung"],
      [5, "move", "Q"],
      [8, "block", "gambar"],
      [11, "unclosed", "peraga"],
      [12, "repeat", undefined],
    ],
  );
});

test("every seeded pattern uses known moves and changes the cube", () => {
  const slugs = new Set();
  for (const p of patternSeed) {
    const n = Number(p.cubeSize[0]);
    const moves = splitMoves(p.algorithm);
    assert.equal(unknownMove(moves, n), null, p.slug);
    assert.equal(isSolved(stateAfter(n, moves), n), false, p.slug);
    slugs.add(p.slug);
  }
  assert.equal(slugs.size, 11);
});
