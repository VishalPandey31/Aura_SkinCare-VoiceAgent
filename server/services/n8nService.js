import { addN8nLog } from '../data/store.js';

export function isN8nConfigured() {
  return Boolean(process.env.N8N_WEBHOOK_URL && process.env.N8N_WEBHOOK_URL.trim().startsWith('http'));
}

export async function dispatchN8nEvent(eventType, payload) {
  const url = (process.env.N8N_WEBHOOK_URL || '').trim();
  const startedAt = Date.now();

  if (!url) {
    return addN8nLog({
      event: eventType,
      status: 'skipped_no_webhook_url',
      latencyMs: 0,
      summary: `N8N_WEBHOOK_URL not set; recorded locally (${eventType})`
    });
  }

  const headers = {
    'Content-Type': 'application/json'
  };
  if (process.env.N8N_WEBHOOK_SECRET) {
    headers['x-aura-webhook-secret'] = process.env.N8N_WEBHOOK_SECRET;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(url, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        source: 'aura-skincare-aria',
        event: eventType,
        sent_at: new Date().toISOString(),
        data: payload
      })
    });

    clearTimeout(timer);
    const latencyMs = Date.now() - startedAt;

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      const cleanSummary =
        response.status === 404 && errText.includes('not registered')
          ? 'n8n workflow is not Published/Active yet — open n8n Cloud and click Publish.'
          : `n8n returned ${response.status}: ${errText.slice(0, 120)}`;
      return addN8nLog({
        event: eventType,
        status: 'failed',
        httpStatus: response.status,
        latencyMs,
        summary: cleanSummary
      });
    }

    return addN8nLog({
      event: eventType,
      status: 'delivered',
      httpStatus: response.status,
      latencyMs,
      summary: `Delivered ${eventType} to n8n webhook in ${latencyMs}ms`
    });
  } catch (err) {
    return addN8nLog({
      event: eventType,
      status: 'failed',
      latencyMs: Date.now() - startedAt,
      summary: `Webhook request error: ${err.message}`
    });
  }
}
