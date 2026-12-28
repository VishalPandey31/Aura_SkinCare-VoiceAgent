import React from 'react';
import {
  PhoneCall,
  CheckCircle2,
  XCircle,
  Users,
  Play,
  ArrowRight,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  PhoneForwarded,
  Sliders,
  BarChart3,
  FileDown,
  Zap,
  Loader2,
  AlertTriangle,
  X,
  Volume2
} from 'lucide-react';
import { MiniSparkline, CallTrendsChart, IssuesDonutChart } from './Charts';
import { LotusBlossomAccent } from './AuraArtwork';
import { downloadCallsPdfReport } from '../utils/exportPdf';

export function DashboardHome({
  dashboard,
  calls,
  orders,
  voiceCall,
  onOpenCallDetail,
  onNavigate
}) {
  const totalCalls = dashboard.totalCalls || 0;
  const resolvedCount = dashboard.resolvedCount || 0;
  const handedOffCount = calls.filter((c) => c.handed_off_to_human).length;
  const unresolvedCount = Math.max(0, totalCalls - resolvedCount);

  const orderMap = new Map((orders || []).map((o) => [o.orderId, o.customer]));
  const recentCalls = calls.slice(0, 5);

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
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.round(mins / 60);
    return `${hrs}h ago`;
  };

  const waveBars = [0.3, 0.6, 0.9, 0.45, 0.8, 0.55, 1.0, 0.5, 0.85, 0.4, 0.95, 0.6, 0.75, 0.45];

  const {
    callState,
    isCallActive,
    isMuted,
    toggleMute,
    userSpeaking,
    micLevel,
    vadProb,
    microphones,
    selectedMicId,
    setSelectedMicId,
    isTestingMic,
    toggleMicTest,
    error,
    setError,
    startCall,
    endCall,
    transcript
  } = voiceCall;

  const latestLine = transcript[transcript.length - 1];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
      {/* Left 8 Columns: KPIs + Charts + Recent Calls + Brand Spotlight */}
      <div className="xl:col-span-8 space-y-4">
        {/* 4 Frosted-Glass Pastel KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-white/75 backdrop-blur-md border border-white/90 shadow-md p-3.5 text-[#1b1124] flex flex-col justify-between overflow-hidden">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-600 to-purple-500 text-white flex items-center justify-center shadow-sm shrink-0">
                <PhoneCall className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[11px] font-medium text-[#5e4b69]">Total Calls</div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold tabular-nums">{totalCalls}</span>
                  <span className="text-[11px] font-semibold text-emerald-600">
                    {dashboard.avgResponseTimeMs ? `${(dashboard.avgResponseTimeMs / 1000).toFixed(1)}s` : 'Live'}
                  </span>
                </div>
              </div>
            </div>
            <div className="mt-1 -mx-3.5 -mb-3.5">
              <MiniSparkline data={[1, 2, 4, 3, 5, 6, Math.max(2, totalCalls)]} color="#9333ea" id="t" />
            </div>
          </div>

          <div className="rounded-2xl bg-white/75 backdrop-blur-md border border-white/90 shadow-md p-3.5 text-[#1b1124] flex flex-col justify-between overflow-hidden">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[11px] font-medium text-[#5e4b69]">Resolved</div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold tabular-nums">{resolvedCount}</span>
                  <span className="text-[11px] font-semibold text-emerald-600">{dashboard.resolvedRate}%</span>
                </div>
              </div>
            </div>
            <div className="mt-1 -mx-3.5 -mb-3.5">
              <MiniSparkline data={[1, 2, 3, 3, 4, 5, Math.max(1, resolvedCount)]} color="#10b981" id="r" />
            </div>
          </div>

          <div className="rounded-2xl bg-white/75 backdrop-blur-md border border-white/90 shadow-md p-3.5 text-[#1b1124] flex flex-col justify-between overflow-hidden">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-rose-500 to-pink-600 text-white flex items-center justify-center shadow-sm shrink-0">
                <XCircle className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[11px] font-medium text-[#5e4b69]">Unresolved</div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold tabular-nums">{unresolvedCount}</span>
                  <span className="text-[11px] font-semibold text-rose-600">{dashboard.followUpCount} open</span>
                </div>
              </div>
            </div>
            <div className="mt-1 -mx-3.5 -mb-3.5">
              <MiniSparkline data={[2, 1, 2, 1, 2, 1, Math.max(1, unresolvedCount)]} color="#f43f5e" id="u" />
            </div>
          </div>

          <div className="rounded-2xl bg-white/75 backdrop-blur-md border border-white/90 shadow-md p-3.5 text-[#1b1124] flex flex-col justify-between overflow-hidden">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-sm shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[11px] font-medium text-[#5e4b69]">Human Transfer</div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold tabular-nums">{handedOffCount}</span>
                  <span className="text-[11px] font-semibold text-amber-600">Escalated</span>
                </div>
              </div>
            </div>
            <div className="mt-1 -mx-3.5 -mb-3.5">
              <MiniSparkline data={[0, 1, 1, 2, 1, 2, Math.max(1, handedOffCount)]} color="#f59e0b" id="h" />
            </div>
          </div>
        </div>

        {/* Middle Row: Call Analytics + Top Issues (Deep Plum Dark Cards) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-2xl bg-[#180d22] border border-[#f3cb89]/15 text-white p-4 shadow-xl relative overflow-hidden">
            <div className="flex items-center justify-between gap-2 mb-1">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#f3cb89]" />
                Call Analytics
              </h3>
              <span className="text-[11px] px-2.5 py-0.5 rounded-lg bg-white/10 text-slate-300 border border-white/10">
                Last 7 Days
              </span>
            </div>
            <CallTrendsChart calls={calls} />
            <div className="absolute bottom-2 right-3 pointer-events-none opacity-85">
              <LotusBlossomAccent className="w-12 h-10" />
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[#180d22] border border-[#f3cb89]/15 text-white p-4 shadow-xl flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Users className="w-4 h-4 text-pink-400" />
                Top Issues
              </h3>
              <span className="text-[11px] text-slate-400">{totalCalls} calls</span>
            </div>
            <IssuesDonutChart topReasons={dashboard.topReasons} totalCalls={totalCalls} />
          </div>
        </div>

        {/* Bottom Row: Recent Calls Table + Aura Skincare Product Spotlight */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-2xl bg-[#180d22] border border-[#f3cb89]/15 text-white p-4 shadow-xl">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-[#f3cb89]" />
                Recent Calls
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#f3cb89] hover:text-white transition"
              >
                View All <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {recentCalls.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No calls recorded yet. Click <strong>Start Call</strong> on the Live Agent panel!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400">
                      <th className="py-2 pr-2 font-medium">Customer</th>
                      <th className="py-2 pr-2 font-medium">Order</th>
                      <th className="py-2 pr-2 font-medium">Issue</th>
                      <th className="py-2 pr-2 font-medium">Status</th>
                      <th className="py-2 pr-2 font-medium">Time</th>
                      <th className="py-2 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {recentCalls.map((c) => {
                      const customerName =
                        c.handoff?.customer ||
                        (c.order_id && orderMap.get(c.order_id)) ||
                        (c.customer_verified ? 'Verified Caller' : 'Guest Caller');
                      const isResolved = c.resolution_status === 'RESOLVED';
                      const isCancelled = c.customer_intent === 'CANCEL_ORDER' && isResolved;
                      const isHandoff = c.handed_off_to_human || c.resolution_status === 'HANDED_OFF';
                      return (
                        <tr key={c.call_id} className="hover:bg-white/[0.04]">
                          <td className="py-2 pr-2 font-medium whitespace-nowrap">{customerName}</td>
                          <td className="py-2 pr-2 font-mono text-[#f3cb89] whitespace-nowrap">
                            {c.order_id || '—'}
                          </td>
                          <td className="py-2 pr-2 text-slate-300 whitespace-nowrap truncate max-w-[110px]">
                            {formatIntent(c.customer_intent)}
                          </td>
                          <td className="py-2 pr-2 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                isCancelled
                                  ? 'bg-rose-500/25 text-rose-200'
                                  : isResolved
                                    ? 'bg-emerald-500/25 text-emerald-300'
                                    : isHandoff
                                      ? 'bg-amber-500/25 text-amber-200'
                                      : 'bg-rose-500/20 text-rose-300'
                              }`}
                            >
                              {isCancelled ? 'Cancelled' : isResolved ? 'Resolved' : isHandoff ? 'Transferred' : 'Unresolved'}
                            </span>
                          </td>
                          <td className="py-2 pr-2 text-slate-400 whitespace-nowrap">{formatRelative(c.created_at)}</td>
                          <td className="py-2 text-right">
                            <button
                              type="button"
                              onClick={() => onOpenCallDetail(c.call_id)}
                              className="w-6 h-6 rounded-full border border-white/15 bg-white/5 hover:bg-violet-600/50 inline-flex items-center justify-center text-slate-200 transition"
                              title="Inspect Call"
                            >
                              <Play className="w-2.5 h-2.5 fill-current" />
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

          {/* Aura Skincare Brand Product Spotlight Card */}
          <div className="lg:col-span-5 rounded-2xl bg-[#180d22] border border-[#f3cb89]/20 text-white p-4 shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[210px]">
            <img
              src="/images/aura-cream-jar.jpg"
              alt="Aura Skincare Moisturizer"
              className="absolute right-0 top-0 bottom-0 w-1/2 h-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#180d22] via-[#180d22]/90 to-transparent" />

            <div className="relative z-10 max-w-[65%] space-y-2">
              <div>
                <h3 className="text-base font-serif font-bold text-[#fde9c9] leading-tight">Aura Skincare</h3>
                <p className="text-[11px] text-slate-300">AI-Powered Customer Support</p>
              </div>
              <ul className="space-y-1 text-[11px] text-slate-200">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> Instant Order Tracking
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> Smart Cancellation
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> 24/7 Multilingual
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> Policy Guardrails
                </li>
              </ul>
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-[#f3cb89] hover:text-[#1b1124] border border-[#f3cb89]/40 text-[#fde9c9] text-xs font-semibold transition"
              >
                View Details <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right 4 Columns: Live Agent Portrait Card + Quick Actions 2x2 */}
      <div className="xl:col-span-4 space-y-4">
        <div className="rounded-2xl bg-[#180d22] border border-[#f3cb89]/20 text-white p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Live Agent
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              {isCallActive ? callState : 'Active'}
            </span>
          </div>

          {/* Photorealistic Aria Portrait inside glowing ring + side waveforms */}
          <div className="flex flex-col items-center">
            <div className="flex items-center justify-center gap-2.5 w-full">
              <div className="flex items-center gap-1 h-8">
                {waveBars.slice(0, 5).map((m, idx) => (
                  <span
                    key={idx}
                    className="w-1 rounded-full bg-gradient-to-t from-purple-600 to-pink-400 transition-all duration-100"
                    style={{
                      height: `${isCallActive && (callState === 'Speaking' || userSpeaking) ? Math.round(30 + m * 65) : 22}%`,
                      opacity: isCallActive ? 0.9 : 0.4
                    }}
                  />
                ))}
              </div>

              <div className="relative">
                {isCallActive && (
                  <span className="absolute -inset-2 rounded-full bg-fuchsia-500/30 animate-pulse-ring" />
                )}
                <div className="w-24 h-24 rounded-full p-[3px] bg-gradient-to-tr from-[#f3cb89] via-fuchsia-500 to-violet-500 shadow-lg shadow-purple-700/40">
                  <img
                    src="/images/aria-portrait.jpg"
                    alt="Aria AI Support Agent"
                    className="w-full h-full rounded-full object-cover object-top"
                  />
                </div>
              </div>

              <div className="flex items-center gap-1 h-8">
                {waveBars.slice(5, 10).map((m, idx) => (
                  <span
                    key={idx}
                    className="w-1 rounded-full bg-gradient-to-t from-purple-600 to-pink-400 transition-all duration-100"
                    style={{
                      height: `${isCallActive && (callState === 'Speaking' || userSpeaking) ? Math.round(30 + m * 65) : 22}%`,
                      opacity: isCallActive ? 0.9 : 0.4
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="text-center mt-2.5">
              <div className="text-lg font-serif font-bold text-[#fde9c9]">Aria ✨</div>
              <div className="text-[11px] text-slate-400">Your AI Voice Support Agent</div>
            </div>

            {/* Horizontal Frequency Bar */}
            <div className="flex items-center justify-center gap-1 h-7 mt-3 w-full px-3">
              {waveBars.map((m, idx) => {
                const energy = isTestingMic
                  ? micLevel
                  : isCallActive
                    ? callState === 'Speaking'
                      ? 0.85
                      : Math.max(0.18, micLevel)
                    : 0.16;
                return (
                  <span
                    key={idx}
                    className="w-1 rounded-full bg-gradient-to-t from-violet-500 via-pink-400 to-[#f3cb89] transition-all duration-75"
                    style={{ height: `${Math.min(100, Math.max(15, Math.round(energy * 100 * m)))}%` }}
                  />
                );
              })}
            </div>

            {/* Status Pill */}
            <div className="mt-2.5">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-medium bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                {callState === 'Thinking' ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                )}
                {isCallActive
                  ? isMuted
                    ? 'Muted'
                    : userSpeaking
                      ? 'Listening to you...'
                      : `${callState}...`
                  : isTestingMic
                    ? `Mic ${Math.round(micLevel * 100)}%`
                    : 'Ready to Speak'}
              </span>
            </div>
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200 flex items-start justify-between gap-2">
              <div className="flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              <button type="button" onClick={() => setError(null)} className="text-rose-300 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {latestLine && (
            <button
              type="button"
              onClick={() => onNavigate('live')}
              className="w-full text-left p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs transition"
            >
              <span className="font-semibold text-[#f3cb89] mr-1">
                {latestLine.role === 'aria' ? 'Aria:' : 'You:'}
              </span>
              <span className="text-slate-300 line-clamp-2">{latestLine.text}</span>
            </button>
          )}

          {/* Mute / Start or End Call / Transfer */}
          <div className="flex items-center justify-center gap-5 pt-1">
            <button
              type="button"
              onClick={toggleMute}
              disabled={!isCallActive}
              className="flex flex-col items-center gap-1 disabled:opacity-40"
            >
              <span
                className={`w-11 h-11 rounded-full border flex items-center justify-center transition ${
                  isMuted ? 'bg-amber-500/25 border-amber-400 text-amber-300' : 'bg-white/10 border-white/15 hover:bg-white/20'
                }`}
              >
                {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </span>
              <span className="text-[11px] text-slate-400">{isMuted ? 'Unmute' : 'Mute'}</span>
            </button>

            {!isCallActive ? (
              <button
                type="button"
                onClick={startCall}
                disabled={callState === 'Connecting'}
                className="flex flex-col items-center gap-1"
              >
                <span className="w-12 h-12 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white flex items-center justify-center shadow-lg shadow-emerald-600/35 transition">
                  {callState === 'Connecting' ? <Loader2 className="w-5 h-5 animate-spin" /> : <Phone className="w-5 h-5" />}
                </span>
                <span className="text-[11px] text-emerald-300 font-semibold">Start Call</span>
              </button>
            ) : (
              <button type="button" onClick={endCall} className="flex flex-col items-center gap-1">
                <span className="w-12 h-12 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-lg shadow-rose-600/40 transition">
                  <PhoneOff className="w-5 h-5" />
                </span>
                <span className="text-[11px] text-rose-300 font-semibold">End Call</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('live')}
              className="flex flex-col items-center gap-1"
              title="Open full Live Transcript & Sample Orders"
            >
              <span className="w-11 h-11 rounded-full bg-white/10 border border-white/15 hover:bg-white/20 flex items-center justify-center transition">
                <PhoneForwarded className="w-4 h-4" />
              </span>
              <span className="text-[11px] text-slate-400">Transcript</span>
            </button>
          </div>

          {/* Compact Mic Selector & Test Mic */}
          <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1.5 min-w-0">
              <Volume2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              {microphones && microphones.length > 0 && (
                <select
                  value={selectedMicId}
                  onChange={(e) => setSelectedMicId(e.target.value)}
                  disabled={isCallActive}
                  className="bg-[#0e0714] border border-white/10 rounded-lg px-2 py-1 text-[11px] text-slate-300 max-w-[145px] truncate"
                >
                  <option value="">Default Mic</option>
                  {microphones.map((m, i) => (
                    <option key={m.deviceId || i} value={m.deviceId}>
                      {m.label || `Mic ${i + 1}`}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!isCallActive && (
                <button
                  type="button"
                  onClick={toggleMicTest}
                  className={`px-2 py-0.5 rounded-md border text-[10px] font-medium ${
                    isTestingMic
                      ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  {isTestingMic ? 'Stop' : 'Test Mic'}
                </button>
              )}
              {(isCallActive || isTestingMic) && (
                <span className="font-mono text-[10px] text-emerald-300">
                  {Math.round(micLevel * 100)}%{isCallActive ? `/${Math.round(vadProb * 100)}%` : ''}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Quick Actions 2x2 Grid */}
        <div className="rounded-2xl bg-[#180d22] border border-[#f3cb89]/20 text-white p-4 shadow-xl space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Zap className="w-4 h-4 text-[#f3cb89]" />
            Quick Actions
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                onNavigate('live');
                if (!isCallActive) startCall();
              }}
              className="p-3 rounded-xl bg-gradient-to-br from-purple-700/60 to-indigo-900/60 hover:from-purple-600/70 hover:to-indigo-800/70 border border-purple-400/25 flex flex-col items-center justify-center gap-1.5 text-xs font-medium transition"
            >
              <Phone className="w-4 h-4 text-purple-200" />
              Start New Call
            </button>

            <button
              type="button"
              onClick={() => onNavigate('voice')}
              className="p-3 rounded-xl bg-gradient-to-br from-amber-700/45 to-stone-900/60 hover:from-amber-600/60 hover:to-stone-800/70 border border-[#f3cb89]/25 flex flex-col items-center justify-center gap-1.5 text-xs font-medium transition"
            >
              <Sliders className="w-4 h-4 text-[#f3cb89]" />
              Voice Control
            </button>

            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="p-3 rounded-xl bg-gradient-to-br from-emerald-800/50 to-teal-950/60 hover:from-emerald-700/60 hover:to-teal-900/70 border border-emerald-400/25 flex flex-col items-center justify-center gap-1.5 text-xs font-medium transition"
            >
              <BarChart3 className="w-4 h-4 text-emerald-300" />
              View Analytics
            </button>

            <button
              type="button"
              onClick={() => downloadCallsPdfReport({ calls, orders, filterLabel: 'All Calls' })}
              className="p-3 rounded-xl bg-gradient-to-br from-rose-800/50 to-pink-950/60 hover:from-rose-700/60 hover:to-pink-900/70 border border-rose-400/25 flex flex-col items-center justify-center gap-1.5 text-xs font-medium transition"
            >
              <FileDown className="w-4 h-4 text-rose-300" />
              Export PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
