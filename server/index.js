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
  getCallById,
  getCalls,
  getN8nLogs,
  getOrders,
  resetOrders
} from './data/store.js';
import { hasGroqKey } from './services/groqService.js';
import { dispatchN8nEvent, isN8nConfigured } from './services/n8nService.js';
import { hasSarvamKey, SARVAM_VOICES, synthesizeSpeech } from './services/sarvamService.js';
import { attachVoiceSession } from './ws/voiceSession.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load .env from project root or server folder
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '.env') });

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Health & provider readiness check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    providers: {
      groq: hasGroqKey(),
      sarvam: hasSarvamKey(),
      n8n: isN8nConfigured()
    },
    defaults: DEFAULT_VOICE_SETTINGS
  });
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

// Voice Preview endpoint (used by Control Panel preview buttons)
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

    res.json({
      ok: true,
      ...result
    });
  } catch (err) {
    res.status(503).json({
      ok: false,
      error: err.message || 'Voice preview failed'
    });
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

// Call Records & History
app.get('/api/calls', (_req, res) => {
  res.json({ calls: getCalls() });
});

app.get('/api/calls/:callId', (req, res) => {
  const call = getCallById(req.params.callId);
  if (!call) {
    return res.status(404).json({ error: 'Call record not found' });
  }
  return res.json({ call });
});

// Section 4 Option A: Manager Dashboard Analytics
app.get('/api/dashboard', (_req, res) => {
  const calls = getCalls();
  const totalCalls = calls.length;
  const resolvedCount = calls.filter((c) => c.resolution_status === 'RESOLVED').length;
  const followUpCalls = calls.filter(
    (c) => c.handed_off_to_human || c.resolution_status === 'HANDED_OFF' || c.resolution_status === 'FOLLOW_UP_NEEDED' || c.resolution_status === 'UNRESOLVED'
  );

  const intentCounts = {};
  const languageCounts = {};
  for (const call of calls) {
    const intent = call.customer_intent || 'OTHER';
    intentCounts[intent] = (intentCounts[intent] || 0) + 1;
    const lang = call.language || 'English';
    languageCounts[lang] = (languageCounts[lang] || 0) + 1;
  }

  const topReasons = Object.entries(intentCounts)
    .map(([intent, count]) => ({ intent, count }))
    .sort((a, b) => b.count - a.count);

  const avgResponseMsList = calls
    .flatMap((c) => (c.transcript || []).filter((t) => t.role === 'aria' && typeof t.responseTimeMs === 'number').map((t) => t.responseTimeMs));
  const avgResponseTimeMs =
    avgResponseMsList.length > 0
      ? Math.round(avgResponseMsList.reduce((a, b) => a + b, 0) / avgResponseMsList.length)
      : null;

  res.json({
    totalCalls,
    resolvedCount,
    resolvedRate: totalCalls > 0 ? Math.round((resolvedCount / totalCalls) * 100) : 0,
    followUpCount: followUpCalls.length,
    avgResponseTimeMs,
    topReasons,
    languageCounts,
    followUpCalls: followUpCalls.slice(0, 20),
    n8nLogs: getN8nLogs()
  });
});

// n8n Integration Endpoints (test ping + callback)
app.get('/api/n8n/logs', (_req, res) => {
  res.json({
    configured: isN8nConfigured(),
    logs: getN8nLogs()
  });
});

app.post('/api/n8n/test', async (_req, res) => {
  const log = await dispatchN8nEvent('test_ping', {
    message: 'Aura Skincare Aria voice agent n8n webhook test',
    orders_count: getOrders().length
  });
  res.json({ ok: log.status === 'delivered', log });
});

app.post('/api/n8n/callback', (req, res) => {
  const log = addN8nLog({
    event: 'n8n_inbound_callback',
    status: 'received',
    latencyMs: 0,
    summary: req.body?.message || 'Received workflow acknowledgment from n8n'
  });
  res.json({ ok: true, log });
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
const wss = new WebSocketServer({ server, path: '/ws/voice' });

wss.on('connection', (ws) => {
  attachVoiceSession(ws);
});

server.listen(PORT, () => {
  console.log(`[Aura Server] Listening on http://localhost:${PORT}`);
  console.log(
    `[Aura Server] Providers -> Groq: ${hasGroqKey() ? 'READY' : 'MISSING KEY'}, Sarvam: ${
      hasSarvamKey() ? 'READY' : 'MISSING KEY'
    }, n8n Webhook: ${isN8nConfigured() ? 'CONFIGURED' : 'LOCAL-ONLY (optional)'}`
  );
});
