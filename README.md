# Aria · Aura Skincare AI Voice Agent & Control Panel

A browser-based real-time voice support agent (**Aria**) for **Aura Skincare**, built with a live **Voice Control Panel**, code-enforced tool calling, structured call records, a **Manager Dashboard**, and an **n8n** automation workflow.

## Architecture

```text
+-------------------------------------------------------------------+
|                        Browser (React + Vite)                     |
|  Mic -> Silero VAD (@ricky0123/vad-web) -> 16kHz WAV + Barge-in   |
|  Web Audio Queue <- Streaming MP3 chunks                          |
|  UI: Live Transcript | Voice Control Panel | Test Helper | Admin  |
+-----------------------------+-------------------------------------+
                              | WebSocket (/ws/voice) + REST (/api/*)
                              v
+-------------------------------------------------------------------+
|                      Node.js + Express Server                     |
|  1. Groq STT (whisper-large-v3-turbo) -> Customer text            |
|  2. Groq LLM (llama-3.3-70b-versatile) + Tool Calling:            |
|     - get_order_details (verifies Order ID + last 4 digits)       |
|     - cancel_order (code enforces confirmation + Processing only) |
|     - transfer_to_human (captures customer, order, reason, brief) |
|  3. Sentence Splitter -> Sarvam AI TTS (bulbul:v3, pace 0.7-1.3x) |
|  4. Post-call Analyzer -> Structured JSON Call Record + Store     |
+-----------------------------+-------------------------------------+
                              | Webhook POST (optional N8N_WEBHOOK_URL)
                              v
+-------------------------------------------------------------------+
|                n8n Workflow (aura-skincare-workflow.json)          |
|  Routes: human_handoff | order_cancelled | call_completed         |
+-------------------------------------------------------------------+
```

## Section 4 Option Chosen: A. Manager Dashboard

I chose **Option A (Manager Dashboard)** because Aura Skincare's support manager needs a single operational view to track whether Aria is actually resolving tickets or escalating them, what customers call about most, and how fast Aria responds. Grouping calls into **Resolved %**, **Top Customer Reasons**, and **Calls Needing Follow-up** directly helps a D2C support lead spot recurring delivery or product issues (like damaged glass bottles) and route escalations via n8n without reading every raw transcript.

## Setup Steps (Local)

1. **Prerequisites**: Node.js `>= 20` and a modern Chrome browser.
2. **Clone & Install**:
   ```bash
   npm run install:all
   ```
3. **Configure Environment Variables**:
   Copy `.env.example` to `.env` in the repository root and add your keys:
   ```env
   GROQ_API_KEY=your_groq_api_key
   SARVAM_API_KEY=your_sarvam_api_key
   N8N_WEBHOOK_URL=            # Optional: paste your n8n Webhook URL
   ```
   *(API keys are read only on the Node.js server and never exposed to the browser.)*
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

## n8n Automation Setup (Optional)

1. Open your n8n workspace and import [`n8n/aura-skincare-workflow.json`](n8n/aura-skincare-workflow.json).
2. Activate the workflow and copy the Production Webhook URL.
3. Set `N8N_WEBHOOK_URL` in `.env` and click **Test n8n Webhook** in the **Manager Dashboard** tab.
4. Note: The app works completely standalone in Chrome even when `N8N_WEBHOOK_URL` is left empty.

## Running Unit Tests

```bash
npm test
```

## Deployment (Render / Railway / Fly.io)

- **Build Command**: `npm run install:all && npm run build`
- **Start Command**: `npm start`
- **Environment Variables**: `GROQ_API_KEY`, `SARVAM_API_KEY`, and optionally `N8N_WEBHOOK_URL`.
