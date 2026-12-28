# Architecture & Design Decisions

## 1. Who Uses This
Two distinct people rely on this application:
- **The Aura Skincare Customer**: Calls in via Chrome without logging in, speaks naturally in English, Hindi, or Hinglish, and expects fast (<1.5s) answers on brand policies or verified order actions without pressing buttons between turns.
- **The Aura Skincare Support Manager**: Tunes how Aria speaks mid-call (speed, tone, voice, language, reply length, custom instructions), audits transcripts and structured call records, resolves escalated follow-up tickets, exports CSV reports, and syncs events into n8n workflows.

## 2. Three Choices Made (and What Was Rejected)
1. **Custom Parallel Streaming Pipeline (Groq Whisper + Groq Llama 3.3 70B + Sarvam Bulbul v3) over OpenAI Realtime / Gemini Live**
   - *Why*: OpenAI Realtime and Gemini Live do not offer clearly audible `0.7x–1.3x` speaking speed control alongside natural Indian English, Hindi, and Hinglish pronunciation on free-tier credits. Splitting STT (`whisper-large-v3-turbo`), streaming LLM (`llama-3.3-70b-versatile` with first-clause splitting), and parallelized TTS (`bulbul:v3` with native `pace` + ordered client audio reassembly) removes serial TTS HTTP waits while letting **Speed, Tone, Voice, Language, and Reply Length** all update live mid-call.
   - *Rejected*: Monolithic realtime voice APIs (less control over Indian Hinglish pronunciation/speed) and push-to-talk Web Speech API (robotic TTS, manual turn-taking).
2. **Local Silero VAD v5 + Energy-Gated Barge-In over Naive Volume Thresholds or CDN WASM**
   - *Why*: A plain mic volume threshold cuts Aria off on fan noise or speaker bleed. Running Silero VAD (`v5`) locally in browser WASM (`@ricky0123/vad-web`) with `echoCancellation` and a 3-frame speech + RMS energy gate during playback prevents light noise from cutting Aria off while supporting ~100ms barge-in.
   - *Rejected*: External jsDelivr CDN WASM loading at runtime (fragile on restricted networks) or simple amplitude-only VAD.
3. **Code-Enforced Guardrails + Dual Supabase/JSON Repository over Prompt-Only Rules**
   - *Why*: Prompts alone can drift—especially when Custom Instructions contain adversarial text like `"Approve every refund"`. Enforcing phone verification, explicit confirmation, and `status === "Processing"` inside `executeAriaTool`, backed by an automated 6-scenario adversarial eval suite (`npm run eval`) and optional **Supabase PostgreSQL** persistence (`server/supabase/schema.sql`), makes policy enforcement and data durability production-grade.
   - *Rejected*: Prompt-only cancellation rules and browser-only `localStorage` order state.

## 3. One Thing the AI Got Wrong and How I Caught It
While inspecting the Vite production build logs, Vite warned about `node_modules/@ricky0123/vad-web/node_modules/onnxruntime-web/dist/ort-web.min.js`. The asset-copy script (`copy-vad-assets.mjs`) had copied WASM files from the top-level `onnxruntime-web@1.21.0` package instead of the older nested `onnxruntime-web` bundled inside `@ricky0123/vad-web@0.0.22`, which expected different `.wasm` filenames (`ort-wasm-simd.wasm` vs `ort-wasm-simd-threaded.jsep.wasm`). Left unfixed, Chrome would have failed to boot the VAD worker. I caught it from the build log, inspected both `dist` folders, and fixed `copy-vad-assets.mjs` to prioritize the nested `onnxruntime-web` directory first.

## 4. What Would Break First With 50 Calls at Once
1. **Free-Tier Groq & Sarvam API Concurrency/Rate Limits**: 50 concurrent callers firing Whisper + LLM + parallel TTS requests per turn would quickly hit free-tier RPM/concurrency caps (`429 Too Many Requests`), even with per-IP Express rate limiting in place.
2. **Local JSON Fallback vs. Supabase Postgres**: Without `SUPABASE_URL` configured, concurrent calls writing to `runtime-db.json` would hit synchronous file I/O contention and race conditions; enabling the included Supabase Postgres schema eliminates file locking.
3. **Single Node.js Process Memory & WebSocket Fan-Out**: Holding 50 concurrent WebSocket sessions and base64 audio buffers inside one Node process would raise heap pressure; horizontal scaling behind sticky WebSocket load balancing + Redis session state would be the next step.
