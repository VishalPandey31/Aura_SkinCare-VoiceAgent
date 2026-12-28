import React, { useEffect, useState } from 'react';
import { History, ChevronRight, Wrench, UserCheck, Clock, Code2, CheckCircle2, ShieldCheck } from 'lucide-react';

function StructuredRecordCard({ record, dark }) {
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

  const boxCls = dark ? 'bg-[#0b0e1e] border-white/10' : 'bg-slate-50 border-slate-200';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Structured Call Record
        </h4>
        <button
          type="button"
          onClick={() => setShowRawJson((v) => !v)}
          className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg border transition ${
            dark ? 'border-white/10 bg-white/5 hover:bg-white/10 text-slate-200' : 'border-slate-200 bg-slate-50 text-slate-700'
          }`}
        >
          <Code2 className="w-3.5 h-3.5 text-violet-400" />
          {showRawJson ? 'Hide Raw JSON' : 'View Raw JSON'}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
        <div className={`p-2.5 rounded-xl border ${boxCls}`}>
          <div className="text-[11px] text-slate-400">Intent</div>
          <div className="font-semibold mt-0.5 truncate">{record.customer_intent}</div>
        </div>
        <div className={`p-2.5 rounded-xl border ${boxCls}`}>
          <div className="text-[11px] text-slate-400">Order ID</div>
          <div className="font-mono font-semibold text-violet-400 mt-0.5">{record.order_id || 'None'}</div>
        </div>
        <div className={`p-2.5 rounded-xl border ${boxCls}`}>
          <div className="text-[11px] text-slate-400">Verified</div>
          <div className="font-semibold mt-0.5 flex items-center gap-1">
            {record.customer_verified ? (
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
          <div className="font-semibold mt-0.5">{record.customer_sentiment}</div>
        </div>
      </div>

      <div className={`p-3 rounded-xl border text-xs space-y-2 ${boxCls}`}>
        <div>
          <span className="text-[11px] text-slate-400 block">Summary</span>
          <span className="font-medium">{record.call_summary}</span>
        </div>
        <div className={`flex flex-wrap items-center gap-2 pt-1.5 border-t ${dark ? 'border-white/10' : 'border-slate-200'}`}>
          <span className="text-[11px] text-slate-400">Tools Used:</span>
          {record.tools_used && record.tools_used.length > 0 ? (
            record.tools_used.map((tool) => (
              <span
                key={tool}
                className={`font-mono text-[11px] px-2 py-0.5 rounded-md border ${
                  dark ? 'bg-white/5 border-white/10 text-sky-300' : 'bg-white border-slate-200 text-slate-800'
                }`}
              >
                {tool}
              </span>
            ))
          ) : (
            <span className="text-[11px] text-slate-500">None</span>
          )}
          <span className="text-[11px] text-slate-400 ml-auto">
            Voice: {record.voice_settings?.speed}x · {record.voice_settings?.tone} · {record.voice_settings?.reply_length}
          </span>
        </div>
      </div>

      {showRawJson && (
        <pre className="text-xs font-mono bg-[#070914] text-slate-100 border border-white/10 rounded-xl p-4 whitespace-pre-wrap break-words">
          {JSON.stringify(jsonPayload, null, 2)}
        </pre>
      )}
    </div>
  );
}

export function CallHistory({ calls, initialSelectedId, dark = true }) {
  const [selectedId, setSelectedId] = useState(initialSelectedId || calls[0]?.call_id || null);

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
    }
  }, [initialSelectedId]);

  const selectedCall = calls.find((c) => c.call_id === selectedId) || calls[0] || null;
  const cardBg = dark
    ? 'bg-[#12162e]/90 border-white/10 text-white'
    : 'bg-white border-slate-200 text-slate-900';

  if (calls.length === 0) {
    return (
      <div className={`border rounded-2xl shadow-xl p-10 text-center ${cardBg}`}>
        <History className="w-10 h-10 text-slate-500 mx-auto mb-3" />
        <h3 className="text-base font-semibold">No Call Records Yet</h3>
        <p className="text-sm text-slate-400 mt-1">
          Complete a voice call with Aria to inspect transcripts, tools used, and structured call records here.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className={`lg:col-span-4 border rounded-2xl shadow-xl overflow-hidden ${cardBg}`}>
        <div className={`p-4 border-b flex items-center justify-between ${dark ? 'border-white/10' : 'border-slate-200'}`}>
          <h3 className="text-sm font-semibold">Past Calls ({calls.length})</h3>
          <span className="text-xs text-slate-400">Saved across refresh</span>
        </div>
        <div className={`divide-y max-h-[620px] overflow-y-auto ${dark ? 'divide-white/5' : 'divide-slate-100'}`}>
          {calls.map((c) => {
            const active = selectedCall?.call_id === c.call_id;
            return (
              <button
                key={c.call_id}
                type="button"
                onClick={() => setSelectedId(c.call_id)}
                className={`w-full text-left p-4 flex items-center justify-between gap-3 transition ${
                  active
                    ? dark
                      ? 'bg-violet-600/15'
                      : 'bg-violet-50'
                    : dark
                      ? 'hover:bg-white/[0.03]'
                      : 'hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-violet-400">{c.call_id}</span>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                        c.resolution_status === 'RESOLVED'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : c.handed_off_to_human
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {c.resolution_status}
                    </span>
                  </div>
                  <p className={`text-xs truncate mt-1 ${dark ? 'text-slate-300' : 'text-slate-600'}`}>{c.call_summary}</p>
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

      {selectedCall && (
        <div className="lg:col-span-8 space-y-5">
          <div className={`border rounded-2xl shadow-xl p-5 space-y-4 ${cardBg}`}>
            <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-3 ${dark ? 'border-white/10' : 'border-slate-200'}`}>
              <div>
                <h3 className="text-base font-semibold flex items-center gap-2">
                  {selectedCall.call_id} · {selectedCall.customer_intent}
                  {selectedCall.resolution_status === 'RESOLVED' && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  )}
                </h3>
                <p className="text-xs text-slate-400">
                  {selectedCall.created_at ? new Date(selectedCall.created_at).toLocaleString() : ''} ·{' '}
                  {selectedCall.duration_seconds ?? 0}s
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs px-2.5 py-1 rounded-lg font-medium ${
                    selectedCall.resolution_status === 'RESOLVED'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : selectedCall.handed_off_to_human
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {selectedCall.resolution_status}
                </span>
                <span className="text-xs bg-violet-500/20 text-violet-300 px-2.5 py-1 rounded-lg font-medium">
                  {selectedCall.language}
                </span>
              </div>
            </div>

            {selectedCall.handoff && (
              <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs text-amber-100 space-y-1">
                <div className="font-semibold flex items-center gap-1.5 text-amber-300">
                  <UserCheck className="w-3.5 h-3.5" />
                  Human Handoff Summary
                </div>
                <div>Customer: {selectedCall.handoff.customer} · Order: {selectedCall.handoff.order_id || 'N/A'}</div>
                <div>Reason: {selectedCall.handoff.reason}</div>
                <div>Summary: {selectedCall.handoff.summary}</div>
              </div>
            )}

            <StructuredRecordCard record={selectedCall} dark={dark} />

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5" />
                Timestamped Transcript
              </h4>
              <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                {(selectedCall.transcript || []).map((t, i) => (
                  <div
                    key={i}
                    className={`p-3 rounded-xl border text-xs ${
                      dark ? 'bg-[#0b0e1e] border-white/10' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                      <span className={`font-semibold ${t.role === 'aria' ? 'text-violet-400' : 'text-sky-400'}`}>
                        {t.role === 'aria' ? 'Aria' : 'Customer'}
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
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
