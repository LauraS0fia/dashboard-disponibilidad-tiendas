function weightedAverage(bucket) {
  return bucket.count ? bucket.sum / bucket.count : null;
}

export function inRange(timestamp, from, to) {
  if (from && timestamp < from) return false;
  if (to && timestamp > to) return false;
  return true;
}

export function getSummary(data, from, to) {
  const intervals = data.intervals.filter((item) => inRange(item.interval, from, to));
  if (!intervals.length) {
    return {
      indicators: [],
      definitions: [],
      metadata: data.metadata
    };
  }
  const points = intervals.map((item) => ({ ...item, average: weightedAverage(item) }));
  const totalCount = points.reduce((sum, item) => sum + item.count, 0);
  const weightedSum = points.reduce((sum, item) => sum + item.sum, 0);
  const latest = points.at(-1);
  const peak = points.reduce((a, b) => (a.average > b.average ? a : b));
  return {
    indicators: [
      { name: 'Último valor observado', value: latest.average, unit: 'tiendas', definition: 'Promedio de los registros observados en el último intervalo de 10 minutos.' },
      { name: 'Promedio del periodo', value: totalCount ? weightedSum / totalCount : null, unit: 'tiendas', definition: 'Promedio ponderado de los valores reportados en el periodo.' },
      { name: 'Máximo observado', value: peak.average, unit: 'tiendas', definition: 'Máximo promedio entre intervalos de 10 minutos.' }
    ],
    definitions: ['Los indicadores usan la métrica synthetic_monitoring_visible_stores. Los CSV no permiten inferir estados online/offline.'],
    metadata: data.metadata
  };
}

export function getTimeseries(data, from, to) {
  return data.intervals
    .filter((item) => inRange(item.interval, from, to))
    .map((item) => ({ timestamp: item.interval, value: weightedAverage(item), count: item.count }));
}

export function getRecords(data, from, to, page = 1, pageSize = 25) {
  const records = data.records.filter((record) => inRange(record.timestamp, from, to));
  const total = records.length;
  const start = (page - 1) * pageSize;
  return {
    rows: records.slice(start, start + pageSize),
    page,
    pageSize,
    total,
    totalPages: total === 0 ? 1 : Math.ceil(total / pageSize)
  };
}

export function getExtreme(data, from, to, mode = 'max') {
  const series = getTimeseries(data, from, to).filter((item) => item.value !== null);
  if (!series.length) return null;
  return series.reduce((a, b) => mode === 'min' ? (a.value <= b.value ? a : b) : (a.value >= b.value ? a : b));
}
