"use client";

import { useState } from "react";
import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { MiniCube } from "@/components/cube";
import { Button } from "@/components/ui/button";
import { DeleteButton } from "@/components/ui/delete-button";
import { SIZES, splitMoves, unknownMove, type CubeSize } from "@/lib/cube";
import { useText } from "@/i18n/client";
import { fill } from "@/i18n/text";
import { CATEGORIES, DIFFICULTIES, type ManagedPattern } from "@/lib/types";
import { FormDialog } from "./form-dialog";
import { ManageShell } from "./manage-shell";

export function PatternManager({ patterns }: { patterns: ManagedPattern[] }) {
  const { m } = useText();
  const { manage: text, field } = m;
  return (
    <ManageShell
      title={text.patternsTitle}
      path="/kelola/pola"
      action={<PatternForm />}
    >
      {patterns.length === 0 ? (
        <div className="empty">
          <h2>{m.patterns.empty}</h2>
          <p>{text.patternsEmpty}</p>
        </div>
      ) : (
        <div className="scroll-x as-cards with-picture">
          <table className="data-table">
            <thead>
              <tr>
                <th>{text.preview}</th>
                <th>{field.name}</th>
                <th>{m.patterns.category}</th>
                <th>{m.patterns.difficulty}</th>
                <th>{m.common.size}</th>
                <th>{m.patterns.movesLabel}</th>
                <th>
                  <span className="sr-only">{m.common.actions}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {patterns.map((pattern) => (
                <tr key={pattern.id}>
                  <td>
                    <MiniCube
                      size={pattern.cubeSize}
                      algorithm={pattern.algorithm}
                    />
                  </td>
                  <td data-label={field.name}>
                    <Link
                      href={`/pola/${pattern.slug}`}
                      className="font-semibold"
                    >
                      {pattern.name}
                    </Link>
                  </td>
                  <td data-label={m.patterns.category}>
                    {m.patterns.categories[pattern.category]}
                  </td>
                  <td data-label={m.patterns.difficulty}>
                    {m.patterns.difficulties[pattern.difficulty]}
                  </td>
                  <td data-label={m.common.size}>
                    {pattern.cubeSize}x{pattern.cubeSize}
                  </td>
                  <td className="num" data-label={m.patterns.movesLabel}>
                    {splitMoves(pattern.algorithm).length}
                  </td>
                  <td>
                    <div className="line">
                      <PatternForm pattern={pattern} />
                      <DeleteButton
                        url={`/api/admin/patterns/${pattern.id}`}
                        label={fill(text.remove, { title: pattern.name })}
                        title={fill(text.removePatternTitle, {
                          title: pattern.name,
                        })}
                        description={text.removePatternText}
                        done={text.patternRemoved}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </ManageShell>
  );
}

function PatternForm({ pattern }: { pattern?: ManagedPattern }) {
  const { m, count } = useText();
  const { manage: text, field } = m;
  const [algorithm, setAlgorithm] = useState(pattern?.algorithm ?? "");
  const [size, setSize] = useState<CubeSize>(pattern?.cubeSize ?? 3);
  const moves = splitMoves(algorithm);
  const wrong = unknownMove(moves, size);
  return (
    <FormDialog
      trigger={
        pattern ? (
          <Button variant="ghost">
            <Pencil className="icon" aria-hidden />
            {text.edit}
          </Button>
        ) : (
          <Button>
            <Plus className="icon" aria-hidden />
            {text.addPattern}
          </Button>
        )
      }
      title={pattern ? text.editPattern : text.addPattern}
      submitLabel={text.savePattern}
      saved={text.patternSaved}
      url={
        pattern ? `/api/admin/patterns/${pattern.id}` : "/api/admin/patterns"
      }
      method={pattern ? "PATCH" : "POST"}
      canSave={!wrong && moves.length > 0}
      onOpen={() => {
        setAlgorithm(pattern?.algorithm ?? "");
        setSize(pattern?.cubeSize ?? 3);
      }}
      values={(data) => ({
        name: data.get("name"),
        algorithm: moves.join(" "),
        category: data.get("category"),
        difficulty: data.get("difficulty"),
        cubeSize: size,
        description: data.get("description"),
      })}
    >
      <div className="columns items-start">
        <div className="stack">
          <label className="field">
            {field.name}
            <input
              name="name"
              required
              maxLength={80}
              defaultValue={pattern?.name}
            />
          </label>
          <label className="field">
            {field.algorithm}
            <input
              name="algorithm"
              dir="ltr"
              required
              maxLength={400}
              autoComplete="off"
              spellCheck={false}
              value={algorithm}
              aria-invalid={wrong ? true : undefined}
              onChange={(e) => setAlgorithm(e.target.value)}
            />
            <small aria-live="polite">
              {wrong
                ? fill(text.unknownMove, {
                    move: wrong,
                    size: `${size}x${size}`,
                  })
                : moves.length
                  ? count(text.previewFollows, moves.length)
                  : text.movesHelp}
            </small>
          </label>
        </div>
        <MiniCube
          size={size}
          algorithm={wrong ? "" : algorithm}
          label={text.previewLabel}
          className="h-[200px] w-full"
        />
      </div>
      <div className="columns">
        <label className="field">
          {m.patterns.category}
          <select
            name="category"
            defaultValue={pattern?.category ?? "geometris"}
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {m.patterns.categories[category]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          {m.patterns.difficulty}
          <select
            name="difficulty"
            defaultValue={pattern?.difficulty ?? "mudah"}
          >
            {DIFFICULTIES.map((difficulty) => (
              <option key={difficulty} value={difficulty}>
                {m.patterns.difficulties[difficulty]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          {m.common.size}
          <select
            value={size}
            onChange={(e) => setSize(Number(e.target.value) as CubeSize)}
          >
            {SIZES.map((n) => (
              <option key={n} value={n}>
                {n}x{n}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="field">
        {field.description}
        <textarea
          name="description"
          required
          maxLength={500}
          className="min-h-[90px]"
          defaultValue={pattern?.description}
        />
      </label>
    </FormDialog>
  );
}
