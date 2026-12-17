import { getSummary, getTimeseries, getExtreme } from './metrics.js';

export const MODEL = 'openai/gpt-oss-20b';

const KNOWN = new Set(['get_summary', 'get_extreme', 'get_timeseries', 'cannot_answer']);

export function parseToolCall(toolCall) {
  const name = toolCall?.function?.name;
  if (!KNOWN.has(name)) return { operation: 'cannot_answer', args: {} };
  let args = {};
  try {
    args = JSON.parse(toolCall.function.arguments || '{}');
  } catch {
    return { operation: 'cannot_answer', args: {} };
  }
  if (name === 'get_extreme' && args.mode !== 'max' && args.mode !== 'min') {
    return { operation: 'cannot_answer', args: {} };
  }
  return { operation: name, args };
}

export function runMetric(data, operation, args, from, to) {
  if (operation === 'get_summary') {
    const summary = getSummary(data, from, to);
    return {
      indicators: summary.indicators.map(({ name, value, unit }) => ({ name, value, unit }))
    };
  }
  if (operation === 'get_extreme') {
    const point = getExtreme(data, from, to, args.mode);
    if (!point) return null;
    return { timestamp: point.timestamp, value: point.value, count: point.count, mode: args.mode };
  }
  if (operation === 'get_timeseries') return digestSeries(getTimeseries(data, from, to));
  return null;
}

export function digestSeries(points) {
  const valid = points.filter((point) => point.value !== null && point.value !== undefined);
  if (!valid.length) {
    return { points: 0, average: null, minimum: null, maximum: null, first: null, last: null };
  }
  const totalCount = valid.reduce((sum, point) => sum + point.count, 0);
  const weighted = valid.reduce((sum, point) => sum + point.value * point.count, 0);
  const minimum = valid.reduce((best, point) => (point.value < best.value ? point : best));
  const maximum = valid.reduce((best, point) => (point.value > best.value ? point : best));
  const pick = (point) => ({ timestamp: point.timestamp, value: point.value });
  return {
    points: valid.length,
    average: totalCount ? weighted / totalCount : null,
    minimum: pick(minimum),
    maximum: pick(maximum),
    first: pick(valid[0]),
    last: pick(valid.at(-1))
  };
}

function stores(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return 'sin dato';
  return `${new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 }).format(value)} tiendas`;
}

function bogota(value) {
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(value));
}

export function templateAnswer(operation, data, period) {
  const range = `Entre ${bogota(period.from)} y ${bogota(period.to)}, hora de Bogotá.`;
  if (operation === 'get_summary') {
    if (!data?.indicators?.length) return `No hay datos en el periodo seleccionado. ${range}`;
    const lines = data.indicators.map((item) => `${item.name}: ${stores(item.value)}.`).join(' ');
    return `${lines} ${range}`;
  }
  if (operation === 'get_extreme') {
    if (!data) return `No hay datos en el periodo seleccionado. ${range}`;
    const kind = data.mode === 'min' ? 'mínimo' : 'máximo';
    return `El ${kind} del periodo es ${stores(data.value)}, en el intervalo de ${bogota(data.timestamp)}. ${range}`;
  }
  if (operation === 'get_timeseries') {
    if (!data?.points) return `No hay datos en el periodo seleccionado. ${range}`;
    return `La serie tiene ${data.points} intervalos de 10 minutos. El promedio ponderado es ${stores(data.average)}. El mínimo fue ${stores(data.minimum?.value)} (${bogota(data.minimum?.timestamp)}) y el máximo ${stores(data.maximum?.value)} (${bogota(data.maximum?.timestamp)}). Empieza en ${stores(data.first?.value)} y cierra en ${stores(data.last?.value)}. ${range}`;
  }
  return 'No puedo responder esa pregunta con los datos disponibles.';
}

function isRateLimit(status, payload) {
  return status === 429 || status === 413 || payload?.error?.code === 'rate_limit_exceeded';
}

async function complete(apiKey, body) {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
  const payload = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, payload };
}

export function tools() {
  return [{
    type: 'function',
    function: {
      name: 'get_summary',
      description: 'Calcula los tres indicadores del periodo: último valor, promedio ponderado y máximo.',
      parameters: { type: 'object', properties: {}, additionalProperties: false }
    }
  }, {
    type: 'function',
    function: {
      name: 'get_extreme',
      description: 'Devuelve el intervalo con el promedio máximo o mínimo.',
      parameters: {
        type: 'object',
        properties: { mode: { type: 'string', enum: ['max', 'min'] } },
        required: ['mode'],
        additionalProperties: false
      }
    }
  }, {
    type: 'function',
    function: {
      name: 'get_timeseries',
      description: 'Resume la serie: promedio ponderado, mínimo, máximo, inicio y cierre. No devuelve cada punto.',
      parameters: { type: 'object', properties: {}, additionalProperties: false }
    }
  }, {
    type: 'function',
    function: {
      name: 'cannot_answer',
      description: 'La pregunta no puede responderse con tiendas visibles del periodo filtrado. Úsala para predicciones, causas, comparaciones entre dos periodos, tiendas concretas u online/offline.',
      parameters: { type: 'object', properties: {}, additionalProperties: false }
    }
  }];
}

export async function answerQuestion({ apiKey, message, from, to, data }) {
  const period = { from: from || data.metadata.from, to: to || data.metadata.to };
  const definitions = 'Métrica synthetic_monitoring_visible_stores: conteo de tiendas visibles, no estados online/offline. Cada intervalo dura 10 minutos y su valor es el promedio de las lecturas. El promedio del periodo está ponderado por la cantidad de lecturas. No calcules cifras. "Ayer" y "la semana pasada" se interpretan respecto al último dato del periodo filtrado.';

  const first = await complete(apiKey, {
    model: MODEL,
    messages: [
      { role: 'system', content: `Eres el selector de consultas. Usa exactamente una herramienta. ${definitions} Periodo filtrado: ${period.from} a ${period.to}.` },
      { role: 'user', content: message }
    ],
    tools: tools(),
    tool_choice: 'required',
    temperature: 0,
    reasoning_effort: 'low',
    max_tokens: 400
  });

  if (!first.ok) {
    const limited = isRateLimit(first.status, first.payload);
    const failure = new Error(limited ? 'La cuota del proveedor fue alcanzada. Intenta de nuevo en un momento.' : 'El servicio de IA no está disponible.');
    failure.code = limited ? 'RATE_LIMIT' : 'LLM_UNAVAILABLE';
    failure.statusCode = limited ? 429 : 503;
    throw failure;
  }

  const call = first.payload.choices?.[0]?.message?.tool_calls?.[0];
  const { operation, args } = parseToolCall(call);
  if (operation === 'cannot_answer') {
    return {
      answer: 'No puedo responder esa pregunta con los datos disponibles. Puedo informar el promedio, el máximo, el mínimo y cómo evolucionó la serie en el periodo filtrado.',
      operation,
      data: null,
      period
    };
  }

  const result = runMetric(data, operation, args, from, to);
  const fallback = templateAnswer(operation, result, period);
  const second = await complete(apiKey, {
    model: MODEL,
    messages: [
      { role: 'system', content: 'Redacta en español, en dos o tres frases, usando solo las cifras del resultado. No inventes números, causas ni pronósticos. Si no hay datos, dilo. Termina la frase.' },
      { role: 'user', content: `Pregunta: ${message}\nResultado calculado: ${JSON.stringify(result)}\nPeriodo: ${period.from} a ${period.to}` }
    ],
    temperature: 0,
    reasoning_effort: 'low',
    max_tokens: 700
  });

  return {
    answer: draftedAnswer(second, result) || fallback,
    operation,
    data: result,
    period
  };
}

function draftedAnswer(second, result) {
  if (!second.ok) return null;
  const choice = second.payload.choices?.[0];
  const text = choice?.message?.content;
  if (choice?.finish_reason !== 'stop' || typeof text !== 'string') return null;
  const trimmed = text.trim();
  if (!trimmed) return null;
  if (result && !/\d/.test(trimmed)) return null;
  return trimmed;
}
