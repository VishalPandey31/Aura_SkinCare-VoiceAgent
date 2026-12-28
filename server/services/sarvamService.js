const SARVAM_TTS_URL = 'https://api.sarvam.ai/text-to-speech';

export const SARVAM_VOICES = [
  {
    id: 'simran',
    name: 'Simran',
    description: 'Warm, conversational & natural (Default)',
    sampleText: 'Hi! I am Aria from Aura Skincare. How can I help with your order today?'
  },
  {
    id: 'kavya',
    name: 'Kavya',
    description: 'Soft, calm & empathetic',
    sampleText: 'Namaste! Main Aria hoon Aura Skincare se. Aapke order mein main kaise madad kar sakti hoon?'
  },
  {
    id: 'priya',
    name: 'Priya',
    description: 'Crisp, clear & professional',
    sampleText: 'Welcome to Aura Skincare support. Please share your Order ID and the last four digits of your phone number.'
  }
];

export function hasSarvamKey() {
  return Boolean(process.env.SARVAM_API_KEY && !process.env.SARVAM_API_KEY.includes('your_sarvam_api_key'));
}

function sanitizeForSpeech(text) {
  return String(text || '')
    .replace(/[*_`#]/g, '')
    .replace(/₹\s*(\d+)/g, 'rupees $1')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectLanguageCode(text, languageSetting) {
  if (/[\u0900-\u097F]/.test(text)) {
    return 'hi-IN';
  }
  if (languageSetting === 'Hindi') {
    return 'hi-IN';
  }
  return 'en-IN';
}

export async function synthesizeSpeech({ text, speed = 1.0, voice = 'simran', language = 'Auto-detect', signal }) {
  if (!hasSarvamKey()) {
    throw new Error('SARVAM_API_KEY is missing or not configured on the server.');
  }

  const cleaned = sanitizeForSpeech(text);
  if (!cleaned) {
    return null;
  }

  const clampedPace = Math.min(1.3, Math.max(0.7, Number(speed) || 1.0));
  const validVoice = SARVAM_VOICES.some((v) => v.id === voice) ? voice : 'simran';
  const model = process.env.SARVAM_TTS_MODEL || 'bulbul:v3';
  const targetLanguageCode = detectLanguageCode(cleaned, language);

  const payload = {
    text: cleaned.slice(0, 2400),
    target_language_code: targetLanguageCode,
    speaker: validVoice,
    model,
    pace: clampedPace,
    speech_sample_rate: 22050,
    output_audio_codec: 'mp3'
  };

  const response = await fetch(SARVAM_TTS_URL, {
    method: 'POST',
    headers: {
      'api-subscription-key': process.env.SARVAM_API_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload),
    signal
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw new Error(`Sarvam TTS error (${response.status}): ${errBody || response.statusText}`);
  }

  const data = await response.json();
  const audioBase64 = data?.audios?.[0];
  if (!audioBase64) {
    throw new Error('Sarvam TTS returned no audio payload.');
  }

  return {
    audioBase64,
    mimeType: 'audio/mpeg',
    speaker: validVoice,
    pace: clampedPace
  };
}
