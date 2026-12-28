import React, { useState } from 'react';
import { BarChart3, CheckCircle2, PhoneCall, AlertCircle, Workflow, Send, Loader2 } from 'lucide-react';

export function ManagerDashboard({ dashboard, n8nConfigured, onTestN8n }) {
  const [testingWebhook, setTestingWebhook] = useState(false);

  const handleTest = async () => {
    setTestingWebhook(true);
    try {
      await onTestN8n();
    } finally {
      setTestingWebhook(false);
    }
  };

  const maxReasonCount = Math.max(1, ...(dashboard.topReasons || []).map((r) => r.count));

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Calls Handled</span>
            <PhoneCall className="w-4 h-4 text-aura-600" />
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-2">{dashboard.totalCalls}</div>
          <div className="text-xs text-slate-500 mt-1">All browser support calls</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Share Resolved</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-3xl font-bold text-emerald-700 mt-2">{dashboard.resolvedRate}%</div>
          <div className="text-xs text-slate-500 mt-1">
            {dashboard.resolvedCount} of {dashboard.totalCalls} resolved autonomously
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Needs Follow-up</span>
            <AlertCircle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-3xl font-bold text-amber-700 mt-2">{dashboard.followUpCount}</div>
          <div className="text-xs text-slate-500 mt-1">Human handoffs &amp; unresolved calls</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Avg Response Latency</span>
            <BarChart3 className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-2">
            {dashboard.avgResponseTimeMs ? `${(dashboard.avgResponseTimeMs / 1000).toFixed(2)}s` : '—'}
          </div>
          <div className="text-xs text-slate-500 mt-1">End-of-speech to first audio</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Top Call Reasons */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">Top Customer Reasons</h3>
          {(!dashboard.topReasons || dashboard.topReasons.length === 0) ? (
            <p className="text-xs text-slate-500">No calls recorded yet. Make a test call to see intent analytics.</p>
          ) : (
            <div className="space-y-3">
              {dashboard.topReasons.map((item) => (
                <div key={item.intent} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700">{item.intent}</span>
                    <span className="font-semibold text-slate-900">{item.count}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-aura-600 rounded-full"
                      style={{ width: `${Math.round((item.count / maxReasonCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Calls Needing Follow-up */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">Calls Needing Follow-up</h3>
          {(!dashboard.followUpCalls || dashboard.followUpCalls.length === 0) ? (
            <p className="text-xs text-slate-500">
              No escalated or unresolved calls right now. Try reporting a damaged item or requesting a human agent.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[260px] overflow-y-auto">
              {dashboard.followUpCalls.map((c) => (
                <div key={c.call_id} className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-amber-950">
                      {c.call_id} {c.order_id ? `· ${c.order_id}` : ''}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-medium">
                      {c.resolution_status}
                    </span>
                  </div>
                  <p className="text-amber-900">{c.handoff?.reason || c.customer_intent}</p>
                  <p className="text-amber-800">{c.handoff?.summary || c.call_summary}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* n8n Webhook Automation Feed */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <Workflow className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">n8n Workflow Automation Sync</h3>
              <p className="text-xs text-slate-500">
                Webhook status:{' '}
                <span className={n8nConfigured ? 'text-emerald-700 font-medium' : 'text-slate-600 font-medium'}>
                  {n8nConfigured ? 'Connected (N8N_WEBHOOK_URL set)' : 'Standalone mode (import n8n/aura-skincare-workflow.json to connect)'}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleTest}
            disabled={testingWebhook}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-800 transition"
          >
            {testingWebhook ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            Test n8n Webhook
          </button>
        </div>

        {(!dashboard.n8nLogs || dashboard.n8nLogs.length === 0) ? (
          <p className="text-xs text-slate-500">
            Events (`call_completed`, `human_handoff`, `order_cancelled`) appear here after calls or test pings.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 max-h-[220px] overflow-y-auto">
            {dashboard.n8nLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <span className="font-mono font-semibold text-slate-800">{log.event}</span>
                  <span className="text-slate-500 ml-2">{log.summary}</span>
                </div>
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                    log.status === 'delivered' || log.status === 'received'
                      ? 'bg-emerald-100 text-emerald-800'
                      : log.status === 'failed'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {log.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
