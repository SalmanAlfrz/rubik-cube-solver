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
  const times = summary.recent.map((time) => time.durationMs);
  const items: [string, string | number][] = [
    ...(showLast
      ? [["Terakhir", show(times.at(-1) ?? null)] as [string, string]]
      : []),
    ["Terbaik", show(summary.bestMs)],
    ["Rata-rata 5 terakhir", show(trimmedAverage(times, 5))],
    ["Rata-rata 12 terakhir", show(trimmedAverage(times, 12))],
    ["Jumlah percobaan", summary.count],
  ];
  return (
    <dl className="stats">
      {items.map(([label, value]) => (
        <div
          key={label}
          className={label === "Terbaik" && !showLast ? "is-best" : undefined}
        >
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
