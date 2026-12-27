"use client";

import { useEffect, type RefObject } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import {
  CubeScene,
  type SceneProps,
  type TagsRef,
  type ViewState,
} from "./scene";

/** Lets the buttons and drags outside the canvas ask for a new frame. */
function ShareRedraw({ redrawRef }: { redrawRef: RefObject<() => void> }) {
  const invalidate = useThree((s) => s.invalidate);
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(() => {
    const redraw = () => invalidate();
    redrawRef.current = redraw;
    redraw();
    // Phones take 3D away from apps in the background. The cube has to come
    // back by itself when they return it.
    canvas.addEventListener("webglcontextrestored", redraw);
    return () => {
      redrawRef.current = () => {};
      canvas.removeEventListener("webglcontextrestored", redraw);
    };
  }, [redrawRef, invalidate, canvas]);
  return null;
}

// Loaded on demand so pages without a live cube never download Three.js.
export default function CubeCanvas({
  redrawRef,
  ...scene
}: SceneProps & {
  viewRef: RefObject<ViewState>;
  redrawRef: RefObject<() => void>;
  tagsRef?: TagsRef;
  inset?: number;
}) {
  return (
    <Canvas
      flat
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ position: [0, 0, 8], near: 0.5, far: 30 }}
      gl={{ antialias: true, alpha: true }}
    >
      <ShareRedraw redrawRef={redrawRef} />
      <CubeScene {...scene} />
    </Canvas>
  );
}
