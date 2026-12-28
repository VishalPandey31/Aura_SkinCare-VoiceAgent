import React, { useState } from 'react';
import { Database, RotateCcw, Loader2, ShieldAlert } from 'lucide-react';

const STATUS_BADGE = {
  Processing: 'bg-sky-100 text-sky-800',
  Shipped: 'bg-indigo-100 text-indigo-800',
  'Out for Delivery': 'bg-amber-100 text-amber-800',
  Delivered: 'bg-emerald-100 text-emerald-800',
  Cancelled: 'bg-rose-100 text-rose-800'
};

export function TestHelper({ orders, policies, onResetDemoData }) {
  const [resetting, setResetting] = useState(false);

  const handleReset = async () => {
    setResetting(true);
    try {
      await onResetDemoData();
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-aura-600" />
          <h3 className="text-sm font-semibold text-slate-900">Test Helper · Sample Orders</h3>
        </div>
        <button
          type="button"
          onClick={handleReset}
          disabled={resetting}
          className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white transition disabled:opacity-60"
        >
          {resetting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
          Reset demo data
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2 pr-2 font-medium">Order</th>
              <th className="py-2 pr-2 font-medium">Customer</th>
              <th className="py-2 pr-2 font-medium">Last 4</th>
              <th className="py-2 pr-2 font-medium">Item</th>
              <th className="py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((o) => (
              <tr key={o.orderId} className="hover:bg-slate-50">
                <td className="py-2 pr-2 font-mono font-semibold text-slate-900 whitespace-nowrap">{o.orderId}</td>
                <td className="py-2 pr-2 text-slate-700 whitespace-nowrap">{o.customer}</td>
                <td className="py-2 pr-2 font-mono text-slate-700">{o.phoneLast4}</td>
                <td className="py-2 pr-2 text-slate-600">
                  <div>{o.item}</div>
                  <div className="text-[11px] text-slate-400">
                    ₹{o.value} · {o.paymentMethod}
                  </div>
                </td>
                <td className="py-2 whitespace-nowrap">
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium ${
                      STATUS_BADGE[o.status] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {o.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <details className="group border border-slate-200 rounded-xl bg-slate-50 p-3">
        <summary className="cursor-pointer text-xs font-semibold text-slate-700 flex items-center gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5 text-aura-600" />
          Aura Skincare Brand Policies (Read-only Reference)
        </summary>
        <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600">
          {policies.map((p) => (
            <li key={p.id}>
              <span className="font-semibold text-slate-800">{p.title}:</span> {p.rule}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
