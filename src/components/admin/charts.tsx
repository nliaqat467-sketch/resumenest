"use client";

import { useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { fmtCompact, fmtDay } from "./format";

/**
 * Lightweight interactive SVG charts (no chart library needed).
 * Hover, tap or use the arrow keys to read exact values.
 */

interface Point {
  day: string;
  value: number;
}

export function AreaChart({
  data,
  label,
  format = (v) => fmtCompact(v),
  color = "#a855f7",
  height = 200,
}: {
  data: Point[];
  label: string;
  format?: (value: number) => string;
  color?: string;
  height?: number;
}) {
  const id = useId().replace(/:/g, "");
  const ref = useRef<SVGSVGElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const width = 600;
  const pad = { top: 16, right: 8, bottom: 26, left: 8 };
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const points = useMemo(
    () =>
      data.map((d, i) => ({
        x: pad.left + (data.length <= 1 ? 0 : (i / (data.length - 1)) * (width - pad.left - pad.right)),
        y: pad.top + (1 - d.value / max) * (height - pad.top - pad.bottom),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, max, height],
  );
  const line = points.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area = points.length ? `${line} L${points[points.length - 1].x},${height - pad.bottom} L${points[0].x},${height - pad.bottom} Z` : "";

  const pick = (clientX: number) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box || !data.length) return;
    const x = ((clientX - box.left) / box.width) * width;
    let best = 0;
    points.forEach((p, i) => {
      if (Math.abs(p.x - x) < Math.abs(points[best].x - x)) best = i;
    });
    setActive(best);
  };

  const shown = active !== null ? data[active] : null;
  const ticks = data.length > 1 ? [0, Math.floor((data.length - 1) / 2), data.length - 1] : [0];

  return (
    <figure className="relative">
      <figcaption className="sr-only">
        {label}: {format(total)} in total over {data.length} days.
      </figcaption>
      <div className="mb-1 flex h-6 items-center justify-end text-xs text-white/60" aria-live="polite">
        {shown ? (
          <span>
            <span className="font-semibold text-white">{format(shown.value)}</span> · {fmtDay(shown.day)}
          </span>
        ) : (
          <span>Total {format(total)}</span>
        )}
      </div>
      <svg
        ref={ref}
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-violet-400/60"
        role="img"
        aria-label={`${label} chart. Use left and right arrow keys to read daily values.`}
        tabIndex={0}
        onPointerMove={(e) => pick(e.clientX)}
        onPointerDown={(e) => pick(e.clientX)}
        onPointerLeave={() => setActive(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") setActive((a) => Math.min(data.length - 1, (a ?? -1) + 1));
          if (e.key === "ArrowLeft") setActive((a) => Math.max(0, (a ?? data.length) - 1));
        }}
        onBlur={() => setActive(null)}
      >
        <defs>
          <linearGradient id={`g${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.45" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={pad.left} x2={width - pad.right} y1={pad.top + f * (height - pad.top - pad.bottom)} y2={pad.top + f * (height - pad.top - pad.bottom)} stroke="rgba(255,255,255,0.06)" />
        ))}
        {area ? <path d={area} fill={`url(#g${id})`} /> : null}
        {line ? <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" /> : null}
        {active !== null && points[active] ? (
          <g>
            <line x1={points[active].x} x2={points[active].x} y1={pad.top} y2={height - pad.bottom} stroke="rgba(255,255,255,0.25)" strokeDasharray="3 3" />
            <circle cx={points[active].x} cy={points[active].y} r="5" fill={color} stroke="#0b0618" strokeWidth="2" />
          </g>
        ) : null}
        {ticks.map((i) => (
          <text key={i} x={points[i]?.x ?? 0} y={height - 6} fill="rgba(255,255,255,0.45)" fontSize="11" textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"}>
            {data[i] ? fmtDay(data[i].day) : ""}
          </text>
        ))}
      </svg>
    </figure>
  );
}

export function BarList({ items, format = (v) => fmtCompact(v), empty = "No data yet." }: { items: { label: string; value: number; hint?: string }[]; format?: (value: number) => string; empty?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (!items.length || items.every((i) => i.value === 0)) return <p className="py-6 text-center text-sm text-white/50">{empty}</p>;
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item.label}>
          <div className="mb-1 flex items-center justify-between gap-2 text-sm">
            <span className="truncate text-white/80">{item.label}</span>
            <span className="shrink-0 font-semibold text-white">
              {format(item.value)}
              {item.hint ? <span className="ml-1 text-xs font-normal text-white/45">{item.hint}</span> : null}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/6">
            <div className="h-full rounded-full bg-linear-to-r from-violet-500 to-fuchsia-400" style={{ width: `${Math.max(2, (item.value / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

const donutColors = ["#a855f7", "#38bdf8", "#f472b6", "#34d399", "#fbbf24", "#94a3b8"];
export function Donut({ segments, centerLabel }: { segments: { label: string; value: number }[]; centerLabel: string }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const r = 42;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <svg viewBox="0 0 120 120" className="size-36 shrink-0 -rotate-90" role="img" aria-label={`${centerLabel}: ${segments.map((s) => `${s.label} ${s.value}`).join(", ")}`}>
        <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="14" />
        {total > 0
          ? segments.map((s, i) => {
              const length = (s.value / total) * c;
              const el = <circle key={s.label} cx="60" cy="60" r={r} fill="none" stroke={donutColors[i % donutColors.length]} strokeWidth="14" strokeDasharray={`${length} ${c - length}`} strokeDashoffset={-offset} />;
              offset += length;
              return el;
            })
          : null}
        <text x="60" y="64" textAnchor="middle" fill="white" fontSize="18" fontWeight="700" transform="rotate(90 60 60)">
          {fmtCompact(total)}
        </text>
      </svg>
      <ul className="w-full space-y-1.5">
        {segments.map((s, i) => (
          <li key={s.label} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2 text-white/75">
              <span className={cn("size-2.5 rounded-full")} style={{ background: donutColors[i % donutColors.length] }} aria-hidden="true" />
              {s.label}
            </span>
            <span className="font-semibold text-white">
              {fmtCompact(s.value)}
              <span className="ml-1 text-xs font-normal text-white/45">{total ? Math.round((s.value / total) * 100) : 0}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
