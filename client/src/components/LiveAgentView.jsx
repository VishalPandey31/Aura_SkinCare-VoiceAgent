import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Mic,
  MicOff,
  Pause,
  Play,
  Phone,
  PhoneOff,
  Bot,
  User,
  Package,
  AlertTriangle,
  X,
  Clock,
  Send,
  Database,
  RotateCcw,
  UserCheck,
  Loader2,
  Volume2,
  Code2,
  CheckCircle2
} from 'lucide-react';
import { RoyalArchBackdrop } from './AuraArtwork';

function formatTimer(sec) {
  const h = String(Math.floor(sec / 3600)).padStart(2, '0');
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function LiveAgentView({
  callState,
  isCallActive,
  callId,
  callSeconds,
  isMuted,
  onToggleMute,
  isOnHold,
  onToggleHold,
  transcript,
  toolsUsed,
  verifiedOrder,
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
  orders,
  onResetDemoData,
  onStartCall,
  onEndCall,
  onSendTextTurn,
  onBackToDashboard,
  dark = true
}) {
  const [fallbackText, setFallbackText] = useState('');
  const [showSampleOrders, setShowSampleOrders] = useState(false);
  const [showJson, setShowJson] = useState(false);
  const [resettingOrders, setResettingOrders] = useState(false);
  const transcriptBoxRef = useRef(null);

  // Scroll ONLY the inner transcript container, never the page window
  useEffect(() => {
    const el = transcriptBoxRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }, [transcript, handoff, lastRecord]);

  const handleResetOrders = async () => {
    setResettingOrders(true);
    try {
      await onResetDemoData();
    } finally {
      setResettingOrders(false);
    }
  };

  const waveBars = [
    0.25, 0.45, 0.7, 0.5, 0.9, 0.65, 1.0, 0.55, 0.85, 0.4, 0.95, 0.6, 0.8, 0.5, 0.9, 0.45, 0.75, 0.35, 0.65, 0.3
  ];

  const cardBg = dark
    ? 'bg-[#120e24]/95 border-white/10 text-white'
    : 'bg-white border-slate-200 text-slate-900';

  const statusText = isOnHold
    ? 'On Hold'
    : isMuted
      ? 'Mic Muted'
      : isCallActive
        ? userSpeaking
          ? 'Listening to you...'
          : callState === 'Speaking'
            ? 'Speaking...'
            : callState === 'Thinking'
              ? 'Thinking...'
              : silenceStage === 1
                ? 'Still there?'
                : 'Listening...'
        : isTestingMic
          ? `Mic ${Math.round(micLevel * 100)}%`
          : 'Ready to Call';

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Royal Arch Voice Stage */}
        <div
          className={`lg:col-span-6 rounded-2xl border p-5 relative overflow-hidden flex flex-col justify-between min-h-[540px] ${cardBg}`}
        >
          {dark && <RoyalArchBackdrop />}

          {/* Top Bar */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onBackToDashboard}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition ${
                dark
                  ? 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-200'
                  : 'bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Dashboard
            </button>

            <div className="flex items-center gap-2">
              {callId && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/10 text-slate-300">
                  {callId}
                </span>
              )}
              <button
                type="button"
                onClick={() => setShowSampleOrders((s) => !s)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-[#e8b873]/40 bg-[#e8b873]/10 text-[#f3cb89] text-[11px] font-medium hover:bg-[#e8b873]/20 transition"
              >
                <Database className="w-3 h-3" />
                Sample Orders
              </button>
            </div>
          </div>

          {/* Center Portrait Stage */}
          <div className="relative z-10 flex flex-col items-center justify-center my-4">
            <div className="relative">
              {isCallActive && !isOnHold && (
                <span className="absolute -inset-3 rounded-full bg-fuchsia-500/25 animate-pulse-ring" />
              )}
              <div className="w-32 h-32 rounded-full p-[3px] bg-gradient-to-tr from-[#f3cb89] via-fuchsia-500 to-violet-500 shadow-2xl shadow-purple-700/40">
                <img
                  src="/images/aria-portrait.jpg"
                  alt="Aria AI Support Agent"
                  className="w-full h-full rounded-full object-cover object-top"
                />
              </div>
            </div>

            <h2 className="text-2xl font-bold mt-4 tracking-tight">Aria</h2>
            <p className={`text-xs ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Your AI Voice Agent</p>

            {/* Status Pill */}
            <div className="mt-3">
              <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full text-xs font-semibold bg-[#e8b873]/20 border border-[#e8b873]/40 text-[#fde9c9]">
                {callState === 'Thinking' && <Loader2 className="w-3 h-3 animate-spin" />}
                {statusText}
              </span>
            </div>

            {/* Waveform */}
            <div className="flex items-center justify-center gap-1 h-10 mt-4 w-full max-w-xs">
              {waveBars.map((m, idx) => {
                const energy = isTestingMic
                  ? micLevel
                  : isCallActive && !isOnHold
                    ? callState === 'Speaking'
                      ? 0.85
                      : Math.max(0.18, micLevel)
                    : 0.14;
                const h = Math.min(100, Math.max(14, Math.round(energy * 100 * m)));
                return (
                  <span
                    key={idx}
                    className="w-1.5 rounded-full bg-gradient-to-t from-violet-600 via-fuchsia-400 to-[#f3cb89] transition-all duration-75"
                    style={{ height: `${h}%`, opacity: isCallActive || isTestingMic ? 0.95 : 0.35 }}
                  />
                );
              })}
            </div>

            {/* Call Timer */}
            <div className="mt-2 font-mono text-lg font-semibold tracking-wider tabular-nums text-slate-200">
              {formatTimer(callSeconds)}
            </div>
          </div>

          {/* Bottom Controls: Mute / Hold / Start or End Call */}
          <div className="relative z-10 space-y-3">
            <div className="flex items-center justify-center gap-5">
              <button
                type="button"
                onClick={onToggleMute}
                disabled={!isCallActive}
                className="flex flex-col items-center gap-1 group disabled:opacity-40"
              >
                <span
                  className={`w-12 h-12 rounded-full border flex items-center justify-center transition ${
                    isMuted
                      ? 'bg-amber-500/25 border-amber-400 text-amber-300'
                      : 'bg-white/10 border-white/15 hover:bg-white/20 text-white'
                  }`}
                >
                  {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </span>
                <span className="text-[11px] text-slate-400">{isMuted ? 'Unmute' : 'Mute'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleHold}
                disabled={!isCallActive}
                className="flex flex-col items-center gap-1 group disabled:opacity-40"
              >
                <span
                  className={`w-12 h-12 rounded-full border flex items-center justify-center transition ${
                    isOnHold
                      ? 'bg-violet-500/30 border-violet-400 text-violet-200'
                      : 'bg-white/10 border-white/15 hover:bg-white/20 text-white'
                  }`}
                >
                  {isOnHold ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
                </span>
                <span className="text-[11px] text-slate-400">{isOnHold ? 'Resume' : 'Hold'}</span>
              </button>

              {!isCallActive ? (
                <button
                  type="button"
                  onClick={onStartCall}
                  disabled={callState === 'Connecting'}
                  className="flex flex-col items-center gap-1"
                >
                  <span className="w-12 h-12 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white flex items-center justify-center shadow-lg shadow-emerald-600/35 transition">
                    {callState === 'Connecting' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Phone className="w-5 h-5" />}
                  </span>
                  <span className="text-[11px] text-emerald-300 font-medium">Start Call</span>
                </button>
              ) : (
                <button type="button" onClick={onEndCall} className="flex flex-col items-center gap-1">
                  <span className="w-12 h-12 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-lg shadow-rose-600/35 transition">
                    <PhoneOff className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] text-rose-300 font-medium">End Call</span>
                </button>
              )}
            </div>

            {/* Mic selector + Test Mic + Live Level */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px]">
              <div className="flex items-center gap-2">
                <Volume2 className="w-3.5 h-3.5 text-slate-400" />
                {microphones && microphones.length > 0 && (
                  <select
                    value={selectedMicId}
                    onChange={(e) => onSelectMic(e.target.value)}
                    disabled={isCallActive}
                    className={`rounded-lg border px-2 py-1 text-[11px] max-w-[190px] truncate disabled:opacity-60 ${
                      dark ? 'bg-[#090714] border-white/10 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <option value="">Default Microphone</option>
                    {microphones.map((m, i) => (
                      <option key={m.deviceId || i} value={m.deviceId}>
                        {m.label || `Microphone ${i + 1}`}
                      </option>
                    ))}
                  </select>
                )}
                {!isCallActive && (
                  <button
                    type="button"
                    onClick={onToggleMicTest}
                    className={`px-2 py-1 rounded-lg border font-medium ${
                      isTestingMic
                        ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {isTestingMic ? 'Stop Mic' : 'Test Mic'}
                  </button>
                )}
              </div>
              <span className="font-mono text-slate-400">
                Mic: {Math.round(micLevel * 100)}%{isCallActive ? ` · VAD: ${Math.round(vadProb * 100)}%` : ''}
              </span>
            </div>
          </div>
        </div>

        {/* Right Stage: Live Transcript + Order Details */}
        <div className={`lg:col-span-6 rounded-2xl border p-5 flex flex-col justify-between space-y-3.5 ${cardBg}`}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Live Transcript</h3>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                isCallActive
                  ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-300'
                  : 'bg-white/5 border-white/10 text-slate-400'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isCallActive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
              {isCallActive ? 'Live Call' : 'Standby'}
            </span>
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200 flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              <button type="button" onClick={onDismissError} className="text-rose-300 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Scrollable Transcript Box (self-contained scroll!) */}
          <div
            ref={transcriptBoxRef}
            className={`flex-1 h-[310px] max-h-[340px] overflow-y-auto rounded-xl border p-3.5 space-y-3 ${
              dark ? 'bg-[#090714]/80 border-white/10' : 'bg-slate-50 border-slate-200'
            }`}
          >
            {transcript.length === 0 && !isCallActive && !lastRecord && (
              <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-400 px-4">
                Click <strong>Start Call</strong> on the left and speak naturally in English, Hindi, or Hinglish.
              </div>
            )}

            {transcript.map((entry, idx) => {
              const isAria = entry.role === 'aria';
              const ts = new Date(entry.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
              });
              return (
                <div key={idx} className={`flex items-start gap-2.5 ${isAria ? '' : 'justify-end'}`}>
                  {isAria && (
                    <div className="w-7 h-7 rounded-full bg-violet-600/30 border border-violet-400/40 flex items-center justify-center shrink-0 text-violet-300">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs border ${
                      isAria
                        ? dark
                          ? 'bg-[#1b1535] border-violet-500/25 text-slate-100 rounded-tl-sm'
                          : 'bg-white border-slate-200 text-slate-800 rounded-tl-sm'
                        : dark
                          ? 'bg-[#1d223f] border-white/10 text-slate-100 rounded-tr-sm'
                          : 'bg-violet-600 text-white border-violet-600 rounded-tr-sm'
                    }`}
                  >
                    <p className="leading-relaxed">{entry.text}</p>
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400">
                      <span>{ts}</span>
                      {isAria && typeof entry.responseTimeMs === 'number' && (
                        <span className="inline-flex items-center gap-0.5 text-emerald-400 font-medium">
                          <Clock className="w-2.5 h-2.5" />
                          {(entry.responseTimeMs / 1000).toFixed(2)}s
                        </span>
                      )}
                    </div>
                  </div>
                  {!isAria && (
                    <div className="w-7 h-7 rounded-full bg-sky-500/25 border border-sky-400/40 flex items-center justify-center shrink-0 text-sky-300">
                      <User className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>
              );
            })}

            {handoff && (
              <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs text-amber-100 space-y-1">
                <div className="font-semibold text-amber-300 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5" />
                  Human Handoff Summary
                </div>
                <div>Customer: {handoff.customer} · Order: {handoff.order_id || 'N/A'}</div>
                <div>Reason: {handoff.reason}</div>
                <div>Summary: {handoff.summary}</div>
              </div>
            )}

            {!isCallActive && lastRecord && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Saved {lastRecord.call_id} ({lastRecord.resolution_status})
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowJson((v) => !v)}
                    className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded border border-white/15 bg-white/5 text-slate-300"
                  >
                    <Code2 className="w-3 h-3" />
                    {showJson ? 'Hide JSON' : 'View JSON'}
                  </button>
                </div>
                <p className="text-slate-300">{lastRecord.call_summary}</p>
                {showJson && (
                  <pre className="text-[10px] font-mono bg-[#070510] p-2.5 rounded-lg whitespace-pre-wrap break-words text-slate-200">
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

          {/* Optional Quick Text Input during Call */}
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
                placeholder="Hands-free voice active — or type here if needed..."
                className={`flex-1 rounded-xl border px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500 ${
                  dark ? 'bg-[#090714] border-white/10 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              />
              <button
                type="submit"
                className="p-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white transition"
                title="Send message"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          )}

          {/* Order Details Card (matches Reference bottom-right of Live Call!) */}
          <div
            className={`rounded-xl border p-3.5 space-y-2 ${
              dark ? 'bg-[#090714]/80 border-white/10' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-[#f3cb89]" />
                Order Details
              </span>
              {toolsUsed.length > 0 && (
                <span className="text-[10px] font-mono text-violet-400">
                  Tools: {toolsUsed.map((t) => t.tool).join(', ')}
                </span>
              )}
            </div>
            {verifiedOrder ? (
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                <div className="text-slate-400">Order ID</div>
                <div className="font-mono font-semibold text-[#f3cb89]">: {verifiedOrder.order_id}</div>
                <div className="text-slate-400">Status</div>
                <div
                  className={`font-semibold ${
                    verifiedOrder.status === 'Cancelled' ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  : {verifiedOrder.status}
                </div>
                <div className="text-slate-400">Customer</div>
                <div>: {verifiedOrder.customer}</div>
              </div>
            ) : (
              <div className="text-xs text-slate-400">
                Ask Aria about an order (e.g. <span className="font-mono text-[#f3cb89]">ORD-101</span>, last 4:{' '}
                <span className="font-mono text-sky-400">4321</span>) — verified order details appear here live.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible Sample Orders Helper */}
      {showSampleOrders && (
        <div className={`rounded-2xl border p-4 shadow-xl space-y-3 ${cardBg}`}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Database className="w-4 h-4 text-[#f3cb89]" />
              Sample Orders for Testing
            </h3>
            <button
              type="button"
              onClick={handleResetOrders}
              disabled={resettingOrders}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition disabled:opacity-60"
            >
              {resettingOrders ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
              Reset demo data
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {(orders || []).map((o) => (
              <div
                key={o.orderId}
                className={`p-3 rounded-xl border ${dark ? 'bg-[#090714] border-white/10' : 'bg-slate-50 border-slate-200'}`}
              >
                <div className="flex items-center justify-between font-mono font-semibold">
                  <span className="text-[#f3cb89]">{o.orderId}</span>
                  <span className={o.status === 'Cancelled' ? 'text-rose-400' : 'text-emerald-400'}>{o.status}</span>
                </div>
                <div className="font-medium mt-1">
                  {o.customer} · <span className="font-mono text-sky-400">*{o.phoneLast4}</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {o.item} (₹{o.value} {o.paymentMethod})
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
