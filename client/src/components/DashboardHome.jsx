import React from 'react';
import {
  PhoneCall,
  CheckCircle2,
  AlertCircle,
  Users,
  Eye,
  Phone,
  PhoneOff,
  History,
  BarChart3,
  FileDown,
  Zap,
  ArrowRight
} from 'lucide-react';
import { MiniSparkline, CallTrendsChart, IssuesDonutChart } from './Charts';

export function DashboardHome({
  dashboard,
  calls,
  orders,
  isCallActive,
  onStartCall,
  onEndCall,
  onOpenCallDetail,
  onNavigate,
  dark = true
}) {
  const totalCalls = dashboard.totalCalls || 0;
  const resolvedCount = dashboard.resolvedCount || 0;
  const handedOffCount = calls.filter((c) => c.handed_off_to_human).length;
  const unresolvedCount = Math.max(0, totalCalls - resolvedCount - handedOffCount);

  const cardBase = dark
    ? 'bg-[#12162e]/90 border-white/10 text-white'
    : 'bg-white border-slate-200 text-slate-900';

  const orderMap = new Map((orders || []).map((o) => [o.orderId, o.customer]));

  const recentCalls = calls.slice(0, 5);

  const formatDuration = (sec) => {
    const s = Number(sec || 0);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return m > 0 ? `${m}m ${rem}s` : `${rem}s`;
  };

  const formatIntent = (raw) =>
    String(raw || 'OTHER')
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (ch) => ch.toUpperCase());

  return (
    <div className="space-y-4">
      {/* 4 Gradient KPI Sparkline Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div
          className={`rounded-2xl border p-4 shadow-lg relative overflow-hidden ${
            dark
              ? 'bg-gradient-to-br from-[#1d1b4b]/90 via-[#151836] to-[#12162e] border-violet-500/20 text-white'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-600/25 border border-violet-400/30 flex items-center justify-center text-violet-300">
                <PhoneCall className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-bold leading-none tabular-nums">{totalCalls}</div>
                <div className={`text-xs mt-1 ${dark ? 'text-slate-300' : 'text-slate-600'}`}>Total Calls</div>
                <div className="text-[11px] text-emerald-400 font-medium mt-0.5">
                  {dashboard.avgResponseTimeMs
                    ? `Avg ${(dashboard.avgResponseTimeMs / 1000).toFixed(2)}s latency`
                    : 'Live voice ready'}
                </div>
              </div>
            </div>
            <MiniSparkline data={[1, 3, 2, 5, 4, 7, Math.max(2, totalCalls)]} color="#38bdf8" id="tot" />
          </div>
        </div>

        <div
          className={`rounded-2xl border p-4 shadow-lg relative overflow-hidden ${
            dark
              ? 'bg-gradient-to-br from-[#0f2f2b]/90 via-[#12202d] to-[#12162e] border-emerald-500/20 text-white'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-bold leading-none tabular-nums">{resolvedCount}</div>
                <div className={`text-xs mt-1 ${dark ? 'text-slate-300' : 'text-slate-600'}`}>Resolved</div>
                <div className="text-[11px] text-emerald-400 font-medium mt-0.5">{dashboard.resolvedRate}% rate</div>
              </div>
            </div>
            <MiniSparkline data={[1, 2, 3, 4, 4, 6, Math.max(1, resolvedCount)]} color="#34d399" id="res" />
          </div>
        </div>

        <div
          className={`rounded-2xl border p-4 shadow-lg relative overflow-hidden ${
            dark
              ? 'bg-gradient-to-br from-[#341625]/90 via-[#22162d] to-[#12162e] border-rose-500/20 text-white'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-400/30 flex items-center justify-center text-rose-300">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-bold leading-none tabular-nums">{unresolvedCount}</div>
                <div className={`text-xs mt-1 ${dark ? 'text-slate-300' : 'text-slate-600'}`}>Unresolved</div>
                <div className="text-[11px] text-rose-400 font-medium mt-0.5">
                  {dashboard.followUpCount} open follow-ups
                </div>
              </div>
            </div>
            <MiniSparkline data={[1, 1, 2, 1, 2, 1, Math.max(1, unresolvedCount)]} color="#fb7185" id="unres" />
          </div>
        </div>

        <div
          className={`rounded-2xl border p-4 shadow-lg relative overflow-hidden ${
            dark
              ? 'bg-gradient-to-br from-[#332214]/90 via-[#211b2a] to-[#12162e] border-amber-500/20 text-white'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-300">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-bold leading-none tabular-nums">{handedOffCount}</div>
                <div className={`text-xs mt-1 ${dark ? 'text-slate-300' : 'text-slate-600'}`}>Transferred to Human</div>
                <div className="text-[11px] text-amber-400 font-medium mt-0.5">Escalation queue</div>
              </div>
            </div>
            <MiniSparkline data={[0, 1, 1, 2, 1, 2, Math.max(1, handedOffCount)]} color="#fbbf24" id="hand" />
          </div>
        </div>
      </div>

      {/* Middle Row: Call Trends + Most Common Issues */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className={`xl:col-span-7 rounded-2xl border p-4 shadow-lg ${cardBase}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-violet-400" />
              <h3 className="text-sm font-semibold">Call Trends</h3>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1.5 text-sky-400">
                <span className="w-2 h-2 rounded-full bg-sky-400" /> Total
              </span>
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400" /> Resolved
              </span>
              <span className="flex items-center gap-1.5 text-rose-400">
                <span className="w-2 h-2 rounded-full bg-rose-400" /> Unresolved
              </span>
            </div>
          </div>
          <CallTrendsChart calls={calls} dark={dark} />
        </div>

        <div className={`xl:col-span-5 rounded-2xl border p-4 shadow-lg flex flex-col justify-between ${cardBase}`}>
          <h3 className="text-sm font-semibold mb-3">Most Common Issues</h3>
          <IssuesDonutChart topReasons={dashboard.topReasons} totalCalls={totalCalls} dark={dark} />
        </div>
      </div>

      {/* Recent Call History Table */}
      <div className={`rounded-2xl border p-4 shadow-lg ${cardBase}`}>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-violet-400" />
            <h3 className="text-sm font-semibold">Recent Call History</h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="inline-flex items-center gap-1 text-xs font-medium text-violet-400 hover:text-violet-300"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentCalls.length === 0 ? (
          <div className={`py-8 text-center text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
            No calls recorded yet. Click <strong>Start Call</strong> on the Live AI Agent panel to test Aria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className={`border-b ${dark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                  <th className="py-2 pr-3 font-medium">Time</th>
                  <th className="py-2 pr-3 font-medium">Customer</th>
                  <th className="py-2 pr-3 font-medium">Order ID</th>
                  <th className="py-2 pr-3 font-medium">Issue</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 pr-3 font-medium">Duration</th>
                  <th className="py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${dark ? 'divide-white/5' : 'divide-slate-100'}`}>
                {recentCalls.map((c) => {
                  const customerName =
                    c.handoff?.customer ||
                    (c.order_id && orderMap.get(c.order_id)) ||
                    (c.customer_verified ? 'Verified Caller' : 'Guest Caller');
                  const timeStr = c.created_at
                    ? new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : '—';
                  const isResolved = c.resolution_status === 'RESOLVED';
                  const isHandoff = c.handed_off_to_human || c.resolution_status === 'HANDED_OFF';
                  return (
                    <tr
                      key={c.call_id}
                      className={dark ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50'}
                    >
                      <td className={`py-2.5 pr-3 whitespace-nowrap ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
                        {timeStr}
                      </td>
                      <td className="py-2.5 pr-3 font-medium whitespace-nowrap">{customerName}</td>
                      <td className="py-2.5 pr-3 font-mono text-violet-400 whitespace-nowrap">
                        {c.order_id || '—'}
                      </td>
                      <td className={`py-2.5 pr-3 whitespace-nowrap ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
                        {formatIntent(c.customer_intent)}
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                            isResolved ? 'text-emerald-400' : isHandoff ? 'text-amber-400' : 'text-rose-400'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isResolved ? 'bg-emerald-400' : isHandoff ? 'bg-amber-400' : 'bg-rose-400'
                            }`}
                          />
                          {isResolved ? 'Resolved' : isHandoff ? 'Handed Off' : 'Unresolved'}
                        </span>
                      </td>
                      <td className={`py-2.5 pr-3 whitespace-nowrap ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
                        {formatDuration(c.duration_seconds)}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenCallDetail(c.call_id)}
                          className={`p-1.5 rounded-lg border transition ${
                            dark
                              ? 'border-white/10 bg-white/5 hover:bg-white/10 text-slate-300'
                              : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                          }`}
                          title="Inspect transcript & structured record"
                        >
                          <Eye className="w-3.5 h-3.5" />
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

      {/* Quick Actions Bar */}
      <div className={`rounded-2xl border p-4 shadow-lg ${cardBase}`}>
        <div className="flex items-center gap-2 mb-3">
          <Zap className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-semibold">Quick Actions</h3>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onStartCall}
            disabled={isCallActive}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-lg shadow-violet-600/25 transition disabled:opacity-45"
          >
            <Phone className="w-3.5 h-3.5" />
            Start Call
          </button>
          <button
            type="button"
            onClick={onEndCall}
            disabled={!isCallActive}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-medium transition disabled:opacity-45 ${
              dark
                ? 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-200'
                : 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-800'
            }`}
          >
            <PhoneOff className="w-3.5 h-3.5" />
            End Call
          </button>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-medium transition ${
              dark
                ? 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-200'
                : 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-800'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            View History
          </button>
          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-medium transition ${
              dark
                ? 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-200'
                : 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-800'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            View Analytics
          </button>
          <a
            href="/api/calls/export.csv"
            download="aura-skincare-calls.csv"
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-medium transition ${
              dark
                ? 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-200'
                : 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-800'
            }`}
          >
            <FileDown className="w-3.5 h-3.5" />
            Export Report
          </a>
        </div>
      </div>
    </div>
  );
}
