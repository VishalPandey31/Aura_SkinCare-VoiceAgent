import React, { useEffect, useRef } from 'react';
import {
  Phone,
  PhoneOff,
  Mic,
  Volume2,
  Loader2,
  AlertTriangle,
  Wrench,
  UserCheck,
  Clock,
  CheckCircle2,
  X,
  Activity,
  Code2
} from 'lucide-react';

const STATUS_STYLES = {
  Idle: { badge: 'bg-white/10 text-slate-300 border-white/15', dot: 'bg-slate-400', label: 'Ready to Call' },
  Connecting: { badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30', dot: 'bg-amber-400', label: 'Connecting...' },
  Listening: { badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30', dot: 'bg-emerald-400', label: 'Listening' },
  Thinking: { badge: 'bg-sky-500/20 text-sky-300 border-sky-500/30', dot: 'bg-sky-400', label: 'Thinking' },
  Speaking: { badge: 'bg-violet-500/20 text-violet-300 border-violet-500/30', dot: 'bg-violet-400', label: 'Speaking' }
};

function AudioVisualizer({ isCallActive, callState, audioLevel, userSpeaking }) {
  const bars = [0.4, 0.75, 1.0, 0.65, 0.9, 0.55, 0.85, 0.45, 0.7, 0.95, 0.6, 0.5];
  return (
    <div className="flex items-center gap-1 h-7 px-2.5 rounded-xl bg-white/5 border border-white/10">
      <Activity
        className={`w-3.5 h-3.5 mr-1 ${
          callState === 'Speaking'
            ? 'text-violet-400'
            : userSpeaking
              ? 'text-emerald-400'
              : 'text-slate-400'
        }`}
      />
      {bars.map((mult, idx) => {
        const dynamicHeight = !isCallActive
          ? 20
          : callState === 'Speaking'
            ? Math.min(100, Math.round(30 + (Math.sin(Date.now() / 120 + idx) + 1) * 35 * mult))
            : Math.min(100, Math.max(18, Math.round(audioLevel * 100 * mult)));
        return (
          <span
            key={idx}
            className={`w-1 rounded-full transition-all duration-75 ${
              callState === 'Speaking'
                ? 'bg-violet-400'
                : userSpeaking
                  ? 'bg-emerald-400'
                  : isCallActive
                    ? 'bg-sky-400'
                    : 'bg-slate-600'
            }`}
            style={{ height: `${dynamicHeight}%` }}
          />
        );
      })}
    </div>
  );
}

export function CallWorkspace({
  callState,
  isCallActive,
  callId,
  transcript,
  toolsUsed,
  handoff,
  lastRecord,
  error,
  onDismissError,
  userSpeaking,
  silenceStage,
  micLevel,
  vadProb,
  microphones,
  selectedMicId,
  onSelectMic,
  isTestingMic,
  onToggleMicTest,
  providers,
  onStartCall,
  onEndCall,
  onSendTextTurn,
  dark = true
}) {
  const [fallbackText, setFallbackText] = React.useState('');
  const [showPostCallJson, setShowPostCallJson] = React.useState(false);
  const transcriptContainerRef = useRef(null);
  const statusInfo = STATUS_STYLES[callState] || STATUS_STYLES.Idle;

  useEffect(() => {
    const el = transcriptContainerRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }, [transcript, handoff, lastRecord]);

  const missingProviders =
    providers && (!providers.groq || !providers.sarvam)
      ? [
          !providers.groq ? 'GROQ_API_KEY' : null,
          !providers.sarvam ? 'SARVAM_API_KEY' : null
        ].filter(Boolean)
      : [];

  const cardBg = dark
    ? 'bg-[#12162e]/90 border-white/10 text-white'
    : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className={`border rounded-2xl shadow-xl backdrop-blur-md flex flex-col h-full min-h-[600px] ${cardBg}`}>
      {/* Header & Call Controls */}
      <div className={`p-5 border-b flex flex-wrap items-center justify-between gap-4 ${dark ? 'border-white/10' : 'border-slate-200'}`}>
        <div className="flex items-center gap-3.5">
          <div className="relative">
            {isCallActive && (callState === 'Listening' || callState === 'Speaking') && (
              <span
                className={`absolute inset-0 rounded-2xl animate-pulse-ring ${
                  callState === 'Speaking' ? 'bg-violet-500/35' : 'bg-emerald-500/35'
                }`}
              />
            )}
            <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white flex items-center justify-center font-semibold text-lg shadow-lg shadow-violet-600/30">
              A
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg font-semibold">Aria · Aura Skincare</h2>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${
                  dark ? statusInfo.badge : 'bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${statusInfo.dot} ${isCallActive ? 'animate-pulse' : ''}`} />
                {statusInfo.label}
              </span>
              {callId && (
                <span className={`text-xs font-mono px-2 py-0.5 rounded-md ${dark ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                  {callId}
                </span>
              )}
            </div>
            <p className={`text-xs mt-0.5 ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
              {userSpeaking
                ? 'Voice detected — speak naturally'
                : silenceStage === 1 && isCallActive
                  ? 'Checked in once for silence — auto-ending if no reply'
                  : 'Hands-free English, Hindi & Hinglish · Interrupt Aria anytime'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <AudioVisualizer
            isCallActive={isCallActive || isTestingMic}
            callState={callState}
            audioLevel={micLevel}
            userSpeaking={userSpeaking || micLevel > 0.08}
          />
          {!isCallActive ? (
            <button
              type="button"
              onClick={onStartCall}
              disabled={callState === 'Connecting'}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-sm font-semibold shadow-lg shadow-emerald-600/25 transition disabled:opacity-60"
            >
              {callState === 'Connecting' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Phone className="w-4 h-4" />}
              Start Call
            </button>
          ) : (
            <button
              type="button"
              onClick={onEndCall}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold shadow-lg shadow-rose-600/25 transition"
            >
              <PhoneOff className="w-4 h-4" />
              End Call
            </button>
          )}
        </div>
      </div>

      {/* Provider Config / Error Alerts */}
      {missingProviders.length > 0 && (
        <div className="mx-5 mt-4 p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-200">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Missing API Keys on Server:</span> {missingProviders.join(', ')}.
          </div>
        </div>
      )}

      {error && (
        <div className="mx-5 mt-4 p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-start justify-between gap-2.5 text-xs text-rose-200">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={onDismissError} className="text-rose-300 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Live Transcript Area */}
      <div
        ref={transcriptContainerRef}
        className={`flex-1 h-[430px] max-h-[520px] overflow-y-auto p-5 space-y-4 ${dark ? 'bg-[#0b0e1e]/60' : 'bg-slate-50/70'}`}
      >
        {transcript.length === 0 && !isCallActive && !lastRecord && (
          <div className="h-full min-h-[280px] flex flex-col items-center justify-center text-center px-6">
            <div className="w-14 h-14 rounded-2xl bg-violet-600/20 border border-violet-500/30 text-violet-300 flex items-center justify-center mb-3">
              <Mic className="w-7 h-7" />
            </div>
            <h3 className="text-base font-semibold">Click &ldquo;Start Call&rdquo; to speak with Aria</h3>
            <p className={`text-sm max-w-md mt-1 ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
              Ask about Aura Skincare shipping, returns, or an order like <span className="font-mono text-violet-400">ORD-101</span> or{' '}
              <span className="font-mono text-violet-400">ORD-103</span> in English, Hindi, or Hinglish.
            </p>
          </div>
        )}

        {transcript.map((entry, idx) => {
          const isAria = entry.role === 'aria';
          const timeLabel = new Date(entry.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          });
          return (
            <div key={idx} className={`flex ${isAria ? 'justify-start' : 'justify-end'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 border ${
                  isAria
                    ? dark
                      ? 'bg-[#171c3a] border-white/10 text-slate-100 rounded-tl-sm'
                      : 'bg-white border-slate-200 text-slate-800 rounded-tl-sm'
                    : 'bg-gradient-to-r from-violet-600 to-indigo-600 border-violet-400/30 text-white rounded-tr-sm'
                }`}
              >
                <div className="flex items-center flex-wrap gap-2 mb-1 text-[11px]">
                  <span className={`font-semibold ${isAria ? 'text-violet-400' : 'text-violet-100'}`}>
                    {isAria ? 'Aria' : 'Customer'}
                  </span>
                  <span className={isAria ? 'text-slate-400' : 'text-violet-200/80'}>{timeLabel}</span>
                  {isAria && typeof entry.responseTimeMs === 'number' && (
                    <span
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-medium"
                      title={
                        entry.latency
                          ? `STT: ${entry.latency.sttMs}ms | LLM 1st token: ${entry.latency.llmFirstTokenMs}ms | TTS 1st chunk: ${entry.latency.ttsFirstChunkMs}ms`
                          : 'End-of-speech to first audio'
                      }
                    >
                      <Clock className="w-2.5 h-2.5" />
                      {(entry.responseTimeMs / 1000).toFixed(2)}s
                      {entry.latency && (
                        <span className="text-[10px] text-emerald-300/80 ml-1 hidden sm:inline">
                          (STT {(entry.latency.sttMs / 1000).toFixed(2)}s · LLM {(entry.latency.llmFirstTokenMs / 1000).toFixed(2)}s · TTS {(entry.latency.ttsFirstChunkMs / 1000).toFixed(2)}s)
                        </span>
                      )}
                    </span>
                  )}
                </div>
                <p className="text-sm leading-relaxed">{entry.text}</p>
              </div>
            </div>
          );
        })}

        {isCallActive && callState === 'Thinking' && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-sky-500/15 border border-sky-500/30 text-xs font-medium text-sky-300">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Aria is checking &amp; formulating her reply...
            </div>
          </div>
        )}

        {toolsUsed.length > 0 && (
          <div className={`border rounded-xl p-3 space-y-2 ${dark ? 'bg-[#171c3a] border-white/10' : 'bg-white border-slate-200'}`}>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-violet-400">
              <Wrench className="w-3.5 h-3.5" />
              Tools Executed During Call
            </div>
            <div className="space-y-1.5">
              {toolsUsed.map((t, idx) => (
                <div
                  key={idx}
                  className={`text-xs border rounded-lg px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 ${
                    dark ? 'bg-[#0b0e1e] border-white/10' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div>
                    <span className="font-mono font-semibold text-sky-400">{t.tool}</span>
                    <span className="text-slate-400 ml-2 font-mono">{JSON.stringify(t.args)}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                      t.result?.ok ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {t.result?.ok ? 'Success' : 'Refused / Retry'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {handoff && (
          <div className="bg-amber-500/15 border border-amber-500/30 rounded-2xl p-4 space-y-2">
            <div className="flex items-center gap-2 text-amber-300 font-semibold text-sm">
              <UserCheck className="w-4 h-4" />
              Human Handoff Triggered (Simulated)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-amber-100">
              <div><span className="font-semibold">Customer:</span> {handoff.customer}</div>
              <div><span className="font-semibold">Order ID:</span> {handoff.order_id || 'Not specified'}</div>
              <div className="sm:col-span-2"><span className="font-semibold">Reason:</span> {handoff.reason}</div>
              <div className="sm:col-span-2"><span className="font-semibold">Summary:</span> {handoff.summary}</div>
            </div>
          </div>
        )}

        {!isCallActive && lastRecord && (
          <div className={`border rounded-2xl p-4 space-y-3 ${dark ? 'bg-[#171c3a] border-emerald-500/30' : 'bg-white border-emerald-200'}`}>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
                <CheckCircle2 className="w-4 h-4" />
                Call Record Saved ({lastRecord.call_id})
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-medium">
                  {lastRecord.resolution_status}
                </span>
                <button
                  type="button"
                  onClick={() => setShowPostCallJson((v) => !v)}
                  className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-lg border ${
                    dark ? 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10' : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  <Code2 className="w-3 h-3 text-violet-400" />
                  {showPostCallJson ? 'Hide JSON' : 'View JSON'}
                </button>
              </div>
            </div>
            <p className={`text-xs ${dark ? 'text-slate-300' : 'text-slate-700'}`}>{lastRecord.call_summary}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div className={`border rounded-lg px-2.5 py-1.5 ${dark ? 'bg-[#0b0e1e] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <span className="text-slate-400 block">Intent</span>
                <span className="font-semibold">{lastRecord.customer_intent}</span>
              </div>
              <div className={`border rounded-lg px-2.5 py-1.5 ${dark ? 'bg-[#0b0e1e] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <span className="text-slate-400 block">Order</span>
                <span className="font-mono font-semibold text-violet-400">{lastRecord.order_id || 'None'}</span>
              </div>
              <div className={`border rounded-lg px-2.5 py-1.5 ${dark ? 'bg-[#0b0e1e] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <span className="text-slate-400 block">Language</span>
                <span className="font-semibold">{lastRecord.language}</span>
              </div>
              <div className={`border rounded-lg px-2.5 py-1.5 ${dark ? 'bg-[#0b0e1e] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <span className="text-slate-400 block">Sentiment</span>
                <span className="font-semibold">{lastRecord.customer_sentiment}</span>
              </div>
            </div>
            {showPostCallJson && (
              <pre className="text-[11px] font-mono bg-[#070914] text-slate-200 rounded-xl p-3 whitespace-pre-wrap break-words border border-white/10">
                {JSON.stringify(
                  {
                    call_id: lastRecord.call_id,
                    customer_intent: lastRecord.customer_intent,
                    order_id: lastRecord.order_id,
                    customer_verified: lastRecord.customer_verified,
                    resolution_status: lastRecord.resolution_status,
                    tools_used: lastRecord.tools_used,
                    handed_off_to_human: lastRecord.handed_off_to_human,
                    language: lastRecord.language,
                    customer_sentiment: lastRecord.customer_sentiment,
                    voice_settings: lastRecord.voice_settings,
                    call_summary: lastRecord.call_summary
                  },
                  null,
                  2
                )}
              </pre>
            )}
          </div>
        )}
      </div>

      {/* Footer Audio Bar */}
      <div className={`px-5 py-3 border-t rounded-b-2xl space-y-2.5 ${dark ? 'border-white/10' : 'border-slate-200'}`}>
        {isCallActive && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!fallbackText.trim()) return;
              onSendTextTurn(fallbackText);
              setFallbackText('');
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={fallbackText}
              onChange={(e) => setFallbackText(e.target.value)}
              placeholder="Voice-first call active — or type here if testing without mic..."
              className={`flex-1 rounded-xl border px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500 ${
                dark
                  ? 'bg-[#0b0e1e] border-white/10 text-slate-200 placeholder:text-slate-500'
                  : 'bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400'
              }`}
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium transition"
            >
              Send
            </button>
          </form>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-2 flex-wrap">
            <Volume2 className="w-3.5 h-3.5" />
            {microphones && microphones.length > 0 && (
              <select
                value={selectedMicId}
                onChange={(e) => onSelectMic(e.target.value)}
                disabled={isCallActive}
                className={`border rounded-lg px-2 py-1 text-[11px] max-w-[230px] truncate disabled:opacity-60 ${
                  dark ? 'bg-[#0b0e1e] border-white/10 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <option value="">Default Microphone</option>
                {microphones.map((m, idx) => (
                  <option key={m.deviceId || idx} value={m.deviceId}>
                    {m.label || `Microphone ${idx + 1}`}
                  </option>
                ))}
              </select>
            )}
            {!isCallActive && (
              <button
                type="button"
                onClick={onToggleMicTest}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                  isTestingMic
                    ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                    : dark
                      ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      : 'bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                {isTestingMic ? 'Stop Mic Test' : 'Test Mic'}
              </button>
            )}
          </div>
          <div className="font-mono text-[11px]">
            {isCallActive || isTestingMic ? (
              <span className={micLevel > 0.05 ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-medium'}>
                Mic: {Math.round(micLevel * 100)}%
                {isCallActive ? ` · VAD: ${Math.round(vadProb * 100)}%` : ''}
              </span>
            ) : (
              <span>Browser Mic + Speaker</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
