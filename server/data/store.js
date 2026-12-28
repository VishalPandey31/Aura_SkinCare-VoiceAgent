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

function persist() {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(state, null, 2), 'utf8');
  } catch (err) {
    console.error('[Store] Persist error:', err.message);
  }
}

export function getOrders() {
  return state.orders.map((o) => ({ ...o }));
}

export function normalizeOrderId(raw) {
  const cleaned = String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-');
  if (/^\d{3}$/.test(cleaned)) {
    return `ORD-${cleaned}`;
  }
  if (/^ORD\d{3}$/.test(cleaned)) {
    return `ORD-${cleaned.slice(3)}`;
  }
  return cleaned;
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
  persist();
  return { ...state.orders[idx] };
}

export function resetOrders() {
  state.orders = cloneInitialOrders();
  persist();
  return getOrders();
}

export function nextCallId() {
  const num = state.callCounter;
  state.callCounter += 1;
  persist();
  return `CALL-${String(num).padStart(4, '0')}`;
}

export function saveCallRecord(record) {
  const existingIdx = state.calls.findIndex((c) => c.call_id === record.call_id);
  if (existingIdx >= 0) {
    state.calls[existingIdx] = record;
  } else {
    state.calls.unshift(record);
  }
  persist();
  return record;
}

export function getCalls() {
  return state.calls;
}

export function getCallById(callId) {
  return state.calls.find((c) => c.call_id === callId) || null;
}

export function addN8nLog(entry) {
  state.n8nLogs.unshift({
    id: `n8n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...entry
  });
  if (state.n8nLogs.length > 50) {
    state.n8nLogs = state.n8nLogs.slice(0, 50);
  }
  persist();
  return state.n8nLogs[0];
}

export function getN8nLogs() {
  return state.n8nLogs;
}
