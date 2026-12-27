import {
  AXES,
  COLORS,
  EMPTY,
  EMPTY_HEX,
  FACES,
  HIDDEN_HEX,
  NORMALS,
  applyMoves,
  faceStart,
  isFace,
  solvedState,
  splitMoves,
  type CubeSize,
  type Face,
  type Vec,
} from "@/lib/cube";

const YAW = -0.62;
const PITCH = 0.5;
const DISTANCE = 9;
const [cy, sy, cp, sp] = [
  Math.cos(YAW),
  Math.sin(YAW),
  Math.cos(PITCH),
  Math.sin(PITCH),
];

/** Turns a point into the view of someone looking slightly down at a corner. */
function rotate([x, y, z]: Vec): Vec {
  const x1 = x * cy + z * sy;
  const z1 = -x * sy + z * cy;
  return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
}

function project(p: Vec) {
  const [x, y, z] = rotate(p);
  const f = DISTANCE / (DISTANCE - z);
  return `${(x * f).toFixed(3)},${(-y * f).toFixed(3)}`;
}

/** Half the width of the drawing, when it is not zoomed. */
const HALF = 1.975;

/** Where the center of a side is in the drawing. */
export function spotOn(face: Face) {
  const [x, y] = project(NORMALS[face]).split(",").map(Number);
  const percent = (v: number) => `${(50 + (v / HALF) * 50).toFixed(2)}%`;
  return { left: percent(x), top: percent(y) };
}

const SEEN = FACES.filter((face) => rotate(NORMALS[face])[2] > 1 / DISTANCE);

/**
 * A still picture of a cube. Drawn as SVG on purpose: a page can show dozens,
 * while browsers only allow a handful of live 3D canvases.
 */
export function MiniCube({
  size = 3,
  state,
  algorithm,
  zoom = 1,
  className,
  label,
}: {
  size?: CubeSize;
  state?: string;
  /** Moves applied to `state` (or to a solved cube) before drawing. */
  algorithm?: string;
  zoom?: number;
  className?: string;
  label?: string;
}) {
  const start = state ?? solvedState(size);
  const colors = algorithm
    ? applyMoves(start, size, splitMoves(algorithm))
    : start;
  const half = HALF / zoom;
  const reach = 0.86 / size;
  const curve = 0.26 / size;
  return (
    <svg
      className={`mini-cube ${className ?? ""}`}
      viewBox={`${-half} ${-half} ${half * 2} ${half * 2}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <radialGradient id="cube-shadow">
          <stop offset="0.1" stopColor="#000" stopOpacity="0.34" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cy="1.66" rx="1.5" ry="0.24" fill="url(#cube-shadow)" />
      {SEEN.map((face) => {
        const [right, up] = AXES[face];
        const normal = NORMALS[face];
        const at = (a: number, b: number, lift = 1) =>
          project(
            [0, 1, 2].map(
              (i) => normal[i] * lift + right[i] * a + up[i] * b,
            ) as Vec,
          );
        // Rounded in the cube's own space, so far edges round off less.
        const square = (a: number, b: number, h: number, r: number) => {
          const lift = 1.004;
          const corner = (x: number, y: number, dx: number, dy: number) =>
            `${at(a + x * h - dx * r, b + y * h - dy * r, lift)}`;
          return `M${corner(-1, -1, -1, 0)}L${corner(1, -1, 1, 0)}Q${corner(1, -1, 0, 0)} ${corner(1, -1, 0, -1)}L${corner(1, 1, 0, 1)}Q${corner(1, 1, 0, 0)} ${corner(1, 1, 1, 0)}L${corner(-1, 1, -1, 0)}Q${corner(-1, 1, 0, 0)} ${corner(-1, 1, 0, 1)}L${corner(-1, -1, 0, -1)}Q${corner(-1, -1, 0, 0)} ${corner(-1, -1, -1, 0)}Z`;
        };
        const offset = faceStart(size, face);
        return (
          <g key={face} strokeLinejoin="round">
            <polygon
              points={[
                at(-0.98, -0.98),
                at(0.98, -0.98),
                at(0.98, 0.98),
                at(-0.98, 0.98),
              ].join(" ")}
              fill="#0c0c0c"
              stroke="#0c0c0c"
              strokeWidth="0.05"
            />
            {Array.from({ length: size * size }, (_, i) => {
              const color = colors[offset + i];
              const a = (2 * (i % size) - size + 1) / size;
              const b = (size - 1 - 2 * Math.floor(i / size)) / size;
              const fill = isFace(color)
                ? COLORS[color].hex
                : color === EMPTY
                  ? EMPTY_HEX
                  : HIDDEN_HEX;
              return (
                <path key={i} d={square(a, b, reach, curve)} fill={fill} />
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
