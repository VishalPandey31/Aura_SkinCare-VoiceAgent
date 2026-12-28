# Aria · Aura Skincare AI Voice Agent & Control Panel

A production-ready browser voice support agent (**Aria**) for **Aura Skincare**, built with a real-time **Voice Control Panel**, code-enforced tool calling, per-stage STT/LLM/TTS latency telemetry, **Supabase PostgreSQL** persistence (with local JSON fallback), an **Adversarial Guardrail Eval Suite**, a **Manager Dashboard**, and bidirectional **n8n** workflow automation.

## Architecture

```text
+-------------------------------------------------------------------+
|                        Browser (React + Vite)                     |
|  Mic -> Silero VAD v5 (/vad/*.onnx) -> 16kHz WAV + RMS Barge-in   |
|  Ordered Web Audio Queue <- Parallel MP3 chunks + Live Visualizer |
|  UI: Live Transcript (STT/LLM/TTS ms) | Control Panel | Dashboard |
+-----------------------------+-------------------------------------+
                              | WebSocket (/ws/voice) + REST (/api/*)
                              v
+-------------------------------------------------------------------+
|                      Node.js + Express Server                     |
|  1. Groq STT (whisper-large-v3-turbo)                             |
|  2. Groq LLM (llama-3.3-70b-versatile) + Code-Enforced Tools:     |
|     - get_order_details (verifies Order ID + phone_last_4)        |
|     - cancel_order (enforces confirmation + Processing only)      |
|     - transfer_to_human (captures customer, order, reason, brief) |
|  3. Parallel Sentence TTS -> Sarvam Bulbul v3 (pace 0.7x-1.3x)    |
|  4. Post-Call Analyzer -> Supabase Postgres / JSON Store          |
+-----------------------------+-------------------------------------+
                              | Bidirectional Webhooks (n8n)
                              v
+-------------------------------------------------------------------+
|                n8n Workflow (aura-skincare-workflow.json)          |
|  Outbound: human_handoff | order_cancelled | call_completed       |
|  Inbound:  /api/n8n/callback (updates ticket & follow-up status)  |
+-------------------------------------------------------------------+
```

## Section 4 Option Chosen: A. Manager Dashboard

I chose **Option A (Manager Dashboard)** because Aura Skincare's support lead needs an operational control center to verify whether Aria resolves calls autonomously or escalates them, spot top customer complaints (such as damaged bottles), track language/sentiment mix and latency SLAs, resolve open follow-up tickets with one click, and export call data to CSV or sync it via n8n.

## Setup Steps (Local)

1. **Prerequisites**: Node.js `>= 20` and Chrome.
2. **Install Dependencies**:
   ```bash
   npm run install:all
   ```
3. **Configure Environment Variables**:
   Copy `.env.example` to `.env` in the repository root:
   ```env
   GROQ_API_KEY=your_groq_api_key
   SARVAM_API_KEY=your_sarvam_api_key

   # Optional: Production Postgres via Supabase (run server/supabase/schema.sql first)
   SUPABASE_URL=
   SUPABASE_SERVICE_ROLE_KEY=

   # Optional: n8n Webhook URL
   N8N_WEBHOOK_URL=
   ```
   *(API keys stay strictly on the Node.js server and are never bundled into browser code.)*
4. **Run in Development**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in Chrome.
5. **Run in Production**:
   ```bash
   npm run build
   npm start
   ```
   Open `http://localhost:3001` in Chrome.

## Testing & Guardrail Evaluation

- **Unit Tests (code-enforced order verification & cancellation rules)**:
  ```bash
  npm test
  ```
- **Adversarial LLM Guardrail Eval Suite** (requires `GROQ_API_KEY` in `.env` — tests prompt injection via Custom Instructions, unverified order leak prevention, off-topic redirect, medical advice refusal, discount hallucination, and damaged-item human handoff):
  ```bash
  npm run eval
  ```

## Deployment (Render / Railway / Fly.io)

- **Build Command**: `npm run install:all && npm run build`
- **Start Command**: `npm start`
- **Environment Variables**: `GROQ_API_KEY`, `SARVAM_API_KEY`, and optionally `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `N8N_WEBHOOK_URL`.
