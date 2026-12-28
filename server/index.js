import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import { WebSocketServer } from 'ws';

import { AURA_POLICIES, DEFAULT_VOICE_SETTINGS } from './data/policies.js';
import {
  addN8nLog,
  clearN8nLogs,
  getCallById,
  getCalls,
  getN8nLogs,
  getOrders,
  isSupabaseConfigured,
  resetOrders,
  resolveCallFollowUp,
  syncStoreFromSupabase
} from './data/store.js';
import { hasGroqKey } from './services/groqService.js';
import { dispatchN8nEvent, isN8nConfigured } from './services/n8nService.js';
import { hasSarvamKey, SARVAM_VOICES, synthesizeSpeech } from './services/sarvamService.js';
import { attachVoiceSession } from './ws/voiceSession.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '.env') });

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Simple token-bucket API rate limiter (protects free-tier APIs from burst abuse)
const rateBuckets = new Map();
function apiRateLimiter(req, res, next) {
  if (req.path === '/api/health') return next();
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const entry = rateBuckets.get(ip) || { count: 0, windowStart: now };
  if (now - entry.windowStart > 60000) {
    entry.count = 0;
    entry.windowStart = now;
  }
  entry.count += 1;
  rateBuckets.set(ip, entry);
  if (entry.count > 120) {
    return res.status(429).json({ ok: false, error: 'Rate limit exceeded. Please wait a moment.' });
  }
  return next();
}
app.use('/api', apiRateLimiter);

// Health & provider readiness check (supports ?deep=true to verify live Groq/Sarvam auth)
app.get('/api/health', async (req, res) => {
  const result = {
    ok: true,
    storage: isSupabaseConfigured() ? 'supabase_postgres' : 'local_json',
    providers: {
      groq: hasGroqKey(),
      sarvam: hasSarvamKey(),
      n8n: isN8nConfigured()
    },
    defaults: DEFAULT_VOICE_SETTINGS
  };

  if (req.query.deep === 'true') {
    result.liveCheck = {};
    if (hasGroqKey()) {
      try {
        const gRes = await fetch('https://api.groq.com/openai/v1/models', {
          headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` }
        });
        result.liveCheck.groq = gRes.ok ? 'reachable' : `http_${gRes.status}`;
      } catch (err) {
        result.liveCheck.groq = `error:${err.message}`;
      }
    }
    result.liveCheck.sarvam = hasSarvamKey() ? 'key_present' : 'missing_key';
  }

  res.json(result);
});

// Policies & Voices metadata
app.get('/api/config', (_req, res) => {
  res.json({
    brand: 'Aura Skincare',
    agent: 'Aria',
    policies: AURA_POLICIES,
    voices: SARVAM_VOICES,
    defaults: DEFAULT_VOICE_SETTINGS
  });
});

// Voice Preview endpoint
app.post('/api/voice-preview', async (req, res) => {
  try {
    const { voice = 'simran', speed = 1.0, language = 'Auto-detect', text } = req.body || {};
    const voiceObj = SARVAM_VOICES.find((v) => v.id === voice) || SARVAM_VOICES[0];
    const sample = text || voiceObj.sampleText;

    const result = await synthesizeSpeech({
      text: sample,
      speed,
      voice: voiceObj.id,
      language
    });

    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(503).json({ ok: false, error: err.message || 'Voice preview failed' });
  }
});

// Orders & Demo Reset
app.get('/api/orders', (_req, res) => {
  res.json({ orders: getOrders() });
});

app.post('/api/orders/reset', (_req, res) => {
  const orders = resetOrders();
  res.json({ ok: true, orders });
});

// Call Records, Export & Follow-up Resolution
app.get('/api/calls', (_req, res) => {
  res.json({ calls: getCalls() });
});

app.get('/api/calls/export.csv', (req, res) => {
  const statusFilter = String(req.query.status || 'ALL').toUpperCase();
  const calls = getCalls().filter((c) => {
    if (statusFilter === 'ALL') return true;
    if (statusFilter === 'RESOLVED') return c.resolution_status === 'RESOLVED';
    if (statusFilter === 'HANDED_OFF') return c.handed_off_to_human || c.resolution_status === 'HANDED_OFF';
    return c.resolution_status !== 'RESOLVED' && !c.handed_off_to_human;
  });
  const headers = [
    'call_id',
    'created_at',
    'customer_intent',
    'order_id',
    'customer_verified',
    'resolution_status',
    'handed_off_to_human',
    'language',
    'customer_sentiment',
    'avg_response_ms',
    'tools_used',
    'call_summary'
  ];
  const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const rows = calls.map((c) =>
    [
      c.call_id,
      c.created_at || '',
      c.customer_intent,
      c.order_id || '',
      c.customer_verified,
      c.resolution_status,
      c.handed_off_to_human,
      c.language,
      c.customer_sentiment,
      c.latency_stats?.avg_response_ms ?? '',
      (c.tools_used || []).join('; '),
      c.call_summary
    ]
      .map(escapeCsv)
      .join(',')
  );
  const filename =
    statusFilter === 'ALL'
      ? 'aura-skincare-calls.csv'
      : `aura-skincare-calls-${statusFilter.toLowerCase()}.csv`;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  // Include UTF-8 BOM so Microsoft Excel renders Hindi/Devanagari and ₹ symbols cleanly
  res.send('\uFEFF' + [headers.join(','), ...rows].join('\n'));
});

app.get('/api/calls/:callId', (req, res) => {
  const call = getCallById(req.params.callId);
  if (!call) {
    return res.status(404).json({ error: 'Call record not found' });
  }
  return res.json({ call });
});

app.post('/api/calls/:callId/resolve', async (req, res) => {
  const updated = resolveCallFollowUp(req.params.callId, req.body?.notes);
  if (!updated) {
    return res.status(404).json({ ok: false, error: 'Call record not found' });
  }
  const n8nLog = await dispatchN8nEvent('follow_up_resolved', {
    call_id: updated.call_id,
    order_id: updated.order_id,
    notes: updated.follow_up_notes
  });
  res.json({ ok: true, call: updated, n8nLog });
});

// Section 4 Option A: Manager Dashboard Analytics
app.get('/api/dashboard', (_req, res) => {
  const calls = getCalls();
  const totalCalls = calls.length;
  const resolvedCount = calls.filter((c) => c.resolution_status === 'RESOLVED').length;
  const followUpCalls = calls.filter(
    (c) =>
      !c.follow_up_resolved &&
      (c.handed_off_to_human ||
        c.resolution_status === 'HANDED_OFF' ||
        c.resolution_status === 'FOLLOW_UP_NEEDED' ||
        c.resolution_status === 'UNRESOLVED')
  );

  const intentCounts = {};
  const languageCounts = {};
  const sentimentCounts = {};
  for (const call of calls) {
    const intent = call.customer_intent || 'OTHER';
    intentCounts[intent] = (intentCounts[intent] || 0) + 1;
    const lang = call.language || 'English';
    languageCounts[lang] = (languageCounts[lang] || 0) + 1;
    const sentiment = call.customer_sentiment || 'NEUTRAL';
    sentimentCounts[sentiment] = (sentimentCounts[sentiment] || 0) + 1;
  }

  const topReasons = Object.entries(intentCounts)
    .map(([intent, count]) => ({ intent, count }))
    .sort((a, b) => b.count - a.count);

  const avgResponseMsList = calls
    .flatMap((c) =>
      (c.transcript || [])
        .filter((t) => t.role === 'aria' && typeof t.responseTimeMs === 'number')
        .map((t) => t.responseTimeMs)
    );
  const avgResponseTimeMs =
    avgResponseMsList.length > 0
      ? Math.round(avgResponseMsList.reduce((a, b) => a + b, 0) / avgResponseMsList.length)
      : null;

  res.json({
    storage: isSupabaseConfigured() ? 'supabase_postgres' : 'local_json',
    totalCalls,
    resolvedCount,
    resolvedRate: totalCalls > 0 ? Math.round((resolvedCount / totalCalls) * 100) : 0,
    followUpCount: followUpCalls.length,
    avgResponseTimeMs,
    topReasons,
    languageCounts,
    sentimentCounts,
    followUpCalls: followUpCalls.slice(0, 20),
    n8nLogs: getN8nLogs()
  });
});

// n8n Integration Endpoints
app.get('/api/n8n/logs', (_req, res) => {
  res.json({
    configured: isN8nConfigured(),
    logs: getN8nLogs()
  });
});

app.delete('/api/n8n/logs', (_req, res) => {
  res.json({ ok: true, logs: clearN8nLogs() });
});

app.post('/api/n8n/test', async (_req, res) => {
  const log = await dispatchN8nEvent('test_ping', {
    message: 'Aura Skincare Aria voice agent n8n webhook test',
    orders_count: getOrders().length
  });
  res.json({ ok: log.status === 'delivered', log });
});

app.post('/api/n8n/callback', (req, res) => {
  const expectedSecret = process.env.N8N_WEBHOOK_SECRET;
  if (expectedSecret && req.headers['x-aura-webhook-secret'] !== expectedSecret) {
    return res.status(401).json({ ok: false, error: 'Invalid webhook secret' });
  }
  const { call_id, ticket_id, message, mark_resolved } = req.body || {};
  if (call_id && mark_resolved) {
    resolveCallFollowUp(call_id, message || `Resolved via n8n ticket ${ticket_id || ''}`);
  }
  const log = addN8nLog({
    event: 'n8n_inbound_callback',
    status: 'received',
    latencyMs: 0,
    ticketId: ticket_id || null,
    summary: message || `Received workflow acknowledgment from n8n${ticket_id ? ` (${ticket_id})` : ''}`
  });
  return res.json({ ok: true, log });
});

// Serve built React frontend in production
const clientDistPath = path.resolve(__dirname, '../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/ws')) return next();
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws/voice', maxPayload: 10 * 1024 * 1024 });

wss.on('connection', (ws) => {
  attachVoiceSession(ws);
});

syncStoreFromSupabase().then((syncInfo) => {
  server.listen(PORT, () => {
    console.log(`[Aura Server] Listening on http://localhost:${PORT}`);
    console.log(
      `[Aura Server] Storage: ${syncInfo.mode} | Groq: ${hasGroqKey() ? 'READY' : 'MISSING KEY'} | Sarvam: ${
        hasSarvamKey() ? 'READY' : 'MISSING KEY'
      } | n8n: ${isN8nConfigured() ? 'CONFIGURED' : 'LOCAL-ONLY'}`
    );
  });
});
