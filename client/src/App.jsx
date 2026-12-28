import React, { useCallback, useEffect, useState } from 'react';
import {
  Home,
  Bot,
  History,
  BarChart3,
  Settings,
  Bell,
  Calendar,
  Search,
  Sun,
  Moon,
  LogOut
} from 'lucide-react';
import { useVoiceCall } from './hooks/useVoiceCall';
import { AuraLotusLogo } from './components/AuraArtwork';
import { LoginView } from './components/LoginView';
import { DashboardHome } from './components/DashboardHome';
import { LiveAgentView } from './components/LiveAgentView';
import { CallHistory } from './components/CallHistory';
import { ManagerDashboard } from './components/ManagerDashboard';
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
  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard | live | history | analytics | settings
  const [dark, setDark] = useState(true);
  const [timeframe, setTimeframe] = useState('Last 24 Hours');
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
    { id: 'live', label: 'Live Agent', icon: Bot },
    { id: 'history', label: 'Call History', icon: History, badge: calls.length || null },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings }
  ];

  const handleOpenCallDetail = (callId) => {
    setSelectedCallId(callId);
    setActiveTab('history');
  };

  const systemOnline = providers ? providers.groq && providers.sarvam : true;

  return (
    <div className={`min-h-screen flex transition-colors ${dark ? 'bg-[#080612] text-white' : 'bg-slate-100 text-slate-900'}`}>
      {/* Left Sidebar matching Reference Image 1 & 3 */}
      <aside
        className={`w-60 shrink-0 border-r flex flex-col justify-between p-4 hidden md:flex sticky top-0 h-screen relative overflow-hidden ${
          dark ? 'bg-[#0e0a1d] border-white/10' : 'bg-white border-slate-200'
        }`}
      >
        {/* Ambient golden/violet glow at sidebar bottom */}
        {dark && (
          <svg
            viewBox="0 0 240 120"
            className="absolute bottom-24 left-0 right-0 w-full opacity-20 text-[#e8b873] pointer-events-none"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M0 120V92H20V72L30 58L40 72V92H64V76C64 52 88 42 98 28C108 42 132 52 132 76V92H160V64L172 50L184 64V92H208V76L220 64L232 76V92H240V120H0Z" />
          </svg>
        )}

        <div className="space-y-6 relative z-10">
          {/* Gold Lotus + Aura Branding */}
          <div className="flex flex-col items-center text-center pt-1 pb-2 border-b border-white/10">
            <AuraLotusLogo className="w-11 h-11" />
            <div className="text-xl font-serif font-semibold text-[#fde9c9] leading-none mt-1">Aura</div>
            <div className="text-[10px] tracking-widest uppercase text-slate-400 mt-1">AI Voice Agent</div>
          </div>

          {/* Nav Links (Active pill = Champagne Gold!) */}
          <nav className="space-y-1.5">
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
                      ? 'bg-gradient-to-r from-[#f3cb89] to-[#dfad6b] text-[#1a1325] font-semibold shadow-lg shadow-amber-500/15'
                      : dark
                        ? 'text-slate-300 hover:text-white hover:bg-white/5'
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
                        active ? 'bg-[#1a1325]/20 text-[#1a1325]' : 'bg-violet-500/20 text-violet-300'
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

        {/* Bottom Manager Card + Logout */}
        <div className="space-y-2.5 relative z-10">
          <div
            className={`flex items-center gap-2.5 p-2.5 rounded-xl border ${
              dark ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#f3cb89] to-violet-600 text-[#1a1325] font-bold flex items-center justify-center text-xs shrink-0">
              VP
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate">{manager.name}</div>
              <div className="text-[11px] text-slate-400">{manager.role}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowLogin(true)}
            className={`w-full py-2 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 transition ${
              dark
                ? 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-300'
                : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header
          className={`px-5 py-3 border-b flex flex-wrap items-center justify-between gap-3 ${
            dark ? 'bg-[#0e0a1d]/85 border-white/10' : 'bg-white border-slate-200'
          }`}
        >
          {/* Search Bar */}
          <div className="relative flex-1 max-w-md min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search orders, customers, call IDs..."
              className={`w-full pl-9 pr-12 py-1.5 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-[#e8b873] ${
                dark
                  ? 'bg-[#151129] border-white/10 text-slate-200 placeholder:text-slate-500'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            />
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-500 border border-white/10 px-1.5 py-0.5 rounded">
              ⌘ K
            </span>
          </div>

          <div className="flex items-center gap-2.5">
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

            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className={`relative p-2 rounded-xl border transition ${
                dark ? 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
              title="Notifications & Open Follow-ups"
            >
              <Bell className="w-4 h-4" />
              {dashboard.followUpCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {dashboard.followUpCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              className={`p-2 rounded-xl border transition ${
                dark ? 'bg-white/5 border-white/10 hover:bg-white/10 text-[#f3cb89]' : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
              title="Toggle Light / Dark theme"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          {/* Mobile Nav */}
          <div className="flex md:hidden items-center gap-1 w-full overflow-x-auto pt-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                  activeTab === item.id ? 'bg-[#f3cb89] text-[#1a1325]' : 'text-slate-400'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-5 space-y-5 overflow-y-auto">
          {activeTab === 'dashboard' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold tracking-tight">Welcome back, Vishal! 👋</h1>
                  <p className={`text-xs mt-0.5 ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Let&apos;s make customer support smarter with Aura ✨
                  </p>
                </div>
                <div
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs ${
                    dark ? 'bg-[#120e24] border-white/10 text-slate-300' : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5 text-[#f3cb89]" />
                  <select
                    value={timeframe}
                    onChange={(e) => setTimeframe(e.target.value)}
                    className="bg-transparent focus:outline-none cursor-pointer"
                  >
                    <option value="Last 24 Hours" className="text-slate-900">Last 24 Hours</option>
                    <option value="Last 7 Days" className="text-slate-900">Last 7 Days</option>
                    <option value="All Time" className="text-slate-900">All Time</option>
                  </select>
                </div>
              </div>

              <DashboardHome
                dashboard={dashboard}
                calls={visibleCalls}
                orders={orders}
                settings={settings}
                voices={voices}
                isCallActive={voiceCall.isCallActive}
                onSettingsChange={handleSettingsChange}
                onResetSettings={handleResetSettings}
                onOpenCallDetail={handleOpenCallDetail}
                onNavigate={setActiveTab}
                dark={dark}
              />
            </>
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
              dark={dark}
            />
          )}

          {activeTab === 'history' && (
            <CallHistory
              calls={visibleCalls}
              orders={orders}
              initialSelectedId={selectedCallId}
              dark={dark}
            />
          )}

          {activeTab === 'analytics' && (
            <ManagerDashboard
              dashboard={dashboard}
              calls={calls}
              n8nConfigured={Boolean(providers?.n8n)}
              onTestN8n={handleTestN8n}
              onResolveFollowUp={handleResolveFollowUp}
              dark={dark}
            />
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
              dark={dark}
            />
          )}
        </main>
      </div>
    </div>
  );
}
