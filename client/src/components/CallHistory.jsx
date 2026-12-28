import React, { useState } from 'react';
import { History, ChevronRight, Wrench, UserCheck, Clock, Code2, CheckCircle2, ShieldCheck } from 'lucide-react';

function StructuredRecordCard({ record }) {
  const [showRawJson, setShowRawJson] = useState(false);

  const jsonPayload = {
    call_id: record.call_id,
    customer_intent: record.customer_intent,
    order_id: record.order_id,
    customer_verified: record.customer_verified,
    resolution_status: record.resolution_status,
    tools_used: record.tools_used,
    handed_off_to_human: record.handed_off_to_human,
    language: record.language,
    customer_sentiment: record.customer_sentiment,
    voice_settings: record.voice_settings,
    call_summary: record.call_summary
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Structured Call Record
        </h4>
        <button
          type="button"
          onClick={() => setShowRawJson((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition"
        >
          <Code2 className="w-3.5 h-3.5 text-aura-600" />
          {showRawJson ? 'Hide Raw JSON' : 'View Raw JSON'}
        </button>
      </div>

      {/* Clean visual summary grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
          <div className="text-[11px] text-slate-400">Intent</div>
          <div className="font-semibold text-slate-900 mt-0.5 truncate">{record.customer_intent}</div>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
          <div className="text-[11px] text-slate-400">Order ID</div>
          <div className="font-mono font-semibold text-slate-900 mt-0.5">{record.order_id || 'None'}</div>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
          <div className="text-[11px] text-slate-400">Verified</div>
          <div className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1">
            {record.customer_verified ? (
              <>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Yes</span>
              </>
            ) : (
              <span className="text-slate-500">No</span>
            )}
          </div>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
          <div className="text-[11px] text-slate-400">Sentiment</div>
          <div className="font-semibold text-slate-900 mt-0.5">{record.customer_sentiment}</div>
        </div>
      </div>

      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
        <div>
          <span className="text-[11px] text-slate-400 block">Summary</span>
          <span className="text-slate-800 font-medium">{record.call_summary}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-200/70">
          <span className="text-[11px] text-slate-500">Tools Used:</span>
          {record.tools_used && record.tools_used.length > 0 ? (
            record.tools_used.map((tool) => (
              <span key={tool} className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-800">
                {tool}
              </span>
            ))
          ) : (
            <span className="text-[11px] text-slate-400">None</span>
          )}
          <span className="text-[11px] text-slate-500 ml-auto">
            Voice: {record.voice_settings?.speed}x · {record.voice_settings?.tone} · {record.voice_settings?.reply_length}
          </span>
        </div>
      </div>

      {showRawJson && (
        <pre className="text-xs font-mono bg-slate-900 text-slate-100 rounded-xl p-4 whitespace-pre-wrap break-words">
          {JSON.stringify(jsonPayload, null, 2)}
        </pre>
      )}
    </div>
  );
}

export function CallHistory({ calls }) {
  const [selectedId, setSelectedId] = useState(calls[0]?.call_id || null);

  const selectedCall = calls.find((c) => c.call_id === selectedId) || calls[0] || null;

  if (calls.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-10 text-center">
        <History className="w-10 h-10 text-slate-300 mx-auto mb-3" />
        <h3 className="text-base font-semibold text-slate-900">No Call Records Yet</h3>
        <p className="text-sm text-slate-500 mt-1">
          Complete a voice call with Aria to inspect transcripts, tools used, and structured call records here.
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
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  {selectedCall.call_id} · {selectedCall.customer_intent}
                  {selectedCall.resolution_status === 'RESOLVED' && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  )}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedCall.created_at ? new Date(selectedCall.created_at).toLocaleString() : ''} ·{' '}
                  {selectedCall.duration_seconds ?? 0}s
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs px-2.5 py-1 rounded-lg font-medium ${
                    selectedCall.resolution_status === 'RESOLVED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : selectedCall.handed_off_to_human
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {selectedCall.resolution_status}
                </span>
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

            <StructuredRecordCard record={selectedCall} />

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
