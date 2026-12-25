"use client";

import Link from "next/link";
import { MiniCube } from "@/components/cube";
import { useText } from "@/i18n/client";
import { splitMoves } from "@/lib/cube";
import type { Pattern } from "@/lib/types";

export function PatternCard({
  pattern,
  showDifficulty = false,
}: {
  pattern: Pattern;
  showDifficulty?: boolean;
}) {
  const { m, count } = useText();
  const moves = splitMoves(pattern.algorithm).length;
  return (
    <Link href={`/pola/${pattern.slug}`}>
      <MiniCube size={pattern.cubeSize} algorithm={pattern.algorithm} />
      <h3>{pattern.name}</h3>
      <span className="dim">
        {showDifficulty && `${m.patterns.difficulties[pattern.difficulty]}, `}
        {count(m.common.moves, moves)}
      </span>
    </Link>
  );
}
