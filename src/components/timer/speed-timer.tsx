"use client";

import { useEffect, useEffectEvent, useMemo, useState } from "react";
import Link from "next/link";
import { History, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { CubeStage } from "@/components/cube";
import { Button } from "@/components/ui/button";
import {
  describeMove,
  scramble,
  solvedState,
  stateAfter,
  type Face,
} from "@/lib/cube";
import { formatTime } from "@/lib/format";
import { sendJson } from "@/lib/send";
import type { SolveTime, TimeSummary } from "@/lib/types";
import { TimeStats } from "./time-stats";

type Status = "idle" | "holding" | "ready" | "running" | "done";
const HOLD_MS = 400;
const START_HINT =
  "Tahan spasi atau tekan lama di sini, lalu lepas untuk mulai.";

/** The block typeface draws dots as wide as digits, so CSS swaps those. */
function Digits({ ms }: { ms: number }) {
  return formatTime(ms)
    .split(/([.:])/)
    .map((part, i) => (i % 2 ? <i key={i}>{part}</i> : part));
}

function RunningTime({ startedAt }: { startedAt: number }) {
  const [now, setNow] = useState(startedAt);
  useEffect(() => {
    let frame = requestAnimationFrame(function tick() {
      setNow(performance.now());
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return <Digits ms={Math.max(0, now - startedAt)} />;
}

export function SpeedTimer({
  firstScramble,
  initial,
  signedIn,
}: {
  firstScramble: string[];
  initial: TimeSummary;
  signedIn: boolean;
}) {
  const [moves, setMoves] = useState(firstScramble);
  const [summary, setSummary] = useState(initial);
  const [status, setStatus] = useState<Status>("idle");
  const [hint, setHint] = useState(START_HINT);
  const [startedAt, setStartedAt] = useState(0);
  const [shownMs, setShownMs] = useState(0);
  const running = status === "running";
  const scrambled = useMemo(() => stateAfter(3, moves), [moves]);

  useEffect(() => {
    if (status !== "holding") return;
    const timer = setTimeout(() => {
      setStatus("ready");
      setHint("Lepas untuk mulai");
    }, HOLD_MS);
    return () => clearTimeout(timer);
  }, [status]);

  useEffect(() => {
    document.body.classList.toggle("is-running", running);
    return () => document.body.classList.remove("is-running");
  }, [running]);

  function press() {
    if (status !== "idle" && status !== "done") return;
    setStatus("holding");
    setShownMs(0);
    setHint("Tahan sebentar…");
  }

  function release() {
    if (status === "holding") {
      setStatus("idle");
      setHint("Tahan sedikit lebih lama, lalu lepas.");
    } else if (status === "ready") {
      setStartedAt(performance.now());
      setStatus("running");
      setHint("Tekan apa saja untuk berhenti");
    }
  }

  async function save(durationMs: number, usedScramble: string) {
    const sent = await sendJson<SolveTime>("/api/times", "POST", {
      durationMs,
      scramble: usedScramble,
    });
    if (!sent.ok)
      toast(
        `Waktu ${formatTime(durationMs)} belum tersimpan. ${sent.message}`,
        {
          duration: 15000,
          action: {
            label: "Simpan lagi",
            onClick: () => save(durationMs, usedScramble),
          },
        },
      );
  }

  function stop() {
    const durationMs = Math.max(1, Math.round(performance.now() - startedAt));
    const usedScramble = moves.join(" ");
    const record = summary.bestMs !== null && durationMs < summary.bestMs;
    setShownMs(durationMs);
    setStatus("done");
    setHint(
      record
        ? "Waktu terbaikmu sejauh ini. Tahan lagi untuk percobaan berikutnya."
        : "Tahan lagi untuk percobaan berikutnya.",
    );
    setSummary({
      count: summary.count + 1,
      bestMs: Math.min(durationMs, summary.bestMs ?? Infinity),
      recent: [
        ...summary.recent,
        {
          id: crypto.randomUUID(),
          durationMs,
          scramble: usedScramble,
          createdAt: new Date().toISOString(),
        },
      ],
    });
    setMoves(scramble(3));
    if (signedIn) save(durationMs, usedScramble);
  }

  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (running) {
      if (e.repeat) return;
      e.preventDefault();
      return stop();
    }
    const target = e.target as HTMLElement;
    // Space belongs to a focused button or field, but not to a link: the menu
    // link that opened this page still has the focus.
    const taken = target.closest("button, input, select, textarea, summary");
    if (e.key !== " " || (taken && !taken.closest(".clock"))) return;
    e.preventDefault();
    if (!e.repeat) press();
  });
  const onKeyUp = useEffectEvent((e: KeyboardEvent) => {
    if (e.key !== " ") return;
    if ((e.target as HTMLElement).closest(".clock")) e.preventDefault();
    release();
  });
  const onPointerDown = useEffectEvent((e: PointerEvent) => {
    if (!running) return;
    e.preventDefault();
    stop();
  });
  useEffect(() => {
    const down = (e: KeyboardEvent) => onKeyDown(e);
    const up = (e: KeyboardEvent) => onKeyUp(e);
    const pointer = (e: PointerEvent) => onPointerDown(e);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("pointerdown", pointer);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("pointerdown", pointer);
    };
  }, []);

  return (
    <div className="wrap">
      <div className="page-title when-idle">
        <div>
          <h1>Timer</h1>
        </div>
        <Button asChild variant="outline">
          <Link href="/riwayat/waktu">
            <History className="icon" aria-hidden />
            Riwayat waktu
          </Link>
        </Button>
      </div>
      <div className="when-idle stack mb-5 gap-2.5">
        <div className="line apart is-tight">
          <h2 className="h-small">Acak kubusmu dengan urutan ini</h2>
          <Button
            variant="ghost"
            onClick={(e) => {
              setMoves(scramble(3));
              // After a mouse click, space starts the timer instead of
              // replacing the scramble someone is following.
              if (e.detail) e.currentTarget.blur();
            }}
          >
            <RotateCcw className="icon" aria-hidden />
            Acakan lain
          </Button>
        </div>
        <ol className="tiles">
          {moves.map((move, i) => (
            <li key={i}>
              <span
                className="tile"
                data-color={move[0]}
                title={describeMove(move, 3, move[0] as Face)}
              >
                {move}
              </span>
            </li>
          ))}
        </ol>
        <p className="fine dim">
          Mulai dari kubus selesai, hijau di depan dan putih di atas. Kubus 3D
          menunjukkan hasil acakan yang benar.
        </p>
      </div>
      <div className="arena">
        <CubeStage
          size={3}
          state={running ? solvedState(3) : scrambled}
          label="Kubus 3D hasil acakan. Geser untuk memutar."
          className={running ? "when-idle" : undefined}
        />
        <button
          type="button"
          className={`clock${status === "holding" ? " is-holding" : status === "ready" ? " is-ready" : ""}`}
          onPointerDown={(e) => {
            if (running) return;
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            press();
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onContextMenu={(e) => e.preventDefault()}
        >
          <b role="timer">
            {running ? (
              <RunningTime startedAt={startedAt} />
            ) : (
              <Digits ms={shownMs} />
            )}
          </b>
          <span aria-live="polite">{hint}</span>
        </button>
      </div>
      <div className="when-idle mt-7">
        <TimeStats summary={summary} showLast />
        {!signedIn && (
          <p className="note mt-3.5">
            Waktumu hilang saat halaman ditutup.{" "}
            <Link href="/masuk?kembali=/timer">Masuk</Link> supaya tersimpan di
            riwayat.
          </p>
        )}
      </div>
    </div>
  );
}
