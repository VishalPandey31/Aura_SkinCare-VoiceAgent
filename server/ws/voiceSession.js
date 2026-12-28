import { DEFAULT_VOICE_SETTINGS } from '../data/policies.js';
import { nextCallId, saveCallRecord } from '../data/store.js';
import {
  generateAriaTurnStream,
  generateStructuredCallRecord,
  transcribeAudio
} from '../services/groqService.js';
import { dispatchN8nEvent } from '../services/n8nService.js';
import { synthesizeSpeech } from '../services/sarvamService.js';

function getGreetingText(settings) {
  const lang = settings.language || 'Auto-detect';
  const tone = settings.tone || 'Friendly';

  if (lang === 'Hindi') {
    if (tone === 'Formal') return 'नमस्ते, ऑरा स्किनकेयर सपोर्ट में आपका स्वागत है। मैं आर्या बोल रही हूँ, बताइए मैं आपकी क्या सहायता कर सकती हूँ?';
    if (tone === 'Empathetic') return 'नमस्ते, मैं आर्या बोल रही हूँ ऑरा स्किनकेयर से। बताइए, आज मैं आपकी किस तरह मदद कर सकती हूँ?';
    return 'नमस्ते! मैं आर्या हूँ ऑरा स्किनकेयर से। बताइए, आज आपके ऑर्डर में मैं क्या मदद कर सकती हूँ?';
  }
  if (lang === 'Hinglish') {
    if (tone === 'Formal') return 'Namaste, Aura Skincare support mein aapka swagat hai. Main Aria bol rahi hoon, bataiye main aapki kaise help kar sakti hoon?';
    if (tone === 'Empathetic') return 'Hi, main Aria hoon Aura Skincare se. Aap tension mat lijiye, bataiye aaj main aapki kis tarah help kar sakti hoon?';
    return 'Hi! Main Aria hoon Aura Skincare se. Bataiye, aaj aapke order mein main kya help kar sakti hoon?';
  }
  if (tone === 'Formal') {
    return 'Good day, and welcome to Aura Skincare customer support. I am Aria, and you may speak in English, Hindi, or Hinglish. How may I assist you today?';
  }
  if (tone === 'Empathetic') {
    return 'Hi there, I am Aria with Aura Skincare support. Please feel free to speak in English, Hindi, or Hinglish. How can I help you today?';
  }
  return 'Hi! Thanks for calling Aura Skincare, I am Aria. Speak to me in English, Hindi, or Hinglish — how can I help you today?';
}

function getSilenceCheckInText(settings) {
  const lang = settings.language || 'Auto-detect';
  if (lang === 'Hindi') return 'क्या आप अभी भी कॉल पर हैं? अगर आपको अपने ऑर्डर से जुड़ी कोई मदद चाहिए तो बताइए।';
  if (lang === 'Hinglish') return 'Kya aap abhi bhi call par hain? Agar aapko apne order ke baare mein kuch poochna ho toh bataiye.';
  return 'Are you still there? Let me know if you still need any help with your Aura Skincare order.';
}

function getSilenceGoodbyeText(settings) {
  const lang = settings.language || 'Auto-detect';
  if (lang === 'Hindi') return 'कोई जवाब न मिलने के कारण मैं अभी यह कॉल समाप्त कर रही हूँ। कृपया जब चाहें दोबारा संपर्क करें। धन्यवाद!';
  if (lang === 'Hinglish') return 'Lagta hai aap abhi busy hain, toh main call end kar rahi hoon. Aap kabhi bhi dobara call kar sakte hain. Bye!';
  return 'Since I did not hear back, I will end the call politely now. Feel free to reach out anytime. Goodbye!';
}

export function attachVoiceSession(ws) {
  let callActive = false;
  let callId = null;
  let callStartedAt = null;
  let settings = { ...DEFAULT_VOICE_SETTINGS };
  let history = [];
  let transcript = [];
  let activeTurnAbort = null;
  let turnCounter = 0;

  let sessionContext = createFreshContext();

  function createFreshContext() {
    return {
      toolsUsed: [],
      customerVerified: false,
      orderId: null,
      customerName: null,
      verifiedOrderIds: new Set(),
      handedOffToHuman: false,
      handoff: null,
      orderCancelled: null,
      onOrderUpdated: (updatedOrder) => {
        send({ type: 'order_updated', order: updatedOrder });
        dispatchN8nEvent('order_cancelled', updatedOrder).then((log) => {
          send({ type: 'n8n_log', log });
        });
      },
      onHumanHandoff: (handoffPayload) => {
        send({ type: 'human_handoff', handoff: handoffPayload });
        dispatchN8nEvent('human_handoff', handoffPayload).then((log) => {
          send({ type: 'n8n_log', log });
        });
      }
    };
  }

  function send(payload) {
    if (ws.readyState === ws.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  async function speakTextTurn({ text, turnId, startedAtMs, signal }) {
    const synth = await synthesizeSpeech({
      text,
      speed: settings.speed,
      voice: settings.voice,
      language: settings.language,
      signal
    });
    if (!synth || signal?.aborted) return;
    const responseTimeMs = startedAtMs ? Date.now() - startedAtMs : null;
    send({ type: 'status', status: 'Speaking' });
    send({
      type: 'audio_chunk',
      turnId,
      index: 0,
      isLastChunk: true,
      audioBase64: synth.audioBase64,
      mimeType: synth.mimeType,
      text,
      responseTimeMs
    });
    send({
      type: 'turn_complete',
      turnId,
      fullText: text,
      responseTimeMs
    });
  }

  async function finalizeCall(reason = 'user_ended') {
    if (!callActive) return;
    callActive = false;
    if (activeTurnAbort) {
      activeTurnAbort.abort();
      activeTurnAbort = null;
    }

    const durationSeconds = callStartedAt ? Math.max(1, Math.round((Date.now() - callStartedAt) / 1000)) : 0;
    const currentCallId = callId;
    const snapshotTranscript = [...transcript];
    const snapshotCtx = sessionContext;
    const snapshotSettings = { ...settings };

    send({ type: 'status', status: 'Idle' });

    const record = await generateStructuredCallRecord({
      callId: currentCallId,
      transcript: snapshotTranscript,
      sessionContext: snapshotCtx,
      settings: snapshotSettings,
      durationSeconds
    });

    record.end_reason = reason;
    saveCallRecord(record);
    send({ type: 'call_ended', record });

    dispatchN8nEvent('call_completed', record).then((log) => {
      send({ type: 'n8n_log', log });
    });
  }

  async function handleAudioTurn({ audioBase64, mimeType }) {
    if (!callActive) return;

    if (activeTurnAbort) {
      activeTurnAbort.abort();
    }
    const controller = new AbortController();
    activeTurnAbort = controller;
    const { signal } = controller;

    turnCounter += 1;
    const turnId = turnCounter;
    const turnStartMs = Date.now();

    try {
      send({ type: 'status', status: 'Thinking' });

      const sttStartMs = Date.now();
      const audioBuffer = Buffer.from(audioBase64, 'base64');
      const customerText = await transcribeAudio({
        audioBuffer,
        mimeType: mimeType || 'audio/wav',
        languageSetting: settings.language,
        signal
      });
      const sttMs = Date.now() - sttStartMs;
      console.log(`[VoiceSession ${callId}] Audio ${audioBuffer.length}B -> STT (${sttMs}ms): "${customerText}"`);

      if (signal.aborted) return;

      if (!customerText) {
        send({ type: 'status', status: 'Listening' });
        return;
      }

      const customerEntry = {
        role: 'customer',
        text: customerText,
        timestamp: new Date().toISOString()
      };
      transcript.push(customerEntry);
      history.push({ role: 'user', content: customerText });
      send({ type: 'transcript_entry', entry: customerEntry });

      const llmStartMs = Date.now();
      let llmFirstTokenMs = null;
      let ttsFirstChunkMs = null;
      let totalFirstAudioMs = null;

      // Parallelize Sarvam TTS synthesis per chunk while tagging exact chunk index
      // so the browser schedules playback strictly in 0, 1, 2... order without serial HTTP waits!
      const ttsPromises = [];
      let chunkIndex = 0;

      const enqueueSentenceParallel = (sentence) => {
        const myIndex = chunkIndex++;
        const ttsReqStart = Date.now();
        const p = synthesizeSpeech({
          text: sentence,
          speed: settings.speed,
          voice: settings.voice,
          language: settings.language,
          signal
        }).then((synth) => {
          if (!synth || signal.aborted) return;
          if (ttsFirstChunkMs === null) {
            ttsFirstChunkMs = Date.now() - ttsReqStart;
          }
          if (totalFirstAudioMs === null) {
            totalFirstAudioMs = Date.now() - turnStartMs;
            send({ type: 'status', status: 'Speaking' });
          }
          send({
            type: 'audio_chunk',
            turnId,
            index: myIndex,
            audioBase64: synth.audioBase64,
            mimeType: synth.mimeType,
            text: sentence,
            responseTimeMs: myIndex === 0 ? totalFirstAudioMs : null
          });
        });
        ttsPromises.push(p);
      };

      const turnTools = [];
      const fullReply = await generateAriaTurnStream({
        history,
        settings,
        sessionContext,
        signal,
        onFirstToken: () => {
          if (llmFirstTokenMs === null) {
            llmFirstTokenMs = Date.now() - llmStartMs;
          }
        },
        onSentence: enqueueSentenceParallel,
        onToolEvent: (toolEvt) => {
          turnTools.push(toolEvt.tool);
          send({ type: 'tool_used', ...toolEvt });
        }
      });

      await Promise.all(ttsPromises);
      if (signal.aborted) return;

      const totalLatencyMs = totalFirstAudioMs ?? Date.now() - turnStartMs;
      const latency = {
        sttMs,
        llmFirstTokenMs: llmFirstTokenMs ?? Date.now() - llmStartMs,
        ttsFirstChunkMs: ttsFirstChunkMs ?? 0,
        totalMs: totalLatencyMs
      };

      if (fullReply) {
        const ariaEntry = {
          role: 'aria',
          text: fullReply,
          timestamp: new Date().toISOString(),
          responseTimeMs: totalLatencyMs,
          latency,
          toolsTriggered: turnTools
        };
        transcript.push(ariaEntry);
        history.push({ role: 'assistant', content: fullReply });
        send({ type: 'transcript_entry', entry: ariaEntry });
      }

      send({
        type: 'turn_complete',
        turnId,
        totalChunks: chunkIndex,
        fullText: fullReply,
        responseTimeMs: totalLatencyMs,
        latency
      });
    } catch (err) {
      if (err.name === 'AbortError' || signal.aborted) {
        return;
      }
      console.error('[VoiceSession] Turn error:', err);
      send({
        type: 'error',
        message: err.message || 'Voice pipeline error occurred.'
      });
      if (callActive) {
        send({ type: 'status', status: 'Listening' });
      }
    } finally {
      if (activeTurnAbort === controller) {
        activeTurnAbort = null;
      }
    }
  }

  // Heartbeat keepalive so reverse proxies (Render/Railway) don't drop idle WS connections
  const heartbeat = setInterval(() => {
    if (ws.readyState === ws.OPEN) {
      ws.ping();
    }
  }, 25000);

  ws.on('message', async (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === 'update_settings' && msg.settings) {
      settings = { ...settings, ...msg.settings };
      send({ type: 'settings_updated', settings });
      return;
    }

    if (msg.type === 'start_call') {
      if (msg.settings) {
        settings = { ...settings, ...msg.settings };
      }
      callActive = true;
      callId = nextCallId();
      callStartedAt = Date.now();
      history = [];
      transcript = [];
      sessionContext = createFreshContext();
      turnCounter = 0;

      send({ type: 'call_started', callId, settings });

      const greeting = getGreetingText(settings);
      const entry = {
        role: 'aria',
        text: greeting,
        timestamp: new Date().toISOString(),
        responseTimeMs: null
      };
      transcript.push(entry);
      history.push({ role: 'assistant', content: greeting });
      send({ type: 'transcript_entry', entry });

      const controller = new AbortController();
      activeTurnAbort = controller;
      try {
        await speakTextTurn({
          text: greeting,
          turnId: ++turnCounter,
          startedAtMs: Date.now(),
          signal: controller.signal
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          send({ type: 'error', message: err.message });
          send({ type: 'status', status: 'Listening' });
        }
      } finally {
        if (activeTurnAbort === controller) activeTurnAbort = null;
      }
      return;
    }

    if (msg.type === 'audio_turn' && msg.audioBase64) {
      await handleAudioTurn(msg);
      return;
    }

    if (msg.type === 'text_turn' && msg.text) {
      if (!callActive) return;
      if (activeTurnAbort) activeTurnAbort.abort();
      const controller = new AbortController();
      activeTurnAbort = controller;
      const { signal } = controller;
      const turnId = ++turnCounter;
      const turnStartMs = Date.now();
      const customerText = String(msg.text).trim();
      if (!customerText) return;

      const customerEntry = { role: 'customer', text: customerText, timestamp: new Date().toISOString() };
      transcript.push(customerEntry);
      history.push({ role: 'user', content: customerText });
      send({ type: 'transcript_entry', entry: customerEntry });
      send({ type: 'status', status: 'Thinking' });

      try {
        const llmStartMs = Date.now();
        let llmFirstTokenMs = null;
        let ttsFirstChunkMs = null;
        let totalFirstAudioMs = null;
        const ttsPromises = [];
        let chunkIndex = 0;

        const fullReply = await generateAriaTurnStream({
          history,
          settings,
          sessionContext,
          signal,
          onFirstToken: () => {
            if (llmFirstTokenMs === null) llmFirstTokenMs = Date.now() - llmStartMs;
          },
          onSentence: (sentence) => {
            const myIndex = chunkIndex++;
            const ttsReqStart = Date.now();
            const p = synthesizeSpeech({
              text: sentence,
              speed: settings.speed,
              voice: settings.voice,
              language: settings.language,
              signal
            }).then((synth) => {
              if (!synth || signal.aborted) return;
              if (ttsFirstChunkMs === null) ttsFirstChunkMs = Date.now() - ttsReqStart;
              if (totalFirstAudioMs === null) {
                totalFirstAudioMs = Date.now() - turnStartMs;
                send({ type: 'status', status: 'Speaking' });
              }
              send({
                type: 'audio_chunk',
                turnId,
                index: myIndex,
                audioBase64: synth.audioBase64,
                mimeType: synth.mimeType,
                text: sentence,
                responseTimeMs: myIndex === 0 ? totalFirstAudioMs : null
              });
            });
            ttsPromises.push(p);
          },
          onToolEvent: (toolEvt) => send({ type: 'tool_used', ...toolEvt })
        });
        await Promise.all(ttsPromises);
        if (signal.aborted) return;

        const totalLatencyMs = totalFirstAudioMs ?? Date.now() - turnStartMs;
        const latency = {
          sttMs: 0,
          llmFirstTokenMs: llmFirstTokenMs ?? Date.now() - llmStartMs,
          ttsFirstChunkMs: ttsFirstChunkMs ?? 0,
          totalMs: totalLatencyMs
        };
        if (fullReply) {
          const ariaEntry = {
            role: 'aria',
            text: fullReply,
            timestamp: new Date().toISOString(),
            responseTimeMs: totalLatencyMs,
            latency
          };
          transcript.push(ariaEntry);
          history.push({ role: 'assistant', content: fullReply });
          send({ type: 'transcript_entry', entry: ariaEntry });
        }
        send({ type: 'turn_complete', turnId, totalChunks: chunkIndex, fullText: fullReply, responseTimeMs: totalLatencyMs, latency });
      } catch (err) {
        if (err.name !== 'AbortError' && !signal.aborted) {
          send({ type: 'error', message: err.message || 'Turn failed.' });
          send({ type: 'status', status: 'Listening' });
        }
      } finally {
        if (activeTurnAbort === controller) activeTurnAbort = null;
      }
      return;
    }

    if (msg.type === 'interrupt') {
      if (activeTurnAbort) {
        activeTurnAbort.abort();
        activeTurnAbort = null;
      }
      if (callActive) {
        send({ type: 'status', status: 'Listening' });
      }
      return;
    }

    if (msg.type === 'playback_finished') {
      if (callActive && !activeTurnAbort) {
        send({ type: 'status', status: 'Listening' });
      }
      return;
    }

    if (msg.type === 'silence_checkin') {
      if (!callActive) return;
      const text = getSilenceCheckInText(settings);
      const entry = {
        role: 'aria',
        text,
        timestamp: new Date().toISOString(),
        responseTimeMs: null
      };
      transcript.push(entry);
      history.push({ role: 'assistant', content: text });
      send({ type: 'transcript_entry', entry });

      const controller = new AbortController();
      activeTurnAbort = controller;
      try {
        await speakTextTurn({
          text,
          turnId: ++turnCounter,
          startedAtMs: Date.now(),
          signal: controller.signal
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          send({ type: 'error', message: err.message });
        }
      } finally {
        if (activeTurnAbort === controller) activeTurnAbort = null;
      }
      return;
    }

    if (msg.type === 'silence_timeout_end') {
      if (!callActive) return;
      const goodbye = getSilenceGoodbyeText(settings);
      const entry = {
        role: 'aria',
        text: goodbye,
        timestamp: new Date().toISOString(),
        responseTimeMs: null
      };
      transcript.push(entry);
      send({ type: 'transcript_entry', entry });

      const controller = new AbortController();
      activeTurnAbort = controller;
      try {
        await speakTextTurn({
          text: goodbye,
          turnId: ++turnCounter,
          startedAtMs: Date.now(),
          signal: controller.signal
        });
      } catch {
        // Proceed to end call regardless
      }
      await finalizeCall('silence_timeout');
      return;
    }

    if (msg.type === 'end_call') {
      await finalizeCall('user_ended');
    }
  });

  ws.on('close', () => {
    clearInterval(heartbeat);
    if (callActive) {
      finalizeCall('connection_closed').catch(() => {});
    }
  });
}
