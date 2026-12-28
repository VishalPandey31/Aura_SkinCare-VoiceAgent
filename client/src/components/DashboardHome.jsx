import React from 'react';
import { PhoneCall, CheckCircle2, XCircle, Users, ArrowRight } from 'lucide-react';
import { CallTrendsChart, IssuesDonutChart } from './Charts';
import { ControlPanel } from './ControlPanel';

export function DashboardHome({
  dashboard,
  calls,
  orders,
  settings,
  voices,
  isCallActive,
  onSettingsChange,
  onResetSettings,
  onOpenCallDetail,
  onNavigate,
  dark = true
}) {
  const totalCalls = dashboard.totalCalls || 0;
  const resolvedCount = dashboard.resolvedCount || 0;
  const cancelledCount = (orders || []).filter((o) => o.status === 'Cancelled').length;
  const handedOffCount = calls.filter((c) => c.handed_off_to_human).length;

  const cardBase = dark
    ? 'bg-[#120e24]/95 border-white/10 text-white'
    : 'bg-white border-slate-200 text-slate-900';

  const orderMap = new Map((orders || []).map((o) => [o.orderId, o.customer]));
  const recentCalls = calls.slice(0, 4);

  const formatIntent = (raw) =>
    String(raw || 'OTHER')
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (ch) => ch.toUpperCase());

  const formatRelative = (iso) => {
    if (!iso) return '—';
    const diffSec = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 60) return `${diffSec}s ago`;
    const mins = Math.round(diffSec / 60);
    if (mins < 60) return `${mins} min ago`;
    const hrs = Math.round(mins / 60);
    return `${hrs}h ago`;
  };

  return (
    <div className="space-y-4">
      {/* 4 Pastel-Tinted KPI Cards matching Reference */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {/* Card 1: Total Calls (Warm Champagne Gold) */}
        <div
          className={`rounded-2xl border p-4 shadow-lg flex items-center gap-3.5 ${
            dark
              ? 'bg-gradient-to-br from-[#e9c89b]/90 to-[#c99e6c]/80 border-[#f3cb89]/40 text-[#1b1329]'
              : 'bg-amber-50 border-amber-200 text-slate-900'
          }`}
        >
          <div className="w-11 h-11 rounded-full bg-[#1b1329]/85 text-[#f3cb89] flex items-center justify-center shrink-0">
            <PhoneCall className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium opacity-80">Total Calls</div>
            <div className="text-2xl font-bold leading-tight tabular-nums">{totalCalls}</div>
            <div className="text-[11px] font-semibold opacity-80">
              {dashboard.avgResponseTimeMs
                ? `Avg ${(dashboard.avgResponseTimeMs / 1000).toFixed(2)}s reply`
                : 'Ready in Chrome'}
            </div>
          </div>
        </div>

        {/* Card 2: Resolved (Mint Sage) */}
        <div
          className={`rounded-2xl border p-4 shadow-lg flex items-center gap-3.5 ${
            dark
              ? 'bg-gradient-to-br from-[#bddfd6]/90 to-[#8ebfb4]/80 border-emerald-300/30 text-[#122420]'
              : 'bg-emerald-50 border-emerald-200 text-slate-900'
          }`}
        >
          <div className="w-11 h-11 rounded-full bg-emerald-700 text-white flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium opacity-80">Resolved</div>
            <div className="text-2xl font-bold leading-tight tabular-nums">{resolvedCount}</div>
            <div className="text-[11px] font-semibold opacity-80">{dashboard.resolvedRate}% resolution</div>
          </div>
        </div>

        {/* Card 3: Cancelled (Rose Blush) */}
        <div
          className={`rounded-2xl border p-4 shadow-lg flex items-center gap-3.5 ${
            dark
              ? 'bg-gradient-to-br from-[#e7b5b9]/90 to-[#c98b92]/80 border-rose-300/30 text-[#281219]'
              : 'bg-rose-50 border-rose-200 text-slate-900'
          }`}
        >
          <div className="w-11 h-11 rounded-full bg-rose-600 text-white flex items-center justify-center shrink-0">
            <XCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium opacity-80">Cancelled</div>
            <div className="text-2xl font-bold leading-tight tabular-nums">{cancelledCount}</div>
            <div className="text-[11px] font-semibold opacity-80">Processing orders only</div>
          </div>
        </div>

        {/* Card 4: Human Transfer (Lavender) */}
        <div
          className={`rounded-2xl border p-4 shadow-lg flex items-center gap-3.5 ${
            dark
              ? 'bg-gradient-to-br from-[#cabee8]/90 to-[#a18ed4]/80 border-violet-300/30 text-[#1b1233]'
              : 'bg-violet-50 border-violet-200 text-slate-900'
          }`}
        >
          <div className="w-11 h-11 rounded-full bg-violet-700 text-white flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium opacity-80">Human Transfer</div>
            <div className="text-2xl font-bold leading-tight tabular-nums">{handedOffCount}</div>
            <div className="text-[11px] font-semibold opacity-80">{dashboard.followUpCount} open follow-up</div>
          </div>
        </div>
      </div>

      {/* Middle Row: Call Trends + Common Issues */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className={`lg:col-span-7 rounded-2xl border p-4 shadow-xl ${cardBase}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <h3 className="text-sm font-semibold">Call Trends</h3>
            <div className="flex items-center gap-4 text-[11px]">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full bg-violet-500" /> Total Calls
              </span>
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded-full bg-[#f2c98a]" /> Resolved
              </span>
            </div>
          </div>
          <CallTrendsChart calls={calls} dark={dark} />
        </div>

        <div className={`lg:col-span-5 rounded-2xl border p-4 shadow-xl flex flex-col justify-between ${cardBase}`}>
          <h3 className="text-sm font-semibold mb-2">Common Issues</h3>
          <IssuesDonutChart topReasons={dashboard.topReasons} totalCalls={totalCalls} dark={dark} />
        </div>
      </div>

      {/* Recent Calls Table */}
      <div className={`rounded-2xl border p-4 shadow-xl ${cardBase}`}>
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-semibold">Recent Calls</h3>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#f3cb89] hover:text-white transition"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentCalls.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400">
            No calls yet. Click <strong>Live Agent</strong> in the sidebar to start talking with Aria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className={`border-b ${dark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                  <th className="py-2 pr-3 font-medium">Customer</th>
                  <th className="py-2 pr-3 font-medium">Issue</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 pr-3 font-medium">Time</th>
                  <th className="py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${dark ? 'divide-white/5' : 'divide-slate-100'}`}>
                {recentCalls.map((c) => {
                  const customerName =
                    c.handoff?.customer ||
                    (c.order_id && orderMap.get(c.order_id)) ||
                    (c.customer_verified ? 'Verified Caller' : 'Guest Caller');
                  const isResolved = c.resolution_status === 'RESOLVED';
                  const isCancelled = c.customer_intent === 'CANCEL_ORDER' && isResolved;
                  const isHandoff = c.handed_off_to_human || c.resolution_status === 'HANDED_OFF';
                  return (
                    <tr key={c.call_id} className={dark ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50'}>
                      <td className="py-2.5 pr-3 font-medium whitespace-nowrap">{customerName}</td>
                      <td className="py-2.5 pr-3 text-slate-300 whitespace-nowrap">{formatIntent(c.customer_intent)}</td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 font-medium ${
                            isCancelled
                              ? 'text-rose-400'
                              : isResolved
                                ? 'text-emerald-400'
                                : isHandoff
                                  ? 'text-amber-300'
                                  : 'text-rose-400'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isCancelled
                                ? 'bg-rose-400'
                                : isResolved
                                  ? 'bg-emerald-400'
                                  : isHandoff
                                    ? 'bg-amber-300'
                                    : 'bg-rose-400'
                            }`}
                          />
                          {isCancelled ? 'Cancelled' : isResolved ? 'Resolved' : isHandoff ? 'Handed Off' : 'Unresolved'}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-400 whitespace-nowrap">{formatRelative(c.created_at)}</td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenCallDetail(c.call_id)}
                          className="px-3 py-1 rounded-lg bg-violet-600/35 hover:bg-violet-600/60 border border-violet-400/30 text-violet-200 text-[11px] font-medium transition"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Horizontal 3-Column Voice Control Panel */}
      <ControlPanel
        settings={settings}
        voices={voices}
        onChange={onSettingsChange}
        onReset={onResetSettings}
        isCallActive={isCallActive}
        dark={dark}
      />
    </div>
  );
}
