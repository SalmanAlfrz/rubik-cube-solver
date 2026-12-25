"use client";

import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, Lock, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { CubeStage, FoldToggle } from "@/components/cube";
import { Button } from "@/components/ui/button";
import {
  saveDraft,
  saveSolution,
  useDraft,
  type Draft,
} from "@/lib/browser-store";
import {
  COLORS,
  EMPTY,
  FACES,
  FACE_NAMES,
  FILL_ORDER,
  PALETTE,
  SIZES,
  checkCube,
  countColors,
  faceOf,
  faceStart,
  isCenter,
  isFace,
  scramble,
  stateAfter,
  type CubeIssue,
  type CubeSize,
  type Face,
} from "@/lib/cube";
import { sendJson } from "@/lib/send";
import { solutionLink } from "@/lib/solution-link";
import type { InputMode } from "@/lib/types";
import { MiniFace, colorLabel, gridSize } from "./face-grid";
import { HOLD, HOLD_EVEN, NEIGHBORS, SIDE_LOOKS } from "./guide";

const blank = (n: CubeSize) =>
  FACES.map((face) =>
    Array.from({ length: n * n }, (_, i) =>
      isCenter(n, i) ? face : EMPTY,
    ).join(""),
  ).join("");

const sideColors = (state: string, n: number, face: Face) =>
  state.slice(faceStart(n, face), faceStart(n, face) + n * n);

/** First empty sticker of a side after `from`, wrapping around; or null. */
function nextEmpty(state: string, n: number, face: Face, from = -1) {
  const start = faceStart(n, face);
  const size = n * n;
  for (let step = 1; step <= size; step++) {
    const i = start + ((from + step + size) % size);
    if (state[i] === EMPTY) return i;
  }
  return null;
}

type State = {
  size: CubeSize;
  colors: string;
  side: Face;
  active: number;
  undo: Pick<State, "size" | "colors" | "side" | "active" | "mode">[];
  issues: CubeIssue[];
  wrong: ReadonlySet<number>;
  look: [number, number];
  mode: InputMode;
};
type Action =
  | { type: "load"; draft: Draft }
  | { type: "side"; side: Face; sticker?: number }
  | { type: "pick"; sticker: number }
  | { type: "paint"; color: Face }
  | { type: "clear-side" }
  /** `to` goes back to that entry of the undo list, the last one if left out. */
  | { type: "undo"; to?: number }
  | { type: "issues"; issues: CubeIssue[] };

function openSide(s: State, side: Face, sticker?: number): State {
  return {
    ...s,
    side,
    active:
      sticker ?? nextEmpty(s.colors, s.size, side) ?? faceStart(s.size, side),
    look: [...SIDE_LOOKS[side]],
  };
}

function start({ size, state, mode }: Draft): State {
  const side =
    FILL_ORDER.find((f) => sideColors(state, size, f).includes(EMPTY)) ?? "F";
  return openSide(
    {
      size,
      colors: state,
      side,
      active: 0,
      undo: [],
      issues: [],
      wrong: new Set(),
      look: SIDE_LOOKS[side],
      mode,
    },
    side,
  );
}

const UNDO_STEPS = 200;
function remember(s: State) {
  return [
    ...s.undo.slice(1 - UNDO_STEPS),
    {
      size: s.size,
      colors: s.colors,
      side: s.side,
      active: s.active,
      mode: s.mode,
    },
  ];
}

function reduce(s: State, action: Action): State {
  switch (action.type) {
    case "load":
      return { ...start(action.draft), undo: remember(s) };
    case "side":
      return openSide(s, action.side, action.sticker);
    case "pick":
      if (isCenter(s.size, action.sticker))
        return { ...s, side: faceOf(s.size, action.sticker) };
      return {
        ...s,
        side: faceOf(s.size, action.sticker),
        active: action.sticker,
      };
    case "paint": {
      const { active, size } = s;
      if (isCenter(size, active)) return s;
      const colors =
        s.colors.slice(0, active) + action.color + s.colors.slice(active + 1);
      const wrong = new Set(s.wrong);
      wrong.delete(active);
      const side = faceOf(size, active);
      return {
        ...s,
        undo: remember(s),
        colors,
        wrong,
        side,
        active:
          nextEmpty(colors, size, side, active - faceStart(size, side)) ??
          active,
      };
    }
    case "clear-side": {
      const from = faceStart(s.size, s.side);
      const colors = [...s.colors]
        .map((c, i) =>
          i >= from && i < from + s.size ** 2 && !isCenter(s.size, i)
            ? EMPTY
            : c,
        )
        .join("");
      return openSide({ ...s, undo: remember(s), colors }, s.side);
    }
    case "undo": {
      const to = action.to ?? s.undo.length - 1;
      const last = s.undo[to];
      if (!last) return s;
      return {
        ...s,
        ...last,
        undo: s.undo.slice(0, to),
        // Warnings point at stickers of the size they were found on.
        ...(last.size !== s.size && { issues: [], wrong: new Set<number>() }),
      };
    }
    case "issues": {
      const next = {
        ...s,
        issues: action.issues,
        wrong: new Set(action.issues.flatMap((issue) => issue.stickers)),
      };
      const first = action.issues[0];
      return first?.faces.length
        ? openSide(next, first.faces[0], first.stickers[0])
        : next;
    }
  }
}

/** Restores the cube this tab was working on, unless a new one was asked for. */
export function ColorEntry({
  size,
  fresh,
}: {
  size: CubeSize | null;
  fresh: boolean;
}) {
  const draft = useDraft();
  const initial: Draft =
    draft && !fresh && (!size || draft.size === size)
      ? draft
      : { size: size ?? 3, state: blank(size ?? 3), mode: "manual" };
  return (
    <Workbench
      key={`${draft === undefined ? "server" : "browser"}-${size}`}
      initial={initial}
      keepDraft={draft !== undefined}
    />
  );
}

function Workbench({
  initial,
  keepDraft,
}: {
  initial: Draft;
  /** False while the stored cube has not been read yet. */
  keepDraft: boolean;
}) {
  const router = useRouter();
  const [s, dispatch] = useReducer(reduce, initial, start);
  const [solving, setSolving] = useState(false);
  const [unfolded, setUnfolded] = useState(false);
  const problems = useRef<HTMLDivElement>(null);
  /** The message that can bring back the previous cube. Only one at a time. */
  const replaced = useRef<string | number>("");
  const heading = useRef<HTMLHeadingElement>(null);
  const { size, colors, side, active } = s;
  const area = size * size;
  const odd = size % 2 === 1;

  useEffect(() => {
    if (keepDraft) saveDraft({ size, state: colors, mode: s.mode });
  }, [keepDraft, size, colors, s.mode]);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const letter = e.key.toUpperCase();
    const face = PALETTE.find((f) => COLORS[f].letter === letter);
    if (face) dispatch({ type: "paint", color: face });
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);

  /** Starts another cube. Colors that were already filled in can come back. */
  function load(message: string, next: CubeSize, state = blank(next)) {
    const to = Math.min(s.undo.length, UNDO_STEPS - 1);
    toast.dismiss(replaced.current);
    dispatch({ type: "load", draft: { size: next, state, mode: "manual" } });
    if (colors !== blank(size))
      replaced.current = toast(message, {
        action: {
          label: "Urungkan",
          onClick: () => dispatch({ type: "undo", to }),
        },
      });
  }

  function report(issues: CubeIssue[]) {
    dispatch({ type: "issues", issues });
    requestAnimationFrame(() =>
      problems.current?.scrollIntoView({ block: "nearest" }),
    );
  }

  async function solve() {
    const open = FILL_ORDER.find((f) =>
      sideColors(colors, size, f).includes(EMPTY),
    );
    const issues = checkCube(colors);
    if (issues.length) {
      if (open) {
        const name = FACE_NAMES[open].toLowerCase();
        return report([
          {
            ...issues[0],
            advice: `Sisi ${name} belum lengkap. Isi semua stikernya dulu.`,
            faces: [open],
          },
        ]);
      }
      return report(issues);
    }
    dispatch({ type: "issues", issues: [] });
    setSolving(true);
    const result = await sendJson<{ moves: string[]; solverVersion: string }>(
      "/api/solve",
      "POST",
      { cubeState: colors },
    );
    if (!result.ok) {
      setSolving(false);
      return report([
        {
          title: "Langkahnya belum bisa dihitung",
          advice: result.message,
          stickers: [],
          faces: [],
        },
      ]);
    }
    saveSolution({ cubeState: colors, ...result.data });
    router.push(solutionLink(colors, s.mode));
  }

  const counts = countColors(colors);
  const complete = (f: Face) => !sideColors(colors, size, f).includes(EMPTY);
  const done = FILL_ORDER.filter(complete).length;
  const over = PALETTE.filter((f) => counts[f] > area);
  const nextSide =
    FILL_ORDER.find((f) => !complete(f) && f !== side) ??
    FILL_ORDER[(FILL_ORDER.indexOf(side) + 1) % 6];
  const [above, right, below, left] = NEIGHBORS[side];
  const neighbor = (f: Face, place: string) => (
    <span className={place} data-color={odd ? f : undefined}>
      {odd ? COLORS[f].name : FACE_NAMES[f]}
    </span>
  );
  const hint = over.length
    ? `${over.map((f) => `${COLORS[f].name} sudah ${counts[f]}, seharusnya ${area}`).join(". ")}.`
    : s.wrong.size
      ? "Perbaiki stiker yang bergaris, lalu tekan Selesaikan lagi."
      : done === 6
        ? "Semua stiker terisi. Tekan Selesaikan untuk melihat langkahnya."
        : "Tekan stiker, lalu pilih warnanya. Sorotan pindah sendiri ke stiker berikutnya.";

  return (
    <div className="wrap">
      <div className="page-title">
        <div>
          <h1>Isi warna kubus</h1>
        </div>
        <div className="line">
          <div className="segmented" role="group" aria-label="Ukuran kubus">
            {SIZES.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={size === n}
                onClick={() => {
                  if (n !== size) load(`Ukuran diganti ke ${n}x${n}`, n);
                }}
              >
                {n}x{n}
              </button>
            ))}
          </div>
          <Button asChild variant="outline">
            <Link href="/scan">
              <Camera className="icon" aria-hidden />
              Scan kamera
            </Link>
          </Button>
        </div>
      </div>

      {s.issues.length > 0 && (
        <div className="stack mb-6" role="alert" ref={problems}>
          {s.issues.slice(0, 3).map((issue, i) => (
            <div key={i} className="warning">
              <div>
                <strong>{issue.title}</strong>
                <p>{issue.advice}</p>
                {issue.faces.length > 0 && (
                  <div className="line">
                    {issue.faces.map((f) => (
                      <Button
                        key={f}
                        variant="outline"
                        onClick={() => {
                          dispatch({
                            type: "side",
                            side: f,
                            sticker: issue.stickers.find(
                              (index) => faceOf(size, index) === f,
                            ),
                          });
                          heading.current?.scrollIntoView({ block: "center" });
                        }}
                      >
                        Buka sisi {FACE_NAMES[f].toLowerCase()}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {s.mode === "camera" && s.issues.length === 0 && (
        <p className="note mb-6">
          Warna ini datang dari kamera. Kamu masih bisa mengubah stiker mana pun
          sebelum menekan Selesaikan.
        </p>
      )}

      <div className="workbench">
        <section aria-labelledby="side-name">
          <div className="holding">
            <h2 id="side-name" ref={heading}>
              Sisi {FACE_NAMES[side].toLowerCase()}
              {odd && `, pusat ${COLORS[side].name.toLowerCase()}`}
            </h2>
            <p>{(odd ? HOLD : HOLD_EVEN)[side]}</p>
          </div>
          <div className="work">
            <div className="around">
              {neighbor(above, "side-top")}
              {neighbor(left, "side-left")}
              <div className="face" data-size={size} style={gridSize(size)}>
                {[...sideColors(colors, size, side)].map((color, j) => {
                  const i = faceStart(size, side) + j;
                  const fixed = isCenter(size, i);
                  const name = colorLabel(color);
                  return (
                    <button
                      key={i}
                      type="button"
                      data-color={color}
                      className={`sticker${i === active && !fixed ? " is-active" : ""}${s.wrong.has(i) ? " is-wrong" : ""}${fixed ? " is-center" : ""}`}
                      aria-label={`Baris ${Math.floor(j / size) + 1} kolom ${(j % size) + 1}, ${name || "kosong"}${fixed ? ", pusat, tidak bisa diubah" : ""}`}
                      aria-pressed={fixed ? undefined : i === active}
                      aria-disabled={fixed || undefined}
                      onClick={() =>
                        !fixed && dispatch({ type: "pick", sticker: i })
                      }
                    >
                      <span className="name">{name}</span>
                      {isFace(color) && (
                        <span className="letter">{COLORS[color].letter}</span>
                      )}
                      {fixed && <Lock className="icon" aria-hidden />}
                    </button>
                  );
                })}
              </div>
              {neighbor(right, "side-right")}
              {neighbor(below, "side-bottom")}
            </div>
            <div
              className="frame palette"
              role="group"
              aria-label="Pilih warna untuk stiker yang disorot"
            >
              {PALETTE.map((f) => (
                <button
                  key={f}
                  type="button"
                  data-color={f}
                  title={`Tombol ${COLORS[f].letter}`}
                  className={counts[f] > area ? "is-over" : undefined}
                  onClick={() => dispatch({ type: "paint", color: f })}
                >
                  <span>{COLORS[f].name}</span>
                  <span>
                    {counts[f]}/{area}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="line fills mt-3.5">
            <Button
              variant={complete(side) && done < 6 ? "default" : "outline"}
              onClick={() => dispatch({ type: "side", side: nextSide })}
            >
              Lanjut ke sisi {FACE_NAMES[nextSide].toLowerCase()}
            </Button>
            <Button
              variant="ghost"
              disabled={!s.undo.length}
              onClick={() => {
                toast.dismiss(replaced.current);
                dispatch({ type: "undo" });
              }}
            >
              <RotateCcw className="icon" aria-hidden />
              Urungkan
            </Button>
            <Button
              variant="ghost"
              onClick={() => dispatch({ type: "clear-side" })}
            >
              Kosongkan sisi ini
            </Button>
          </div>
        </section>

        <section className="mirror device" aria-label="Cermin kubus 3D">
          <CubeStage
            size={size}
            state={colors}
            active={isCenter(size, active) ? undefined : active}
            wrong={s.wrong}
            look={s.look}
            unfolded={unfolded}
            tools
            onPick={(sticker) => dispatch({ type: "pick", sticker })}
            label="Kubus 3D yang mengikuti warna isianmu. Ketuk stiker untuk memilihnya."
          />
          <FoldToggle unfolded={unfolded} onChange={setUnfolded} />
        </section>
      </div>

      <div className="sides" role="group" aria-label="Pilih sisi">
        {FILL_ORDER.map((f) => {
          const text = sideColors(colors, size, f);
          const left = [...text].filter((c) => c === EMPTY).length;
          const suspect = [...s.wrong].some((i) => faceOf(size, i) === f);
          return (
            <button
              key={f}
              type="button"
              aria-current={f === side ? "true" : undefined}
              onClick={() => dispatch({ type: "side", side: f })}
            >
              <MiniFace colors={text} size={size} />
              <span>
                {FACE_NAMES[f]}
                <small>
                  {suspect ? "Periksa lagi" : left ? `Sisa ${left}` : "Selesai"}
                </small>
              </span>
            </button>
          );
        })}
      </div>

      <div className="finish">
        <div>
          <strong aria-live="polite">{done} dari 6 sisi selesai</strong>
          <p className="dim">{hint}</p>
        </div>
        <div className="line">
          {colors !== blank(size) && (
            <Button
              variant="ghost"
              onClick={() => load("Semua stiker dikosongkan", size)}
            >
              Kosongkan semua
            </Button>
          )}
          <Button
            variant="ghost"
            onClick={() =>
              load("Kubus acak terisi", size, stateAfter(size, scramble(size)))
            }
          >
            Isi dengan kubus acak
          </Button>
          <Button size="lg" disabled={solving} onClick={solve}>
            {solving ? "Menghitung langkah…" : "Selesaikan"}
          </Button>
        </div>
      </div>
    </div>
  );
}
