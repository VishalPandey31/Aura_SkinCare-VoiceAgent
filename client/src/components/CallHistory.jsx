import React, { useEffect, useState } from 'react';
import { History, Download, Clock, Code2, ShieldCheck, UserCheck, FileText } from 'lucide-react';
import { downloadCallsPdfReport } from '../utils/exportPdf';

export function CallHistory({ calls, orders = [], initialSelectedId, dark = true }) {
  const [selectedId, setSelectedId] = useState(initialSelectedId || calls[0]?.call_id || null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [detailTab, setDetailTab] = useState('transcript'); // transcript | summary
  const [showRawJson, setShowRawJson] = useState(false);

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
    }
  }, [initialSelectedId]);

  const orderMap = new Map(orders.map((o) => [o.orderId, o.customer]));

  const filteredCalls = calls.filter((c) => {
    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'RESOLVED') return c.resolution_status === 'RESOLVED';
    if (statusFilter === 'HANDED_OFF') return c.handed_off_to_human || c.resolution_status === 'HANDED_OFF';
    return c.resolution_status !== 'RESOLVED' && !c.handed_off_to_human;
  });

  const selectedCall =
    filteredCalls.find((c) => c.call_id === selectedId) || filteredCalls[0] || calls[0] || null;

  const cardBg = dark
    ? 'bg-[#120e24]/95 border-white/10 text-white'
    : 'bg-white border-slate-200 text-slate-900';

  const boxCls = dark ? 'bg-[#090714] border-white/10' : 'bg-slate-50 border-slate-200';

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

  if (calls.length === 0) {
    return (
      <div className={`border rounded-2xl shadow-xl p-12 text-center ${cardBg}`}>
        <History className="w-10 h-10 text-slate-500 mx-auto mb-3" />
        <h3 className="text-base font-semibold">No Call Records Yet</h3>
        <p className="text-sm text-slate-400 mt-1">
          Complete a call in <strong>Live Agent</strong> to inspect transcripts and structured call records here.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left Call History Table */}
      <div className={`lg:col-span-7 border rounded-2xl shadow-xl p-5 space-y-4 ${cardBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#e8b873]/15 border border-[#e8b873]/30 flex items-center justify-center text-[#f3cb89]">
              <History className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold">Call History</h2>
              <p className="text-xs text-slate-400">View all past conversations and their outcomes</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={`rounded-xl border px-3 py-1.5 text-xs ${boxCls}`}
            >
              <option value="ALL">All Calls</option>
              <option value="RESOLVED">Resolved</option>
              <option value="HANDED_OFF">Handed Off</option>
              <option value="UNRESOLVED">Unresolved</option>
            </select>
            <button
              type="button"
              onClick={() =>
                downloadCallsPdfReport({
                  calls: filteredCalls,
                  orders,
                  filterLabel: statusFilter === 'ALL' ? 'All Calls' : statusFilter
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#f3cb89] to-[#dfad6b] text-[#1a1325] text-xs font-semibold shadow hover:opacity-95 transition"
              title="Download formatted PDF report"
            >
              <FileText className="w-3.5 h-3.5" />
              PDF
            </button>
            <a
              href={`/api/calls/export.csv?status=${encodeURIComponent(statusFilter)}`}
              download={`aura-skincare-calls-${statusFilter.toLowerCase()}.csv`}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition ${
                dark ? 'border-white/10 bg-white/5 hover:bg-white/10 text-slate-300' : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
              title="Download filtered calls CSV"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </a>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className={`border-b ${dark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                <th className="py-2.5 pr-3 font-medium">Date &amp; Time</th>
                <th className="py-2.5 pr-3 font-medium">Customer</th>
                <th className="py-2.5 pr-3 font-medium">Issue</th>
                <th className="py-2.5 pr-3 font-medium">Status</th>
                <th className="py-2.5 pr-3 font-medium">Duration</th>
                <th className="py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${dark ? 'divide-white/5' : 'divide-slate-100'}`}>
              {filteredCalls.map((c) => {
                const active = selectedCall?.call_id === c.call_id;
                const customerName =
                  c.handoff?.customer ||
                  (c.order_id && orderMap.get(c.order_id)) ||
                  (c.customer_verified ? 'Verified Caller' : 'Guest Caller');
                const dateLabel = c.created_at
                  ? new Date(c.created_at).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })
                  : c.call_id;
                const isResolved = c.resolution_status === 'RESOLVED';
                const isHandoff = c.handed_off_to_human || c.resolution_status === 'HANDED_OFF';
                return (
                  <tr
                    key={c.call_id}
                    className={
                      active
                        ? dark
                          ? 'bg-violet-600/15'
                          : 'bg-violet-50'
                        : dark
                          ? 'hover:bg-white/[0.03]'
                          : 'hover:bg-slate-50'
                    }
                  >
                    <td className="py-3 pr-3 text-slate-300 whitespace-nowrap">{dateLabel}</td>
                    <td className="py-3 pr-3 font-medium whitespace-nowrap">{customerName}</td>
                    <td className="py-3 pr-3 text-slate-300 whitespace-nowrap">{formatIntent(c.customer_intent)}</td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 font-medium ${
                          isResolved ? 'text-emerald-400' : isHandoff ? 'text-amber-300' : 'text-rose-400'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isResolved ? 'bg-emerald-400' : isHandoff ? 'bg-amber-300' : 'bg-rose-400'
                          }`}
                        />
                        {isResolved ? 'Resolved' : isHandoff ? 'Handed Off' : 'Unresolved'}
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-slate-400 whitespace-nowrap">
                      {formatDuration(c.duration_seconds)}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedId(c.call_id)}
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
      </div>

      {/* Right Call Details Drawer */}
      {selectedCall && (
        <div className={`lg:col-span-5 border rounded-2xl shadow-xl p-5 space-y-4 ${cardBg}`}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold">Call Details</h3>
              <p className="text-[11px] text-slate-400 font-mono">
                {selectedCall.call_id} · {selectedCall.language}
              </p>
            </div>
            <div className={`grid grid-cols-2 rounded-xl border p-1 ${boxCls}`}>
              <button
                type="button"
                onClick={() => setDetailTab('transcript')}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                  detailTab === 'transcript' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Transcript
              </button>
              <button
                type="button"
                onClick={() => setDetailTab('summary')}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                  detailTab === 'summary' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Summary
              </button>
            </div>
          </div>

          {detailTab === 'transcript' ? (
            <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
              {(selectedCall.transcript || []).length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No spoken turns recorded.</p>
              ) : (
                selectedCall.transcript.map((t, i) => (
                  <div key={i} className={`p-3 rounded-xl border text-xs space-y-1 ${boxCls}`}>
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className={`font-semibold ${t.role === 'aria' ? 'text-[#f3cb89]' : 'text-sky-400'}`}>
                        {t.role === 'aria' ? 'Aria:' : 'Customer:'}
                      </span>
                      <div className="flex items-center gap-2">
                        {typeof t.responseTimeMs === 'number' && (
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                            <Clock className="w-3 h-3" />
                            {(t.responseTimeMs / 1000).toFixed(2)}s
                          </span>
                        )}
                        <span>{new Date(t.timestamp).toLocaleTimeString()}</span>
                      </div>
                    </div>
                    <p className={dark ? 'text-slate-200' : 'text-slate-800'}>{t.text}</p>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {selectedCall.handoff && (
                <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs text-amber-100 space-y-1">
                  <div className="font-semibold flex items-center gap-1.5 text-amber-300">
                    <UserCheck className="w-3.5 h-3.5" />
                    Human Handoff
                  </div>
                  <div>Customer: {selectedCall.handoff.customer} · Order: {selectedCall.handoff.order_id || 'N/A'}</div>
                  <div>Reason: {selectedCall.handoff.reason}</div>
                  <div>Summary: {selectedCall.handoff.summary}</div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className={`p-2.5 rounded-xl border ${boxCls}`}>
                  <div className="text-[11px] text-slate-400">Intent</div>
                  <div className="font-semibold mt-0.5">{selectedCall.customer_intent}</div>
                </div>
                <div className={`p-2.5 rounded-xl border ${boxCls}`}>
                  <div className="text-[11px] text-slate-400">Order ID</div>
                  <div className="font-mono font-semibold text-[#f3cb89] mt-0.5">
                    {selectedCall.order_id || 'None'}
                  </div>
                </div>
                <div className={`p-2.5 rounded-xl border ${boxCls}`}>
                  <div className="text-[11px] text-slate-400">Verified</div>
                  <div className="font-semibold mt-0.5 flex items-center gap-1">
                    {selectedCall.customer_verified ? (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Yes</span>
                      </>
                    ) : (
                      <span className="text-slate-400">No</span>
                    )}
                  </div>
                </div>
                <div className={`p-2.5 rounded-xl border ${boxCls}`}>
                  <div className="text-[11px] text-slate-400">Sentiment</div>
                  <div className="font-semibold mt-0.5">{selectedCall.customer_sentiment}</div>
                </div>
              </div>

              <div className={`p-3 rounded-xl border text-xs space-y-2 ${boxCls}`}>
                <div>
                  <span className="text-[11px] text-slate-400 block">Summary</span>
                  <span>{selectedCall.call_summary}</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/10">
                  <span className="text-[11px] text-slate-400">Tools:</span>
                  {(selectedCall.tools_used || []).length > 0 ? (
                    selectedCall.tools_used.map((tool) => (
                      <span key={tool} className="font-mono text-[10px] px-2 py-0.5 rounded bg-white/5 border border-white/10 text-sky-300">
                        {tool}
                      </span>
                    ))
                  ) : (
                    <span className="text-[11px] text-slate-500">None</span>
                  )}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowRawJson((v) => !v)}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-xl border ${boxCls}`}
                >
                  <Code2 className="w-3.5 h-3.5 text-violet-400" />
                  {showRawJson ? 'Hide Raw JSON' : 'View Raw JSON'}
                </button>
              </div>

              {showRawJson && (
                <pre className="text-[11px] font-mono bg-[#070510] text-slate-200 border border-white/10 rounded-xl p-3 whitespace-pre-wrap break-words">
                  {JSON.stringify(
                    {
                      call_id: selectedCall.call_id,
                      customer_intent: selectedCall.customer_intent,
                      order_id: selectedCall.order_id,
                      customer_verified: selectedCall.customer_verified,
                      resolution_status: selectedCall.resolution_status,
                      tools_used: selectedCall.tools_used,
                      handed_off_to_human: selectedCall.handed_off_to_human,
                      language: selectedCall.language,
                      customer_sentiment: selectedCall.customer_sentiment,
                      voice_settings: selectedCall.voice_settings,
                      call_summary: selectedCall.call_summary
                    },
                    null,
                    2
                  )}
                </pre>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
