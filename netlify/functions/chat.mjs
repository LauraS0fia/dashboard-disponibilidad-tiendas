import { loadProcessedJson } from '../lib/data.js';
import { validateDateRange, validateMessage } from '../lib/validation.js';
import { json, error } from '../lib/http.js';
import { answerQuestion } from '../lib/chat.js';

export async function handler(event) {
  if (event.httpMethod !== 'POST') return error('METHOD_NOT_ALLOWED', 'Método no permitido.', 405);
  let body;
  try { body = JSON.parse(event.body || '{}'); } catch { return error('INVALID_PARAMS', 'Cuerpo JSON inválido.'); }
  const { message, from = null, to = null } = body;
  if (!validateMessage(message)) return error('INVALID_PARAMS', 'El mensaje debe tener entre 1 y 500 caracteres.');
  const validation = validateDateRange(from, to);
  if (!validation.ok) return error('INVALID_PARAMS', validation.message);
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return error('LLM_NOT_CONFIGURED', 'El chatbot no está configurado en el servidor.', 503);

  try {
    const data = loadProcessedJson('aggregates.json');
    return json(200, await answerQuestion({ apiKey, message, from, to, data }));
  } catch (cause) {
    if (cause?.statusCode) return error(cause.code, cause.message, cause.statusCode);
    return error('LLM_UNAVAILABLE', 'El servicio de IA no está disponible.', 503);
  }
}
