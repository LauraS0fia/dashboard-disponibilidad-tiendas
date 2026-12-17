import { getTimeseries } from '../lib/metrics.js';
import { loadProcessedJson } from '../lib/data.js';
import { validateDateRange } from '../lib/validation.js';
import { json, error } from '../lib/http.js';

export async function handler(event) {
  if (event.httpMethod && event.httpMethod !== 'GET') return error('METHOD_NOT_ALLOWED', 'Método no permitido.', 405);
  const params = event.queryStringParameters || {};
  const from = params.from || null;
  const to = params.to || null;
  const validation = validateDateRange(from, to);
  if (!validation.ok) return error('INVALID_PARAMS', validation.message);
  try {
    const aggregates = loadProcessedJson('aggregates.json');
    const points = getTimeseries(aggregates, from, to);
    return json(200, { points, metadata: aggregates.metadata });
  } catch {
    return error('INTERNAL_ERROR', 'No fue posible cargar los datos.', 500);
  }
}
