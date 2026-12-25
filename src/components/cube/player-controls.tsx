"use client";

import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, SkipBack } from "lucide-react";
import { describeMove } from "@/lib/cube";
import { SPEEDS, type Player } from "./use-player";

export function PlayButton({
  player,
  className,
}: {
  player: Player;
  className: string;
}) {
  const label = player.playing
    ? "Jeda"
    : player.finished
      ? "Putar ulang"
      : "Mainkan";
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
  const atStart = player.index === 0 && !player.turn;
  return (
    <div className="controls">
      <button
        type="button"
        className="control"
        title="Kembali ke awal"
        aria-label="Kembali ke awal"
        disabled={atStart}
        onClick={player.restart}
      >
        <SkipBack className="icon" aria-hidden />
      </button>
      <button
        type="button"
        className="control"
        title="Mundur satu langkah"
        aria-label="Mundur satu langkah"
        disabled={atStart}
        onClick={player.back}
      >
        <ChevronLeft className="icon" aria-hidden />
      </button>
      <PlayButton player={player} className="control control-main" />
      <button
        type="button"
        className="control"
        title="Maju satu langkah"
        aria-label="Maju satu langkah"
        disabled={player.finished}
        onClick={player.next}
      >
        <ChevronRight className="icon" aria-hidden />
      </button>
      <div className="segmented" role="group" aria-label="Kecepatan">
        {SPEEDS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={player.speed === value}
            onClick={() => player.setSpeed(value)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Move tiles. A tile has the color of the center of the side it turns. */
export function MoveTiles({
  player,
  label = "Semua langkah",
}: {
  player: Player;
  label?: string;
}) {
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
    <ol className="tiles" aria-label={label} ref={list}>
      {player.moves.map((move, i) => {
        const sentence = describeMove(move, player.size, player.colors[i]);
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
              data-color={player.colors[i] ?? "U"}
              title={sentence}
              aria-label={`Langkah ${i + 1}, ${move}. ${sentence}`}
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
