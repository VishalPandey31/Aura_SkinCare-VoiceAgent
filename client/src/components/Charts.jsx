import React from 'react';

export function CallTrendsChart({ calls = [], dark = true }) {
  const slots = ['12AM', '6AM', '12PM', '6PM', '12AM'];
  // Group calls into 5 smooth time buckets (or show clean baseline + real calls)
  const buckets = [
    { label: '12AM', total: 0, resolved: 0 },
    { label: '6AM', total: 0, resolved: 0 },
    { label: '12PM', total: 0, resolved: 0 },
    { label: '6PM', total: 0, resolved: 0 },
    { label: '12AM', total: 0, resolved: 0 }
  ];

  for (const c of calls) {
    const d = c.created_at ? new Date(c.created_at) : new Date();
    const hr = d.getHours();
    const bIdx = hr < 5 ? 0 : hr < 11 ? 1 : hr < 16 ? 2 : hr < 21 ? 3 : 4;
    buckets[bIdx].total += 1;
    if (c.resolution_status === 'RESOLVED') {
      buckets[bIdx].resolved += 1;
    }
  }

  const maxVal = Math.max(4, ...buckets.map((b) => b.total));
  const W = 500;
  const H = 175;
  const padL = 32;
  const padR = 16;
  const padT = 22;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toPoints = (key) =>
    buckets.map((b, i) => {
      const x = padL + (i / (buckets.length - 1)) * plotW;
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
  const peakIdx = buckets.reduce((best, b, i) => (b.total >= buckets[best].total ? i : best), 0);
  const peakPt = totalPts[peakIdx];
  const yTicks = [0, Math.round(maxVal / 2), maxVal];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-44 select-none">
      <defs>
        <linearGradient id="aura-trend-violet" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="aura-trend-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f2c98a" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#f2c98a" stopOpacity="0" />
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
              stroke={dark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)'}
              strokeDasharray="3 4"
            />
            <text x={padL - 8} y={y + 3.5} textAnchor="end" fontSize="9.5" fill={dark ? '#94a3b8' : '#64748b'}>
              {val}
            </text>
          </g>
        );
      })}

      <path
        d={`${smoothPath(totalPts)} L ${W - padR} ${padT + plotH} L ${padL} ${padT + plotH} Z`}
        fill="url(#aura-trend-violet)"
      />
      <path
        d={`${smoothPath(resolvedPts)} L ${W - padR} ${padT + plotH} L ${padL} ${padT + plotH} Z`}
        fill="url(#aura-trend-gold)"
      />

      <path d={smoothPath(totalPts)} fill="none" stroke="#8b5cf6" strokeWidth="2.4" />
      <path d={smoothPath(resolvedPts)} fill="none" stroke="#f2c98a" strokeWidth="2.2" />

      {/* Peak Highlight Tooltip Pill */}
      {calls.length > 0 && (
        <g>
          <line
            x1={peakPt[0]}
            y1={peakPt[1]}
            x2={peakPt[0]}
            y2={padT + plotH}
            stroke="#f2c98a"
            strokeOpacity="0.35"
            strokeDasharray="3 3"
          />
          <circle cx={peakPt[0]} cy={peakPt[1]} r="4.5" fill="#f2c98a" stroke="#120e24" strokeWidth="2" />
          <rect x={peakPt[0] - 26} y={Math.max(2, peakPt[1] - 23)} width="52" height="17" rx="6" fill="#231c3f" stroke="rgba(242,201,138,0.4)" />
          <text
            x={peakPt[0]}
            y={Math.max(13, peakPt[1] - 12)}
            textAnchor="middle"
            fontSize="9"
            fontWeight="600"
            fill="#fde9c9"
          >
            {peakPt[2]} calls
          </text>
        </g>
      )}

      {slots.map((lbl, i) => {
        const x = padL + (i / (slots.length - 1)) * plotW;
        return (
          <text key={i} x={x} y={H - 6} textAnchor="middle" fontSize="9.5" fill={dark ? '#94a3b8' : '#64748b'}>
            {lbl}
          </text>
        );
      })}
    </svg>
  );
}

const DONUT_COLORS = ['#8b5cf6', '#e8b873', '#38bdf8', '#94a3b8'];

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
  const r = 44;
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
      <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke={dark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}
            strokeWidth="15"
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
                  strokeWidth="15"
                  strokeDasharray={`${dash} ${c - dash}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += dash;
              return seg;
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className={`text-lg font-bold leading-none ${dark ? 'text-white' : 'text-slate-900'}`}>
            {totalCalls > 0 ? `${topPct}%` : '0%'}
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
              <span className={`font-semibold tabular-nums ${dark ? 'text-white' : 'text-slate-900'}`}>{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ResolutionDonut({ rate = 0, dark = true }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  const dash = (Math.min(100, Math.max(0, rate)) / 100) * c;

  return (
    <div className="relative w-32 h-32 mx-auto flex items-center justify-center">
      <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
        <defs>
          <linearGradient id="res-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
        </defs>
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={dark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}
          strokeWidth="14"
        />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="url(#res-ring)"
          strokeWidth="14"
          strokeDasharray={`${dash} ${c - dash}`}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-2xl font-bold ${dark ? 'text-white' : 'text-slate-900'}`}>{rate}%</span>
      </div>
    </div>
  );
}

export function IssueDistributionBars({ topReasons = [], totalCalls = 0, dark = true }) {
  const items =
    topReasons.length > 0
      ? topReasons.slice(0, 4)
      : [
          { intent: 'ORDER_STATUS', count: 0 },
          { intent: 'CANCEL_ORDER', count: 0 },
          { intent: 'RETURN_QUERY', count: 0 },
          { intent: 'OTHER', count: 0 }
        ];
  const sum = Math.max(1, totalCalls);

  const formatLabel = (raw) =>
    raw
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (ch) => ch.toUpperCase());

  return (
    <div className="grid grid-cols-4 gap-3 items-end h-36 pt-5">
      {items.map((item) => {
        const pct = totalCalls > 0 ? Math.round((item.count / sum) * 100) : 0;
        const barHeight = Math.max(14, pct);
        return (
          <div key={item.intent} className="flex flex-col items-center h-full justify-end gap-1.5">
            <span className={`text-[11px] font-semibold ${dark ? 'text-slate-200' : 'text-slate-700'}`}>
              {pct}%
            </span>
            <div className="w-full max-w-[38px] flex-1 flex items-end">
              <div
                className="w-full rounded-t-xl bg-gradient-to-b from-violet-500 via-purple-500 to-[#f2c98a] transition-all duration-500"
                style={{ height: `${barHeight}%` }}
              />
            </div>
            <span className="text-[10px] text-slate-400 text-center leading-tight line-clamp-2 h-6">
              {formatLabel(item.intent)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
