"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useText } from "@/i18n/client";
import { fill } from "@/i18n/text";
import { formatTime } from "@/lib/format";
import type { SolveTime } from "@/lib/types";
import { changeText } from "./time-table";

const PAD = { left: 40, right: 12, top: 14, bottom: 34 };

/** Round step so the axis shows about four to six labels. */
function niceStep(span: number) {
  const steps = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1200];
  return steps.find((step) => span / step <= 5) ?? 3600;
}

export function TimeChart({
  times,
  firstNumber,
}: {
  times: SolveTime[];
  /** Attempt number of the first time in the list. */
  firstNumber: number;
}) {
  const { m, day } = useText();
  const text = m.history;
  const svg = useRef<SVGSVGElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const [picked, setPicked] = useState<number | null>(null);

  // CSS decides the size, so phones can have a lower chart.
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const observer = new ResizeObserver(([{ contentRect }]) =>
      setSize({ width: contentRect.width, height: contentRect.height }),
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
  const right = width - PAD.right;
  const floor = height - PAD.bottom;
  const x = (i: number) =>
    PAD.left + ((right - PAD.left) * i) / Math.max(1, values.length - 1);
  const y = (v: number) =>
    PAD.top + ((floor - PAD.top) * (high - v)) / (high - low);

  const days: { i: number; label: string }[] = [];
  let lastX = -Infinity;
  let lastDay = "";
  times.forEach((time, i) => {
    const label = day(time.createdAt);
    if (label === lastDay) return;
    lastDay = label;
    if (x(i) - lastX < 62 || x(i) > width - 30) return;
    // The first label starts at its tick, the others are centered on it.
    lastX = x(i) + (i ? 0 : 20);
    days.push({ i, label });
  });

  const pickedX = picked === null ? 0 : x(picked);
  const pickedY = picked === null ? 0 : y(values[picked]);
  // The tooltip sits right above its point. Near an edge the box moves over,
  // while its arrow keeps pointing at the point.
  useLayoutEffect(() => {
    const el = tip.current;
    const card = el?.offsetParent?.getBoundingClientRect();
    const area = svg.current?.getBoundingClientRect();
    if (picked === null || !el || !card || !area) return;
    const at = area.left - card.left + pickedX;
    const w = el.offsetWidth;
    const from = Math.min(Math.max(8, at - w / 2), card.width - w - 8);
    const top = area.top - card.top + pickedY - el.offsetHeight - 16;
    el.style.left = `${from}px`;
    el.style.top = `${top}px`;
    el.style.setProperty(
      "--tip",
      `${Math.min(Math.max(14, at - from), w - 14)}px`,
    );
  }, [picked, pickedX, pickedY]);

  function pick(e: React.PointerEvent<SVGSVGElement>) {
    const at = e.clientX - e.currentTarget.getBoundingClientRect().left;
    const i = Math.round(
      ((at - PAD.left) / (right - PAD.left)) * (values.length - 1),
    );
    setPicked(Math.max(0, Math.min(values.length - 1, i || 0)));
  }

  return (
    <>
      <svg
        ref={svg}
        role="img"
        aria-label={text.chartLabel}
        tabIndex={0}
        onPointerMove={pick}
        onPointerDown={pick}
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
                  className={v === low ? "chart-grid chart-base" : "chart-grid"}
                  x1={PAD.left}
                  x2={right}
                  y1={y(v)}
                  y2={y(v)}
                />
                <text x={PAD.left - 10} y={y(v) + 4.5} textAnchor="end">
                  {v}
                </text>
              </g>
            ))}
            {days.map(({ i, label }) => (
              <g key={i}>
                <line
                  className="chart-grid chart-base"
                  x1={x(i)}
                  x2={x(i)}
                  y1={floor}
                  y2={floor + 6}
                />
                <text
                  x={x(i)}
                  y={height - 8}
                  textAnchor={i ? "middle" : "start"}
                >
                  {label}
                </text>
              </g>
            ))}
            <path
              className="chart-line"
              d={`M${values.map((v, i) => `${x(i)} ${y(v)}`).join("L")}`}
            />
            <circle
              className="chart-best-dot"
              cx={x(best)}
              cy={y(values[best])}
              r={6}
            />
            <text
              className="chart-best"
              x={x(best)}
              // Below the dot, unless that would run into the dates.
              y={y(values[best]) + (y(values[best]) > floor - 14 ? -14 : 25)}
              textAnchor={
                x(best) > width - 90
                  ? "end"
                  : x(best) < PAD.left + 60
                    ? "start"
                    : "middle"
              }
            >
              {fill(text.best, { time: formatTime(times[best].durationMs) })}
            </text>
            {picked !== null && (
              <>
                <line
                  className="chart-aim"
                  x1={pickedX}
                  x2={pickedX}
                  y1={PAD.top}
                  y2={floor}
                />
                <circle
                  className="chart-aim-dot"
                  cx={pickedX}
                  cy={pickedY}
                  r={6}
                />
              </>
            )}
          </>
        )}
      </svg>
      {picked !== null && (
        <div ref={tip} className="chart-tip">
          <strong>{formatTime(times[picked].durationMs)}</strong>
          {fill(text.point, {
            n: firstNumber + picked,
            date: day(times[picked].createdAt),
          })}
          {picked > 0 && (
            <>
              <br />
              {changeText(
                text,
                times[picked].durationMs - times[picked - 1].durationMs,
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}
