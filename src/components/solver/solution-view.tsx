"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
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
import { useText } from "@/i18n/client";
import { moveText } from "@/i18n/cube-text";
import { fill } from "@/i18n/text";
import {
  readSolution,
  saveMethod,
  saveSolution,
  type Solution,
} from "@/lib/browser-store";
import { faceStart, tileFill, type CubeSize, type Face } from "@/lib/cube";
import { sendJson } from "@/lib/send";
import { solutionLink } from "@/lib/solution-link";
import { SOLVE_METHODS, type InputMode, type SolveMethod } from "@/lib/types";

type CubeProps = {
  size: CubeSize;
  cubeState: string;
  mode: InputMode;
  signedIn: boolean;
};

/** Finds the steps for the cube in the address, then shows them. */
export function SolutionLoader({
  initialMethod,
  ...props
}: CubeProps & { initialMethod: SolveMethod }) {
  const { size, cubeState, mode } = props;
  const { m } = useText();
  const [method, setMethod] = useState(initialMethod);
  const [switched, setSwitched] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Kept here because the button moves to another place after the last step.
  const [saving, setSaving] = useState<SaveStatus>("idle");
  const [result, setResult] = useState<
    { solution: Solution } | { error?: string } | null
  >(null);

  useEffect(() => {
    let current = true;
    async function load(): Promise<
      { solution: Solution } | { error?: string }
    > {
      const stored = readSolution(cubeState, method);
      if (stored) return { solution: stored };
      const sent = await sendJson<Pick<Solution, "moves" | "solverVersion">>(
        "/api/solve",
        "POST",
        { cubeState, method },
      );
      if (!sent.ok) return { error: sent.message };
      const solution = { cubeState, method, ...sent.data };
      saveSolution(solution);
      return { solution };
    }
    load().then((next) => current && setResult(next));
    return () => {
      current = false;
    };
  }, [cubeState, method, attempt]);

  function choose(next: SolveMethod) {
    if (next === method) return;
    saveMethod(next);
    setMethod(next);
    setSwitched(true);
    setSaving("idle");
    setResult(null);
    window.history.replaceState(null, "", solutionLink(cubeState, mode, next));
  }
  // Only a 3x3 has a second method.
  const choice = size === 3 && (
    <MethodChoice method={method} choose={choose} keepFocus={switched} />
  );

  if (!result)
    return (
      <div className="wrap">
        <div className="page-title">
          <div>
            <div className="stack gap-2.5" role="status">
              <h1>{m.fill.solving}</h1>
              <p>{m.solution.wait}</p>
            </div>
            {choice}
          </div>
        </div>
      </div>
    );
  if (!("solution" in result))
    return (
      <div className="wrap">
        <div className="page-title">
          <div>
            <h1>{m.solution.failed}</h1>
            {choice}
          </div>
        </div>
        <div className="warning" role="alert">
          <div>
            <p>{result.error ?? m.common.offline}</p>
            <div className="line">
              <Button
                onClick={() => {
                  setResult(null);
                  setAttempt(attempt + 1);
                }}
              >
                {m.common.retry}
              </Button>
              <Button asChild variant="outline">
                <Link href="/isi-warna">{m.solution.checkColors}</Link>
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
      choice={choice}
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

/** Switches between only outer turns and also M. */
function MethodChoice({
  method,
  choose,
  keepFocus,
}: {
  method: SolveMethod;
  choose: (method: SolveMethod) => void;
  /** The buttons are drawn anew with every solution. */
  keepFocus: boolean;
}) {
  const text = useText().m.solution;
  const names = { normal: text.normal, "m-slice": text.mSlice };
  return (
    <div className="method">
      <div className="segmented" role="group" aria-label={text.method}>
        {SOLVE_METHODS.map((each) => (
          <button
            key={each}
            type="button"
            aria-pressed={each === method}
            autoFocus={keepFocus && each === method}
            onClick={() => choose(each)}
          >
            {names[each]}
          </button>
        ))}
      </div>
      <p className="fine">
        {method === "m-slice" ? text.mSliceHelp : text.normalHelp}
      </p>
    </div>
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
  const { m } = useText();
  const text = m.solution;
  if (!solution.moves.length) return null;
  if (!signedIn)
    return (
      <Button asChild variant="outline">
        <Link
          href={`/masuk?kembali=${encodeURIComponent(solutionLink(cubeState, mode, solution.method))}`}
        >
          {text.signIn}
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
        toast(sent.ok ? text.saved : (sent.message ?? m.common.offline));
        if (sent.ok) router.refresh();
      }}
    >
      {status === "saved" ? text.saved : text.save}
    </Button>
  );
}

const NO_MOVES: string[] = [];

export function SolutionView({
  size,
  cubeState,
  moves = NO_MOVES,
  choice,
  action,
}: {
  size: CubeSize;
  cubeState: string;
  moves?: string[];
  /** The buttons for another method. */
  choice?: React.ReactNode;
  action?: React.ReactNode;
}) {
  const { m, count, sentences } = useText();
  const text = m.solution;
  const player = usePlayer({ size, start: cubeState, moves });
  const { current, finished, started } = player;
  const move = moves[current];
  // The centers of an even cube are not fixed, so they cannot tell the way.
  const fixed = size % 2 === 1;
  const hold = fixed
    ? text.hold
    : fill(text.holdEven, { size: `${size}x${size}` });
  // M carries the centers along; then the colors say nothing until they are back.
  const atHome = (face: Face) =>
    player.state[faceStart(size, face) + (size * size - 1) / 2] === face;
  const { whiteOnTop, greenInFront } = m.cube;
  const tags = useMemo(
    () => (fixed ? { U: whiteOnTop, F: greenInFront } : {}),
    [fixed, whiteOnTop, greenInFront],
  );
  /** The button is gone after the click, so the keyboard goes on from the move. */
  const toMove = useRef(false);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    // The cube itself uses the arrow keys to turn around.
    if (e.defaultPrevented) return;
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
            <h1>{text.solved}</h1>
            <p>{text.solvedText}</p>
          </div>
        </div>
        <div className="line">
          <Button asChild>
            <Link href={`/isi-warna?ukuran=${size}`}>{text.another}</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/pola">{m.home.tryPatterns}</Link>
          </Button>
        </div>
      </div>
    );
  return (
    <div className="wrap solution-page">
      <div className="page-title">
        <div>
          <h1>{count(text.heading, moves.length)}</h1>
          {choice}
        </div>
        {!finished && (
          <div className="line">
            <Button asChild variant="ghost">
              <Link href={`/isi-warna?ukuran=${size}&baru=1`}>
                {text.search}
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
            arrow={started && !finished ? move : null}
            tags={started ? undefined : tags}
            tools
            label={text.stage}
          />
          <PlayerControls player={player} />
        </div>
        <div className="stack gap-[22px]">
          {finished ? (
            <div className="panel stack" role="status">
              <h2>{text.finished}</h2>
              <p>{text.finishedText}</p>
              <div className="line fills">
                <Button asChild>
                  <Link href={`/isi-warna?ukuran=${size}&baru=1`}>
                    {text.search}
                  </Link>
                </Button>
                {action}
              </div>
              <p>
                <Link href="/belajar">{text.learn}</Link>
              </p>
            </div>
          ) : !started ? (
            <div className="panel match">
              <h2>{text.match}</h2>
              <p>{sentences(hold, text.matches)}</p>
              <div className="line">
                <Button
                  size="lg"
                  onClick={() => {
                    toMove.current = true;
                    player.restart();
                  }}
                >
                  {text.begin}
                </Button>
              </div>
            </div>
          ) : (
            <div
              className="current-move"
              aria-live={player.playing ? "off" : "polite"}
              tabIndex={-1}
              ref={(el) => {
                if (!el || !toMove.current) return;
                toMove.current = false;
                el.focus({ preventScroll: true });
              }}
            >
              <span
                className={`tile tile-giant${/[a-z]|^\d/.test(move) ? " is-wide" : ""}`}
                data-color={tileFill(move, player.colors[current])}
              >
                {move.replace("'", "")}
                {move.endsWith("'") && <i>&apos;</i>}
              </span>
              <div>
                <h2>
                  {fill(text.step, { n: current + 1, total: moves.length })}
                </h2>
                <p>{moveText(m, move, size, player.colors[current])}</p>
              </div>
            </div>
          )}
          <div className="stack gap-2.5">
            <h3>{m.cube.allMoves}</h3>
            <MoveTiles player={player} />
            <p className="fine dim">{text.help}</p>
          </div>
          {started && !finished && (
            <div className="hold-note">
              {!fixed ? (
                <p>{hold}</p>
              ) : atHome("U") && atHome("F") ? (
                <ul>
                  <li>
                    <i data-color="U" aria-hidden />
                    {whiteOnTop}
                  </li>
                  <li>
                    <i data-color="F" aria-hidden />
                    {greenInFront}
                  </li>
                </ul>
              ) : null}
              <p className="fine">{text.keep}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
