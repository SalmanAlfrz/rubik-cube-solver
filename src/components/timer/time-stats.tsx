"use client";

import { useText } from "@/i18n/client";
import { fill } from "@/i18n/text";
import { formatTime, trimmedAverage } from "@/lib/format";
import type { TimeSummary } from "@/lib/types";

const show = (ms: number | null) => (ms === null ? "-" : formatTime(ms));

export function TimeStats({
  summary,
  showLast = false,
}: {
  summary: TimeSummary;
  showLast?: boolean;
}) {
  const text = useText().m.timer;
  const times = summary.recent.map((time) => time.durationMs);
  const items: [string, string | number][] = [
    ...(showLast
      ? [[text.last, show(times.at(-1) ?? null)] as [string, string]]
      : []),
    [text.best, show(summary.bestMs)],
    [fill(text.average, { n: 5 }), show(trimmedAverage(times, 5))],
    [fill(text.average, { n: 12 }), show(trimmedAverage(times, 12))],
    [text.attempts, summary.count],
  ];
  return (
    <dl className="stats">
      {items.map(([label, value]) => (
        <div
          key={label}
          className={label === text.best && !showLast ? "is-best" : undefined}
        >
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
