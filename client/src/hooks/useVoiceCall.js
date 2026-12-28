import { useCallback, useEffect, useRef, useState } from 'react';
import { MicVAD } from '@ricky0123/vad-web';

function encodeFloat32ToWavBase64(samples, sampleRate = 16000) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function computeRms(samples) {
  if (!samples || samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] * samples[i];
  }
  return Math.sqrt(sum / samples.length);
}

function base64ToArrayBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export function useVoiceCall({ settings, onOrderUpdated, onCallCompleted, onN8nLog }) {
  const [callState, setCallState] = useState('Idle'); // Idle | Connecting | Listening | Thinking | Speaking
  const [isCallActive, setIsCallActive] = useState(false);
  const [callId, setCallId] = useState(null);
  const [transcript, setTranscript] = useState([]);
  const [toolsUsed, setToolsUsed] = useState([]);
  const [handoff, setHandoff] = useState(null);
  const [lastRecord, setLastRecord] = useState(null);
  const [error, setError] = useState(null);
  const [userSpeaking, setUserSpeaking] = useState(false);
  const [silenceStage, setSilenceStage] = useState(0); // 0=none, 1=checked_in
  const [audioLevel, setAudioLevel] = useState(0); // 0..1 live visualizer energy
  const [microphones, setMicrophones] = useState([]);
  const [selectedMicId, setSelectedMicId] = useState('');

  const wsRef = useRef(null);
  const vadRef = useRef(null);
  const micStreamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const activeSourcesRef = useRef([]);
  const nextPlayTimeRef = useRef(0);
  const playbackDecodeChainRef = useRef(Promise.resolve());
  const isAriaSpeakingRef = useRef(false);
  const isCallActiveRef = useRef(false);
  const bargeInStreakRef = useRef(0);
  const silenceTimerRef = useRef(null);
  const silenceStageRef = useRef(0);
  const settingsRef = useRef(settings);

  const currentTurnIdRef = useRef(0);
  const expectedChunkIdxRef = useRef(0);
  const pendingChunksRef = useRef(new Map());

  const refreshMicrophones = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const inputs = devices.filter((d) => d.kind === 'audioinput');
      setMicrophones(inputs);
    } catch {
      // ignore if not permitted yet
    }
  }, []);

  useEffect(() => {
    refreshMicrophones();
    navigator.mediaDevices?.addEventListener?.('devicechange', refreshMicrophones);
    return () => {
      navigator.mediaDevices?.removeEventListener?.('devicechange', refreshMicrophones);
    };
  }, [refreshMicrophones]);

  useEffect(() => {
    settingsRef.current = settings;
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'update_settings', settings }));
    }
  }, [settings]);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const scheduleSilenceTimer = useCallback(() => {
    clearSilenceTimer();
    if (!isCallActiveRef.current || isAriaSpeakingRef.current) return;

    silenceTimerRef.current = setTimeout(() => {
      if (!isCallActiveRef.current || isAriaSpeakingRef.current) return;
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) return;

      if (silenceStageRef.current === 0) {
        silenceStageRef.current = 1;
        setSilenceStage(1);
        ws.send(JSON.stringify({ type: 'silence_checkin' }));
      } else {
        ws.send(JSON.stringify({ type: 'silence_timeout_end' }));
      }
    }, 14000);
  }, [clearSilenceTimer]);

  const stopAllPlayback = useCallback(() => {
    pendingChunksRef.current.clear();
    expectedChunkIdxRef.current = 0;
    for (const src of activeSourcesRef.current) {
      try {
        src.onended = null;
        src.stop();
      } catch {
        // already stopped
      }
    }
    activeSourcesRef.current = [];
    isAriaSpeakingRef.current = false;
    if (audioCtxRef.current) {
      nextPlayTimeRef.current = audioCtxRef.current.currentTime;
    }
  }, []);

  const triggerBargeIn = useCallback(() => {
    if (!isAriaSpeakingRef.current) return;
    stopAllPlayback();
    clearSilenceTimer();
    silenceStageRef.current = 0;
    setSilenceStage(0);
    setCallState('Listening');
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'interrupt' }));
    }
  }, [clearSilenceTimer, stopAllPlayback]);

  const enqueueAudioChunk = useCallback(
    (audioBase64) => {
      playbackDecodeChainRef.current = playbackDecodeChainRef.current
        .then(async () => {
          const ctx = audioCtxRef.current;
          if (!ctx || !isCallActiveRef.current) return;
          if (ctx.state === 'suspended') {
            await ctx.resume();
          }

          const arrBuf = base64ToArrayBuffer(audioBase64);
          const decoded = await ctx.decodeAudioData(arrBuf);

          if (!isCallActiveRef.current) return;

          const src = ctx.createBufferSource();
          src.buffer = decoded;
          src.connect(ctx.destination);

          const startAt = Math.max(ctx.currentTime + 0.015, nextPlayTimeRef.current);
          nextPlayTimeRef.current = startAt + decoded.duration;
          isAriaSpeakingRef.current = true;
          clearSilenceTimer();
          setCallState('Speaking');

          activeSourcesRef.current.push(src);
          src.onended = () => {
            activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== src);
            if (activeSourcesRef.current.length === 0) {
              isAriaSpeakingRef.current = false;
              setAudioLevel(0);
              if (isCallActiveRef.current) {
                setCallState('Listening');
                if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
                  wsRef.current.send(JSON.stringify({ type: 'playback_finished' }));
                }
                scheduleSilenceTimer();
              }
            }
          };

          src.start(startAt);
        })
        .catch((err) => {
          console.warn('[AudioQueue] Chunk decode/play warning:', err);
        });
    },
    [clearSilenceTimer, scheduleSilenceTimer]
  );

  const handleOrderedAudioChunk = useCallback(
    (msg) => {
      const turnId = msg.turnId ?? 0;
      const idx = msg.index ?? 0;

      if (turnId > currentTurnIdRef.current) {
        currentTurnIdRef.current = turnId;
        expectedChunkIdxRef.current = 0;
        pendingChunksRef.current.clear();
      }
      if (turnId < currentTurnIdRef.current) {
        return;
      }

      pendingChunksRef.current.set(idx, msg.audioBase64);
      while (pendingChunksRef.current.has(expectedChunkIdxRef.current)) {
        const nextAudio = pendingChunksRef.current.get(expectedChunkIdxRef.current);
        pendingChunksRef.current.delete(expectedChunkIdxRef.current);
        expectedChunkIdxRef.current += 1;
        enqueueAudioChunk(nextAudio);
      }
    },
    [enqueueAudioChunk]
  );

  const cleanupResources = useCallback(async () => {
    clearSilenceTimer();
    stopAllPlayback();
    isCallActiveRef.current = false;
    setIsCallActive(false);
    setUserSpeaking(false);
    setAudioLevel(0);

    if (vadRef.current) {
      try {
        vadRef.current.pause();
        vadRef.current.destroy();
      } catch {
        // ignore
      }
      vadRef.current = null;
    }

    if (micStreamRef.current) {
      try {
        micStreamRef.current.getTracks().forEach((t) => t.stop());
      } catch {
        // ignore
      }
      micStreamRef.current = null;
    }

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }

    setCallState('Idle');
  }, [clearSilenceTimer, stopAllPlayback]);

  const sendTextTurn = useCallback((text) => {
    const clean = String(text || '').trim();
    if (!clean || !isCallActiveRef.current) return;
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

    clearSilenceTimer();
    silenceStageRef.current = 0;
    setSilenceStage(0);
    if (isAriaSpeakingRef.current) {
      stopAllPlayback();
      wsRef.current.send(JSON.stringify({ type: 'interrupt' }));
    }
    setCallState('Thinking');
    wsRef.current.send(JSON.stringify({ type: 'text_turn', text: clean }));
  }, [clearSilenceTimer, stopAllPlayback]);

  const startCall = useCallback(async () => {
    setError(null);
    setTranscript([]);
    setToolsUsed([]);
    setHandoff(null);
    setLastRecord(null);
    silenceStageRef.current = 0;
    setSilenceStage(0);
    currentTurnIdRef.current = 0;
    expectedChunkIdxRef.current = 0;
    pendingChunksRef.current.clear();
    setCallState('Connecting');

    try {
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        await audioCtxRef.current.resume();
      }

      // Explicitly acquire mic stream inside user click gesture and refresh device list
      const audioConstraint = {
        channelCount: 1,
        echoCancellation: true,
        autoGainControl: true,
        noiseSuppression: true,
        ...(selectedMicId ? { deviceId: { exact: selectedMicId } } : {})
      };
      const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraint });
      micStreamRef.current = stream;
      refreshMicrophones();

      const vad = await MicVAD.new({
        stream,
        model: 'v5',
        baseAssetPath: '/vad/',
        onnxWASMBasePath: '/vad/',
        ortConfig: (ort) => {
          // Force single-threaded WASM so Chrome without COOP/COEP headers never stalls
          ort.env.wasm.numThreads = 1;
        },
        positiveSpeechThreshold: 0.45,
        negativeSpeechThreshold: 0.3,
        redemptionFrames: 16,
        minSpeechFrames: 3,
        preSpeechPadFrames: 5,
        onFrameProcessed: (probs, frame) => {
          const rms = computeRms(frame);
          if (!isAriaSpeakingRef.current) {
            setAudioLevel(Math.min(1, rms * 14));
          } else {
            setAudioLevel(0.45 + probs.isSpeech * 0.25);
          }

          if (isAriaSpeakingRef.current) {
            if (probs.isSpeech > 0.82 && rms > 0.015) {
              bargeInStreakRef.current += 1;
              if (bargeInStreakRef.current >= 3) {
                bargeInStreakRef.current = 0;
                triggerBargeIn();
              }
            } else {
              bargeInStreakRef.current = 0;
            }
          } else {
            bargeInStreakRef.current = 0;
          }
        },
        onSpeechStart: () => {
          setUserSpeaking(true);
          clearSilenceTimer();
          silenceStageRef.current = 0;
          setSilenceStage(0);
        },
        onSpeechEnd: (audio) => {
          setUserSpeaking(false);
          if (!isCallActiveRef.current) return;
          const rms = computeRms(audio);
          // Allow quiet laptop mics (0.0015+), only drop pure digital zero
          if (rms < 0.0015 || audio.length < 1600) {
            scheduleSilenceTimer();
            return;
          }
          const wavBase64 = encodeFloat32ToWavBase64(audio, 16000);
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            setCallState('Thinking');
            wsRef.current.send(
              JSON.stringify({
                type: 'audio_turn',
                audioBase64: wavBase64,
                mimeType: 'audio/wav'
              })
            );
          }
        },
        onVADMisfire: () => {
          setUserSpeaking(false);
        }
      });

      if (vad.audioContext && vad.audioContext.state === 'suspended') {
        await vad.audioContext.resume();
      }
      vadRef.current = vad;

      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${wsProtocol}//${window.location.host}/ws/voice`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = async () => {
        isCallActiveRef.current = true;
        setIsCallActive(true);
        if (vad.audioContext && vad.audioContext.state === 'suspended') {
          await vad.audioContext.resume().catch(() => {});
        }
        vad.start();
        ws.send(
          JSON.stringify({
            type: 'start_call',
            settings: settingsRef.current
          })
        );
      };

      ws.onmessage = (event) => {
        let msg;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }

        if (msg.type === 'call_started') {
          setCallId(msg.callId);
        } else if (msg.type === 'status') {
          if (!isAriaSpeakingRef.current || msg.status === 'Speaking') {
            setCallState(msg.status);
          }
          if (msg.status === 'Listening' && !isAriaSpeakingRef.current) {
            scheduleSilenceTimer();
          }
        } else if (msg.type === 'transcript_entry') {
          setTranscript((prev) => [...prev, msg.entry]);
        } else if (msg.type === 'audio_chunk' && msg.audioBase64) {
          handleOrderedAudioChunk(msg);
        } else if (msg.type === 'tool_used') {
          setToolsUsed((prev) => [
            ...prev,
            {
              tool: msg.tool,
              args: msg.args,
              result: msg.result,
              timestamp: new Date().toISOString()
            }
          ]);
        } else if (msg.type === 'order_updated' && msg.order) {
          onOrderUpdated?.(msg.order);
        } else if (msg.type === 'human_handoff' && msg.handoff) {
          setHandoff(msg.handoff);
        } else if (msg.type === 'n8n_log' && msg.log) {
          onN8nLog?.(msg.log);
        } else if (msg.type === 'call_ended' && msg.record) {
          setLastRecord(msg.record);
          onCallCompleted?.(msg.record);
          setTimeout(() => {
            cleanupResources();
          }, isAriaSpeakingRef.current ? 3200 : 250);
        } else if (msg.type === 'error') {
          setError(msg.message || 'Voice service error occurred.');
        }
      };

      ws.onerror = () => {
        setError('WebSocket connection failed. Verify the backend server is running.');
        cleanupResources();
      };

      ws.onclose = () => {
        if (isCallActiveRef.current) {
          cleanupResources();
        }
      };
    } catch (err) {
      let friendlyMsg = err?.message || 'Unable to start voice call.';
      if (err?.name === 'NotAllowedError' || friendlyMsg.toLowerCase().includes('permission')) {
        friendlyMsg =
          'Microphone permission was denied or blocked in Chrome. Please click the lock/mic icon in the address bar, allow Microphone access, and retry.';
      } else if (err?.name === 'NotFoundError') {
        friendlyMsg = 'No microphone was detected on this device. Connect a mic and try again.';
      }
      setError(friendlyMsg);
      await cleanupResources();
    }
  }, [
    cleanupResources,
    clearSilenceTimer,
    handleOrderedAudioChunk,
    onCallCompleted,
    onN8nLog,
    onOrderUpdated,
    refreshMicrophones,
    scheduleSilenceTimer,
    selectedMicId,
    triggerBargeIn
  ]);

  const endCall = useCallback(() => {
    clearSilenceTimer();
    stopAllPlayback();
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'end_call' }));
      setCallState('Thinking');
    } else {
      cleanupResources();
    }
  }, [cleanupResources, clearSilenceTimer, stopAllPlayback]);

  useEffect(() => {
    return () => {
      cleanupResources();
    };
  }, [cleanupResources]);

  return {
    callState,
    isCallActive,
    callId,
    transcript,
    toolsUsed,
    handoff,
    lastRecord,
    error,
    setError,
    userSpeaking,
    silenceStage,
    audioLevel,
    microphones,
    selectedMicId,
    setSelectedMicId,
    startCall,
    endCall,
    sendTextTurn
  };
}
