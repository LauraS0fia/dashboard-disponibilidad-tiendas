import { getSummary, getTimeseries, getExtreme } from '../lib/metrics.js';
import { loadProcessedJson } from '../lib/data.js';
import { validateDateRange, validateMessage } from '../lib/validation.js';
import { json, error } from '../lib/http.js';

const tools = [{
  type: 'function',
  function: {
    name: 'get_summary',
    description: 'Calcula los tres indicadores del periodo.',
    parameters: { type: 'object', properties: {}, additionalProperties: false }
  }
}, {
  type: 'function',
  function: {
    name: 'get_extreme',
    description: 'Calcula el intervalo máximo o mínimo.',
    parameters: { type: 'object', properties: { mode: { type: 'string', enum: ['max', 'min'] } }, required: ['mode'], additionalProperties: false }
  }
}, {
  type: 'function',
  function: {
    name: 'get_timeseries',
    description: 'Obtiene la serie histórica agregada.',
    parameters: { type: 'object', properties: {}, additionalProperties: false }
  }
}, {
  type: 'function',
  function: {
    name: 'cannot_answer',
    description: 'Indica que la pregunta no puede responderse con los datos disponibles.',
    parameters: { type: 'object', properties: {}, additionalProperties: false }
  }
}];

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

  const data = loadProcessedJson('aggregates.json');
  const period = { from: from || data.metadata.from, to: to || data.metadata.to };
  const definitions = 'Métrica synthetic_monitoring_visible_stores. Los datos son conteos/valores observados de tiendas visibles, no estados online/offline. Los indicadores son promedios de intervalos de 10 minutos.';

  try {
    const first = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'authorization': `Bearer ${apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        messages: [
          { role: 'system', content: `Eres el selector de consultas. Usa una herramienta. ${definitions} Periodo disponible: ${period.from} a ${period.to}. No calcules cifras.` },
          { role: 'user', content: message }
        ],
        tools,
        tool_choice: 'required',
        temperature: 0
      })
    });
    if (!first.ok) return error(first.status === 429 ? 'RATE_LIMIT' : 'LLM_UNAVAILABLE', first.status === 429 ? 'La cuota del proveedor fue alcanzada.' : 'El servicio de IA no está disponible.', first.status === 429 ? 429 : 503);
    const firstJson = await first.json();
    const call = firstJson.choices?.[0]?.message?.tool_calls?.[0];
    let operation = 'cannot_answer';
    let args = {};
    if (call?.function?.name) {
      operation = call.function.name;
      try { args = JSON.parse(call.function.arguments || '{}'); } catch { args = {}; }
    }

    let result;
    if (operation === 'get_summary') result = getSummary(data, from, to);
    else if (operation === 'get_extreme') result = getExtreme(data, from, to, args.mode === 'min' ? 'min' : 'max');
    else if (operation === 'get_timeseries') result = getTimeseries(data, from, to).filter((_, i, all) => i % Math.max(1, Math.ceil(all.length / 500)) === 0);
    else result = null;

    if (!tools.some((tool) => tool.function.name === operation)) operation = 'cannot_answer';
    if (operation === 'cannot_answer') {
      return json(200, { answer: 'No puedo responder esa pregunta con los datos disponibles.', operation, data: null, period });
    }

    const second = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'authorization': `Bearer ${apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        messages: [
          { role: 'system', content: 'Redacta una respuesta breve en español usando únicamente el resultado calculado adjunto. No hagas cálculos ni agregues cifras. Si falta un dato, indícalo.' },
          { role: 'user', content: `Pregunta: ${message}\nResultado calculado: ${JSON.stringify(result)}\nPeriodo: ${JSON.stringify(period)}` }
        ],
        temperature: 0
      })
    });
    const answer = second.ok ? (await second.json()).choices?.[0]?.message?.content : null;
    return json(200, { answer: answer || 'No fue posible redactar la respuesta; consulta el resultado calculado.', operation, data: result, period });
  } catch {
    return error('LLM_UNAVAILABLE', 'El servicio de IA no está disponible.', 503);
  }
}
