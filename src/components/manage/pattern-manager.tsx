"use client";

import { useState } from "react";
import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { MiniCube } from "@/components/cube";
import { Button } from "@/components/ui/button";
import { DeleteButton } from "@/components/ui/delete-button";
import { SIZES, splitMoves, unknownMove, type CubeSize } from "@/lib/cube";
import { capitalize } from "@/lib/format";
import { CATEGORIES, DIFFICULTIES, type ManagedPattern } from "@/lib/types";
import { FormDialog } from "./form-dialog";
import { ManageShell } from "./manage-shell";

export function PatternManager({ patterns }: { patterns: ManagedPattern[] }) {
  return (
    <ManageShell
      title="Kelola pola"
      path="/kelola/pola"
      action={<PatternForm />}
    >
      {patterns.length === 0 ? (
        <div className="empty">
          <h2>Belum ada pola</h2>
          <p>Tekan Tambah pola untuk membuat yang pertama.</p>
        </div>
      ) : (
        <div className="scroll-x as-cards with-picture">
          <table className="data-table">
            <thead>
              <tr>
                <th>Pratinjau</th>
                <th>Nama</th>
                <th>Kategori</th>
                <th>Kesulitan</th>
                <th>Ukuran</th>
                <th>Gerakan</th>
                <th>
                  <span className="sr-only">Tindakan</span>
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
                  <td data-label="Nama">
                    <Link
                      href={`/pola/${pattern.slug}`}
                      className="font-semibold"
                    >
                      {pattern.name}
                    </Link>
                  </td>
                  <td data-label="Kategori">{capitalize(pattern.category)}</td>
                  <td data-label="Kesulitan">
                    {capitalize(pattern.difficulty)}
                  </td>
                  <td data-label="Ukuran">
                    {pattern.cubeSize}x{pattern.cubeSize}
                  </td>
                  <td className="num" data-label="Gerakan">
                    {splitMoves(pattern.algorithm).length}
                  </td>
                  <td>
                    <div className="line">
                      <PatternForm pattern={pattern} />
                      <DeleteButton
                        url={`/api/admin/patterns/${pattern.id}`}
                        label={`Hapus ${pattern.name}`}
                        title={`Hapus pola "${pattern.name}"?`}
                        description="Pola ini hilang dari galeri dan tidak bisa dikembalikan."
                        done="Pola dihapus"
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
            Ubah
          </Button>
        ) : (
          <Button>
            <Plus className="icon" aria-hidden />
            Tambah pola
          </Button>
        )
      }
      title={pattern ? "Ubah pola" : "Tambah pola"}
      submitLabel="Simpan pola"
      saved="Pola disimpan"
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
            Nama pola
            <input
              name="name"
              required
              maxLength={80}
              defaultValue={pattern?.name}
            />
          </label>
          <label className="field">
            Algoritma
            <input
              name="algorithm"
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
                ? `"${wrong}" bukan gerakan yang dikenal untuk kubus ${size}x${size}.`
                : moves.length
                  ? `${moves.length} gerakan. Pratinjau mengikuti isian ini.`
                  : "Pisahkan gerakan dengan spasi, misalnya R2 U' F."}
            </small>
          </label>
        </div>
        <MiniCube
          size={size}
          algorithm={wrong ? "" : algorithm}
          label="Pratinjau hasil algoritma"
          className="h-[200px] w-full"
        />
      </div>
      <div className="columns">
        <label className="field">
          Kategori
          <select
            name="category"
            defaultValue={pattern?.category ?? "geometris"}
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {capitalize(category)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Kesulitan
          <select
            name="difficulty"
            defaultValue={pattern?.difficulty ?? "mudah"}
          >
            {DIFFICULTIES.map((difficulty) => (
              <option key={difficulty} value={difficulty}>
                {capitalize(difficulty)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Ukuran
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
        Penjelasan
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
