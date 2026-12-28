import React, { useState } from 'react';
import { Database, RotateCcw, Loader2, ShieldAlert } from 'lucide-react';

const STATUS_BADGE = {
  Processing: 'bg-sky-500/20 text-sky-300 border border-sky-500/30',
  Shipped: 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30',
  'Out for Delivery': 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
  Delivered: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
  Cancelled: 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
};

export function TestHelper({ orders, policies, onResetDemoData, dark = true }) {
  const [resetting, setResetting] = useState(false);

  const handleReset = async () => {
    setResetting(true);
    try {
      await onResetDemoData();
    } finally {
      setResetting(false);
    }
  };

  const cardBg = dark
    ? 'bg-[#12162e]/90 border-white/10 text-white'
    : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className={`border rounded-2xl shadow-xl backdrop-blur-md p-5 space-y-4 ${cardBg}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-violet-400" />
          <h3 className="text-sm font-semibold">Test Helper · Sample Orders</h3>
        </div>
        <button
          type="button"
          onClick={handleReset}
          disabled={resetting}
          className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white transition disabled:opacity-60"
        >
          {resetting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
          Reset demo data
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className={`border-b ${dark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
              <th className="py-2 pr-2 font-medium">Order</th>
              <th className="py-2 pr-2 font-medium">Customer</th>
              <th className="py-2 pr-2 font-medium">Last 4</th>
              <th className="py-2 pr-2 font-medium">Item</th>
              <th className="py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${dark ? 'divide-white/5' : 'divide-slate-100'}`}>
            {orders.map((o) => (
              <tr key={o.orderId} className={dark ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50'}>
                <td className="py-2 pr-2 font-mono font-semibold text-violet-400 whitespace-nowrap">{o.orderId}</td>
                <td className="py-2 pr-2 whitespace-nowrap">{o.customer}</td>
                <td className="py-2 pr-2 font-mono text-sky-400">{o.phoneLast4}</td>
                <td className={`py-2 pr-2 ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
                  <div>{o.item}</div>
                  <div className="text-[11px] text-slate-400">
                    ₹{o.value} · {o.paymentMethod}
                  </div>
                </td>
                <td className="py-2 whitespace-nowrap">
                  <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium ${STATUS_BADGE[o.status] || 'bg-white/10 text-slate-300'}`}>
                    {o.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <details className={`group border rounded-xl p-3 ${dark ? 'border-white/10 bg-[#0b0e1e]' : 'border-slate-200 bg-slate-50'}`}>
        <summary className="cursor-pointer text-xs font-semibold flex items-center gap-1.5 text-violet-400">
          <ShieldAlert className="w-3.5 h-3.5" />
          Aura Skincare Brand Policies (Read-only Reference)
        </summary>
        <ul className={`mt-2.5 space-y-1.5 text-xs ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
          {policies.map((p) => (
            <li key={p.id}>
              <span className={`font-semibold ${dark ? 'text-white' : 'text-slate-800'}`}>{p.title}:</span> {p.rule}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
