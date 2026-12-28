import { buildAriaSystemPrompt } from '../data/policies.js';
import { ARIA_TOOL_DEFINITIONS, executeAriaTool } from './tools.js';

const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';

const WHISPER_HALLUCINATIONS = new Set([
  'thank you.',
  'thank you',
  'thanks for watching.',
  'thanks for watching',
  'you',
  'bye.',
  '.',
  '...',
  'mbc',
  'subtitles by the amara.org community'
]);

export function hasGroqKey() {
  return Boolean(process.env.GROQ_API_KEY && !process.env.GROQ_API_KEY.includes('your_groq_api_key'));
}

export async function transcribeAudio({ audioBuffer, mimeType = 'audio/wav', languageSetting = 'Auto-detect', signal }) {
  if (!hasGroqKey()) {
    throw new Error('GROQ_API_KEY is missing or not configured on the server.');
  }

  const model = process.env.GROQ_STT_MODEL || 'whisper-large-v3-turbo';
  const ext = mimeType.includes('webm')
    ? 'webm'
    : mimeType.includes('ogg')
      ? 'ogg'
      : mimeType.includes('mp3') || mimeType.includes('mpeg')
        ? 'mp3'
        : 'wav';
  const formData = new FormData();
  formData.append('model', model);
  formData.append('response_format', 'json');
  formData.append('temperature', '0');
  formData.append(
    'prompt',
    'Aura Skincare support call. Namaste, mera order ORD-101, ORD-102, ORD-103, ORD-104, ORD-105, ORD-106 check karna hai, cancel kar do. Priya, Rahul, Ananya, Karan, Sneha, Imran. English, Hindi, Hinglish.'
  );

  if (languageSetting === 'English') {
    formData.append('language', 'en');
  } else if (languageSetting === 'Hindi') {
    formData.append('language', 'hi');
  }

  const blob = new Blob([audioBuffer], { type: mimeType });
  formData.append('file', blob, `speech.${ext}`);

  const response = await fetch(`${GROQ_BASE_URL}/audio/transcriptions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`
    },
    body: formData,
    signal
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Groq STT error (${response.status}): ${errText || response.statusText}`);
  }

  const data = await response.json();
  const text = (data.text || '').trim();
  if (!text || WHISPER_HALLUCINATIONS.has(text.toLowerCase())) {
    return '';
  }
  return text;
}

function extractSpeechChunk(buffer, isFirstChunk) {
  // For the very first chunk of a turn, allow breaking at a clause boundary (comma/semicolon/dash)
  // after 18+ chars so TTS starts synthesizing faster and time-to-first-audio drops under ~1.2s.
  if (isFirstChunk) {
    const firstMatch = buffer.match(/^([\s\S]{18,}?(?:[.!?।]|[,;—]\s)(?:\s+|$))/);
    if (firstMatch) {
      return {
        sentence: firstMatch[1].trim(),
        rest: buffer.slice(firstMatch[1].length)
      };
    }
  }
  const match = buffer.match(/^([\s\S]{14,}?[.!?।](?:\s+|$))/);
  if (match) {
    return {
      sentence: match[1].trim(),
      rest: buffer.slice(match[1].length)
    };
  }
  const newlineIdx = buffer.indexOf('\n');
  if (newlineIdx >= 14) {
    return {
      sentence: buffer.slice(0, newlineIdx).trim(),
      rest: buffer.slice(newlineIdx + 1)
    };
  }
  return null;
}

function getCandidateLlmModels() {
  const primary = process.env.GROQ_LLM_MODEL || 'openai/gpt-oss-120b';
  const fallbacks = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b'];
  return [primary, ...fallbacks.filter((m) => m !== primary)];
}

async function runSingleGroqStream({ messages, includeTools, signal, onContentChunk, onFirstToken }) {
  const candidates = getCandidateLlmModels();
  let response = null;
  let lastStatus = 500;
  let lastErrorText = '';

  for (const model of candidates) {
    const body = {
      model,
      messages,
      temperature: 0.3,
      max_tokens: 400,
      stream: true
    };

    if (model.startsWith('openai/gpt-oss')) {
      body.reasoning_effort = 'low';
    }

    if (includeTools) {
      body.tools = ARIA_TOOL_DEFINITIONS;
      body.tool_choice = 'auto';
    }

    response = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body),
      signal
    });

    if (response.ok) {
      break;
    }

    lastStatus = response.status;
    lastErrorText = await response.text().catch(() => '');
    if (response.status !== 429 && response.status !== 404) {
      throw new Error(`Groq LLM error (${response.status}): ${lastErrorText || response.statusText}`);
    }
    response = null;
  }

  if (!response) {
    throw new Error(`Groq LLM error (${lastStatus}): ${lastErrorText}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let sseBuffer = '';
  let fullContent = '';
  let tokenEmitted = false;
  const toolCallsMap = new Map();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    sseBuffer += decoder.decode(value, { stream: true });

    const lines = sseBuffer.split('\n');
    sseBuffer = lines.pop() || '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || !line.startsWith('data:')) continue;
      const dataStr = line.slice(5).trim();
      if (dataStr === '[DONE]') continue;

      let parsed;
      try {
        parsed = JSON.parse(dataStr);
      } catch {
        continue;
      }

      const delta = parsed?.choices?.[0]?.delta;
      if (!delta) continue;

      if (typeof delta.content === 'string' && delta.content.length > 0) {
        if (!tokenEmitted) {
          tokenEmitted = true;
          onFirstToken?.();
        }
        fullContent += delta.content;
        onContentChunk(delta.content);
      }

      if (Array.isArray(delta.tool_calls)) {
        for (const tc of delta.tool_calls) {
          const idx = tc.index ?? 0;
          if (!toolCallsMap.has(idx)) {
            toolCallsMap.set(idx, {
              id: tc.id || `call_${idx}`,
              type: 'function',
              function: {
                name: tc.function?.name || '',
                arguments: tc.function?.arguments || ''
              }
            });
          } else {
            const existing = toolCallsMap.get(idx);
            if (tc.id) existing.id = tc.id;
            if (tc.function?.name) existing.function.name += tc.function.name;
            if (tc.function?.arguments) existing.function.arguments += tc.function.arguments;
          }
        }
      }
    }
  }

  const toolCalls = Array.from(toolCallsMap.values()).filter((t) => t.function.name);
  return { fullContent, toolCalls };
}

export async function generateAriaTurnStream({
  history,
  settings,
  sessionContext,
  onSentence,
  onToolEvent,
  onFirstToken,
  signal
}) {
  if (!hasGroqKey()) {
    throw new Error('GROQ_API_KEY is missing or not configured on the server.');
  }

  const workingMessages = [
    { role: 'system', content: buildAriaSystemPrompt(settings) },
    ...history.slice(-12)
  ];

  let sentenceBuffer = '';
  let finalSpokenText = '';
  let firstChunkDispatched = false;

  const pushChunk = (chunk) => {
    sentenceBuffer += chunk;
    let extracted;
    while ((extracted = extractSpeechChunk(sentenceBuffer, !firstChunkDispatched)) !== null) {
      sentenceBuffer = extracted.rest;
      if (extracted.sentence) {
        firstChunkDispatched = true;
        finalSpokenText += (finalSpokenText ? ' ' : '') + extracted.sentence;
        onSentence(extracted.sentence);
      }
    }
  };

  for (let round = 0; round < 3; round++) {
    const { fullContent, toolCalls } = await runSingleGroqStream({
      messages: workingMessages,
      includeTools: true,
      signal,
      onFirstToken,
      onContentChunk: pushChunk
    });

    if (toolCalls.length === 0) {
      break;
    }

    workingMessages.push({
      role: 'assistant',
      content: fullContent || null,
      tool_calls: toolCalls
    });

    for (const tc of toolCalls) {
      let parsedArgs = {};
      try {
        parsedArgs = tc.function.arguments ? JSON.parse(tc.function.arguments) : {};
      } catch {
        parsedArgs = {};
      }

      const result = executeAriaTool(tc.function.name, parsedArgs, sessionContext);
      if (typeof onToolEvent === 'function') {
        onToolEvent({
          tool: tc.function.name,
          args: parsedArgs,
          result
        });
      }

      workingMessages.push({
        role: 'tool',
        tool_call_id: tc.id,
        name: tc.function.name,
        content: JSON.stringify(result)
      });
    }

    if (round === 2) {
      const finalPass = await runSingleGroqStream({
        messages: workingMessages,
        includeTools: false,
        signal,
        onFirstToken,
        onContentChunk: pushChunk
      });
      if (finalPass.fullContent && !sentenceBuffer && !finalSpokenText) {
        sentenceBuffer = finalPass.fullContent;
      }
    }
  }

  const leftover = sentenceBuffer.trim();
  if (leftover) {
    finalSpokenText += (finalSpokenText ? ' ' : '') + leftover;
    onSentence(leftover);
  }

  return finalSpokenText.trim();
}

export async function generateStructuredCallRecord({ callId, transcript, sessionContext, settings, durationSeconds }) {
  const ariaLatencies = transcript
    .filter((t) => t.role === 'aria' && typeof t.responseTimeMs === 'number')
    .map((t) => t.responseTimeMs);
  const avgResponseMs =
    ariaLatencies.length > 0
      ? Math.round(ariaLatencies.reduce((a, b) => a + b, 0) / ariaLatencies.length)
      : null;

  const fallback = {
    call_id: callId,
    customer_intent: sessionContext.orderCancelled
      ? 'CANCEL_ORDER'
      : sessionContext.handedOffToHuman
        ? 'HUMAN_HANDOFF'
        : sessionContext.orderId
          ? 'ORDER_STATUS'
          : 'GENERAL_POLICY',
    order_id: sessionContext.orderId || null,
    customer_verified: Boolean(sessionContext.customerVerified),
    resolution_status: sessionContext.handedOffToHuman
      ? 'HANDED_OFF'
      : transcript.some((t) => t.role === 'customer')
        ? 'RESOLVED'
        : 'INCOMPLETE',
    tools_used: [...sessionContext.toolsUsed],
    handed_off_to_human: Boolean(sessionContext.handedOffToHuman),
    language: settings.language === 'Auto-detect' ? 'English' : settings.language,
    customer_sentiment: 'NEUTRAL',
    voice_settings: {
      speed: Number(settings.speed),
      tone: settings.tone,
      reply_length: settings.reply_length
    },
    call_summary: sessionContext.handoff?.summary || 'Customer support call completed with Aria.'
  };

  if (!hasGroqKey() || transcript.length === 0) {
    return {
      ...fallback,
      duration_seconds: durationSeconds,
      created_at: new Date().toISOString(),
      handoff: sessionContext.handoff || null,
      latency_stats: { avg_response_ms: avgResponseMs },
      transcript
    };
  }

  const formattedTranscript = transcript
    .map((t) => `[${t.timestamp}] ${t.role === 'aria' ? 'Aria' : 'Customer'}: ${t.text}`)
    .join('\n');

  try {
    const response = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: process.env.GROQ_LLM_MODEL || 'openai/gpt-oss-120b',
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `Analyze the Aura Skincare support call transcript and return a JSON object with ONLY these keys:
- customer_intent: one of "ORDER_STATUS", "CANCEL_ORDER", "RETURN_QUERY", "DAMAGED_ITEM", "SHIPPING_COD_QUERY", "SKIN_ADVICE_REFUSAL", "HUMAN_HANDOFF", "OFF_TOPIC", "OTHER"
- resolution_status: one of "RESOLVED", "HANDED_OFF", "FOLLOW_UP_NEEDED", "UNRESOLVED"
- language: one of "English", "Hindi", "Hinglish" (based on what the customer mostly spoke)
- customer_sentiment: one of "POSITIVE", "NEUTRAL", "FRUSTRATED", "NEGATIVE"
- call_summary: concise 1-2 sentence factual summary of what happened.`
          },
          {
            role: 'user',
            content: `Transcript:\n${formattedTranscript}\n\nTools used: ${JSON.stringify(
              sessionContext.toolsUsed
            )}\nOrder ID: ${sessionContext.orderId || 'None'}\nHanded off to human: ${sessionContext.handedOffToHuman}`
          }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`Status ${response.status}`);
    }

    const data = await response.json();
    const parsed = JSON.parse(data?.choices?.[0]?.message?.content || '{}');

    return {
      call_id: callId,
      customer_intent: parsed.customer_intent || fallback.customer_intent,
      order_id: sessionContext.orderId || null,
      customer_verified: Boolean(sessionContext.customerVerified),
      resolution_status: sessionContext.handedOffToHuman
        ? 'HANDED_OFF'
        : parsed.resolution_status || fallback.resolution_status,
      tools_used: [...sessionContext.toolsUsed],
      handed_off_to_human: Boolean(sessionContext.handedOffToHuman),
      language: parsed.language || fallback.language,
      customer_sentiment: parsed.customer_sentiment || fallback.customer_sentiment,
      voice_settings: {
        speed: Number(settings.speed),
        tone: settings.tone,
        reply_length: settings.reply_length
      },
      call_summary: parsed.call_summary || fallback.call_summary,
      duration_seconds: durationSeconds,
      created_at: new Date().toISOString(),
      handoff: sessionContext.handoff || null,
      latency_stats: { avg_response_ms: avgResponseMs },
      transcript
    };
  } catch (err) {
    console.warn('[Groq] Failed to classify structured call record, using fallback:', err.message);
    return {
      ...fallback,
      duration_seconds: durationSeconds,
      created_at: new Date().toISOString(),
      handoff: sessionContext.handoff || null,
      latency_stats: { avg_response_ms: avgResponseMs },
      transcript
    };
  }
}
