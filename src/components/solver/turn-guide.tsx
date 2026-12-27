import { ArrowBigDown } from "lucide-react";
import type { EMPTY, Face } from "@/lib/cube";
import type { Turn } from "@/lib/scan-cube";
import { gridSize } from "./face-grid";

type Stickers = (Face | typeof EMPTY)[];

const POINT: Record<Turn, number> = { down: 0, left: 90, up: 180, right: 270 };

/**
 * A see-through cube over the camera picture that shows the next turn: the side
 * in front moves away and the next one takes its place. Without a turn it leans
 * a little, to show which side belongs on top.
 */
export function TurnGuide({
  turn,
  from,
  to,
}: {
  turn: Turn | null;
  from: Stickers;
  to: Stickers;
}) {
  const side = (stickers: Stickers, className: string) => (
    <div className={`face ${className}`} style={gridSize(3)}>
      {stickers.map((color, i) => (
        <i key={i} data-color={color} />
      ))}
    </div>
  );
  return (
    <div className="turn-guide" data-turn={turn ?? "lean"} aria-hidden>
      <div className="turn-cube">
        {side(from, "turn-from")}
        {side(to, "turn-to")}
      </div>
      {turn && (
        <ArrowBigDown
          className="turn-arrow"
          style={{ rotate: `${POINT[turn]}deg` }}
          strokeWidth={1}
        />
      )}
    </div>
  );
}
