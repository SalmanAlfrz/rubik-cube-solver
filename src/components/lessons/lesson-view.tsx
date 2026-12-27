"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Play } from "lucide-react";
import { CubeStage, PlayerControls, usePlayer } from "@/components/cube";
import { Button } from "@/components/ui/button";
import { useText } from "@/i18n/client";
import { moveText } from "@/i18n/cube-text";
import { solvedState, tileColors, tileFill, type Face } from "@/lib/cube";
import {
  boldParts,
  demoSetup,
  type Demo,
  type LessonBlock,
} from "@/lib/lesson-content";

const START_LOOK: [number, number] = [-0.62, 0.5];
/** Sides that are out of sight from the usual angle get their own look. */
const LOOKS: Partial<Record<Face, [number, number]>> = {
  L: [0.62, 0.5],
  D: [-0.62, -0.5],
  B: [2.5, 0.5],
};
const NOTATION: { face: Face; english: string }[] = [
  { face: "R", english: "right" },
  { face: "L", english: "left" },
  { face: "U", english: "up" },
  { face: "D", english: "down" },
  { face: "F", english: "front" },
  { face: "B", english: "back" },
];

type Show = {
  id: number;
  /** Index of the example on the cube, or null for a single notation move. */
  block: number | null;
  move: string | null;
  start: string;
  moves: string[];
  look: [number, number];
  play: boolean;
};

function Text({ children }: { children: string }) {
  return boldParts(children).map((part, i) =>
    i % 2 ? <strong key={i}>{part}</strong> : part,
  );
}

function showBlock(
  blocks: LessonBlock[],
  index: number,
  id: number,
  play: boolean,
): Show {
  const block = blocks[index];
  if (block?.type !== "demo")
    return {
      id,
      block: null,
      move: null,
      start: solvedState(3),
      moves: [],
      look: START_LOOK,
      play: false,
    };
  return {
    id,
    block: index,
    move: null,
    ...demoSetup(block.demo),
    look: START_LOOK,
    play,
  };
}

/** Lesson text on the left, one shared 3D cube that acts out its examples. */
export function LessonView({
  blocks,
  header,
  children,
}: {
  blocks: LessonBlock[];
  header: ReactNode;
  children?: ReactNode;
}) {
  const [show, setShow] = useState<Show>(() => {
    // A lesson about notation opens with a plain solved cube.
    const plain = blocks.some((block) => block.type === "notation");
    const first = blocks.findIndex((block) => block.type === "demo");
    return showBlock(blocks, plain ? -1 : first, 0, false);
  });
  return (
    <div className="lesson mt-3.5">
      <div>
        <article className="article">
          {header}
          {blocks.map((block, i) => {
            switch (block.type) {
              case "heading":
                return (
                  <h2 key={i}>
                    <Text>{block.text}</Text>
                  </h2>
                );
              case "paragraph":
                return (
                  <p key={i}>
                    <Text>{block.text}</Text>
                  </p>
                );
              case "list":
                return (
                  <ul key={i} className="list-disc">
                    {block.items.map((item, j) => (
                      <li key={j}>
                        <Text>{item}</Text>
                      </li>
                    ))}
                  </ul>
                );
              case "notation":
                return (
                  <NotationBoard
                    key={i}
                    move={show.move}
                    onPick={(move, face) =>
                      setShow({
                        id: show.id + 1,
                        block: null,
                        move,
                        start: solvedState(3),
                        moves: [move],
                        look: LOOKS[face] ?? START_LOOK,
                        play: true,
                      })
                    }
                  />
                );
              case "demo":
                return (
                  <DemoCard
                    key={i}
                    demo={block.demo}
                    chosen={show.block === i}
                    onShow={() =>
                      setShow(showBlock(blocks, i, show.id + 1, true))
                    }
                  />
                );
            }
          })}
        </article>
        {children}
      </div>
      <LessonStage show={show} />
    </div>
  );
}

function LessonStage({ show }: { show: Show }) {
  const player = usePlayer({
    size: 3,
    start: show.start,
    moves: show.moves,
    autoPlay: show.play,
    run: show.id,
  });
  return (
    <div className="lesson-stage device">
      <CubeStage
        size={3}
        state={player.state}
        turn={player.turn}
        onTurnEnd={player.settle}
        arrow={player.finished ? null : player.moves[player.current]}
        look={show.look}
        tools
        label={useText().m.lessons.stage}
      />
      {show.moves.length > 0 && <PlayerControls player={player} />}
    </div>
  );
}

function NotationBoard({
  move,
  onPick,
}: {
  move: string | null;
  onPick: (move: string, face: Face) => void;
}) {
  const { m, capitalize } = useText();
  return (
    <>
      <div className="notation">
        {NOTATION.map(({ face, english }) => (
          <div key={face} className="contents">
            {["", "'", "2"].map((suffix) => (
              <button
                key={suffix}
                type="button"
                className="tile"
                data-color={face}
                aria-label={moveText(m, face + suffix, 3, face)}
                aria-pressed={move === face + suffix}
                onClick={() => onPick(face + suffix, face)}
              >
                {face + suffix}
              </button>
            ))}
            <span>
              {m.side[face] === english
                ? capitalize(english)
                : `${capitalize(m.side[face])} (${english})`}
            </span>
          </div>
        ))}
      </div>
      <p className="note" aria-live="polite">
        {move ? moveText(m, move, 3, move[0] as Face) : m.lessons.pickMove}
      </p>
    </>
  );
}

function DemoCard({
  demo,
  chosen,
  onShow,
}: {
  demo: Demo;
  chosen: boolean;
  onShow: () => void;
}) {
  const { m } = useText();
  const colors = useMemo(
    () => tileColors(3, demoSetup({ ...demo, mask: null }).start, demo.moves),
    [demo],
  );
  const hasTiles = demo.showTiles && demo.moves.length > 0;
  const bare = !demo.title && !hasTiles;
  return (
    <div className={`example ${chosen ? "is-chosen" : ""}`}>
      {demo.title && <h3>{demo.title}</h3>}
      {hasTiles && (
        <ol className="tiles" aria-label={m.lessons.formula}>
          {demo.moves.map((move, i) => (
            <li key={i}>
              <span
                className="tile"
                data-color={tileFill(move, colors[i])}
                title={moveText(m, move, 3, colors[i])}
              >
                {move}
              </span>
            </li>
          ))}
        </ol>
      )}
      {demo.body.map((line, i) => (
        // Without a title or a formula, the first line says what is shown.
        <p key={i} className={bare && i === 0 ? "is-strong" : undefined}>
          <Text>{line}</Text>
        </p>
      ))}
      {demo.button && (
        <Button variant="outline" aria-pressed={chosen} onClick={onShow}>
          {demo.moves.length > 0 && (
            <Play className="icon icon-solid" aria-hidden />
          )}
          {demo.button}
        </Button>
      )}
    </div>
  );
}
