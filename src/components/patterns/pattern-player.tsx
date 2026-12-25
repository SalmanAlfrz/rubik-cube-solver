"use client";

import { useMemo, useState } from "react";
import { Play } from "lucide-react";
import {
  CubeStage,
  MoveTiles,
  PlayerControls,
  usePlayer,
} from "@/components/cube";
import { Button } from "@/components/ui/button";
import { invertMoves, solvedState, splitMoves, stateAfter } from "@/lib/cube";
import { useText } from "@/i18n/client";
import { moveText } from "@/i18n/cube-text";
import { fill } from "@/i18n/text";
import type { Pattern } from "@/lib/types";

type Mode = "show" | "make" | "undo";

export function PatternPlayer({ pattern }: { pattern: Pattern }) {
  const { m } = useText();
  const text = m.patterns;
  const { cubeSize: size, algorithm } = pattern;
  const [{ mode, id }, setRun] = useState<{ mode: Mode; id: number }>({
    mode: "show",
    id: 0,
  });
  const moves = useMemo(() => splitMoves(algorithm), [algorithm]);
  const start = (next: Mode) => setRun({ mode: next, id: id + 1 });
  const undo = mode === "undo";
  const plan = useMemo(
    () =>
      undo
        ? { start: stateAfter(size, moves), moves: invertMoves(moves) }
        : { start: solvedState(size), moves },
    [undo, size, moves],
  );
  const player = usePlayer({
    size,
    start: plan.start,
    moves: plan.moves,
    // Show the finished pattern first; "Peragakan" starts from a solved cube.
    initialIndex: mode === "show" ? moves.length : 0,
    autoPlay: mode !== "show",
    run: id,
  });
  const { current, finished } = player;
  return (
    <div className="pattern">
      <div className="device">
        <CubeStage
          size={size}
          state={player.state}
          turn={player.turn}
          onTurnEnd={player.settle}
          arrow={finished ? null : player.moves[current]}
          tools
          label={fill(text.stage, { name: pattern.name })}
        />
        <PlayerControls player={player} />
      </div>
      <div className="stack gap-6">
        <dl className="facts">
          <div>
            <dt>{text.category}</dt>
            <dd>{text.categories[pattern.category]}</dd>
          </div>
          <div>
            <dt>{text.difficulty}</dt>
            <dd>{text.difficulties[pattern.difficulty]}</dd>
          </div>
          <div>
            <dt>{m.common.size}</dt>
            <dd>
              {size}x{size}
            </dd>
          </div>
          <div>
            <dt>{text.movesLabel}</dt>
            <dd>{moves.length}</dd>
          </div>
        </dl>
        <div className="stack gap-2.5">
          <h2 className="h-small">{undo ? text.undoSteps : text.makeSteps}</h2>
          <MoveTiles player={player} />
          <p aria-live="polite" className="move-note">
            {finished
              ? undo
                ? text.undone
                : text.made
              : moveText(
                  m,
                  player.moves[current],
                  size,
                  player.colors[current],
                )}
          </p>
        </div>
        <div className="line fills">
          <Button size="lg" onClick={() => start("make")}>
            <Play className="icon icon-solid" aria-hidden />
            {text.show}
          </Button>
          <Button size="lg" variant="outline" onClick={() => start("undo")}>
            {text.undo}
          </Button>
        </div>
        <p className="note">{text.hold}</p>
      </div>
    </div>
  );
}
