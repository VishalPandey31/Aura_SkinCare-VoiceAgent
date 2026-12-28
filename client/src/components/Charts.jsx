import React from 'react';
import { AuraLotusLogo } from './AuraArtwork';

export function MiniSparkline({ data = [2, 4, 3, 6, 5, 8], color = '#8b5cf6', id = 'kpi' }) {
  const max = Math.max(1, ...data);
  const min = Math.min(...data);
  const span = Math.max(1, max - min);
  const w = 140;
  const h = 34;

  const pts = data.map((v, i) => {
    const x = (i / Math.max(1, data.length - 1)) * w;
    const y = h - 4 - ((v - min) / span) * (h - 10);
    return [x, y];
  });

  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const cx = (x0 + x1) / 2;
    d += ` C ${cx.toFixed(1)} ${y0.toFixed(1)}, ${cx.toFixed(1)} ${y1.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  const area = `${d} L ${w} ${h} L 0 ${h} Z`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-7 overflow-visible pointer-events-none">
      <defs>
        <linearGradient id={`kpi-grad-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#kpi-grad-${id})`} />
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeOpacity="0.65" strokeLinecap="round" />
    </svg>
  );
}

export function CallTrendsChart({ calls = [] }) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const buckets = days.map((label) => ({ label, total: 0 }));

  for (const c of calls) {
    const d = c.created_at ? new Date(c.created_at) : new Date();
    const jsDay = d.getDay();
    const monIdx = jsDay === 0 ? 6 : jsDay - 1;
    buckets[monIdx].total += 1;
  }

  const maxVal = Math.max(5, ...buckets.map((b) => b.total));
  const W = 480;
  const H = 175;
  const padL = 32;
  const padR = 16;
  const padT = 26;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const pts = buckets.map((b, i) => {
    const x = padL + (i / (buckets.length - 1)) * plotW;
    const y = padT + plotH - (b.total / maxVal) * plotH;
    return [x, y, b.total, b.label];
  });

  let pathD = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const cx = (x0 + x1) / 2;
    pathD += ` C ${cx.toFixed(1)} ${y0.toFixed(1)}, ${cx.toFixed(1)} ${y1.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  const areaD = `${pathD} L ${W - padR} ${padT + plotH} L ${padL} ${padT + plotH} Z`;

  const peakIdx = buckets.reduce((best, b, i) => (b.total >= buckets[best].total ? i : best), 0);
  const peakPt = pts[peakIdx];
  const yTicks = [0, Math.round(maxVal / 2), maxVal];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-44 select-none">
      <defs>
        <linearGradient id="plum-line-grad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#a855f7" />
          <stop offset="55%" stopColor="#ec4899" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id="plum-area-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d946ef" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#d946ef" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {yTicks.map((val, i) => {
        const y = padT + plotH - (val / maxVal) * plotH;
        return (
          <g key={i}>
            <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="rgba(255,255,255,0.07)" strokeDasharray="3 4" />
            <text x={padL - 8} y={y + 3.5} textAnchor="end" fontSize="9.5" fill="#9e8da8">
              {val}
            </text>
          </g>
        );
      })}

      <path d={areaD} fill="url(#plum-area-grad)" />
      <path d={pathD} fill="none" stroke="url(#plum-line-grad)" strokeWidth="2.6" strokeLinecap="round" />

      {pts.map((p, idx) => (
        <g key={idx}>
          <circle cx={p[0]} cy={p[1]} r="3.5" fill="#fde6b2" stroke="#9333ea" strokeWidth="1.5" />
          <text x={p[0]} y={H - 6} textAnchor="middle" fontSize="9.5" fill="#9e8da8">
            {p[3]}
          </text>
        </g>
      ))}

      {calls.length > 0 && (
        <g>
          <rect
            x={Math.min(W - 88, Math.max(padL, peakPt[0] - 36))}
            y={Math.max(2, peakPt[1] - 26)}
            width="72"
            height="20"
            rx="7"
            fill="#2b1734"
            stroke="rgba(243,203,137,0.4)"
          />
          <text
            x={Math.min(W - 52, Math.max(padL + 36, peakPt[0]))}
            y={Math.max(15, peakPt[1] - 13)}
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="600"
            fill="#fde9c9"
          >
            {peakPt[2]} calls
          </text>
        </g>
      )}
    </svg>
  );
}

const DONUT_COLORS = ['#9333ea', '#f472b6', '#fbbf24', '#fb923c'];

export function IssuesDonutChart({ topReasons = [], totalCalls = 0 }) {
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
  const r = 42;
  const c = 2 * Math.PI * r;
  let offset = 0;

  const formatLabel = (raw) =>
    raw
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (ch) => ch.toUpperCase());

  return (
    <div className="flex items-center gap-4">
      <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
          <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="15" />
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
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <AuraLotusLogo className="w-7 h-7" />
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
                <span className="truncate text-slate-200">{formatLabel(item.intent)}</span>
              </div>
              <span className="font-semibold tabular-nums text-[#fde9c9]">{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ResolutionDonut({ rate = 0 }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  const dash = (Math.min(100, Math.max(0, rate)) / 100) * c;

  return (
    <div className="relative w-32 h-32 mx-auto flex items-center justify-center">
      <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
        <defs>
          <linearGradient id="res-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#f2c98a" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="14" />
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
        <span className="text-2xl font-bold text-white">{rate}%</span>
      </div>
    </div>
  );
}

export function IssueDistributionBars({ topReasons = [], totalCalls = 0 }) {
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
            <span className="text-[11px] font-semibold text-[#fde9c9]">{pct}%</span>
            <div className="w-full max-w-[38px] flex-1 flex items-end">
              <div
                className="w-full rounded-t-xl bg-gradient-to-b from-fuchsia-500 via-purple-500 to-[#f2c98a] transition-all duration-500"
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
