import React from 'react';
import { Phone, PhoneOff, Mic, Bot, Loader2, Volume2, AlertTriangle, X } from 'lucide-react';

export function LiveAgentCard({
  callState,
  isCallActive,
  callId,
  transcript,
  micLevel,
  vadProb,
  userSpeaking,
  silenceStage,
  microphones,
  selectedMicId,
  onSelectMic,
  isTestingMic,
  onToggleMicTest,
  error,
  onDismissError,
  onStartCall,
  onEndCall,
  dark = true
}) {
  const waveBars = [0.35, 0.7, 0.95, 0.55, 0.85, 0.4, 0.9, 0.65, 1.0, 0.5, 0.8, 0.6, 0.9, 0.45, 0.75, 0.35];
  const latestMessage = transcript[transcript.length - 1];

  const cardBg = dark
    ? 'bg-[#12162e]/90 border-white/10 text-white'
    : 'bg-white border-slate-200 text-slate-900';

  const statusBadge =
    callState === 'Speaking'
      ? 'bg-violet-500/20 text-violet-300 border-violet-400/30'
      : callState === 'Listening'
        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
        : callState === 'Thinking'
          ? 'bg-sky-500/20 text-sky-300 border-sky-400/30'
          : dark
            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
            : 'bg-emerald-50 text-emerald-700 border-emerald-200';

  return (
    <div className={`rounded-2xl border p-4 shadow-xl backdrop-blur-md space-y-3.5 ${cardBg}`}>
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-sm font-semibold">Live AI Agent</span>
          {callId && (
            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${dark ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
              {callId}
            </span>
          )}
        </div>
        <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${statusBadge}`}>
          {isCallActive ? callState : 'Connected'}
        </span>
      </div>

      {/* Glowing Avatar + Side Waveforms */}
      <div className="flex flex-col items-center py-2">
        <div className="flex items-center justify-center gap-3 w-full">
          {/* Left mini wave */}
          <div className="flex items-center gap-1 h-8">
            {waveBars.slice(0, 6).map((m, i) => {
              const h =
                isCallActive && (callState === 'Speaking' || userSpeaking)
                  ? Math.round(25 + m * 70 * (callState === 'Speaking' ? 0.85 : Math.max(0.3, micLevel)))
                  : 22;
              return (
                <span
                  key={i}
                  className="w-1 rounded-full bg-gradient-to-t from-violet-500 to-sky-400 transition-all duration-100"
                  style={{ height: `${Math.min(100, h)}%`, opacity: isCallActive ? 0.9 : 0.35 }}
                />
              );
            })}
          </div>

          {/* Avatar Ring */}
          <div className="relative">
            {isCallActive && (
              <span className="absolute -inset-1.5 rounded-full bg-violet-500/30 animate-pulse-ring" />
            )}
            <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-violet-500 via-indigo-500 to-sky-500 p-[2px] shadow-lg shadow-violet-600/30">
              <div className={`w-full h-full rounded-full flex items-center justify-center ${dark ? 'bg-[#171c3a]' : 'bg-white'}`}>
                <Bot className="w-8 h-8 text-violet-400" />
              </div>
            </div>
          </div>

          {/* Right mini wave */}
          <div className="flex items-center gap-1 h-8">
            {waveBars.slice(6, 12).map((m, i) => {
              const h =
                isCallActive && (callState === 'Speaking' || userSpeaking)
                  ? Math.round(25 + m * 70 * (callState === 'Speaking' ? 0.85 : Math.max(0.3, micLevel)))
                  : 22;
              return (
                <span
                  key={i}
                  className="w-1 rounded-full bg-gradient-to-t from-violet-500 to-sky-400 transition-all duration-100"
                  style={{ height: `${Math.min(100, h)}%`, opacity: isCallActive ? 0.9 : 0.35 }}
                />
              );
            })}
          </div>
        </div>

        <div className="text-center mt-2">
          <div className="text-base font-bold leading-tight">Aria</div>
          <div className={`text-[11px] ${dark ? 'text-slate-400' : 'text-slate-500'}`}>Aura Skincare Support</div>
        </div>

        {/* Status Pill */}
        <div className="mt-2.5">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${
              isCallActive
                ? callState === 'Speaking'
                  ? 'bg-violet-500/20 border-violet-400/40 text-violet-200'
                  : 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                : dark
                  ? 'bg-white/5 border-white/10 text-slate-300'
                  : 'bg-slate-100 border-slate-200 text-slate-700'
            }`}
          >
            {callState === 'Thinking' ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Mic className="w-3 h-3" />
            )}
            {isCallActive
              ? userSpeaking
                ? 'Listening to you...'
                : callState === 'Speaking'
                  ? 'Aria is speaking...'
                  : callState === 'Thinking'
                    ? 'Thinking...'
                    : silenceStage === 1
                      ? 'Checked in — waiting...'
                      : 'Listening...'
              : isTestingMic
                ? `Mic Level: ${Math.round(micLevel * 100)}%`
                : 'Ready to answer calls'}
          </span>
        </div>

        {/* Multicolor full waveform */}
        <div className="flex items-center justify-center gap-1 h-7 mt-3 w-full px-4">
          {waveBars.map((m, idx) => {
            const activeEnergy = isTestingMic
              ? micLevel
              : isCallActive
                ? callState === 'Speaking'
                  ? 0.75
                  : Math.max(0.15, micLevel)
                : 0.14;
            const heightPct = Math.min(100, Math.max(16, Math.round(activeEnergy * 100 * m)));
            return (
              <span
                key={idx}
                className="w-1 rounded-full bg-gradient-to-t from-violet-500 via-fuchsia-400 to-cyan-400 transition-all duration-75"
                style={{ height: `${heightPct}%`, opacity: isCallActive || isTestingMic ? 0.95 : 0.35 }}
              />
            );
          })}
        </div>
      </div>

      {/* Live Error Banner */}
      {error && (
        <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200 flex items-start justify-between gap-2">
          <div className="flex items-start gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={onDismissError} className="text-rose-300 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Latest live line */}
      {latestMessage && (
        <div
          className={`p-2.5 rounded-xl border text-xs ${
            dark ? 'bg-white/5 border-white/10 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}
        >
          <span className="font-semibold text-violet-400 mr-1.5">
            {latestMessage.role === 'aria' ? 'Aria:' : 'You:'}
          </span>
          <span className="line-clamp-2">{latestMessage.text}</span>
        </div>
      )}

      {/* Call Action Controls (Red/Green Call Button + Mic Test) */}
      <div className="flex items-center justify-center gap-3 pt-1">
        {!isCallActive ? (
          <button
            type="button"
            onClick={onStartCall}
            disabled={callState === 'Connecting'}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-sm font-semibold shadow-lg shadow-emerald-600/25 transition disabled:opacity-60"
          >
            {callState === 'Connecting' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Phone className="w-4 h-4" />}
            Start Call
          </button>
        ) : (
          <button
            type="button"
            onClick={onEndCall}
            className="w-11 h-11 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-lg shadow-rose-600/35 transition"
            title="End Call"
          >
            <PhoneOff className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleMicTest}
          disabled={isCallActive}
          className={`px-3 py-2.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition disabled:opacity-50 ${
            isTestingMic
              ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
              : dark
                ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
          }`}
          title="Test Microphone before calling"
        >
          <Volume2 className="w-3.5 h-3.5" />
          {isTestingMic ? 'Stop Mic' : 'Test Mic'}
        </button>
      </div>

      {/* Mic Selector & Real-time telemetry */}
      <div className="space-y-1.5 pt-1 border-t border-white/10">
        {microphones && microphones.length > 0 && (
          <select
            value={selectedMicId}
            onChange={(e) => onSelectMic(e.target.value)}
            disabled={isCallActive}
            className={`w-full rounded-lg border px-2.5 py-1.5 text-[11px] truncate disabled:opacity-60 ${
              dark
                ? 'bg-[#0b0e1e] border-white/10 text-slate-300'
                : 'bg-slate-50 border-slate-200 text-slate-700'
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
        {(isCallActive || isTestingMic) && (
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
            <span>Mic Input: {Math.round(micLevel * 100)}%</span>
            {isCallActive && <span>VAD Speech: {Math.round(vadProb * 100)}%</span>}
          </div>
        )}
      </div>
    </div>
  );
}
