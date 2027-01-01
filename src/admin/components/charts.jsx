import React, { useState } from 'react';

// Small hand-drawn SVG charts for the dashboard: no chart library, so the
// admin bundle stays light.

// Trend line for a stat card. `data` is oldest → newest.
export function Sparkline({ data = [], color = '#C27F2C', height = 34, label }) {
  const w = 120;
  const h = height;
  // Scaled to the series' own range, so a slow-moving total still shows its shape.
  const max = Math.max(...data, 0);
  const min = Math.min(...data, max);
  const span = max - min || 1;
  const step = data.length > 1 ? w / (data.length - 1) : w;
  const pts = data.map((v, i) => [i * step, h - 3 - ((v - min) / span) * (h - 8)]);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const area = `${line} L${w} ${h} L0 ${h} Z`;
  const id = `spark-${color.replace('#', '')}`;
  return (
    <svg className="dash-spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label={label}>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {data.length > 1 && <path d={area} fill={`url(#${id})`} />}
      {data.length > 1 && <path d={line} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
    </svg>
  );
}

// Stacked weekly bars with a hover/focus readout.
// series: [{ key, label, color }]; rows: [{ start: Date, [key]: number }]
export function StackedBars({ rows = [], series = [], height }) {
  const [active, setActive] = useState(null);
  const totals = rows.map((r) => series.reduce((s, x) => s + (r[x.key] || 0), 0));
  const rawMax = Math.max(0, ...totals);
  const niceMax = rawMax <= 4 ? 4 : Math.ceil(rawMax / 4) * 4;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(niceMax * f));
  const fmt = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const shown = active ?? rows.length - 1;
  const r = rows[shown];

  return (
    <div className="dash-bars">
      <div className="dash-bars__readout" aria-live="polite">
        {r && (
          <>
            <span className="dash-bars__when">Week of {fmt(r.start)}</span>
            {series.map((s) => (
              <span key={s.key} className="dash-bars__val"><i style={{ background: s.color }} />{s.label} <strong>{r[s.key] || 0}</strong></span>
            ))}
          </>
        )}
      </div>
      <div className="dash-bars__plot" style={height ? { height } : undefined}>
        <div className="dash-bars__grid" aria-hidden="true">
          {ticks.slice().reverse().map((t) => (
            <div key={t} className="dash-bars__gridline"><span>{t}</span></div>
          ))}
        </div>
        <div className="dash-bars__cols" role="list">
          {rows.map((row, i) => (
            <button
              key={i}
              type="button"
              role="listitem"
              className={`dash-bars__col${i === shown ? ' is-active' : ''}`}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              aria-label={`Week of ${fmt(row.start)}: ${series.map((s) => `${row[s.key] || 0} ${s.label.toLowerCase()}`).join(', ')}`}
            >
              <span className="dash-bars__stack" style={{ height: `${niceMax ? (totals[i] / niceMax) * 100 : 0}%` }}>
                {series.map((s) => (row[s.key] ? (
                  <span key={s.key} className="dash-bars__seg" style={{ flexGrow: row[s.key], background: s.color }} />
                ) : null))}
              </span>
              <span className="dash-bars__x">{i % 2 === rows.length % 2 ? fmt(row.start) : ''}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
