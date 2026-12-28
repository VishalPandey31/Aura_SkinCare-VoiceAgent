import React, { useCallback, useEffect, useState } from 'react';
import {
  Home,
  AudioLines,
  History,
  BarChart3,
  Sliders,
  Settings,
  Bell,
  Search,
  Sun,
  Moon,
  LogOut,
  ChevronDown
} from 'lucide-react';
import { useVoiceCall } from './hooks/useVoiceCall';
import { AuraLotusLogo, BeautyTechIllustration, PeachHeaderPalaceArt } from './components/AuraArtwork';
import { LoginView } from './components/LoginView';
import { DashboardHome } from './components/DashboardHome';
import { LiveAgentView } from './components/LiveAgentView';
import { CallHistory } from './components/CallHistory';
import { ManagerDashboard } from './components/ManagerDashboard';
import { ControlPanel } from './components/ControlPanel';
import { SettingsView } from './components/SettingsView';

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
  const [showLogin, setShowLogin] = useState(
    () => typeof window !== 'undefined' && window.location.search.includes('view=login')
  );
  const [manager, setManager] = useState({ name: 'Vishal Pandey', role: 'Manager' });
  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard | live | history | analytics | voice | settings
  const [darkMode, setDarkMode] = useState(false); // Default: Warm Blush-Silk Peach + Deep Plum Velvet!
  const [searchQuery, setSearchQuery] = useState('');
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
    storage: 'local_json',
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

  const handleClearN8nLogs = useCallback(async () => {
    await fetch('/api/n8n/logs', { method: 'DELETE' });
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

  if (showLogin) {
    return (
      <LoginView
        onSignIn={(userInfo) => {
          setManager(userInfo);
          setShowLogin(false);
        }}
      />
    );
  }

  const q = searchQuery.trim().toLowerCase();
  const visibleCalls = q
    ? calls.filter(
        (c) =>
          (c.call_id || '').toLowerCase().includes(q) ||
          (c.order_id || '').toLowerCase().includes(q) ||
          (c.customer_intent || '').toLowerCase().includes(q) ||
          (c.call_summary || '').toLowerCase().includes(q)
      )
    : calls;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'live', label: 'Live Agent', icon: AudioLines },
    { id: 'history', label: 'Call History', icon: History, badge: calls.length || null },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'voice', label: 'Voice Control', icon: Sliders },
    { id: 'settings', label: 'Settings', icon: Settings }
  ];

  const handleOpenCallDetail = (callId) => {
    setSelectedCallId(callId);
    setActiveTab('history');
  };

  const systemOnline = providers ? providers.groq && providers.sarvam : true;

  return (
    <div
      className={`min-h-screen flex transition-colors ${
        darkMode
          ? 'bg-[#0e0714] text-white'
          : 'bg-gradient-to-br from-[#faeae1] via-[#f6dfd3] to-[#f0d1c2] text-[#1c1022]'
      }`}
    >
      {/* Left Sidebar: Deep Velvet Plum */}
      <aside className="w-60 shrink-0 bg-gradient-to-b from-[#1a0d22] via-[#150a1c] to-[#110817] text-white border-r border-white/10 flex flex-col justify-between p-4 hidden md:flex sticky top-0 h-screen relative overflow-hidden">
        {/* Ambient radial violet & gold glow */}
        <div className="absolute -top-12 -left-12 w-48 h-48 rounded-full bg-purple-700/20 blur-2xl pointer-events-none" />

        <div className="space-y-5 relative z-10">
          {/* Aura Skincare Brand Header */}
          <div className="flex flex-col items-center text-center pt-1 pb-3 border-b border-white/10">
            <AuraLotusLogo className="w-11 h-11" />
            <div
              className="text-2xl font-bold text-[#fde9c9] leading-none mt-1"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              Aura
            </div>
            <div className="text-[11px] text-[#e8b873] tracking-widest uppercase mt-0.5">Skincare ✨</div>
            <div className="text-[10px] text-slate-400 mt-1">Glow with Confidence ✨</div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                    active
                      ? 'bg-gradient-to-r from-[#5a354b]/90 via-[#3f2239] to-[#291529] text-[#fde9c9] border border-[#f3cb89]/35 shadow-lg shadow-black/30'
                      : 'text-slate-300/85 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${active ? 'text-[#f3cb89]' : 'text-slate-400'}`} />
                    {item.label}
                  </span>
                  {item.badge ? (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-violet-500/25 text-violet-200">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Fine-Line Beauty Illustration + Manager Profile */}
        <div className="space-y-2.5 relative z-10">
          <div className="relative rounded-2xl overflow-hidden">
            <BeautyTechIllustration className="w-full h-32" />
            <div
              className="absolute inset-0 flex flex-col items-end justify-center pr-3 text-right pointer-events-none"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              <span className="text-sm italic text-[#fde9c9]/90 leading-tight">
                Where Beauty
                <br />
                Meets Technology
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#f3cb89] to-purple-600 text-[#1a0d22] font-bold flex items-center justify-center text-xs shrink-0">
                VP
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate text-white">{manager.name}</div>
                <div className="text-[10px] text-emerald-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {manager.role} · Online
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowLogin(true)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-[#f3cb89] hover:bg-white/10 transition"
              title="Logout / View Login Page"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        {/* Top Atmospheric Header */}
        <header className="relative px-5 pt-4 pb-3 overflow-hidden">
          {!darkMode && <PeachHeaderPalaceArt />}

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
            {/* Floating Dark Plum Search Pill */}
            <div className="relative flex-1 max-w-md min-w-[200px]">
              <Search className="w-4 h-4 text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search calls, orders, or customers..."
                className="w-full pl-10 pr-12 py-2 rounded-xl bg-[#20122a]/90 border border-white/15 text-xs text-white placeholder:text-slate-300/75 shadow-md focus:outline-none focus:ring-2 focus:ring-[#e8b873]"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-300/80 bg-white/10 px-1.5 py-0.5 rounded">
                ⌘ K
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTab('analytics')}
                className="relative p-2 rounded-full bg-[#20122a]/90 border border-white/15 text-white hover:bg-[#2d1a3b] shadow transition"
                title="Open Escalations & n8n Logs"
              >
                <Bell className="w-4 h-4" />
                {dashboard.followUpCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {dashboard.followUpCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                className="p-2 rounded-full bg-[#20122a]/90 border border-white/15 text-[#f3cb89] hover:bg-[#2d1a3b] shadow transition"
                title="Toggle Peach Silk / Midnight Dark Canvas"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#20122a]/90 border border-[#f3cb89]/30 text-xs text-[#fde9c9] shadow">
                <span className={`w-2 h-2 rounded-full ${systemOnline ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                <span className="font-medium">Aura Skincare</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </div>
            </div>

            {/* Mobile Nav */}
            <div className="flex md:hidden items-center gap-1 w-full overflow-x-auto pt-2">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                    activeTab === item.id ? 'bg-[#1a0d22] text-[#fde9c9]' : 'bg-white/60 text-[#1c1022]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Greeting Banner */}
          {activeTab === 'dashboard' && (
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 mt-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-full bg-[#1a0d22] border-2 border-[#f3cb89]/70 flex items-center justify-center shadow-lg shrink-0">
                  <AuraLotusLogo className="w-7 h-7" />
                </div>
                <div>
                  <h1
                    className={`text-2xl font-bold tracking-tight ${darkMode ? 'text-white' : 'text-[#1c1022]'}`}
                    style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                  >
                    Good Morning, Vishal! 👋
                  </h1>
                  <p className={`text-xs ${darkMode ? 'text-slate-300' : 'text-[#5b475f]'}`}>
                    Here&apos;s what&apos;s happening with your AI Voice Agent today.
                  </p>
                </div>
              </div>

              <div
                className={`hidden sm:block text-right italic text-lg leading-tight pr-4 ${
                  darkMode ? 'text-[#fde9c9]/80' : 'text-[#553848]'
                }`}
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                Smart Support.
                <br />
                Happier Customers.
              </div>
            </div>
          )}
        </header>

        {/* Page Body */}
        <main className="flex-1 px-5 pb-6 pt-2 space-y-5 overflow-y-auto relative z-10">
          {activeTab === 'dashboard' && (
            <DashboardHome
              dashboard={dashboard}
              calls={visibleCalls}
              orders={orders}
              voiceCall={voiceCall}
              onOpenCallDetail={handleOpenCallDetail}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'live' && (
            <LiveAgentView
              callState={voiceCall.callState}
              isCallActive={voiceCall.isCallActive}
              callId={voiceCall.callId}
              callSeconds={voiceCall.callSeconds}
              isMuted={voiceCall.isMuted}
              onToggleMute={voiceCall.toggleMute}
              isOnHold={voiceCall.isOnHold}
              onToggleHold={voiceCall.toggleHold}
              transcript={voiceCall.transcript}
              toolsUsed={voiceCall.toolsUsed}
              verifiedOrder={voiceCall.verifiedOrder}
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
              orders={orders}
              onResetDemoData={handleResetDemoData}
              onStartCall={voiceCall.startCall}
              onEndCall={voiceCall.endCall}
              onSendTextTurn={voiceCall.sendTextTurn}
              onBackToDashboard={() => setActiveTab('dashboard')}
              dark={true}
            />
          )}

          {activeTab === 'history' && (
            <CallHistory
              calls={visibleCalls}
              orders={orders}
              initialSelectedId={selectedCallId}
              dark={true}
            />
          )}

          {activeTab === 'analytics' && (
            <ManagerDashboard
              dashboard={dashboard}
              calls={calls}
              n8nConfigured={Boolean(providers?.n8n)}
              onTestN8n={handleTestN8n}
              onClearN8nLogs={handleClearN8nLogs}
              onResolveFollowUp={handleResolveFollowUp}
              dark={true}
            />
          )}

          {activeTab === 'voice' && (
            <div className="space-y-4">
              <ControlPanel
                settings={settings}
                voices={voices}
                onChange={handleSettingsChange}
                onReset={handleResetSettings}
                isCallActive={voiceCall.isCallActive}
                dark={true}
              />
              <LiveAgentView
                callState={voiceCall.callState}
                isCallActive={voiceCall.isCallActive}
                callId={voiceCall.callId}
                callSeconds={voiceCall.callSeconds}
                isMuted={voiceCall.isMuted}
                onToggleMute={voiceCall.toggleMute}
                isOnHold={voiceCall.isOnHold}
                onToggleHold={voiceCall.toggleHold}
                transcript={voiceCall.transcript}
                toolsUsed={voiceCall.toolsUsed}
                verifiedOrder={voiceCall.verifiedOrder}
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
                orders={orders}
                onResetDemoData={handleResetDemoData}
                onStartCall={voiceCall.startCall}
                onEndCall={voiceCall.endCall}
                onSendTextTurn={voiceCall.sendTextTurn}
                onBackToDashboard={() => setActiveTab('dashboard')}
                dark={true}
              />
            </div>
          )}

          {activeTab === 'settings' && (
            <SettingsView
              orders={orders}
              policies={policies}
              settings={settings}
              voices={voices}
              providers={providers}
              storageMode={dashboard.storage}
              isCallActive={voiceCall.isCallActive}
              onSettingsChange={handleSettingsChange}
              onResetSettings={handleResetSettings}
              onResetDemoData={handleResetDemoData}
              onTestN8n={handleTestN8n}
              dark={true}
            />
          )}
        </main>
      </div>
    </div>
  );
}
