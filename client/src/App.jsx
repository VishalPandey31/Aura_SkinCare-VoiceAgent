import React, { useCallback, useEffect, useState } from 'react';
import {
  Home,
  Bot,
  History,
  BarChart3,
  Settings,
  Bell,
  Calendar,
  ChevronDown,
  Sun,
  Moon,
  Sparkles
} from 'lucide-react';
import { useVoiceCall } from './hooks/useVoiceCall';
import { DashboardHome } from './components/DashboardHome';
import { LiveAgentCard } from './components/LiveAgentCard';
import { ControlPanel } from './components/ControlPanel';
import { CallWorkspace } from './components/CallWorkspace';
import { TestHelper } from './components/TestHelper';
import { CallHistory } from './components/CallHistory';
import { ManagerDashboard } from './components/ManagerDashboard';

const SETTINGS_STORAGE_KEY = 'aura_voice_settings_v1';

const DEFAULT_SETTINGS = {
  speed: 1.0,
  tone: 'Friendly',
  voice: 'simran',
  language: 'Auto-detect',
  reply_length: 'Short',
  custom_instructions: ''
};

function loadSavedSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard | live | history | analytics | settings
  const [dark, setDark] = useState(true);
  const [timeframe, setTimeframe] = useState('Last 7 Days');
  const [selectedCallId, setSelectedCallId] = useState(null);
  const [settings, setSettings] = useState(loadSavedSettings);
  const [providers, setProviders] = useState(null);
  const [voices, setVoices] = useState([
    { id: 'simran', name: 'Simran', description: 'Warm & conversational' },
    { id: 'kavya', name: 'Kavya', description: 'Soft & empathetic' },
    { id: 'priya', name: 'Priya', description: 'Crisp & professional' }
  ]);
  const [policies, setPolicies] = useState([]);
  const [orders, setOrders] = useState([]);
  const [calls, setCalls] = useState([]);
  const [dashboard, setDashboard] = useState({
    totalCalls: 0,
    resolvedCount: 0,
    resolvedRate: 0,
    followUpCount: 0,
    avgResponseTimeMs: null,
    topReasons: [],
    followUpCalls: [],
    n8nLogs: []
  });

  const refreshData = useCallback(async () => {
    try {
      const [healthRes, cfgRes, ordersRes, callsRes, dashRes] = await Promise.all([
        fetch('/api/health'),
        fetch('/api/config'),
        fetch('/api/orders'),
        fetch('/api/calls'),
        fetch('/api/dashboard')
      ]);
      if (healthRes.ok) {
        const h = await healthRes.json();
        setProviders(h.providers);
      }
      if (cfgRes.ok) {
        const c = await cfgRes.json();
        if (Array.isArray(c.voices)) setVoices(c.voices);
        if (Array.isArray(c.policies)) setPolicies(c.policies);
      }
      if (ordersRes.ok) {
        const o = await ordersRes.json();
        setOrders(o.orders || []);
      }
      if (callsRes.ok) {
        const cl = await callsRes.json();
        setCalls(cl.calls || []);
      }
      if (dashRes.ok) {
        const d = await dashRes.json();
        setDashboard(d);
      }
    } catch (err) {
      console.error('[App] Failed to fetch initial data:', err);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const handleSettingsChange = useCallback((nextSettings) => {
    setSettings(nextSettings);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(nextSettings));
    } catch {
      // ignore
    }
  }, []);

  const handleResetSettings = useCallback(() => {
    handleSettingsChange({ ...DEFAULT_SETTINGS });
  }, [handleSettingsChange]);

  const handleOrderUpdated = useCallback((updatedOrder) => {
    setOrders((prev) => prev.map((o) => (o.orderId === updatedOrder.orderId ? updatedOrder : o)));
  }, []);

  const handleCallCompleted = useCallback(() => {
    refreshData();
  }, [refreshData]);

  const handleN8nLog = useCallback((log) => {
    setDashboard((prev) => ({
      ...prev,
      n8nLogs: [log, ...(prev.n8nLogs || [])].slice(0, 50)
    }));
  }, []);

  const handleResetDemoData = useCallback(async () => {
    const res = await fetch('/api/orders/reset', { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders || []);
    }
  }, []);

  const handleTestN8n = useCallback(async () => {
    await fetch('/api/n8n/test', { method: 'POST' });
    await refreshData();
  }, [refreshData]);

  const handleResolveFollowUp = useCallback(
    async (callId) => {
      await fetch(`/api/calls/${encodeURIComponent(callId)}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: 'Marked resolved in Manager Dashboard' })
      });
      await refreshData();
    },
    [refreshData]
  );

  const voiceCall = useVoiceCall({
    settings,
    onOrderUpdated: handleOrderUpdated,
    onCallCompleted: handleCallCompleted,
    onN8nLog: handleN8nLog
  });

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'live', label: 'Live Agent', icon: Bot },
    { id: 'history', label: 'Call History', icon: History, badge: calls.length || null },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings }
  ];

  const handleOpenCallDetail = (callId) => {
    setSelectedCallId(callId);
    setActiveTab('history');
  };

  const pageTitle =
    activeTab === 'dashboard'
      ? { title: 'Manager Dashboard', sub: 'Monitor calls, track performance and manage your AI voice agent' }
      : activeTab === 'live'
        ? { title: 'Live AI Agent', sub: 'Hands-free voice conversation, live transcript, and sample order testing' }
        : activeTab === 'history'
          ? { title: 'Call History', sub: 'Browse structured call records, tool actions, and timestamped transcripts' }
          : activeTab === 'analytics'
            ? { title: 'Analytics & Escalations', sub: 'Resolution share, top intents, follow-up queue, and n8n webhook sync' }
            : { title: 'Settings & Demo Data', sub: 'Sample Aura Skincare orders, brand policies, and voice defaults' };

  const systemOnline = providers ? providers.groq && providers.sarvam : true;

  return (
    <div
      className={`min-h-screen flex transition-colors ${
        dark
          ? 'bg-[#070914] text-white'
          : 'bg-slate-100 text-slate-900'
      }`}
    >
      {/* Left Sidebar */}
      <aside
        className={`w-60 shrink-0 border-r flex flex-col justify-between p-4 hidden md:flex sticky top-0 h-screen ${
          dark ? 'bg-[#0b0e1e] border-white/10' : 'bg-white border-slate-200'
        }`}
      >
        <div className="space-y-6">
          {/* Brand Logo */}
          <div className="flex items-center gap-3 px-2 pt-1">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-600 flex items-center justify-center text-white shadow-lg shadow-violet-600/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold leading-tight">Aura Skincare</div>
              <div className={`text-[11px] ${dark ? 'text-slate-400' : 'text-slate-500'}`}>AI Voice Support</div>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition ${
                    active
                      ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/25'
                      : dark
                        ? 'text-slate-400 hover:text-white hover:bg-white/5'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {item.badge ? (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                        active ? 'bg-white/20 text-white' : 'bg-violet-500/20 text-violet-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Sidebar: Powered by Aria + Theme Switch */}
        <div className="space-y-4">
          <div
            className={`rounded-2xl border p-3.5 text-center space-y-1 ${
              dark
                ? 'bg-gradient-to-b from-violet-600/15 to-indigo-900/10 border-violet-500/20'
                : 'bg-violet-50 border-violet-200'
            }`}
          >
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Powered by</div>
            <div className="text-sm font-bold text-violet-400 flex items-center justify-center gap-1.5">
              <Bot className="w-4 h-4" />
              Aria
            </div>
            <div className="text-[11px] text-slate-400">Your AI Voice Agent</div>
          </div>

          <div className="flex items-center justify-between px-2">
            <span className="text-xs text-slate-400 flex items-center gap-1.5">
              <Sun className="w-3.5 h-3.5" /> / <Moon className="w-3.5 h-3.5" />
            </span>
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              className={`w-11 h-6 rounded-full p-0.5 transition ${
                dark ? 'bg-violet-600' : 'bg-slate-300'
              }`}
              aria-label="Toggle dark mode"
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  dark ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header
          className={`px-5 py-3 border-b flex flex-wrap items-center justify-between gap-3 ${
            dark ? 'bg-[#0b0e1e]/80 border-white/10' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-2 text-xs font-medium px-3 py-1 rounded-full border ${
                systemOnline
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                  : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${systemOnline ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              {systemOnline ? 'System Online' : 'Check API Keys'}
            </span>
            {/* Mobile nav switcher */}
            <div className="flex md:hidden items-center gap-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-medium ${
                    activeTab === item.id ? 'bg-violet-600 text-white' : 'text-slate-400'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className={`relative p-2 rounded-xl border transition ${
                dark ? 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
              title="Open Escalations & n8n Notifications"
            >
              <Bell className="w-4 h-4" />
              {dashboard.followUpCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {dashboard.followUpCount}
                </span>
              )}
            </button>

            <div
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs ${
                dark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <span className="w-6 h-6 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white font-bold flex items-center justify-center text-[11px]">
                V
              </span>
              <span className="font-medium hidden sm:inline">Support Manager</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-5 space-y-5 overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold tracking-tight">{pageTitle.title}</h1>
              <p className={`text-xs mt-0.5 ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{pageTitle.sub}</p>
            </div>
            <div
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs ${
                dark ? 'bg-[#12162e] border-white/10 text-slate-300' : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 text-violet-400" />
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value)}
                className="bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="Last 7 Days" className="text-slate-900">Last 7 Days</option>
                <option value="Today" className="text-slate-900">Today</option>
                <option value="All Time" className="text-slate-900">All Time</option>
              </select>
            </div>
          </div>

          {activeTab === 'dashboard' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <div className="xl:col-span-8">
                <DashboardHome
                  dashboard={dashboard}
                  calls={calls}
                  orders={orders}
                  isCallActive={voiceCall.isCallActive}
                  onStartCall={voiceCall.startCall}
                  onEndCall={voiceCall.endCall}
                  onOpenCallDetail={handleOpenCallDetail}
                  onNavigate={setActiveTab}
                  dark={dark}
                />
              </div>
              <div className="xl:col-span-4 space-y-4">
                <LiveAgentCard
                  callState={voiceCall.callState}
                  isCallActive={voiceCall.isCallActive}
                  callId={voiceCall.callId}
                  transcript={voiceCall.transcript}
                  micLevel={voiceCall.micLevel}
                  vadProb={voiceCall.vadProb}
                  userSpeaking={voiceCall.userSpeaking}
                  silenceStage={voiceCall.silenceStage}
                  microphones={voiceCall.microphones}
                  selectedMicId={voiceCall.selectedMicId}
                  onSelectMic={voiceCall.setSelectedMicId}
                  isTestingMic={voiceCall.isTestingMic}
                  onToggleMicTest={voiceCall.toggleMicTest}
                  error={voiceCall.error}
                  onDismissError={() => voiceCall.setError(null)}
                  onStartCall={voiceCall.startCall}
                  onEndCall={voiceCall.endCall}
                  dark={dark}
                />
                <ControlPanel
                  settings={settings}
                  voices={voices}
                  onChange={handleSettingsChange}
                  onReset={handleResetSettings}
                  isCallActive={voiceCall.isCallActive}
                  dark={dark}
                />
              </div>
            </div>
          )}

          {activeTab === 'live' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7">
                <CallWorkspace
                  callState={voiceCall.callState}
                  isCallActive={voiceCall.isCallActive}
                  callId={voiceCall.callId}
                  transcript={voiceCall.transcript}
                  toolsUsed={voiceCall.toolsUsed}
                  handoff={voiceCall.handoff}
                  lastRecord={voiceCall.lastRecord}
                  error={voiceCall.error}
                  onDismissError={() => voiceCall.setError(null)}
                  userSpeaking={voiceCall.userSpeaking}
                  silenceStage={voiceCall.silenceStage}
                  micLevel={voiceCall.micLevel}
                  vadProb={voiceCall.vadProb}
                  microphones={voiceCall.microphones}
                  selectedMicId={voiceCall.selectedMicId}
                  onSelectMic={voiceCall.setSelectedMicId}
                  isTestingMic={voiceCall.isTestingMic}
                  onToggleMicTest={voiceCall.toggleMicTest}
                  providers={providers}
                  onStartCall={voiceCall.startCall}
                  onEndCall={voiceCall.endCall}
                  onSendTextTurn={voiceCall.sendTextTurn}
                  dark={dark}
                />
              </div>
              <div className="lg:col-span-5 space-y-5">
                <ControlPanel
                  settings={settings}
                  voices={voices}
                  onChange={handleSettingsChange}
                  onReset={handleResetSettings}
                  isCallActive={voiceCall.isCallActive}
                  dark={dark}
                />
                <TestHelper
                  orders={orders}
                  policies={policies}
                  onResetDemoData={handleResetDemoData}
                  dark={dark}
                />
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <CallHistory calls={calls} initialSelectedId={selectedCallId} dark={dark} />
          )}

          {activeTab === 'analytics' && (
            <ManagerDashboard
              dashboard={dashboard}
              n8nConfigured={Boolean(providers?.n8n)}
              onTestN8n={handleTestN8n}
              onResolveFollowUp={handleResolveFollowUp}
              dark={dark}
            />
          )}

          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7">
                <TestHelper
                  orders={orders}
                  policies={policies}
                  onResetDemoData={handleResetDemoData}
                  dark={dark}
                />
              </div>
              <div className="lg:col-span-5">
                <ControlPanel
                  settings={settings}
                  voices={voices}
                  onChange={handleSettingsChange}
                  onReset={handleResetSettings}
                  isCallActive={voiceCall.isCallActive}
                  dark={dark}
                />
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
