import React, { useState } from 'react';
import {
  BarChart3,
  Clock,
  MessageSquare,
  PhoneForwarded,
  Timer,
  Workflow,
  Send,
  Loader2,
  Download,
  Check,
  FileText
} from 'lucide-react';
import { ResolutionDonut, IssueDistributionBars } from './Charts';
import { downloadCallsPdfReport } from '../utils/exportPdf';

export function ManagerDashboard({
  dashboard,
  calls = [],
  n8nConfigured,
  onTestN8n,
  onClearN8nLogs,
  onResolveFollowUp,
  dark = true
}) {
  const [range, setRange] = useState('30D');
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [resolvingId, setResolvingId] = useState(null);

  const handleTest = async () => {
    setTestingWebhook(true);
    try {
      await onTestN8n();
    } finally {
      setTestingWebhook(false);
    }
  };

  const handleResolve = async (callId) => {
    setResolvingId(callId);
    try {
      await onResolveFollowUp(callId);
    } finally {
      setResolvingId(null);
    }
  };

  const totalSec = calls.reduce((acc, c) => acc + Number(c.duration_seconds || 0), 0);
  const avgSec = calls.length > 0 ? Math.round(totalSec / calls.length) : 0;
  const formatDur = (s) => {
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return m > 0 ? `${m}m ${rem}s` : `${rem}s`;
  };

  const totalQueries = calls.reduce(
    (acc, c) => acc + (c.transcript || []).filter((t) => t.role === 'customer').length,
    0
  );
  const handoffCount = calls.filter((c) => c.handed_off_to_human).length;
  const handoffRate = calls.length > 0 ? ((handoffCount / calls.length) * 100).toFixed(1) : '0.0';

  const cardBg = dark
    ? 'bg-[#120e24]/95 border-white/10 text-white'
    : 'bg-white border-slate-200 text-slate-900';
  const boxCls = dark ? 'bg-[#090714] border-white/10' : 'bg-slate-50 border-slate-200';

  return (
    <div className="space-y-5">
      {/* Main Analytics Panel matching Reference Image 7 */}
      <div className={`border rounded-2xl shadow-xl p-5 space-y-5 ${cardBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#e8b873]/15 border border-[#e8b873]/30 flex items-center justify-center text-[#f3cb89]">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold">Analytics</h2>
              <p className="text-xs text-slate-400">Track performance and get valuable insights</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className={`inline-flex rounded-xl border p-1 ${boxCls}`}>
              {['7D', '30D', '90D'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                    range === r ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => downloadCallsPdfReport({ calls, filterLabel: `Analytics ${range}` })}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#f3cb89] to-[#dfad6b] text-[#1a1325] transition hover:opacity-95"
            >
              <FileText className="w-3.5 h-3.5" />
              Export PDF
            </button>
            <a
              href="/api/calls/export.csv"
              download="aura-skincare-calls.csv"
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white transition"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Resolution Rate Donut */}
          <div className={`lg:col-span-3 rounded-2xl border p-5 flex flex-col justify-center items-center text-center ${boxCls}`}>
            <ResolutionDonut rate={dashboard.resolvedRate || 0} dark={dark} />
            <div className="text-sm font-semibold mt-3">Resolution Rate</div>
            <div className="text-xs text-emerald-400 mt-0.5">
              {dashboard.resolvedCount} of {dashboard.totalCalls} calls resolved
            </div>
          </div>

          {/* 4 Metric Rows */}
          <div className={`lg:col-span-4 rounded-2xl border p-4 flex flex-col justify-between space-y-2.5 ${boxCls}`}>
            <div className="flex items-center justify-between py-2 border-b border-white/10 text-xs">
              <span className="flex items-center gap-2 text-slate-300">
                <Clock className="w-4 h-4 text-violet-400" />
                Avg Call Duration
              </span>
              <span className="font-semibold text-sm tabular-nums">{formatDur(avgSec)}</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-white/10 text-xs">
              <span className="flex items-center gap-2 text-slate-300">
                <Timer className="w-4 h-4 text-sky-400" />
                Avg Response Time
              </span>
              <span className="font-semibold text-sm tabular-nums">
                {dashboard.avgResponseTimeMs ? `${(dashboard.avgResponseTimeMs / 1000).toFixed(2)}s` : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-white/10 text-xs">
              <span className="flex items-center gap-2 text-slate-300">
                <MessageSquare className="w-4 h-4 text-[#f3cb89]" />
                Total Queries
              </span>
              <span className="font-semibold text-sm tabular-nums">{totalQueries}</span>
            </div>
            <div className="flex items-center justify-between py-2 text-xs">
              <span className="flex items-center gap-2 text-slate-300">
                <PhoneForwarded className="w-4 h-4 text-rose-400" />
                Human Transfer Rate
              </span>
              <span className="font-semibold text-sm tabular-nums">{handoffRate}%</span>
            </div>
          </div>

          {/* Issue Distribution Bar Chart */}
          <div className={`lg:col-span-5 rounded-2xl border p-4 flex flex-col justify-between ${boxCls}`}>
            <h3 className="text-xs font-semibold text-slate-300">Issue Distribution</h3>
            <IssueDistributionBars topReasons={dashboard.topReasons} totalCalls={dashboard.totalCalls} dark={dark} />
          </div>
        </div>
      </div>

      {/* Follow-ups + n8n Sync */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={`border rounded-2xl p-5 shadow-xl space-y-4 ${cardBg}`}>
          <h3 className="text-sm font-semibold">Calls Needing Follow-up</h3>
          {(!dashboard.followUpCalls || dashboard.followUpCalls.length === 0) ? (
            <p className="text-xs text-slate-400">
              No open follow-up tickets. Human handoffs appear here with one-click resolution.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[260px] overflow-y-auto">
              {dashboard.followUpCalls.map((c) => (
                <div key={c.call_id} className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-amber-200">
                      {c.call_id} {c.order_id ? `· ${c.order_id}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleResolve(c.call_id)}
                      disabled={resolvingId === c.call_id}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white font-semibold transition disabled:opacity-60"
                    >
                      {resolvingId === c.call_id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                      Mark Resolved
                    </button>
                  </div>
                  <p className="text-amber-200 font-medium">{c.handoff?.reason || c.customer_intent}</p>
                  <p className="text-amber-100/80">{c.handoff?.summary || c.call_summary}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={`border rounded-2xl p-5 shadow-xl space-y-4 ${cardBg}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-violet-500/20 text-violet-300 flex items-center justify-center">
                <Workflow className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">n8n Automation Sync</h3>
                <p className="text-xs text-slate-400">
                  {n8nConfigured ? 'Connected to n8n Cloud Webhook' : 'Standalone mode'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {dashboard.n8nLogs?.length > 0 && onClearN8nLogs && (
                <button
                  type="button"
                  onClick={onClearN8nLogs}
                  className={`text-xs font-medium px-3 py-1.5 rounded-xl border transition ${boxCls}`}
                >
                  Clear Logs
                </button>
              )}
              <button
                type="button"
                onClick={handleTest}
                disabled={testingWebhook}
                className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl border transition ${boxCls}`}
              >
                {testingWebhook ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                Test n8n Webhook
              </button>
            </div>
          </div>

          {(!dashboard.n8nLogs || dashboard.n8nLogs.length === 0) ? (
            <p className="text-xs text-slate-400">
              Webhook events (`call_completed`, `human_handoff`, `order_cancelled`) appear here.
            </p>
          ) : (
            <div className={`divide-y max-h-[210px] overflow-y-auto ${dark ? 'divide-white/5' : 'divide-slate-100'}`}>
              {dashboard.n8nLogs.map((log) => (
                <div key={log.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <span className="font-mono font-semibold text-[#f3cb89]">{log.event}</span>
                    <span className="text-slate-400 ml-2">{log.summary}</span>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                      log.status === 'delivered' || log.status === 'received'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : log.status === 'failed'
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {log.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
