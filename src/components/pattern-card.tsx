import Link from "next/link";
import { MiniCube } from "@/components/cube";
import { splitMoves } from "@/lib/cube";
import { capitalize } from "@/lib/format";
import type { Pattern } from "@/lib/types";

export function PatternCard({
  pattern,
  showDifficulty = false,
}: {
  pattern: Pattern;
  showDifficulty?: boolean;
}) {
  const count = splitMoves(pattern.algorithm).length;
  return (
    <Link href={`/pola/${pattern.slug}`}>
      <MiniCube size={pattern.cubeSize} algorithm={pattern.algorithm} />
      <h3>{pattern.name}</h3>
      <span className="dim">
        {showDifficulty && `${capitalize(pattern.difficulty)}, `}
        {count} gerakan
      </span>
    </Link>
  );
}
