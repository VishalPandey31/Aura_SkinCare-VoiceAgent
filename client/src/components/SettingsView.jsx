import React, { useState } from 'react';
import { User, Building2, Workflow, Sliders, Check, RotateCcw, Loader2, ShieldAlert, Database } from 'lucide-react';
import { ControlPanel } from './ControlPanel';

const STATUS_BADGE = {
  Processing: 'bg-sky-500/20 text-sky-300 border border-sky-500/30',
  Shipped: 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30',
  'Out for Delivery': 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
  Delivered: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
  Cancelled: 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
};

export function SettingsView({
  orders,
  policies,
  settings,
  voices,
  providers,
  storageMode,
  isCallActive,
  onSettingsChange,
  onResetSettings,
  onResetDemoData,
  onTestN8n,
  dark = true
}) {
  const [subTab, setSubTab] = useState('profile'); // profile | business | integrations | advanced
  const [agentName, setAgentName] = useState('Aria');
  const [agentDesc, setAgentDesc] = useState(
    'A helpful and friendly AI voice support assistant from Aura Skincare.'
  );
  const [savedToast, setSavedToast] = useState(false);
  const [resettingOrders, setResettingOrders] = useState(false);
  const [testingN8n, setTestingN8n] = useState(false);

  const cardBg = dark
    ? 'bg-[#120e24]/95 border-white/10 text-white'
    : 'bg-white border-slate-200 text-slate-900';
  const boxCls = dark ? 'bg-[#090714] border-white/10' : 'bg-slate-50 border-slate-200';

  const subNav = [
    { id: 'profile', label: 'Agent Profile', icon: User },
    { id: 'business', label: 'Business Info & Orders', icon: Building2 },
    { id: 'integrations', label: 'Integrations', icon: Workflow },
    { id: 'advanced', label: 'Voice Defaults', icon: Sliders }
  ];

  const handleSaveSettings = () => {
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1600);
  };

  const handleResetOrders = async () => {
    setResettingOrders(true);
    try {
      await onResetDemoData();
    } finally {
      setResettingOrders(false);
    }
  };

  const handleTestN8n = async () => {
    setTestingN8n(true);
    try {
      await onTestN8n();
    } finally {
      setTestingN8n(false);
    }
  };

  return (
    <div className={`border rounded-2xl shadow-xl p-5 space-y-5 ${cardBg}`}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-violet-500/20 border border-violet-400/30 flex items-center justify-center text-violet-300">
            <Sliders className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold">Settings</h2>
            <p className="text-xs text-slate-400">Configure your agent, mock orders, and integrations</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSaveSettings}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-lg transition"
        >
          {savedToast ? (
            <>
              <Check className="w-3.5 h-3.5" />
              Saved!
            </>
          ) : (
            'Save Settings'
          )}
        </button>
      </div>

      {/* Left Sub-Nav + Right Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-3 space-y-1.5">
          {subNav.map((item) => {
            const Icon = item.icon;
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                  active
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow'
                    : dark
                      ? 'text-slate-400 hover:text-white hover:bg-white/5'
                      : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-9">
          {subTab === 'profile' && (
            <div className={`rounded-2xl border p-5 space-y-5 ${boxCls}`}>
              <h3 className="text-sm font-semibold">Agent Profile</h3>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full p-[2px] bg-gradient-to-tr from-[#f3cb89] to-violet-500">
                    <img
                      src="/images/aria-portrait.jpg"
                      alt="Aria"
                      className="w-full h-full rounded-full object-cover object-top"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-bold">{agentName}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        ● Online
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">Your AI Voice Agent · Aura Skincare</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Agent Name</label>
                  <input
                    type="text"
                    value={agentName}
                    onChange={(e) => setAgentName(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 text-xs ${cardBg}`}
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Description</label>
                  <textarea
                    rows={3}
                    value={agentDesc}
                    onChange={(e) => setAgentDesc(e.target.value)}
                    className={`w-full rounded-xl border px-3 py-2 text-xs ${cardBg}`}
                  />
                </div>
              </div>
            </div>
          )}

          {subTab === 'business' && (
            <div className="space-y-4">
              <div className={`rounded-2xl border p-5 space-y-4 ${boxCls}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <Database className="w-4 h-4 text-[#f3cb89]" />
                    Sample Orders (Demo Test Helper)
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

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-slate-400">
                        <th className="py-2 pr-2 font-medium">Order</th>
                        <th className="py-2 pr-2 font-medium">Customer</th>
                        <th className="py-2 pr-2 font-medium">Phone Last 4</th>
                        <th className="py-2 pr-2 font-medium">Item &amp; Value</th>
                        <th className="py-2 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {(orders || []).map((o) => (
                        <tr key={o.orderId}>
                          <td className="py-2 pr-2 font-mono font-semibold text-[#f3cb89]">{o.orderId}</td>
                          <td className="py-2 pr-2">{o.customer}</td>
                          <td className="py-2 pr-2 font-mono text-sky-400">{o.phoneLast4}</td>
                          <td className="py-2 pr-2 text-slate-300">
                            {o.item} · ₹{o.value} ({o.paymentMethod})
                          </td>
                          <td className="py-2">
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${STATUS_BADGE[o.status] || ''}`}>
                              {o.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className={`rounded-2xl border p-5 space-y-2.5 ${boxCls}`}>
                <h3 className="text-sm font-semibold flex items-center gap-2 text-[#f3cb89]">
                  <ShieldAlert className="w-4 h-4" />
                  Immutable Aura Skincare Policies
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {(policies || []).map((p) => (
                    <li key={p.id}>
                      <span className="font-semibold text-white">{p.title}:</span> {p.rule}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {subTab === 'integrations' && (
            <div className={`rounded-2xl border p-5 space-y-4 ${boxCls}`}>
              <h3 className="text-sm font-semibold">Connected Providers &amp; Workflows</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className={`p-3.5 rounded-xl border ${cardBg}`}>
                  <div className="text-slate-400">Groq STT + LLM</div>
                  <div className={`font-semibold mt-1 ${providers?.groq ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {providers?.groq ? '● Connected' : '● Missing GROQ_API_KEY'}
                  </div>
                </div>
                <div className={`p-3.5 rounded-xl border ${cardBg}`}>
                  <div className="text-slate-400">Sarvam AI TTS (Bulbul v3)</div>
                  <div className={`font-semibold mt-1 ${providers?.sarvam ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {providers?.sarvam ? '● Connected' : '● Missing SARVAM_API_KEY'}
                  </div>
                </div>
                <div className={`p-3.5 rounded-xl border ${cardBg}`}>
                  <div className="text-slate-400">Storage Engine</div>
                  <div className="font-semibold mt-1 text-sky-400">
                    {storageMode === 'supabase_postgres' ? 'Supabase PostgreSQL' : 'Local JSON Store'}
                  </div>
                </div>
                <div className={`p-3.5 rounded-xl border ${cardBg} flex items-center justify-between`}>
                  <div>
                    <div className="text-slate-400">n8n Cloud Webhook</div>
                    <div className={`font-semibold mt-1 ${providers?.n8n ? 'text-emerald-400' : 'text-slate-300'}`}>
                      {providers?.n8n ? '● Configured' : 'Standalone'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleTestN8n}
                    disabled={testingN8n}
                    className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-medium"
                  >
                    {testingN8n ? 'Testing...' : 'Test'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {subTab === 'advanced' && (
            <ControlPanel
              settings={settings}
              voices={voices}
              onChange={onSettingsChange}
              onReset={onResetSettings}
              isCallActive={isCallActive}
              dark={dark}
            />
          )}
        </div>
      </div>
    </div>
  );
}
