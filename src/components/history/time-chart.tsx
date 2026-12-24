"use client";

import { useEffect, useRef, useState } from "react";
import { formatDay, formatTime } from "@/lib/format";
import type { SolveTime } from "@/lib/types";

const HEIGHT = 280;
const PAD = { left: 40, right: 14, top: 12, bottom: 30 };

/** Round step so the axis shows about four to six labels. */
function niceStep(span: number) {
  const steps = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1200];
  return steps.find((step) => span / step <= 5) ?? 3600;
}

const axisLabel = (seconds: number) =>
  seconds >= 60
    ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
    : String(seconds);

export function TimeChart({ times }: { times: SolveTime[] }) {
  const svg = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const values = times.map((time) => time.durationMs / 1000);
  const best = values.indexOf(Math.min(...values));
  const step = niceStep(Math.max(...values) - Math.min(...values) || 5);
  const low = Math.max(0, Math.floor(Math.min(...values) / step - 0.35) * step);
  const high = Math.max(
    low + step,
    Math.ceil(Math.max(...values) / step) * step,
  );
  const x = (i: number) =>
    PAD.left +
    ((width - PAD.left - PAD.right) * i) / Math.max(1, values.length - 1);
  const y = (v: number) =>
    PAD.top + ((HEIGHT - PAD.top - PAD.bottom) * (high - v)) / (high - low);

  const days: { i: number; text: string }[] = [];
  let lastX = -Infinity;
  let lastDay = "";
  times.forEach((time, i) => {
    const text = formatDay(time.createdAt);
    if (text === lastDay) return;
    lastDay = text;
    if (x(i) - lastX < 62 || x(i) > width - 40) return;
    lastX = x(i);
    days.push({ i, text });
  });

  const point = picked === null ? null : times[picked];
  return (
    <div className="chart-plot relative">
      <svg
        ref={svg}
        role="img"
        aria-label="Grafik garis waktu penyelesaian. Angkanya ada di tabel di bawah."
        tabIndex={0}
        viewBox={width ? `0 0 ${width} ${HEIGHT}` : undefined}
        onPointerMove={(e) => {
          const at = e.clientX - e.currentTarget.getBoundingClientRect().left;
          const i = Math.round(
            ((at - PAD.left) / (width - PAD.left - PAD.right)) *
              (values.length - 1),
          );
          setPicked(Math.max(0, Math.min(values.length - 1, i || 0)));
        }}
        onPointerLeave={() => setPicked(null)}
        onBlur={() => setPicked(null)}
        onKeyDown={(e) => {
          const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
          if (!by) return;
          e.preventDefault();
          const from = picked ?? values.length;
          setPicked(Math.max(0, Math.min(values.length - 1, from + by)));
        }}
      >
        {width > 0 && (
          <>
            {Array.from(
              { length: Math.round((high - low) / step) + 1 },
              (_, k) => low + k * step,
            ).map((v) => (
              <g key={v}>
                <line
                  x1={PAD.left}
                  x2={width - PAD.right}
                  y1={y(v)}
                  y2={y(v)}
                  stroke="#B4B7BA"
                />
                <text x={0} y={y(v) + 4}>
                  {axisLabel(v)}
                </text>
              </g>
            ))}
            {days.map(({ i, text }) => (
              <text key={i} x={x(i)} y={HEIGHT - 6}>
                {text}
              </text>
            ))}
            <path
              d={`M${values.map((v, i) => `${x(i)} ${y(v)}`).join("L")}`}
              fill="none"
              stroke="#000"
              strokeWidth={2}
              strokeLinejoin="round"
            />
            <circle
              cx={x(best)}
              cy={y(values[best])}
              r={5}
              stroke="#DFE0E2"
              strokeWidth={2}
            />
            <text
              className="chart-best"
              x={x(best)}
              y={y(values[best]) + 22}
              textAnchor={
                x(best) > width - 90
                  ? "end"
                  : x(best) < PAD.left + 60
                    ? "start"
                    : "middle"
              }
            >
              Terbaik {formatTime(times[best].durationMs)}
            </text>
            {picked !== null && (
              <>
                <line
                  x1={x(picked)}
                  x2={x(picked)}
                  y1={PAD.top}
                  y2={HEIGHT - PAD.bottom}
                  stroke="#000"
                />
                <circle
                  cx={x(picked)}
                  cy={y(values[picked])}
                  r={5}
                  fill="#fff"
                  stroke="#000"
                  strokeWidth={2}
                />
              </>
            )}
          </>
        )}
      </svg>
      {point && picked !== null && (
        <div
          className="chart-tip"
          style={{
            top: Math.max(0, y(values[picked]) - 66),
            ...(x(picked) > width / 2
              ? { right: width - x(picked) + 12 }
              : { left: x(picked) + 12 }),
          }}
        >
          <strong>{formatTime(point.durationMs)}</strong>
          <br />
          {formatDay(point.createdAt)}
        </div>
      )}
    </div>
  );
}
