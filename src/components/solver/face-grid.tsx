import type { CSSProperties } from "react";
import { EMPTY } from "@/lib/cube";

export const gridSize = (n: number) => ({ "--n": n }) as CSSProperties;

/** A small picture of one side. */
export function MiniFace({ colors, size }: { colors: string; size: number }) {
  return (
    <span className="face face-mini" style={gridSize(size)} aria-hidden>
      {[...colors].map((color, i) => (
        <i key={i} data-color={color === EMPTY ? "." : color} />
      ))}
    </span>
  );
}
