import { ArrowBigDown } from "lucide-react";
import type { EMPTY, Face } from "@/lib/cube";
import type { Turn } from "@/lib/scan-cube";
import { HoldTag } from "@/components/cube";
import { useText } from "@/i18n/client";
import { gridSize } from "./face-grid";

type Stickers = (Face | typeof EMPTY)[];

const POINT: Record<Turn, number> = { down: 0, left: 90, up: 180, right: 270 };

/**
 * A see-through cube over the camera picture that shows the next turn: the side
 * in front moves away and the next one takes its place. It does that twice, and
 * then only the arrow stays. Without a turn it leans a little, and labels say
 * which side belongs on top and in front.
 */
export function TurnGuide({
  away,
  turn,
  from,
  to,
}: {
  /** Step aside, because the camera is reading a side. */
  away: boolean;
  turn: Turn | null;
  from: Stickers;
  to: Stickers;
}) {
  const { m } = useText();
  const side = (stickers: Stickers, className: string) => (
    <div className={`face ${className}`} style={gridSize(3)}>
      {stickers.map((color, i) => (
        <i key={i} data-color={color} />
      ))}
    </div>
  );
  return (
    <div
      className={`turn-guide${away ? " is-away" : ""}`}
      data-turn={turn ?? "lean"}
      aria-hidden
    >
      <div className="turn-scene">
        <div className="turn-cube">
          {side(from, "turn-from")}
          {side(to, "turn-to")}
        </div>
      </div>
      {!turn && (
        <>
          <HoldTag side="U">{m.cube.whiteOnTop}</HoldTag>
          <HoldTag side="F">{m.scan.greenToCamera}</HoldTag>
        </>
      )}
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
