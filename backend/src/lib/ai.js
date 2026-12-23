import { config } from '../config.js';

export const aiConfigured = () => Boolean(config.geminiKey || config.anthropicKey);
export const aiModelName = () => (config.geminiKey ? config.geminiModel : config.anthropicModel);

export class AiError extends Error {}

// messages: [{ role: 'user' | 'assistant', text }]. Returns the model's text. json=true asks for a JSON-only answer.
export async function askAi({ system, messages, json = false, maxTokens = 800, temperature = 0.7, timeoutMs = 25000 }) {
  if (!aiConfigured()) throw new AiError('The AI service is not configured on the server (set GEMINI_API_KEY or ANTHROPIC_API_KEY).');
  try {
    return config.geminiKey
      ? await gemini({ system, messages, json, maxTokens, temperature, timeoutMs })
      : await claude({ system, messages, json, maxTokens, temperature, timeoutMs });
  } catch (err) {
    if (err instanceof AiError) throw err;
    throw new AiError(err.name === 'TimeoutError' ? 'The AI service took too long to answer.' : `The AI service could not be reached (${err.message}).`);
  }
}

async function gemini({ system, messages, json, maxTokens, temperature, timeoutMs }) {
  const model = encodeURIComponent(config.geminiModel);
  const response = await fetch(`${config.geminiBaseUrl}/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': config.geminiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text }] })),
      generationConfig: { maxOutputTokens: maxTokens, temperature, ...(json ? { responseMimeType: 'application/json' } : {}) },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new AiError(`The AI service answered with status ${response.status}.`);
  const data = await response.json();
  const text = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
  if (!text) throw new AiError('The AI service returned an empty answer.');
  return text;
}

async function claude({ system, messages, json, maxTokens, temperature, timeoutMs }) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': config.anthropicKey, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: config.anthropicModel, max_tokens: maxTokens, temperature,
      system: json ? `${system}\nReturn ONLY a JSON object, with no markdown fences and no commentary.` : system,
      messages: messages.map(m => ({ role: m.role, content: m.text })),
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new AiError(`The AI service answered with status ${response.status}.`);
  const data = await response.json();
  const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
  if (!text) throw new AiError('The AI service returned an empty answer.');
  return text;
}

export function parseJson(text) {
  const clean = String(text).replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  try { return JSON.parse(clean); } catch { throw new AiError('The AI service returned an answer that was not valid JSON.'); }
}
