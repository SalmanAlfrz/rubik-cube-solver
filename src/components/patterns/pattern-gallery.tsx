"use client";

import { useState } from "react";
import { PatternCard } from "@/components/pattern-card";
import { Button } from "@/components/ui/button";
import { useText } from "@/i18n/client";
import {
  CATEGORIES,
  DIFFICULTIES,
  type Category,
  type Difficulty,
  type Pattern,
} from "@/lib/types";

export function PatternGallery({ patterns }: { patterns: Pattern[] }) {
  const { m, count } = useText();
  const text = m.patterns;
  const [category, setCategory] = useState<Category | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const shown = patterns.filter(
    (p) =>
      (!category || p.category === category) &&
      (!difficulty || p.difficulty === difficulty),
  );
  if (!patterns.length)
    return (
      <div className="empty">
        <h2>{text.empty}</h2>
        <p>{text.emptyText}</p>
      </div>
    );
  return (
    <>
      <div className="line mb-7 gap-x-5">
        <div className="segmented" role="group" aria-label={text.category}>
          <button
            type="button"
            aria-pressed={!category}
            onClick={() => setCategory(null)}
          >
            {text.all}
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
            >
              {text.categories[c]}
            </button>
          ))}
        </div>
        <div className="segmented" role="group" aria-label={text.difficulty}>
          {DIFFICULTIES.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={difficulty === d}
              onClick={() => setDifficulty(difficulty === d ? null : d)}
            >
              {text.difficulties[d]}
            </button>
          ))}
        </div>
        <span className="dim" aria-live="polite">
          {count(text.count, shown.length)}
        </span>
      </div>
      {shown.length > 0 ? (
        <ul className="gallery">
          {shown.map((pattern) => (
            <li key={pattern.slug}>
              <PatternCard pattern={pattern} showDifficulty />
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty">
          <h2>{text.noMatch}</h2>
          <p>{text.noMatchText}</p>
          <Button
            onClick={() => {
              setCategory(null);
              setDifficulty(null);
            }}
          >
            {text.showAll}
          </Button>
        </div>
      )}
    </>
  );
}
