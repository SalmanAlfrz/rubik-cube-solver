"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DeleteButton } from "@/components/ui/delete-button";
import { useText } from "@/i18n/client";
import { fill, type Messages } from "@/i18n/text";
import { formatTime } from "@/lib/format";
import type { TimeSummary } from "@/lib/types";

const FIRST = 8;

/** Difference from the attempt before: "3.29 lebih cepat" */
export const changeText = (text: Messages["history"], ms: number) =>
  ms === 0
    ? text.same
    : fill(ms < 0 ? text.faster : text.slower, {
        time: formatTime(Math.abs(ms)),
      });

export function TimeTable({ summary }: { summary: TimeSummary }) {
  const { m, dateTime } = useText();
  const text = m.history;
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
      <div className="scroll-x as-cards with-time mt-4">
        <table className="data-table">
          <thead>
            <tr>
              <th>{text.attempt}</th>
              <th>{text.times}</th>
              <th>{text.change}</th>
              <th>{text.day}</th>
              <th>
                <span className="sr-only">{m.common.actions}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, all ? undefined : FIRST).map((row) => (
              <tr key={row.id}>
                <td className="num">{row.number}</td>
                <td className="num">
                  <strong>{formatTime(row.durationMs)}</strong>
                  {row.durationMs === bestMs && (
                    <span className="badge">{m.timer.best}</span>
                  )}
                </td>
                <td className="num">
                  {row.change === null ? "-" : changeText(text, row.change)}
                </td>
                <td>{dateTime(row.createdAt)}</td>
                <td>
                  <div className="line">
                    <DeleteButton
                      url={`/api/times/${row.id}`}
                      label={fill(text.removeTime, { n: row.number })}
                      title={fill(text.removeTimeTitle, { n: row.number })}
                      description={fill(text.removeTimeText, {
                        time: formatTime(row.durationMs),
                      })}
                      done={text.timeRemoved}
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
          {text.showAll}
        </Button>
      )}
    </>
  );
}
