import assert from 'node:assert/strict';
import test from 'node:test';
import { getExtreme, getSummary, getTimeseries } from '../netlify/lib/metrics.js';
import { digestSeries, parseToolCall, templateAnswer } from '../netlify/lib/chat.js';

const data = {
  metadata: { from: '2026-02-01T12:00:00.000Z', to: '2026-02-01T12:20:00.000Z' },
  intervals: [
    { interval: '2026-02-01T12:00:00.000Z', sum: 30, count: 2, min: 10, max: 20 },
    { interval: '2026-02-01T12:10:00.000Z', sum: 90, count: 3, min: 20, max: 40 },
    { interval: '2026-02-01T12:20:00.000Z', sum: 10, count: 1, min: 10, max: 10 }
  ]
};

test('el promedio ponderado coincide con la suma de lecturas', () => {
  const summary = getSummary(data, null, null);
  const average = summary.indicators.find((item) => item.name === 'Promedio del periodo');
  assert.equal(average.value, 130 / 6);
  const latest = summary.indicators.find((item) => item.name === 'Último valor observado');
  assert.equal(latest.value, 10);
  const peak = summary.indicators.find((item) => item.name === 'Máximo observado');
  assert.equal(peak.value, 30);
});

test('el filtro de fechas deja el mismo subconjunto en indicadores y serie', () => {
  const from = '2026-02-01T12:10:00.000Z';
  const to = '2026-02-01T12:10:00.000Z';
  const summary = getSummary(data, from, to);
  const series = getTimeseries(data, from, to);
  assert.equal(series.length, 1);
  assert.equal(series[0].value, 30);
  assert.equal(summary.indicators[1].value, 30);
});

test('el resumen de la serie usa el mismo promedio que los indicadores', () => {
  const series = getTimeseries(data, null, null);
  const digest = digestSeries(series);
  const average = getSummary(data, null, null).indicators[1].value;
  assert.equal(digest.average, average);
  assert.equal(digest.points, 3);
  assert.deepEqual(digest.maximum, { timestamp: '2026-02-01T12:10:00.000Z', value: 30 });
  assert.equal(getExtreme(data, null, null, 'min').value, 10);
});

test('una herramienta inválida no se ejecuta', () => {
  assert.equal(parseToolCall({ function: { name: 'get_secret', arguments: '{}' } }).operation, 'cannot_answer');
  assert.equal(parseToolCall({ function: { name: 'get_extreme', arguments: '{"mode":"avg"}' } }).operation, 'cannot_answer');
  assert.deepEqual(parseToolCall({ function: { name: 'get_extreme', arguments: '{"mode":"min"}' } }).args, { mode: 'min' });
});

test('la plantilla incluye las cifras calculadas', () => {
  const period = data.metadata;
  const text = templateAnswer('get_summary', {
    indicators: [{ name: 'Promedio del periodo', value: 21.666666, unit: 'tiendas' }]
  }, period);
  assert.match(text, /21,7 tiendas/);
  assert.match(text, /Bogotá/);
});
