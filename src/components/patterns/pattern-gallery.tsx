"use client";

import { useState } from "react";
import { PatternCard } from "@/components/pattern-card";
import { Button } from "@/components/ui/button";
import { capitalize } from "@/lib/format";
import {
  CATEGORIES,
  DIFFICULTIES,
  type Category,
  type Difficulty,
  type Pattern,
} from "@/lib/types";

export function PatternGallery({ patterns }: { patterns: Pattern[] }) {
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
        <h2>Belum ada pola</h2>
        <p>Pola yang ditambahkan admin akan muncul di sini.</p>
      </div>
    );
  return (
    <>
      <div className="line mb-7 gap-x-5">
        <div className="segmented" role="group" aria-label="Kategori">
          <button
            type="button"
            aria-pressed={!category}
            onClick={() => setCategory(null)}
          >
            Semua
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
            >
              {capitalize(c)}
            </button>
          ))}
        </div>
        <div className="segmented" role="group" aria-label="Tingkat kesulitan">
          {DIFFICULTIES.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={difficulty === d}
              onClick={() => setDifficulty(difficulty === d ? null : d)}
            >
              {capitalize(d)}
            </button>
          ))}
        </div>
        <span className="dim" aria-live="polite">
          {shown.length} pola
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
          <h2>Belum ada pola yang cocok</h2>
          <p>Coba tingkat kesulitan lain untuk kategori ini.</p>
          <Button
            onClick={() => {
              setCategory(null);
              setDifficulty(null);
            }}
          >
            Tampilkan semua pola
          </Button>
        </div>
      )}
    </>
  );
}
