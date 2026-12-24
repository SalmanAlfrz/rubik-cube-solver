import { COLORS, FACE_NAMES, type Face } from "./faces.ts";
import { parseMove } from "./moves.ts";

/** A move as a sentence for someone who does not read notation yet. */
export function describeMove(
  text: string,
  n: number,
  color?: Face | null,
): string {
  const move = parseMove(text, n);
  if (!move) return "";
  const side = FACE_NAMES[move.face].toLowerCase();
  const center = color
    ? ` (tengahnya ${COLORS[color].name.toLowerCase()})`
    : "";
  let part = `sisi ${side}${center}`;
  if (move.whole) part = `seluruh kubus, seperti memutar sisi ${side}`;
  else if (move.from > 0 && n === 3)
    part = `lapis tengah, searah dengan sisi ${side}`;
  else if (move.from > 0) part = `lapis ke-${move.from + 1} dari sisi ${side}`;
  else if (move.to > 0)
    part = `${move.to + 1} lapis dari sisi ${side}${center}`;
  const how =
    move.turns === 2
      ? "setengah putaran"
      : move.turns === 1
        ? "searah jarum jam"
        : "berlawanan arah jarum jam";
  return `Putar ${part} ${how}.`;
}

/** Joins words the Indonesian way: "a", "a dan b", "a, b dan c". */
export const joinWords = (words: string[]) =>
  words.length < 2
    ? words.join("")
    : `${words.slice(0, -1).join(", ")} dan ${words[words.length - 1]}`;
