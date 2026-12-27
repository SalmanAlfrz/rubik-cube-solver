"use client";

import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, SkipBack } from "lucide-react";
import { useText } from "@/i18n/client";
import { moveText } from "@/i18n/cube-text";
import { fill } from "@/i18n/text";
import { tileFill } from "@/lib/cube";
import { SPEEDS, type Player } from "./use-player";

export function PlayButton({
  player,
  className,
}: {
  player: Player;
  className: string;
}) {
  const text = useText().m.cube;
  const label = player.playing
    ? text.pause
    : player.finished
      ? text.replay
      : text.play;
  return (
    <button
      type="button"
      className={className}
      title={label}
      aria-label={label}
      onClick={player.playing ? player.pause : player.play}
    >
      {player.playing ? (
        <Pause className="icon icon-solid" aria-hidden />
      ) : (
        <Play className="icon icon-solid" aria-hidden />
      )}
    </button>
  );
}

export function PlayerControls({ player }: { player: Player }) {
  const text = useText().m.cube;
  const atStart = player.index === 0 && !player.turn;
  return (
    <div className="controls">
      <button
        type="button"
        className="control"
        title={text.toStart}
        aria-label={text.toStart}
        disabled={atStart}
        onClick={player.restart}
      >
        <SkipBack className="icon" aria-hidden />
      </button>
      <button
        type="button"
        className="control"
        title={text.back}
        aria-label={text.back}
        disabled={atStart}
        onClick={player.back}
      >
        <ChevronLeft className="icon" aria-hidden />
      </button>
      <PlayButton player={player} className="control control-main" />
      <button
        type="button"
        className="control"
        title={text.forward}
        aria-label={text.forward}
        disabled={player.finished}
        onClick={player.next}
      >
        <ChevronRight className="icon" aria-hidden />
      </button>
      <div className="segmented" role="group" aria-label={text.speed}>
        {SPEEDS.map(({ value, name }) => (
          <button
            key={value}
            type="button"
            aria-pressed={player.speed === value}
            onClick={() => player.setSpeed(value)}
          >
            {text[name]}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Move tiles. A tile has the color of the center of the side it turns. */
export function MoveTiles({
  player,
  label,
}: {
  player: Player;
  label?: string;
}) {
  const { m } = useText();
  const list = useRef<HTMLOListElement>(null);
  const { current, finished } = player;

  // In a one-line ribbon, keep the current tile in sight.
  useEffect(() => {
    const el = list.current;
    if (!el || el.scrollWidth <= el.clientWidth + 4) return;
    const tile = el.children[current] as HTMLElement | undefined;
    if (tile)
      el.scrollTo({
        left: tile.offsetLeft - el.offsetLeft - el.clientWidth / 2,
        behavior: "smooth",
      });
  }, [current]);

  return (
    <ol className="tiles" aria-label={label ?? m.cube.allMoves} ref={list}>
      {player.moves.map((move, i) => {
        const sentence = moveText(m, move, player.size, player.colors[i]);
        const state = finished
          ? ""
          : i < current
            ? " is-past"
            : i === current
              ? " is-now"
              : "";
        return (
          <li key={i}>
            <button
              type="button"
              className={`tile${move.length > 2 ? " is-long" : ""}${state}`}
              data-color={tileFill(move, player.colors[i])}
              title={sentence}
              aria-label={fill(m.cube.step, { n: i + 1, move, sentence })}
              aria-current={!finished && i === current ? "step" : undefined}
              onClick={() => player.jump(i)}
            >
              {move}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
