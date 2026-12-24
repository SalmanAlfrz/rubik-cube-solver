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
import {
  describeMove,
  invertMoves,
  solvedState,
  splitMoves,
  stateAfter,
} from "@/lib/cube";
import { capitalize } from "@/lib/format";
import type { Pattern } from "@/lib/types";

type Mode = "show" | "make" | "undo";

export function PatternPlayer({ pattern }: { pattern: Pattern }) {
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
      <div>
        <CubeStage
          size={size}
          state={player.state}
          turn={player.turn}
          onTurnEnd={player.settle}
          arrow={finished ? null : player.moves[current]}
          tools
          label={`Pola ${pattern.name} di kubus 3D. Geser untuk memutar.`}
        />
        <PlayerControls player={player} />
      </div>
      <div className="stack gap-6">
        <dl className="facts">
          <dt>Kategori</dt>
          <dd>{capitalize(pattern.category)}</dd>
          <dt>Kesulitan</dt>
          <dd>{capitalize(pattern.difficulty)}</dd>
          <dt>Ukuran</dt>
          <dd>
            {size}x{size}
          </dd>
          <dt>Gerakan</dt>
          <dd>{moves.length}</dd>
        </dl>
        <div className="stack gap-2.5">
          <h2 className="text-[1.1875rem] font-semibold">
            {undo ? "Langkah mengembalikannya" : "Langkah membuatnya"}
          </h2>
          <MoveTiles player={player} />
          <p aria-live="polite" className="min-h-[3.1em] font-medium">
            {finished
              ? undo
                ? "Kubus kembali selesai."
                : "Pola selesai."
              : describeMove(
                  player.moves[current],
                  size,
                  player.colors[current],
                )}
          </p>
        </div>
        <div className="line">
          <Button size="lg" onClick={() => start("make")}>
            <Play className="icon icon-solid" aria-hidden />
            Peragakan
          </Button>
          <Button size="lg" variant="outline" onClick={() => start("undo")}>
            Kembalikan ke kubus selesai
          </Button>
        </div>
        <p className="note">
          Pegang kubus selesai dengan hijau di depan dan putih di atas sebelum
          mulai.
        </p>
      </div>
    </div>
  );
}
