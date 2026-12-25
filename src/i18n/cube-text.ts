import type { CubeIssue } from "../lib/cube/check.ts";
import type { Face } from "../lib/cube/faces.ts";
import { parseMove } from "../lib/cube/moves.ts";
import type { LessonProblem } from "../lib/lesson-content.ts";
import { MASKS } from "../lib/cube/masks.ts";
import { fill, type Messages, type Text } from "./text.ts";

/** A move as a sentence for someone who does not read notation yet. */
export function moveText(
  { move, color: colors, side: sides }: Messages,
  text: string,
  size: number,
  color?: Face | null,
): string {
  const parsed = parseMove(text, size);
  if (!parsed) return "";
  const { from, to, turns, whole } = parsed;
  const face = move.face[parsed.face];
  const side = sides[parsed.face];
  let part = face;
  if (whole) part = fill(move.whole, { face, side });
  else if (from > 0 && size === 3) part = fill(move.middle, { face, side });
  else if (from > 0) part = fill(move.layer, { n: from + 1, face, side });
  else if (to > 0) part = fill(move.layers, { n: to + 1, face, side });
  if (color && !whole && from === 0)
    part = fill(move.center, { part, color: colors[color] });
  const how =
    turns === 2 ? move.half : turns === 1 ? move.clockwise : move.counter;
  return fill(move.turn, { part, how });
}

/** What is wrong with a cube, and what to do about it. */
export function issueText(
  { m, count, list, sentences }: Text,
  issue: CubeIssue,
): { title: string; advice: string } {
  const { kind, colors = [], each = 0, fix } = issue;
  const counts: Record<string, number> = issue.counts ?? {};
  const c = m.check;
  const name = (color: string) => m.color[color as Face];
  const values = {
    n: each,
    colors: list(colors.map(name)),
    counts: Object.entries(counts)
      .map(([color, n]) => `${name(color)} ${n}`)
      .join(", "),
    over: list(
      Object.keys(counts)
        .filter((f) => counts[f] > each)
        .map(name),
    ),
    under: list(
      Object.keys(counts)
        .filter((f) => counts[f] < each)
        .map(name),
    ),
  };
  const [title, ...advice] = {
    size: [c.size, c.sizeHelp],
    empty: [count(c.empty, each), c.emptyHelp],
    count: [c.count, c.countHelp],
    middle: [c.middle, c.middleHelp],
    centers: [c.centers, c.centersHelp],
    sameColor: [c.sameColor, c.sameColorHelp, c.compare],
    opposite: [c.opposite, c.oppositeHelp, c.compare],
    mirrored: [c.mirrored, c.compare],
    twice: [c.twice, c.compare],
    sameWay: [c.sameWay, c.sameWayHelp, c.compare],
    flipped: [c.flipped, c.rebuiltHelp],
    twisted: [c.twisted, c.rebuiltHelp],
    swapped: [c.swapped, c.rebuiltHelp],
    stickers: [c.stickers, c.stickersHelp],
  }[kind];
  return {
    title: fill(title, values),
    advice: fix
      ? fill(c.fixHelp, { from: name(fix[0]), to: name(fix[1]) })
      : fill(sentences(...advice), values),
  };
}

export const lessonProblemText = (
  m: Messages,
  { key, value = "" }: LessonProblem,
) => fill(m.lessonProblem[key], { value, masks: MASKS.join(", ") });
