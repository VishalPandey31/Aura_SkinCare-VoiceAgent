import React from 'react';

export function MiniSparkline({ data = [2, 4, 3, 6, 5, 8, 7], color = '#8b5cf6', id = 'sp' }) {
  const max = Math.max(1, ...data);
  const min = Math.min(...data);
  const span = Math.max(1, max - min);
  const w = 110;
  const h = 42;

  const pts = data.map((v, i) => {
    const x = (i / Math.max(1, data.length - 1)) * w;
    const y = h - 4 - ((v - min) / span) * (h - 10);
    return [x, y];
  });

  const pathD = pts
    .map((p, idx) => (idx === 0 ? `M ${p[0].toFixed(1)} ${p[1].toFixed(1)}` : `L ${p[0].toFixed(1)} ${p[1].toFixed(1)}`))
    .join(' ');
  const areaD = `${pathD} L ${w} ${h} L 0 ${h} Z`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-24 h-11 overflow-visible">
      <defs>
        <linearGradient id={`grad-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.45" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaD} fill={`url(#grad-${id})`} />
      <path d={pathD} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CallTrendsChart({ calls = [], dark = true }) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const dayBuckets = days.map((label, idx) => ({ label, idx, total: 0, resolved: 0, unresolved: 0 }));

  for (const c of calls) {
    const d = c.created_at ? new Date(c.created_at) : new Date();
    const jsDay = d.getDay(); // 0=Sun..6=Sat
    const monIdx = jsDay === 0 ? 6 : jsDay - 1;
    dayBuckets[monIdx].total += 1;
    if (c.resolution_status === 'RESOLVED') {
      dayBuckets[monIdx].resolved += 1;
    } else {
      dayBuckets[monIdx].unresolved += 1;
    }
  }

  const maxVal = Math.max(5, ...dayBuckets.map((b) => b.total));
  const W = 520;
  const H = 185;
  const padL = 34;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toPoints = (key) =>
    dayBuckets.map((b, i) => {
      const x = padL + (i / 6) * plotW;
      const y = padT + plotH - (b[key] / maxVal) * plotH;
      return [x, y, b[key]];
    });

  const smoothPath = (pts) => {
    if (pts.length === 0) return '';
    let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const cx = (x0 + x1) / 2;
      d += ` C ${cx.toFixed(1)} ${y0.toFixed(1)}, ${cx.toFixed(1)} ${y1.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`;
    }
    return d;
  };

  const totalPts = toPoints('total');
  const resolvedPts = toPoints('resolved');
  const unresolvedPts = toPoints('unresolved');

  const yTicks = [0, Math.round(maxVal / 2), maxVal];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-48 select-none">
      <defs>
        <linearGradient id="trend-total-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="trend-res-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#34d399" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
        </linearGradient>
      </defs>

      {yTicks.map((val, i) => {
        const y = padT + plotH - (val / maxVal) * plotH;
        return (
          <g key={i}>
            <line
              x1={padL}
              y1={y}
              x2={W - padR}
              y2={y}
              stroke={dark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.08)'}
              strokeDasharray="4 4"
            />
            <text
              x={padL - 8}
              y={y + 4}
              textAnchor="end"
              fontSize="10"
              fill={dark ? '#94a3b8' : '#64748b'}
            >
              {val}
            </text>
          </g>
        );
      })}

      {/* Areas */}
      <path
        d={`${smoothPath(totalPts)} L ${W - padR} ${padT + plotH} L ${padL} ${padT + plotH} Z`}
        fill="url(#trend-total-fill)"
      />
      <path
        d={`${smoothPath(resolvedPts)} L ${W - padR} ${padT + plotH} L ${padL} ${padT + plotH} Z`}
        fill="url(#trend-res-fill)"
      />

      {/* Lines */}
      <path d={smoothPath(totalPts)} fill="none" stroke="#38bdf8" strokeWidth="2.4" />
      <path d={smoothPath(resolvedPts)} fill="none" stroke="#34d399" strokeWidth="2.4" />
      <path d={smoothPath(unresolvedPts)} fill="none" stroke="#f43f5e" strokeWidth="2" />

      {/* Dots & X labels */}
      {dayBuckets.map((b, i) => {
        const x = padL + (i / 6) * plotW;
        return (
          <g key={b.label}>
            <circle cx={totalPts[i][0]} cy={totalPts[i][1]} r="3" fill="#38bdf8" />
            <circle cx={resolvedPts[i][0]} cy={resolvedPts[i][1]} r="3" fill="#34d399" />
            <circle cx={unresolvedPts[i][0]} cy={unresolvedPts[i][1]} r="2.5" fill="#f43f5e" />
            <text
              x={x}
              y={H - 6}
              textAnchor="middle"
              fontSize="10.5"
              fill={dark ? '#94a3b8' : '#64748b'}
            >
              {b.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const DONUT_COLORS = ['#38bdf8', '#34d399', '#a855f7', '#f59e0b'];

export function IssuesDonutChart({ topReasons = [], totalCalls = 0, dark = true }) {
  const items =
    topReasons.length > 0
      ? topReasons.slice(0, 4)
      : [
          { intent: 'ORDER_STATUS', count: 0 },
          { intent: 'CANCEL_ORDER', count: 0 },
          { intent: 'RETURN_QUERY', count: 0 },
          { intent: 'OTHER', count: 0 }
        ];

  const sum = items.reduce((a, b) => a + b.count, 0);
  const r = 46;
  const c = 2 * Math.PI * r;
  let offset = 0;

  const topItem = items[0];
  const topPct = sum > 0 ? Math.round((topItem.count / sum) * 100) : 0;

  const formatLabel = (raw) =>
    raw
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (ch) => ch.toUpperCase());

  return (
    <div className="flex items-center gap-4">
      <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke={dark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}
            strokeWidth="14"
          />
          {sum > 0 &&
            items.map((item, idx) => {
              const frac = item.count / sum;
              const dash = frac * c;
              const seg = (
                <circle
                  key={item.intent}
                  cx="60"
                  cy="60"
                  r={r}
                  fill="none"
                  stroke={DONUT_COLORS[idx % DONUT_COLORS.length]}
                  strokeWidth="14"
                  strokeDasharray={`${dash} ${c - dash}`}
                  strokeDashoffset={-offset}
                  strokeLinecap="butt"
                />
              );
              offset += dash;
              return seg;
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
          <span className={`text-lg font-bold leading-none ${dark ? 'text-white' : 'text-slate-900'}`}>
            {totalCalls > 0 ? `${topPct}%` : '0%'}
          </span>
          <span className={`text-[10px] mt-1 leading-tight truncate max-w-[74px] ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
            {totalCalls > 0 ? formatLabel(topItem.intent) : 'No calls'}
          </span>
        </div>
      </div>

      <div className="flex-1 space-y-2 min-w-0">
        {items.map((item, idx) => {
          const pct = sum > 0 ? Math.round((item.count / sum) * 100) : 0;
          return (
            <div key={item.intent} className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                />
                <span className={`truncate ${dark ? 'text-slate-300' : 'text-slate-700'}`}>
                  {formatLabel(item.intent)}
                </span>
              </div>
              <span className={`font-semibold tabular-nums ${dark ? 'text-white' : 'text-slate-900'}`}>
                {pct}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
