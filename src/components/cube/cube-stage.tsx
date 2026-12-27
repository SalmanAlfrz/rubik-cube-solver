"use client";

import {
  Component,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { HoldTag } from "./hold-tag";
import { MiniCube } from "./mini-cube";
import type { SceneProps, TagsRef, ViewState } from "./scene";
import { useText } from "@/i18n/client";
import { fill } from "@/i18n/text";
import { PALETTE, type CubeSize, type Face } from "@/lib/cube";

const Canvas = dynamic(() => import("./cube-canvas"), { ssr: false });

/** Shows the still picture when the device cannot draw 3D. */
class StillWhenBroken extends Component<
  { still: ReactNode; children: ReactNode },
  { broken: boolean }
> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    return this.state.broken ? this.props.still : this.props.children;
  }
}

const START: [number, number] = [-0.62, 0.5];
const clampPitch = (v: number) => Math.max(-1.45, Math.min(1.45, v));
const clampZoom = (v: number) => Math.max(0.6, Math.min(1.7, v));

type Props = Omit<SceneProps, "size" | "letters"> & {
  size: CubeSize;
  /** What the picture shows, for people who cannot see it. */
  label: string;
  /** Turns the cube toward this [yaw, pitch] whenever a new pair is passed. */
  look?: [number, number];
  zoom?: number;
  tools?: boolean;
  /** Words on the center of a side, which stay there when the cube is turned. */
  tags?: Partial<Record<Face, string>>;
  className?: string;
  style?: CSSProperties;
};

export function CubeStage({
  size,
  label,
  look = START,
  zoom = 1,
  tools = false,
  tags,
  className,
  style,
  ...scene
}: Props) {
  const box = useRef<HTMLDivElement>(null);
  const view = useRef<ViewState>({
    yaw: look[0],
    pitch: look[1],
    zoom,
    glide: null,
  });
  const redraw = useRef<() => void>(() => {});
  const tagsRef: TagsRef = useRef({});
  const [showLetters, setShowLetters] = useState(false);
  const { m } = useText();
  const text = m.cube;
  const unfolded = useRef(false);

  useEffect(() => {
    unfolded.current = scene.unfolded ?? false;
  }, [scene.unfolded]);

  // The next frame puts new labels in their place.
  useEffect(() => redraw.current(), [tags]);

  function glideTo([yaw, pitch]: [number, number]) {
    const v = view.current;
    const turn = 2 * Math.PI;
    let delta = (yaw - v.yaw) % turn;
    if (delta > Math.PI) delta -= turn;
    if (delta < -Math.PI) delta += turn;
    v.glide = { yaw: v.yaw + delta, pitch, from: [v.yaw, v.pitch], at: 0 };
    redraw.current();
  }
  useEffect(() => {
    if (view.current.yaw !== look[0] || view.current.pitch !== look[1])
      glideTo(look);
  }, [look]);

  function setZoom(next: number) {
    view.current.zoom = clampZoom(next);
    redraw.current();
  }

  // Drag to rotate, pinch or ctrl + wheel to zoom.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fingers = new Map<number, [number, number]>();
    let gap = 0;
    const down = (e: PointerEvent) => {
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      gap = 0;
      el.classList.add("is-dragging");
    };
    const moveTo = (e: PointerEvent) => {
      const last = fingers.get(e.pointerId);
      if (!last) return;
      const [dx, dy] = [e.clientX - last[0], e.clientY - last[1]];
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      const v = view.current;
      if (fingers.size === 2) {
        const [a, b] = [...fingers.values()];
        const next = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (gap) v.zoom = clampZoom((v.zoom * next) / gap);
        gap = next;
      } else if (!unfolded.current) {
        v.glide = null;
        v.yaw += dx * 0.01;
        v.pitch = clampPitch(v.pitch + dy * 0.01);
      }
      redraw.current();
    };
    const up = (e: PointerEvent) => {
      fingers.delete(e.pointerId);
      gap = 0;
      if (!fingers.size) el.classList.remove("is-dragging");
    };
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      view.current.zoom = clampZoom(
        view.current.zoom * Math.exp(-e.deltaY * 0.01),
      );
      redraw.current();
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("pointermove", moveTo);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("wheel", wheel);
      window.removeEventListener("pointermove", moveTo);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <div className={`stage ${className ?? ""}`} style={style}>
      <div
        ref={box}
        className="stage-view"
        tabIndex={0}
        role="img"
        aria-label={label}
        onKeyDown={(e) => {
          const step = {
            ArrowLeft: [-0.2, 0],
            ArrowRight: [0.2, 0],
            ArrowUp: [0, -0.2],
            ArrowDown: [0, 0.2],
          }[e.key];
          if (!step) return;
          e.preventDefault();
          e.stopPropagation();
          const v = view.current;
          v.glide = null;
          v.yaw += step[0];
          v.pitch = clampPitch(v.pitch + step[1]);
          redraw.current();
        }}
      >
        <StillWhenBroken
          still={
            <MiniCube
              size={size}
              state={scene.state}
              zoom={zoom}
              className="h-full w-full"
            />
          }
        >
          <Canvas
            {...scene}
            size={size}
            letters={showLetters ? m.letter : undefined}
            viewRef={view}
            redrawRef={redraw}
            tagsRef={tagsRef}
            inset={tools ? 60 : 0}
          />
          <div className="stage-tags">
            {Object.entries(tags ?? {}).map(([side, words]) => (
              <HoldTag
                key={side}
                side={side as Face}
                className="is-behind"
                ref={(el) => {
                  tagsRef.current[side as Face] = el;
                }}
              >
                {words}
              </HoldTag>
            ))}
          </div>
        </StillWhenBroken>
      </div>
      {tools && (
        <div className="stage-tools">
          <button
            type="button"
            className="stage-tool"
            title={text.zoomIn}
            aria-label={text.zoomIn}
            onClick={() => setZoom(view.current.zoom * 1.15)}
          >
            <Plus className="icon" aria-hidden />
          </button>
          <button
            type="button"
            className="stage-tool"
            title={text.zoomOut}
            aria-label={text.zoomOut}
            onClick={() => setZoom(view.current.zoom / 1.15)}
          >
            <Minus className="icon" aria-hidden />
          </button>
          <button
            type="button"
            className="stage-tool"
            title={text.resetView}
            aria-label={text.resetView}
            onClick={() => {
              view.current.zoom = zoom;
              glideTo(look);
            }}
          >
            <RotateCcw className="icon" aria-hidden />
          </button>
          <button
            type="button"
            className="stage-tool"
            title={fill(text.letterList, {
              list: PALETTE.map((f) => `${m.letter[f]} ${m.color[f]}`).join(
                ", ",
              ),
            })}
            aria-label={text.letters}
            aria-pressed={showLetters}
            onClick={() => setShowLetters(!showLetters)}
          >
            <span aria-hidden>Aa</span>
          </button>
        </div>
      )}
    </div>
  );
}
