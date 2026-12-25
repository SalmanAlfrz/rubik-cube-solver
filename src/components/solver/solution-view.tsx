"use client";

import { useEffect, useEffectEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CubeStage,
  MoveTiles,
  PlayerControls,
  usePlayer,
} from "@/components/cube";
import { Button } from "@/components/ui/button";
import { readSolution, saveSolution, type Solution } from "@/lib/browser-store";
import { describeMove, type CubeSize } from "@/lib/cube";
import { sendJson } from "@/lib/send";
import { solutionLink } from "@/lib/solution-link";
import type { InputMode } from "@/lib/types";

type CubeProps = {
  size: CubeSize;
  cubeState: string;
  mode: InputMode;
  signedIn: boolean;
};

/** Finds the steps for the cube in the address, then plays them. */
export function SolutionLoader(props: CubeProps) {
  const { cubeState } = props;
  const [attempt, setAttempt] = useState(0);
  // Kept here because the button moves to another place after the last step.
  const [saving, setSaving] = useState<SaveStatus>("idle");
  const [result, setResult] = useState<
    { solution: Solution } | { error: string } | null
  >(null);

  useEffect(() => {
    let current = true;
    async function load(): Promise<{ solution: Solution } | { error: string }> {
      const stored = readSolution(cubeState);
      if (stored) return { solution: stored };
      const sent = await sendJson<Omit<Solution, "cubeState">>(
        "/api/solve",
        "POST",
        { cubeState },
      );
      if (!sent.ok) return { error: sent.message };
      const solution = { cubeState, ...sent.data };
      saveSolution(solution);
      return { solution };
    }
    load().then((next) => current && setResult(next));
    return () => {
      current = false;
    };
  }, [cubeState, attempt]);

  if (!result)
    return (
      <div className="wrap" role="status">
        <div className="page-title">
          <div>
            <h1>Menghitung langkah…</h1>
            <p>Biasanya kurang dari dua detik.</p>
          </div>
        </div>
      </div>
    );
  if ("error" in result)
    return (
      <div className="wrap">
        <div className="page-title">
          <div>
            <h1>Langkahnya belum bisa ditampilkan</h1>
          </div>
        </div>
        <div className="warning" role="alert">
          <div>
            <p>{result.error}</p>
            <div className="line">
              <Button
                onClick={() => {
                  setResult(null);
                  setAttempt(attempt + 1);
                }}
              >
                Coba lagi
              </Button>
              <Button asChild variant="outline">
                <Link href="/isi-warna">Periksa warnanya</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  return (
    <SolutionView
      {...props}
      moves={result.solution.moves}
      action={
        <SaveButton
          {...props}
          solution={result.solution}
          status={saving}
          setStatus={setSaving}
        />
      }
    />
  );
}

type SaveStatus = "idle" | "saving" | "saved";

function SaveButton({
  cubeState,
  mode,
  signedIn,
  solution,
  status,
  setStatus,
}: CubeProps & {
  solution: Solution;
  status: SaveStatus;
  setStatus: (status: SaveStatus) => void;
}) {
  const router = useRouter();
  if (!solution.moves.length) return null;
  if (!signedIn)
    return (
      <Button asChild variant="outline">
        <Link
          href={`/masuk?kembali=${encodeURIComponent(solutionLink(cubeState, mode))}`}
        >
          Masuk untuk menyimpan
        </Link>
      </Button>
    );
  return (
    <Button
      variant="outline"
      disabled={status !== "idle"}
      onClick={async () => {
        setStatus("saving");
        const sent = await sendJson("/api/solves", "POST", {
          cubeState,
          inputMode: mode,
          moves: solution.moves,
          solverVersion: solution.solverVersion,
        });
        setStatus(sent.ok ? "saved" : "idle");
        toast(sent.ok ? "Tersimpan di riwayat" : sent.message);
        if (sent.ok) router.refresh();
      }}
    >
      {status === "saved" ? "Tersimpan di riwayat" : "Simpan ke riwayat"}
    </Button>
  );
}

const NO_MOVES: string[] = [];

export function SolutionView({
  size,
  cubeState,
  moves = NO_MOVES,
  action,
}: {
  size: CubeSize;
  cubeState: string;
  moves?: string[];
  action?: React.ReactNode;
}) {
  const player = usePlayer({ size, start: cubeState, moves, autoPlay: true });
  const { current, finished } = player;
  const move = moves[current];

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest("input, select, textarea, [role=dialog]")) return;
    if (e.key === "ArrowRight" && !finished) player.next();
    if (e.key === "ArrowLeft" && (player.index || player.turn)) player.back();
    if (e.key === " " && !target.closest("button, a")) {
      e.preventDefault();
      if (player.playing) player.pause();
      else player.play();
    }
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);

  if (!moves.length)
    return (
      <div className="wrap">
        <div className="page-title">
          <div>
            <h1>Kubus ini sudah selesai</h1>
            <p>Tidak ada langkah yang perlu kamu lakukan.</p>
          </div>
        </div>
        <div className="line">
          <Button asChild>
            <Link href={`/isi-warna?ukuran=${size}`}>Isi kubus lain</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/pola">Coba pola kubus</Link>
          </Button>
        </div>
      </div>
    );
  return (
    <div className="wrap solution-page">
      <div className="page-title">
        <div>
          <h1>Selesai dalam {moves.length} langkah</h1>
          <p>
            {size % 2 === 1
              ? "Pegang kubus dengan hijau di depan dan putih di atas."
              : `Pegang kubus ${size}x${size} seperti saat kamu mengisi sisi depan.`}{" "}
            Jangan ganti posisi pegang sampai langkah terakhir.
          </p>
        </div>
        {!finished && (
          <div className="line">
            <Button asChild variant="ghost">
              <Link href={`/isi-warna?ukuran=${size}&baru=1`}>
                Cari solusi lain
              </Link>
            </Button>
            {action}
          </div>
        )}
      </div>
      <div className="solution">
        <div className="device">
          <CubeStage
            size={size}
            state={player.state}
            turn={player.turn}
            onTurnEnd={player.settle}
            arrow={finished ? null : move}
            tools
            label="Kubus 3D yang memperagakan langkah solusi. Geser untuk memutar."
          />
          <PlayerControls player={player} />
        </div>
        <div className="stack gap-[22px]">
          {finished ? (
            <div className="panel stack" role="status">
              <h2>Kubusmu selesai</h2>
              <p>
                Kalau kubus di tanganmu belum sama, mundur beberapa langkah dan
                cocokkan warnanya.
              </p>
              <div className="line">
                <Button asChild>
                  <Link href={`/isi-warna?ukuran=${size}&baru=1`}>
                    Cari solusi lain
                  </Link>
                </Button>
                {action}
                <Button asChild variant="ghost">
                  <Link href="/belajar">Belajar caranya sendiri</Link>
                </Button>
              </div>
            </div>
          ) : (
            <div
              className="current-move"
              aria-live={player.playing ? "off" : "polite"}
            >
              <span
                className={`tile tile-giant${/[a-z\d]\w/.test(move) ? " is-wide" : ""}`}
                data-color={player.colors[current] ?? "U"}
              >
                {move.replace("'", "")}
                {move.endsWith("'") && <i>&apos;</i>}
              </span>
              <div>
                <h2>
                  Langkah {current + 1} dari {moves.length}
                </h2>
                <p>{describeMove(move, size, player.colors[current])}</p>
              </div>
            </div>
          )}
          <div className="stack gap-2.5">
            <h3>Semua langkah</h3>
            <MoveTiles player={player} />
            <p className="fine dim">
              Tekan ubin mana pun untuk lompat ke langkah itu. Di papan ketik:
              panah kiri, panah kanan, dan spasi.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
