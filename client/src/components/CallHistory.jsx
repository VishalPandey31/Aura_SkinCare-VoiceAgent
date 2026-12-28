import React, { useState } from 'react';
import { History, ChevronRight, Wrench, UserCheck, Clock } from 'lucide-react';

export function CallHistory({ calls }) {
  const [selectedId, setSelectedId] = useState(calls[0]?.call_id || null);

  const selectedCall = calls.find((c) => c.call_id === selectedId) || calls[0] || null;

  if (calls.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-10 text-center">
        <History className="w-10 h-10 text-slate-300 mx-auto mb-3" />
        <h3 className="text-base font-semibold text-slate-900">No Call Records Yet</h3>
        <p className="text-sm text-slate-500 mt-1">
          Complete a voice call with Aria to inspect transcripts, tools used, and structured call JSON here.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left List */}
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">Past Calls ({calls.length})</h3>
          <span className="text-xs text-slate-400">Saved across refresh</span>
        </div>
        <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
          {calls.map((c) => {
            const active = selectedCall?.call_id === c.call_id;
            return (
              <button
                key={c.call_id}
                type="button"
                onClick={() => setSelectedId(c.call_id)}
                className={`w-full text-left p-4 flex items-center justify-between gap-3 transition ${
                  active ? 'bg-aura-50/80' : 'hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-900">{c.call_id}</span>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                        c.resolution_status === 'RESOLVED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : c.handed_off_to_human
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {c.resolution_status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 truncate mt-1">{c.call_summary}</p>
                  <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-2">
                    <span>{c.customer_intent}</span>
                    <span>·</span>
                    <span>{c.language}</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Detail */}
      {selectedCall && (
        <div className="lg:col-span-8 space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {selectedCall.call_id} · {selectedCall.customer_intent}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedCall.created_at ? new Date(selectedCall.created_at).toLocaleString() : ''} ·{' '}
                  {selectedCall.duration_seconds ?? 0}s
                </p>
              </div>
              <div className="flex items-center gap-2">
                {selectedCall.order_id && (
                  <span className="font-mono text-xs bg-slate-100 text-slate-800 px-2.5 py-1 rounded-lg">
                    {selectedCall.order_id}
                  </span>
                )}
                <span className="text-xs bg-aura-100 text-aura-700 px-2.5 py-1 rounded-lg font-medium">
                  {selectedCall.language}
                </span>
              </div>
            </div>

            {selectedCall.handoff && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5" />
                  Human Handoff Summary
                </div>
                <div>
                  Customer: {selectedCall.handoff.customer} · Order: {selectedCall.handoff.order_id || 'N/A'}
                </div>
                <div>Reason: {selectedCall.handoff.reason}</div>
                <div>Summary: {selectedCall.handoff.summary}</div>
              </div>
            )}

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Structured Call Record JSON
              </h4>
              <pre className="text-xs font-mono bg-slate-900 text-slate-100 rounded-xl p-4 overflow-x-auto">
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
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5" />
                Timestamped Transcript
              </h4>
              <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                {(selectedCall.transcript || []).map((t, i) => (
                  <div key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                      <span className="font-semibold text-slate-800">
                        {t.role === 'aria' ? 'Aria' : 'Customer'}
                      </span>
                      <div className="flex items-center gap-2">
                        {typeof t.responseTimeMs === 'number' && (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                            <Clock className="w-3 h-3" />
                            {(t.responseTimeMs / 1000).toFixed(2)}s
                          </span>
                        )}
                        <span>{new Date(t.timestamp).toLocaleTimeString()}</span>
                      </div>
                    </div>
                    <p className="text-slate-800">{t.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
