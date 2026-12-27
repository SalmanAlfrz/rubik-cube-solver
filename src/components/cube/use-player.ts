"use client";

import { useCallback, useEffect, useMemo, useReducer } from "react";
import {
  applyMoves,
  invertMove,
  tileColors,
  type CubeSize,
  type Face,
} from "@/lib/cube";
import type { Turn } from "./scene";

const TURN_MS = 620;
const PAUSE_MS = 420;
export const SPEEDS = [
  { value: 0.55, name: "slow" },
  { value: 1, name: "normal" },
  { value: 2, name: "fast" },
] as const;

type State = {
  /** Moves already done. */
  index: number;
  turn: (Turn & { to: number }) | null;
  playing: boolean;
  /** Someone asked for a move, so it is no longer waiting at the start. */
  started: boolean;
  speed: number;
  nextId: number;
  run: number;
};
type Action =
  | { type: "step"; by: 1 | -1; keepPlaying?: boolean }
  | { type: "settle"; id: number }
  | { type: "jump"; to: number; play?: boolean }
  | { type: "play" }
  | { type: "pause" }
  | { type: "speed"; value: number }
  | { type: "load"; run: number; index: number; play: boolean };

export type Player = ReturnType<typeof usePlayer>;

/** Plays a list of moves on a cube: forward, back, jump, pause, and speed. */
export function usePlayer({
  size,
  start,
  moves,
  initialIndex = 0,
  initialSpeed = 1,
  autoPlay = false,
  run = 0,
}: {
  size: CubeSize;
  start: string;
  moves: string[];
  initialIndex?: number;
  initialSpeed?: number;
  /** Starts playing at once. */
  autoPlay?: boolean;
  /** Change this to load a new start and moves into the same player. */
  run?: number;
}) {
  // Every position up front, so jumping and playing never drift apart.
  const states = useMemo(() => {
    const list = [start];
    for (const move of moves)
      list.push(applyMoves(list[list.length - 1], size, [move]));
    return list;
  }, [size, start, moves]);
  const colors: (Face | null)[] = useMemo(
    () => tileColors(size, start, moves),
    [size, start, moves],
  );

  const reduce = useCallback(
    (s: State, action: Action): State => {
      const count = moves.length;
      switch (action.type) {
        case "step": {
          const from = s.turn ? s.turn.to : s.index;
          const to = from + action.by;
          const playing = action.keepPlaying ? s.playing : false;
          if (to < 0 || to > count)
            return { ...s, index: from, turn: null, playing: false };
          const text =
            action.by === 1 ? moves[from] : invertMove(moves[from - 1]);
          const half = text.includes("2") && !/^2/.test(text) ? 1.35 : 1;
          const duration = (TURN_MS / s.speed) * half;
          return {
            ...s,
            index: from,
            playing,
            started: true,
            nextId: s.nextId + 1,
            turn: { id: s.nextId, text, duration, to },
          };
        }
        case "settle":
          if (s.turn?.id !== action.id) return s;
          return {
            ...s,
            index: s.turn.to,
            turn: null,
            playing: s.playing && s.turn.to < count,
          };
        case "jump":
          return {
            ...s,
            index: Math.max(0, Math.min(count, action.to)),
            turn: null,
            playing: action.play ?? false,
            started: true,
          };
        case "play":
          return {
            ...s,
            index: !s.turn && s.index >= count ? 0 : s.index,
            playing: count > 0,
            started: true,
          };
        case "pause":
          return { ...s, playing: false };
        case "speed":
          return { ...s, speed: action.value };
        case "load":
          return {
            ...s,
            index: action.index,
            turn: null,
            playing: action.play,
            started: action.play,
            run: action.run,
          };
      }
    },
    [moves],
  );
  const firstIndex = Math.min(initialIndex, moves.length);
  const playAtOnce = autoPlay && moves.length > 0;
  const [s, dispatch] = useReducer(reduce, {
    index: firstIndex,
    turn: null,
    playing: playAtOnce,
    started: playAtOnce,
    speed: initialSpeed,
    nextId: 1,
    run,
  });
  if (s.run !== run)
    dispatch({ type: "load", run, index: firstIndex, play: playAtOnce });

  // While playing, start the next move after a short rest.
  const { index, turn, playing, speed } = s;
  useEffect(() => {
    if (!playing || turn || index >= moves.length) return;
    const wait = index === 0 ? 0 : PAUSE_MS / speed;
    const timer = setTimeout(
      () => dispatch({ type: "step", by: 1, keepPlaying: true }),
      wait,
    );
    return () => clearTimeout(timer);
  }, [playing, turn, index, speed, moves.length]);

  // The 3D cube reports when a turn is done. A hidden tab or a device without
  // 3D never does, so a timer finishes the move there.
  useEffect(() => {
    if (!turn) return;
    const timer = setTimeout(
      () => dispatch({ type: "settle", id: turn.id }),
      turn.duration + 500,
    );
    return () => clearTimeout(timer);
  }, [turn]);

  const finished = !turn && index >= moves.length;
  const actions = useMemo(
    () => ({
      next: () => dispatch({ type: "step", by: 1 }),
      back: () => dispatch({ type: "step", by: -1 }),
      play: () => dispatch({ type: "play" }),
      pause: () => dispatch({ type: "pause" }),
      restart: () => dispatch({ type: "jump", to: 0 }),
      replay: () => dispatch({ type: "jump", to: 0, play: true }),
      jump: (to: number) => dispatch({ type: "jump", to }),
      setSpeed: (value: number) => dispatch({ type: "speed", value }),
      settle: (id: number) => dispatch({ type: "settle", id }),
    }),
    [],
  );
  return {
    ...actions,
    size,
    moves,
    colors,
    state: states[Math.min(index, states.length - 1)],
    index,
    turn,
    playing,
    started: s.started,
    speed,
    finished,
    /** The move to talk about: the one turning now, or the next one. */
    current: Math.max(
      0,
      Math.min(turn ? Math.min(turn.to, index) : index, moves.length - 1),
    ),
  };
}
