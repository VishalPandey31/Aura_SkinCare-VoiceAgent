import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'runtime-db.json');

export const INITIAL_ORDERS = [
  {
    orderId: 'ORD-101',
    customer: 'Priya Sharma',
    phoneLast4: '4321',
    item: 'Vitamin C Serum (30ml)',
    value: 699,
    paymentMethod: 'Prepaid',
    status: 'Out for Delivery',
    notes: 'BlueDart BD-982103. Expected by 6 PM today.'
  },
  {
    orderId: 'ORD-102',
    customer: 'Rahul Verma',
    phoneLast4: '8890',
    item: 'Hydrating Sunscreen SPF 50',
    value: 499,
    paymentMethod: 'Prepaid',
    status: 'Delivered',
    notes: 'Delhivery DL-441029. Delivered 14 days ago.'
  },
  {
    orderId: 'ORD-103',
    customer: 'Ananya Patel',
    phoneLast4: '1177',
    item: 'Green Tea Face Wash + Toner',
    value: 850,
    paymentMethod: 'COD',
    status: 'Processing',
    notes: 'Ordered 3 hours ago.'
  },
  {
    orderId: 'ORD-104',
    customer: 'Karan Mehta',
    phoneLast4: '5602',
    item: 'Night Repair Cream',
    value: 1250,
    paymentMethod: 'Prepaid',
    status: 'Delivered',
    notes: 'BlueDart BD-982377. Delivered 3 days ago.'
  },
  {
    orderId: 'ORD-105',
    customer: 'Sneha Iyer',
    phoneLast4: '7345',
    item: 'Skincare Gift Box',
    value: 2799,
    paymentMethod: 'Prepaid',
    status: 'Shipped',
    notes: 'Delhivery DL-441506. Expected in 2 days.'
  },
  {
    orderId: 'ORD-106',
    customer: 'Imran Khan',
    phoneLast4: '2468',
    item: 'Rose Toner (glass bottle)',
    value: 450,
    paymentMethod: 'COD',
    status: 'Delivered',
    notes: 'BlueDart BD-982410. Delivered yesterday.'
  }
];

function cloneInitialOrders() {
  return INITIAL_ORDERS.map((o) => ({ ...o }));
}

export function isSupabaseConfigured() {
  return Boolean(
    process.env.SUPABASE_URL &&
      process.env.SUPABASE_URL.startsWith('https://') &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY.length > 20
  );
}

async function supabaseRest(tablePath, options = {}) {
  const baseUrl = process.env.SUPABASE_URL.replace(/\/$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const response = await fetch(`${baseUrl}/rest/v1/${tablePath}`, {
    ...options,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: options.prefer || 'return=representation',
      ...(options.headers || {})
    }
  });
  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Supabase REST error (${response.status}): ${errText}`);
  }
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

function toDbOrder(o) {
  return {
    order_id: o.orderId,
    customer: o.customer,
    phone_last_4: o.phoneLast4,
    item: o.item,
    value: o.value,
    payment_method: o.paymentMethod,
    status: o.status,
    notes: o.notes,
    updated_at: new Date().toISOString()
  };
}

function fromDbOrder(row) {
  return {
    orderId: row.order_id,
    customer: row.customer,
    phoneLast4: row.phone_last_4,
    item: row.item,
    value: row.value,
    paymentMethod: row.payment_method,
    status: row.status,
    notes: row.notes
  };
}

function loadDb() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
      return {
        orders: Array.isArray(parsed.orders) && parsed.orders.length > 0 ? parsed.orders : cloneInitialOrders(),
        calls: Array.isArray(parsed.calls) ? parsed.calls : [],
        n8nLogs: Array.isArray(parsed.n8nLogs) ? parsed.n8nLogs : [],
        callCounter: typeof parsed.callCounter === 'number' ? parsed.callCounter : 1
      };
    }
  } catch (err) {
    console.warn('[Store] Failed to load runtime-db.json, starting fresh:', err.message);
  }
  return {
    orders: cloneInitialOrders(),
    calls: [],
    n8nLogs: [],
    callCounter: 1
  };
}

let state = loadDb();

function persistLocal() {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(state, null, 2), 'utf8');
  } catch (err) {
    console.error('[Store] Persist error:', err.message);
  }
}

export async function syncStoreFromSupabase() {
  if (!isSupabaseConfigured()) return { mode: 'local_json' };
  try {
    const existingOrders = await supabaseRest('aura_orders?select=*&order=order_id.asc');
    if (Array.isArray(existingOrders) && existingOrders.length === 0) {
      await supabaseRest('aura_orders', {
        method: 'POST',
        body: JSON.stringify(cloneInitialOrders().map(toDbOrder))
      });
    } else if (Array.isArray(existingOrders) && existingOrders.length > 0) {
      state.orders = existingOrders.map(fromDbOrder);
    }

    const existingCalls = await supabaseRest('aura_calls?select=*&order=created_at.desc&limit=100');
    if (Array.isArray(existingCalls)) {
      state.calls = existingCalls;
      let maxNum = 0;
      for (const c of existingCalls) {
        const m = String(c.call_id || '').match(/CALL-(\d+)/);
        if (m) maxNum = Math.max(maxNum, Number(m[1]));
      }
      state.callCounter = Math.max(state.callCounter, maxNum + 1);
    }

    const existingLogs = await supabaseRest('aura_n8n_logs?select=*&order=created_at.desc&limit=50');
    if (Array.isArray(existingLogs)) {
      state.n8nLogs = existingLogs.map((l) => ({
        id: l.id,
        event: l.event,
        status: l.status,
        httpStatus: l.http_status,
        latencyMs: l.latency_ms,
        summary: l.summary,
        ticketId: l.ticket_id,
        timestamp: l.created_at
      }));
    }
    persistLocal();
    return { mode: 'supabase_postgres' };
  } catch (err) {
    console.warn('[Store] Supabase sync fallback to local JSON:', err.message);
    return { mode: 'local_json', warning: err.message };
  }
}

export function getOrders() {
  return state.orders.map((o) => ({ ...o }));
}

export function normalizeOrderId(raw) {
  const str = String(raw || '').trim().toUpperCase();
  const digitsMatch = str.match(/(\d{3})\b/);
  if (digitsMatch && (str.includes('ORD') || /^\D*\d{3}\D*$/.test(str))) {
    return `ORD-${digitsMatch[1]}`;
  }
  return str.replace(/[^A-Z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
}

export function findOrderById(orderId) {
  if (!orderId) return null;
  const normalized = normalizeOrderId(orderId);
  return state.orders.find((o) => o.orderId.toUpperCase() === normalized) || null;
}

export function updateOrderStatus(orderId, newStatus, appendNote) {
  const normalized = normalizeOrderId(orderId);
  const idx = state.orders.findIndex((o) => o.orderId.toUpperCase() === normalized);
  if (idx === -1) return null;
  state.orders[idx] = {
    ...state.orders[idx],
    status: newStatus,
    notes: appendNote ? `${state.orders[idx].notes} | ${appendNote}` : state.orders[idx].notes
  };
  persistLocal();

  if (isSupabaseConfigured()) {
    const row = state.orders[idx];
    supabaseRest(`aura_orders?order_id=eq.${encodeURIComponent(row.orderId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: row.status,
        notes: row.notes,
        updated_at: new Date().toISOString()
      })
    }).catch((err) => console.warn('[Supabase] updateOrderStatus error:', err.message));
  }

  return { ...state.orders[idx] };
}

export function resetOrders() {
  state.orders = cloneInitialOrders();
  persistLocal();

  if (isSupabaseConfigured()) {
    supabaseRest('aura_orders?on_conflict=order_id', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: JSON.stringify(state.orders.map(toDbOrder))
    }).catch((err) => console.warn('[Supabase] resetOrders error:', err.message));
  }

  return getOrders();
}

export function nextCallId() {
  const num = state.callCounter;
  state.callCounter += 1;
  persistLocal();
  return `CALL-${String(num).padStart(4, '0')}`;
}

export function saveCallRecord(record) {
  const existingIdx = state.calls.findIndex((c) => c.call_id === record.call_id);
  if (existingIdx >= 0) {
    state.calls[existingIdx] = record;
  } else {
    state.calls.unshift(record);
  }
  persistLocal();

  if (isSupabaseConfigured()) {
    supabaseRest('aura_calls?on_conflict=call_id', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: JSON.stringify({
        call_id: record.call_id,
        customer_intent: record.customer_intent,
        order_id: record.order_id,
        customer_verified: record.customer_verified,
        resolution_status: record.resolution_status,
        tools_used: record.tools_used,
        handed_off_to_human: record.handed_off_to_human,
        language: record.language,
        customer_sentiment: record.customer_sentiment,
        voice_settings: record.voice_settings,
        call_summary: record.call_summary,
        duration_seconds: record.duration_seconds || 0,
        end_reason: record.end_reason || null,
        handoff: record.handoff || null,
        transcript: record.transcript || [],
        latency_stats: record.latency_stats || null,
        follow_up_resolved: Boolean(record.follow_up_resolved),
        follow_up_notes: record.follow_up_notes || null,
        created_at: record.created_at || new Date().toISOString()
      })
    }).catch((err) => console.warn('[Supabase] saveCallRecord error:', err.message));
  }

  return record;
}

export function resolveCallFollowUp(callId, notes) {
  const idx = state.calls.findIndex((c) => c.call_id === callId);
  if (idx === -1) return null;
  state.calls[idx] = {
    ...state.calls[idx],
    follow_up_resolved: true,
    resolution_status: 'RESOLVED',
    follow_up_notes: notes || 'Resolved by support manager'
  };
  persistLocal();

  if (isSupabaseConfigured()) {
    supabaseRest(`aura_calls?call_id=eq.${encodeURIComponent(callId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        follow_up_resolved: true,
        resolution_status: 'RESOLVED',
        follow_up_notes: state.calls[idx].follow_up_notes
      })
    }).catch((err) => console.warn('[Supabase] resolveCallFollowUp error:', err.message));
  }

  return state.calls[idx];
}

export function getCalls() {
  return state.calls;
}

export function getCallById(callId) {
  return state.calls.find((c) => c.call_id === callId) || null;
}

export function addN8nLog(entry) {
  const log = {
    id: `n8n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...entry
  };
  state.n8nLogs.unshift(log);
  if (state.n8nLogs.length > 50) {
    state.n8nLogs = state.n8nLogs.slice(0, 50);
  }
  persistLocal();

  if (isSupabaseConfigured()) {
    supabaseRest('aura_n8n_logs', {
      method: 'POST',
      prefer: 'return=minimal',
      body: JSON.stringify({
        id: log.id,
        event: log.event,
        status: log.status,
        http_status: log.httpStatus || null,
        latency_ms: log.latencyMs || 0,
        summary: log.summary,
        ticket_id: log.ticketId || null,
        created_at: log.timestamp
      })
    }).catch((err) => console.warn('[Supabase] addN8nLog error:', err.message));
  }

  return log;
}

export function getN8nLogs() {
  return state.n8nLogs;
}

export function clearN8nLogs() {
  state.n8nLogs = [];
  persistLocal();
  return [];
}
