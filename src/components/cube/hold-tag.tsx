import type { CSSProperties, Ref } from "react";
import { EMPTY, FACES, type Face } from "@/lib/cube";
import { MiniCube, spotOn } from "./mini-cube";

/**
 * Says how to hold the cube, right on the center sticker it is about. The stalk
 * of the top side points up and the one of the front points down, so the words
 * stay clear of the cube.
 */
export function HoldTag({
  side,
  className = "",
  children,
  ...rest
}: {
  side: Face;
  className?: string;
  children: string;
  style?: CSSProperties;
  ref?: Ref<HTMLSpanElement>;
}) {
  return (
    <span
      className={`hold-tag ${className}`}
      data-side={side}
      aria-hidden
      {...rest}
    >
      <span>
        <i data-color={side} />
        {children}
      </span>
    </span>
  );
}

const ONLY_CENTERS = FACES.map(
  (face) => EMPTY.repeat(4) + face + EMPTY.repeat(4),
).join("");

/** A cube on which only the centers have a color: the rest does not matter. */
export function HoldPicture({ top, front }: { top: string; front: string }) {
  return (
    <div className="hold-picture">
      <MiniCube state={ONLY_CENTERS} className="h-full w-full" />
      <HoldTag side="U" style={spotOn("U")}>
        {top}
      </HoldTag>
      <HoldTag side="F" style={spotOn("F")}>
        {front}
      </HoldTag>
    </div>
  );
}
