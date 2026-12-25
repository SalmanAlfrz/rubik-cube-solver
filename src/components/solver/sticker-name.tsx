"use client";

import type { CSSProperties } from "react";
import { useText } from "@/i18n/client";
import { FACES, type Face } from "@/lib/cube";

/**
 * About how wide a word gets, in em, and rather too wide than too narrow.
 * Chinese, Japanese and Korean characters are square, Cyrillic is a bit wide.
 */
const widthOf = (word: string) =>
  [...word.normalize("NFC")].reduce((sum, c) => {
    if (/\p{Mn}/u.test(c)) return sum;
    if (c > "\u2e80") return sum + 1.02;
    return sum + (/\p{Script=Cyrillic}/u.test(c) ? 0.68 : 0.62);
  }, 0);

/**
 * The name of a color on a sticker. Some languages have long names, so where the
 * longest one does not fit, every sticker shows its letter instead (see cube.css).
 */
export function StickerName({
  color,
  unsure,
}: {
  color: Face;
  unsure?: boolean;
}) {
  const { m, capitalize } = useText();
  const longest = Math.max(...FACES.map((face) => widthOf(m.color[face])));
  const mark = unsure ? "?" : "";
  return (
    <span
      className="sticker-name"
      style={{ "--longest": longest } as CSSProperties}
    >
      <span>{capitalize(m.color[color]) + mark}</span>
      <span>{m.letter[color] + mark}</span>
    </span>
  );
}
