import React, { useCallback, useEffect, useState } from 'react';
import { PhoneCall, History, LayoutDashboard, Sparkles } from 'lucide-react';
import { useVoiceCall } from './hooks/useVoiceCall';
import { CallWorkspace } from './components/CallWorkspace';
import { ControlPanel } from './components/ControlPanel';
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
  const [activeTab, setActiveTab] = useState('call'); // call | history | dashboard
  const [settings, setSettings] = useState(loadSavedSettings);
  const [providers, setProviders] = useState(null);
  const [voices, setVoices] = useState([
    { id: 'simran', name: 'Simran', description: 'Warm, conversational & natural (Default)' },
    { id: 'kavya', name: 'Kavya', description: 'Soft, calm & empathetic' },
    { id: 'priya', name: 'Priya', description: 'Crisp, clear & professional' }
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
      // ignore storage quota errors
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

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Navigation */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-aura-600 text-white flex items-center justify-center shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 leading-tight">Aura Skincare · Aria Support</h1>
              <p className="text-xs text-slate-500">Real-Time AI Voice Agent &amp; Manager Control Panel</p>
            </div>
          </div>

          <nav className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('call')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'call' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PhoneCall className="w-3.5 h-3.5" />
              Voice Call
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'history' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              Call History
              {calls.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-aura-100 text-aura-700 text-[10px]">
                  {calls.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'dashboard' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              Manager Dashboard
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'call' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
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
              />
            </div>

            <div className="lg:col-span-5 space-y-6">
              <ControlPanel
                settings={settings}
                voices={voices}
                onChange={handleSettingsChange}
                onReset={handleResetSettings}
                isCallActive={voiceCall.isCallActive}
              />
              <TestHelper
                orders={orders}
                policies={policies}
                onResetDemoData={handleResetDemoData}
              />
            </div>
          </div>
        )}

        {activeTab === 'history' && <CallHistory calls={calls} />}

        {activeTab === 'dashboard' && (
          <ManagerDashboard
            dashboard={dashboard}
            n8nConfigured={Boolean(providers?.n8n)}
            onTestN8n={handleTestN8n}
            onResolveFollowUp={handleResolveFollowUp}
          />
        )}
      </main>
    </div>
  );
}
