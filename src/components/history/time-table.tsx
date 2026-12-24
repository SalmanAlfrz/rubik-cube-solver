"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DeleteButton } from "@/components/ui/delete-button";
import { formatDateTime, formatTime } from "@/lib/format";
import type { TimeSummary } from "@/lib/types";

const FIRST = 8;

export function TimeTable({ summary }: { summary: TimeSummary }) {
  const [all, setAll] = useState(false);
  const { recent, count, bestMs } = summary;
  const rows = recent
    .map((time, i) => ({
      ...time,
      number: count - recent.length + i + 1,
      change: i ? time.durationMs - recent[i - 1].durationMs : null,
    }))
    .reverse();
  return (
    <>
      <div className="scroll-x mt-2.5">
        <table className="data-table">
          <thead>
            <tr>
              <th>Percobaan</th>
              <th>Waktu</th>
              <th>Selisih dari sebelumnya</th>
              <th>Tanggal</th>
              <th>
                <span className="sr-only">Tindakan</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, all ? undefined : FIRST).map((row) => (
              <tr key={row.id}>
                <td className="num">{row.number}</td>
                <td className="num whitespace-nowrap">
                  <strong>{formatTime(row.durationMs)}</strong>
                  {row.durationMs === bestMs && (
                    <span className="normal-nums"> (terbaik)</span>
                  )}
                </td>
                <td className="num whitespace-nowrap">
                  {row.change === null
                    ? "-"
                    : row.change === 0
                      ? "Sama"
                      : `${formatTime(Math.abs(row.change))} lebih ${row.change < 0 ? "cepat" : "lambat"}`}
                </td>
                <td className="whitespace-nowrap">
                  {formatDateTime(row.createdAt)}
                </td>
                <td>
                  <div className="line">
                    <DeleteButton
                      url={`/api/times/${row.id}`}
                      label={`Hapus percobaan ${row.number}`}
                      title={`Hapus percobaan ${row.number}?`}
                      description={`Waktu ${formatTime(row.durationMs)} tidak ikut dihitung lagi dan tidak bisa dikembalikan.`}
                      done="Waktu dihapus"
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!all && rows.length > FIRST && (
        <Button
          variant="outline"
          className="mt-3.5"
          onClick={() => setAll(true)}
        >
          Tampilkan semua
        </Button>
      )}
    </>
  );
}
