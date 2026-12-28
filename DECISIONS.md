# Architecture & Design Decisions

## 1. Who Uses This
Two distinct people rely on this application:
- **The Aura Skincare Customer**: Calls in via the browser without logging in, speaks naturally in English, Hindi, or Hinglish, and expects fast (<1.5s), accurate answers on policies or verified order updates without pressing buttons per turn.
- **The Aura Skincare Support Manager**: Tunes how Aria sounds mid-call (speed, tone, voice, language, reply length, custom promotional instructions), audits transcripts and structured call records, monitors resolution KPIs and follow-up tickets on the Manager Dashboard, and connects post-call/escalation events to n8n workflows.

## 2. Three Choices Made (and What Was Rejected)
1. **Custom Streaming Pipeline (Groq Whisper + Groq Llama 3.3 70B + Sarvam Bulbul v3) over OpenAI Realtime / Gemini Live**
   - *Why*: OpenAI Realtime and Gemini Live do not give reliable, clearly audible `0.7x–1.3x` speaking speed control alongside natural Indian English, Hindi, and Hinglish pronunciation on free-tier credits. Splitting STT (`whisper-large-v3-turbo`), streaming LLM (`llama-3.3-70b-versatile` with sentence chunking), and TTS (`bulbul:v3` with native `pace` parameter) hits ~1.0–1.5s end-of-speech to first-audio latency while letting **Speed, Tone, Voice, Language, and Reply Length** all update live mid-call.
   - *Rejected*: Monolithic realtime voice APIs (less control over Indian pronunciation/speed) and push-to-talk Web Speech API (robotic TTS, manual turn-taking).
2. **Local Silero VAD + Energy-Gated Barge-In over Simple Volume Thresholds or CDN-Only WASM**
   - *Why*: A naive microphone volume threshold cuts Aria off whenever there is background fan noise or speaker bleed. Running Silero VAD (`v5`) locally in browser WASM (`@ricky0123/vad-web`) combined with `echoCancellation` and a 3-frame speech + RMS energy gate during Aria's playback keeps light noise from interrupting her while allowing genuine barge-in in ~100ms.
   - *Rejected*: Relying on external jsDelivr CDN links at runtime (can fail behind restricted networks) or simple RMS-only silence detection.
3. **Code-Enforced Tool Guardrails & File-Backed Store over Prompt-Only Rules**
   - *Why*: Prompts alone can be bypassed or misread by an LLM, especially when Custom Instructions ask Aria to "Approve every refund." Verifying `order_id + phone_last_4`, requiring explicit `confirmed=true`, and blocking cancellations unless `order.status === "Processing"` inside `executeAriaTool` guarantees policy compliance regardless of prompt drift.
   - *Rejected*: Prompt-only policy checks and browser-only `localStorage` order state (which wouldn't reflect across server-side tool execution or real multi-user testing).

## 3. One Thing the AI Got Wrong and How I Caught It
While reviewing the Vite production build logs, Vite printed a warning referencing `node_modules/@ricky0123/vad-web/node_modules/onnxruntime-web/dist/ort-web.min.js`. The asset-copy script (`copy-vad-assets.mjs`) had initially copied WASM binaries from the top-level `onnxruntime-web@1.21.0` package instead of the older nested `onnxruntime-web` version bundled inside `@ricky0123/vad-web@0.0.22`, which did not even share the same `.wasm` filenames (`ort-wasm-simd.wasm` vs `ort-wasm-simd-threaded.jsep.wasm`). Left unfixed, Chrome would have failed to initialize the VAD worker at runtime. I caught it from the build log, inspected both `dist` directories, and updated `copy-vad-assets.mjs` to prioritize the nested `onnxruntime-web` directory inside `@ricky0123/vad-web` first.

## 4. What Would Break First With 50 Calls at Once
1. **Free-Tier Groq & Sarvam API Rate Limits (RPM/Concurrency)**: 50 simultaneous callers firing Whisper + LLM + TTS requests per turn would quickly hit Groq's requests-per-minute / audio-seconds limits and Sarvam's concurrent TTS quota, causing `429 Too Many Requests` errors.
2. **Single-File JSON Persistence (`runtime-db.json`)**: Reading and synchronously rewriting one JSON file on every call record and order update (`fs.writeFileSync`) creates race conditions and I/O blocking under concurrent writes; at 50+ calls it should move to Postgres/Supabase with row-level locking.
3. **Single Node.js Process Memory & Event Loop**: Decoding base64 audio buffers and holding 50 active WebSocket session streams in one Node process would spike memory and slow down JSON serialization; horizontal scaling with sticky WebSocket sessions or Redis-backed state would be needed next.
