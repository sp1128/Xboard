import { useMemo, useRef, useState } from 'react';

export interface Series {
  name: string;
  color: string;
  values: number[];
}

interface Props {
  labels: string[];
  series: Series[];
  height?: number;
  format?: (v: number) => string;
}

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / exp;
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return nice * exp;
}

/** 轻量 SVG 折线面积图，带悬停提示。数据量在几百个点以内。 */
export function LineChart({ labels, series, height = 260, format = (v) => String(v) }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const W = 800;
  const H = height;
  const pad = { l: 56, r: 12, t: 12, b: 28 };
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const n = labels.length;

  const max = useMemo(() => niceMax(Math.max(0, ...series.flatMap((s) => s.values))), [series]);
  const x = (i: number) => pad.l + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v: number) => pad.t + ih - (v / max) * ih;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const labelStep = Math.max(1, Math.ceil(n / 8));

  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    if (n === 0) return;
    const i = Math.round(((px - pad.l) / iw) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };

  const tipLeft = hover != null ? (x(hover) / W) * 100 : 0;

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="chart" style={{ height }} onMouseMove={onMove} onMouseLeave={() => setHover(null)} role="img" aria-label="趋势图">
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeDasharray={i === 0 ? undefined : '3 4'} />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--text-3)">
              {format(t)}
            </text>
          </g>
        ))}
        {labels.map((l, i) =>
          (i % labelStep === 0 && n - 1 - i >= labelStep / 2) || i === n - 1 ? (
            <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--text-3)">
              {l.slice(5)}
            </text>
          ) : null,
        )}
        {series.map((s) => {
          if (n === 0) return null;
          const pts = s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
          const area = `${x(0)},${y(0)} ${pts} ${x(n - 1)},${y(0)}`;
          return (
            <g key={s.name}>
              <polygon points={area} fill={s.color} opacity={0.08} />
              <polyline points={pts} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            </g>
          );
        })}
        {hover != null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} stroke="var(--border-strong)" />
            {series.map((s) => (
              <circle key={s.name} cx={x(hover)} cy={y(s.values[hover] ?? 0)} r={4} fill="var(--surface)" stroke={s.color} strokeWidth={2} />
            ))}
          </g>
        )}
      </svg>
      {hover != null && (
        <div className="chart-tip" style={{ left: `${tipLeft}%`, top: 8, transform: `translateX(${tipLeft > 60 ? '-105%' : '5%'})` }}>
          <div className="muted" style={{ marginBottom: 4 }}>{labels[hover]}</div>
          {series.map((s) => (
            <div key={s.name}>
              <span className="legend-dot" style={{ background: s.color }} />
              {s.name}：<b>{format(s.values[hover] ?? 0)}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
