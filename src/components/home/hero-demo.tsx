"use client";

import { useEffect, type ReactNode } from "react";
import { CubeStage, MoveTiles, PlayButton, usePlayer } from "@/components/cube";
import { useText } from "@/i18n/client";
import { invertMoves, splitMoves, stateAfter } from "@/lib/cube";

const MOVES = splitMoves("R U' F2 D B' L2 U R' F D2 L B2 U' R2 F' D L' U2");
export const HERO_STATE = stateAfter(3, invertMoves(MOVES));

/** A scrambled cube that solves itself once when the page opens. */
export function HeroDemo({ children }: { children: ReactNode }) {
  const player = usePlayer({
    size: 3,
    start: HERO_STATE,
    moves: MOVES,
    initialSpeed: 1.25,
  });
  const { play } = player;
  const { m, count } = useText();
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(play, 900);
    return () => clearTimeout(timer);
  }, [play]);

  return (
    <div className="hero-band">
      <div className="wrap hero">
        {children}
        <CubeStage
          size={3}
          state={player.state}
          turn={player.turn}
          onTurnEnd={player.settle}
          zoom={1.05}
          label={count(m.home.demo, MOVES.length)}
        />
      </div>
      <div className="ribbon on-dark">
        <div className="wrap">
          <PlayButton player={player} className="btn" />
          <MoveTiles player={player} label={m.home.demoMoves} />
        </div>
      </div>
    </div>
  );
}
