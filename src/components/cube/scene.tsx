"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  AXES,
  COLORS,
  EMPTY,
  EMPTY_HEX,
  FACES,
  HIDDEN_HEX,
  NORMALS,
  faceOf,
  faceStart,
  isFace,
  layerOf,
  parseMove,
  stickerPosition,
  type Face,
  type Vec,
} from "@/lib/cube";

export type Turn = { id: number; text: string; duration: number };

/** Where the viewer stands. Shared by drags, buttons, and the scene. */
export type ViewState = {
  yaw: number;
  pitch: number;
  zoom: number;
  glide: {
    yaw: number;
    pitch: number;
    from: [number, number];
    at: number;
  } | null;
};

const DISTANCE = 8;
const GLIDE_MS = 450;
const UNFOLD_MS = 900;
const ease = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const calm = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export type TagsRef = React.RefObject<
  Partial<Record<Face, HTMLElement | null>>
>;

export type SceneProps = {
  size: number;
  state: string;
  turn?: Turn | null;
  onTurnEnd?: (id: number) => void;
  /** Move whose direction is drawn on the cube while nothing turns. */
  arrow?: string | null;
  unfolded?: boolean;
  /** The letter for each color; left out while letters are off. */
  letters?: Record<Face, string>;
  active?: number;
  wrong?: ReadonlySet<number>;
  onPick?: (sticker: number) => void;
};

/** Everything that depends on cube size only. */
function layout(n: number) {
  const cubies = new Map<string, { position: Vec; stickers: number[] }>();
  for (let i = 0; i < 6 * n * n; i++) {
    const position = stickerPosition(n, i);
    const key = position.join();
    const cubie = cubies.get(key) ?? { position, stickers: [] };
    cubie.stickers.push(i);
    cubies.set(key, cubie);
  }
  return [...cubies.values()];
}

function roundedSquare(half: number, radius: number) {
  const s = new THREE.Shape();
  const inner = half - radius;
  s.moveTo(-inner, -half);
  s.lineTo(inner, -half);
  s.absarc(inner, -inner, radius, -Math.PI / 2, 0, false);
  s.lineTo(half, inner);
  s.absarc(inner, inner, radius, 0, Math.PI / 2, false);
  s.lineTo(-inner, half);
  s.absarc(-inner, inner, radius, Math.PI / 2, Math.PI, false);
  s.lineTo(-half, -inner);
  s.absarc(-inner, -inner, radius, Math.PI, Math.PI * 1.5, false);
  return s;
}

function ring(outer: number, inner: number, radius: number) {
  const shape = roundedSquare(outer, radius);
  shape.holes.push(
    roundedSquare(inner, Math.max(0.01, radius - (outer - inner))),
  );
  return new THREE.ShapeGeometry(shape, 6);
}

function useParts(n: number) {
  const parts = useMemo(() => {
    const half = 0.85 / n;
    const radius = 0.24 / n;
    return {
      body: new RoundedBoxGeometry(
        1.996 / n,
        1.996 / n,
        1.996 / n,
        3,
        0.16 / n,
      ),
      sticker: new THREE.ShapeGeometry(roundedSquare(half, radius), 6),
      ringDark: ring(half, half * 0.78, radius),
      ringLight: ring(half * 0.93, half * 0.83, radius * 0.8),
      plane: new THREE.PlaneGeometry(1.7 / n, 1.7 / n),
      plate: new THREE.BoxGeometry(2, 2, 0.05),
    };
  }, [n]);
  useEffect(
    () => () => Object.values(parts).forEach((part) => part.dispose()),
    [parts],
  );
  return parts;
}

function drawTexture(
  draw: (c: CanvasRenderingContext2D, size: number) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d");
  if (context) draw(context, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Letter, hatch, and shadow pictures. Letters wait for the page font. */
function useTextures(written?: Record<Face, string>) {
  const [fontReady, setFontReady] = useState(false);
  useEffect(() => {
    let mounted = true;
    document.fonts?.ready.then(() => mounted && setFontReady(true));
    return () => {
      mounted = false;
    };
  }, []);
  const letters = useMemo(() => {
    if (!written) return null;
    const family =
      (fontReady &&
        getComputedStyle(document.documentElement).getPropertyValue(
          "--font-rubik",
        )) ||
      "system-ui, sans-serif";
    return Object.fromEntries(
      FACES.map((face) => [
        face,
        drawTexture((c, size) => {
          c.font = `700 ${size * 0.62}px ${family}`;
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillStyle = COLORS[face].ink;
          c.fillText(written[face], size / 2, size * 0.54);
        }),
      ]),
    ) as Record<Face, THREE.CanvasTexture>;
  }, [fontReady, written]);
  const pictures = useMemo(() => {
    const hatch = drawTexture((c, size) => {
      c.beginPath();
      c.roundRect(0, 0, size, size, size * 0.14);
      c.clip();
      c.strokeStyle = "rgba(0,0,0,.78)";
      c.lineWidth = size / 9;
      for (let x = -size; x < size; x += size / 3) {
        c.beginPath();
        c.moveTo(x, size);
        c.lineTo(x + size, 0);
        c.stroke();
      }
    });
    const shadow = drawTexture((c, size) => {
      const middle = size / 2;
      const fill = c.createRadialGradient(
        middle,
        middle,
        8,
        middle,
        middle,
        middle,
      );
      fill.addColorStop(0, "rgba(0,0,0,.34)");
      fill.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = fill;
      c.fillRect(0, 0, size, size);
    });
    return { hatch, shadow };
  }, []);
  useEffect(
    () => () => Object.values(letters ?? {}).forEach((t) => t.dispose()),
    [letters],
  );
  useEffect(
    () => () => Object.values(pictures).forEach((t) => t.dispose()),
    [pictures],
  );
  return { ...pictures, letters };
}

type Shared = {
  parts: ReturnType<typeof useParts>;
  textures: ReturnType<typeof useTextures>;
} & Pick<SceneProps, "state" | "active" | "wrong" | "onPick">;

function Sticker({
  index,
  position,
  quaternion,
  shared,
}: {
  index: number;
  position: Vec;
  quaternion?: THREE.Quaternion;
  shared: Shared;
}) {
  const { parts, textures, state, active, wrong, onPick } = shared;
  const color = state[index];
  const known = isFace(color);
  const isWrong = wrong?.has(index) ?? false;
  const marked = isWrong || active === index;
  const fill = known
    ? COLORS[color].hex
    : color === EMPTY
      ? EMPTY_HEX
      : HIDDEN_HEX;
  return (
    <group position={position} quaternion={quaternion}>
      <mesh
        geometry={parts.sticker}
        onClick={
          onPick &&
          ((event) => {
            event.stopPropagation();
            if (event.delta < 6) onPick(index);
          })
        }
      >
        <meshLambertMaterial color={fill} />
      </mesh>
      {isWrong && (
        <mesh geometry={parts.plane} position-z={0.002}>
          <meshBasicMaterial
            map={textures.hatch}
            transparent
            depthWrite={false}
          />
        </mesh>
      )}
      {textures.letters && known && (
        <mesh geometry={parts.plane} position-z={0.003}>
          <meshBasicMaterial
            map={textures.letters[color]}
            transparent
            depthWrite={false}
          />
        </mesh>
      )}
      {marked && (
        <>
          <mesh geometry={parts.ringDark} position-z={0.004}>
            <meshBasicMaterial color="#000" />
          </mesh>
          <mesh geometry={parts.ringLight} position-z={0.007}>
            <meshBasicMaterial color="#fff" />
          </mesh>
        </>
      )}
    </group>
  );
}

function faceQuaternion(face: Face) {
  const [right, up] = AXES[face];
  return new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(
      new THREE.Vector3(...right),
      new THREE.Vector3(...up),
      new THREE.Vector3(...NORMALS[face]),
    ),
  );
}
const TURNED = Object.fromEntries(
  FACES.map((face) => [face, faceQuaternion(face)]),
) as Record<Face, THREE.Quaternion>;

/** The folded cube: small blocks that can turn layer by layer. */
function Blocks({
  size: n,
  turn,
  onTurnEnd,
  shared,
}: {
  size: number;
  turn?: Turn | null;
  onTurnEnd?: (id: number) => void;
  shared: Shared;
}) {
  const blocks = useMemo(() => layout(n), [n]);
  const groups = useRef<(THREE.Group | null)[]>([]);
  const clock = useRef({ start: 0, done: 0 });
  const invalidate = useThree((s) => s.invalidate);
  const move = useMemo(
    () => (turn ? parseMove(turn.text, n) : null),
    [turn, n],
  );

  // New colors and "no rotation" must appear in the same frame.
  useLayoutEffect(() => {
    clock.current.start = 0;
    for (const group of groups.current) group?.quaternion.identity();
    invalidate();
  }, [turn, shared.state, invalidate]);

  useFrame(() => {
    if (!turn || !move || clock.current.done === turn.id) return;
    const now = performance.now();
    clock.current.start ||= now;
    const t =
      turn.duration <= 0 || calm()
        ? 1
        : Math.min(1, (now - clock.current.start) / turn.duration);
    const full = move.turns === 3 ? 1 : -move.turns;
    const angle = ((full * Math.PI) / 2) * ease(t);
    const axis = new THREE.Vector3(...NORMALS[move.face]);
    blocks.forEach((block, i) => {
      const layer = layerOf(n, block.position, move.face);
      if (layer >= move.from && layer <= move.to)
        groups.current[i]?.quaternion.setFromAxisAngle(axis, angle);
    });
    if (t < 1) invalidate();
    else {
      clock.current.done = turn.id;
      onTurnEnd?.(turn.id);
    }
  });

  return blocks.map((block, i) => (
    <group
      key={block.position.join()}
      ref={(group) => {
        groups.current[i] = group;
      }}
    >
      <mesh
        geometry={shared.parts.body}
        position={block.position.map((q) => q / n) as Vec}
      >
        <meshLambertMaterial color="#141414" />
      </mesh>
      {block.stickers.map((index) => {
        const face = faceOf(n, index);
        return (
          <Sticker
            key={index}
            index={index}
            shared={shared}
            quaternion={TURNED[face]}
            position={
              block.position.map(
                (q, axis) => q / n + NORMALS[face][axis] * (1 / n + 0.004),
              ) as Vec
            }
          />
        );
      })}
    </group>
  ));
}

/** The six faces on hingesRef, from a closed box to a flat net. */
function Net({
  size: n,
  hingesRef,
  shared,
}: {
  size: number;
  hingesRef: React.RefObject<Partial<Record<Face, THREE.Group | null>>>;
  shared: Shared;
}) {
  const face = (name: Face, position: Vec) => (
    <group position={position}>
      <mesh geometry={shared.parts.plate} position-z={-0.027}>
        <meshLambertMaterial color="#141414" />
      </mesh>
      {Array.from({ length: n * n }, (_, i) => (
        <Sticker
          key={i}
          index={faceStart(n, name) + i}
          shared={shared}
          position={[
            (2 * (i % n) - n + 1) / n,
            (n - 1 - 2 * Math.floor(i / n)) / n,
            0.006,
          ]}
        />
      ))}
    </group>
  );
  return (
    <group position={[0, 0, 1]}>
      {face("F", [0, 0, 0])}
      <group
        ref={(group) => {
          hingesRef.current.R = group;
        }}
        position={[1, 0, 0]}
      >
        {face("R", [1, 0, 0])}
        <group
          ref={(group) => {
            hingesRef.current.B = group;
          }}
          position={[2, 0, 0]}
        >
          {face("B", [1, 0, 0])}
        </group>
      </group>
      <group
        ref={(group) => {
          hingesRef.current.L = group;
        }}
        position={[-1, 0, 0]}
      >
        {face("L", [-1, 0, 0])}
      </group>
      <group
        ref={(group) => {
          hingesRef.current.U = group;
        }}
        position={[0, 1, 0]}
      >
        {face("U", [0, 1, 0])}
      </group>
      <group
        ref={(group) => {
          hingesRef.current.D = group;
        }}
        position={[0, -1, 0]}
      >
        {face("D", [0, -1, 0])}
      </group>
    </group>
  );
}

function arrowShape(
  tail: number,
  neck: number,
  shaft: number,
  head: number,
  grow: number,
) {
  const s = new THREE.Shape();
  s.moveTo(tail - grow, -shaft - grow);
  s.lineTo(neck - grow, -shaft - grow);
  s.lineTo(neck - grow, -head - grow * 2);
  s.lineTo(neck + 0.34 + grow * 1.8, 0);
  s.lineTo(neck - grow, head + grow * 2);
  s.lineTo(neck - grow, shaft + grow);
  s.lineTo(tail - grow, shaft + grow);
  s.closePath();
  return s;
}

/** Arrows on the sides of the layer that turns next. */
function Arrows({ size: n, text }: { size: number; text: string }) {
  const arrows = useMemo(() => {
    const move = parseMove(text, n);
    if (!move) return null;
    const v = new THREE.Vector3(...NORMALS[move.face]);
    const depth = (move.to - move.from + 1) / n;
    const shaft = Math.min(0.09, depth * 0.3);
    const head = Math.min(0.24, depth * 0.72);
    const height = 1 - (move.from + move.to + 1) / n;
    const direction = move.turns === 3 ? 1 : -1;
    // A half turn shows two short arrows behind each other. Together they fit on
    // the side without touching.
    const double = move.turns === 2;
    const [tail, neck] = double ? [-0.4, -0.02] : [-0.72, 0.34];
    const make = (grow: number) =>
      new THREE.ShapeGeometry(arrowShape(tail, neck, shaft, head, grow));
    const places = FACES.map((face) => new THREE.Vector3(...NORMALS[face]))
      .filter((normal) => normal.dot(v) === 0)
      .map((normal) => {
        const along = v.clone().cross(normal).multiplyScalar(direction);
        const across = v.clone().multiplyScalar(direction);
        return {
          position: normal
            .clone()
            .multiplyScalar(1.02)
            .addScaledVector(v, height),
          quaternion: new THREE.Quaternion().setFromRotationMatrix(
            new THREE.Matrix4().makeBasis(along, across, normal),
          ),
        };
      });
    return {
      outline: make(0.035),
      fill: make(0),
      double,
      places,
    };
  }, [text, n]);
  useEffect(
    () => () => {
      arrows?.outline.dispose();
      arrows?.fill.dispose();
    },
    [arrows],
  );
  if (!arrows) return null;
  const shifts = arrows.double ? [-0.41, 0.45] : [0];
  return arrows.places.map((place, i) => (
    <group key={i} position={place.position} quaternion={place.quaternion}>
      {shifts.map((x) => (
        <group key={x} position-x={x}>
          <mesh geometry={arrows.outline}>
            <meshBasicMaterial color="#000" />
          </mesh>
          <mesh geometry={arrows.fill} position-z={0.008}>
            <meshBasicMaterial color="#fff" />
          </mesh>
        </group>
      ))}
    </group>
  ));
}

export function CubeScene({
  viewRef,
  tagsRef,
  inset = 0,
  ...props
}: SceneProps & {
  viewRef: React.RefObject<ViewState>;
  /** Labels in the page that follow the center of a side. */
  tagsRef?: TagsRef;
  /** Pixels kept free on the right, where the stage has its buttons. */
  inset?: number;
}) {
  const { size: n, state, turn, arrow, unfolded = false } = props;
  const parts = useParts(n);
  const textures = useTextures(props.letters);
  const invalidate = useThree((s) => s.invalidate);
  const body = useRef<THREE.Group>(null);
  const middle = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const hingesRef = useRef<Partial<Record<Face, THREE.Group | null>>>({});
  const opening = useRef({ value: 0, from: 0, to: 0, at: 0 });
  // The net stays in place until it has folded all the way shut.
  const [flat, setFlat] = useState(unfolded);
  if (unfolded && !flat) setFlat(true);

  useEffect(() => {
    const o = opening.current;
    const to = unfolded ? 1 : 0;
    if (o.to === to) return;
    Object.assign(o, { from: o.value, to, at: 0 });
    invalidate();
  }, [unfolded, invalidate]);

  useFrame(({ camera, size }) => {
    const now = performance.now();
    const o = opening.current;
    if (o.value !== o.to) {
      o.at ||= now;
      const t = calm() ? 1 : Math.min(1, (now - o.at) / UNFOLD_MS);
      o.value = t < 1 ? o.from + (o.to - o.from) * ease(t) : o.to;
      if (t === 1 && o.to === 0) setFlat(false);
      invalidate();
    }
    const v = viewRef.current;
    if (v.glide) {
      const { from, at } = v.glide;
      v.glide.at ||= now;
      const t = calm() ? 1 : Math.min(1, at ? (now - at) / GLIDE_MS : 0);
      v.yaw = from[0] + (v.glide.yaw - from[0]) * ease(t);
      v.pitch = from[1] + (v.glide.pitch - from[1]) * ease(t);
      if (t === 1) v.glide = null;
      invalidate();
    }

    const open = o.value;
    const closed = 1 - open;
    const angle = (closed * Math.PI) / 2;
    const h = hingesRef.current;
    h.R?.rotation.set(0, angle, 0);
    h.B?.rotation.set(0, angle, 0);
    h.L?.rotation.set(0, -angle, 0);
    h.U?.rotation.set(-angle, 0, 0);
    h.D?.rotation.set(angle, 0, 0);

    const solidScale = Math.min(size.width, size.height * 1.02) / 3.95;
    // In a tall stage the buttons sit above the cube (see .stage-tools).
    const side = size.width > size.height * 0.84 ? inset : 0;
    const flatScale = Math.min((size.width - side) / 8.7, size.height / 6.5);
    // The closed cube only moves aside as far as it needs to.
    const margin = (size.width - 3.4 * solidScale) / 2;
    const aside = Math.min(side / 2, Math.max(0, side + 8 - margin));
    const zoom = 1 + (v.zoom - 1) * closed;
    const scale = (solidScale * closed + flatScale * open) * zoom;
    body.current?.rotation.set(v.pitch * closed, v.yaw * closed, 0);
    const left = (aside * closed + (side / 2) * open) / scale;
    body.current?.position.setX(-left);
    shadow.current?.position.setX(-left);
    middle.current?.position.set(-open, 0, -open);
    if (shadow.current) shadow.current.visible = open < 0.5;

    const lens = camera as THREE.PerspectiveCamera;
    const fov = (Math.atan(size.height / scale / 2 / DISTANCE) * 360) / Math.PI;
    if (Math.abs(lens.fov - fov) > 1e-4) {
      lens.fov = fov;
      lens.updateProjectionMatrix();
    }

    body.current?.updateMatrixWorld();
    for (const [face, tag] of Object.entries(tagsRef?.current ?? {})) {
      if (!tag || !body.current) continue;
      const out = new THREE.Vector3(...NORMALS[face as Face]);
      const spot = body.current.localToWorld(out.clone()).project(lens);
      const facing = out.applyQuaternion(body.current.quaternion).z;
      const x = ((1 + spot.x) / 2) * size.width;
      const y = ((1 - spot.y) / 2) * size.height;
      tag.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      tag.style.setProperty("--unit", `${scale.toFixed(1)}px`);
      // Long words slide along the stalk's end to stay inside the picture.
      const room = (tag.firstElementChild as HTMLElement).offsetWidth / 2 + 8;
      const inside = Math.max(room, Math.min(size.width - room, x));
      tag.style.setProperty("--slide", `${(inside - x).toFixed(1)}px`);
      tag.classList.toggle("is-behind", facing < 0.2);
    }
  });

  const shared: Shared = {
    parts,
    textures,
    state,
    active: props.active,
    wrong: props.wrong,
    onPick: props.onPick,
  };
  return (
    <>
      <ambientLight intensity={2.75} />
      <directionalLight position={[2, 6, 5]} intensity={0.55} />
      <mesh ref={shadow} position={[0, -1.72, -1.4]} scale={[3.4, 0.55, 1]}>
        <planeGeometry />
        <meshBasicMaterial
          map={textures.shadow}
          transparent
          depthWrite={false}
        />
      </mesh>
      <group ref={body}>
        <group ref={middle}>
          {flat ? (
            <Net size={n} hingesRef={hingesRef} shared={shared} />
          ) : (
            <Blocks
              size={n}
              turn={turn}
              onTurnEnd={props.onTurnEnd}
              shared={shared}
            />
          )}
          {arrow && !turn && !flat && <Arrows size={n} text={arrow} />}
        </group>
      </group>
    </>
  );
}
