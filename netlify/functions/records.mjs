import { getRecords } from '../lib/metrics.js';
import { loadProcessedJson } from '../lib/data.js';
import { validateDateRange } from '../lib/validation.js';
import { json, error } from '../lib/http.js';

export async function handler(event) {
  if (event.httpMethod && event.httpMethod !== 'GET') return error('METHOD_NOT_ALLOWED', 'Método no permitido.', 405);
  const params = event.queryStringParameters || {};
  const from = params.from || null;
  const to = params.to || null;
  const page = Number(params.page || 1);
  const pageSize = Number(params.pageSize || 25);
  const validation = validateDateRange(from, to);
  if (!validation.ok) return error('INVALID_PARAMS', validation.message);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    return error('INVALID_PARAMS', 'Página o tamaño de página inválido.');
  }
  try {
    return json(200, getRecords(loadProcessedJson('records.json'), from, to, page, pageSize));
  } catch {
    return error('INTERNAL_ERROR', 'No fue posible cargar los datos.', 500);
  }
}
