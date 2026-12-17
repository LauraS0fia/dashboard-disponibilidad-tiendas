import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'csv-parse/sync';

const rawDir = path.resolve('data/raw');
const outDir = path.resolve('data/processed');
fs.mkdirSync(outDir, { recursive: true });

function parseTimestamp(value) {
  const normalized = value.replace(/\s*\(.*\)\s*$/, '').trim();
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

const files = fs.readdirSync(rawDir).filter((name) => name.toLowerCase().endsWith('.csv')).sort();
let read = 0;
let loaded = 0;
let discarded = 0;
const seen = new Set();
const records = [];

for (const file of files) {
  let rows;
  try {
    rows = parse(fs.readFileSync(path.join(rawDir, file)), { relax_column_count: true, bom: true });
  } catch {
    discarded++;
    continue;
  }
  if (rows.length < 2) continue;
  const headers = rows[0];
  const row = rows[1];
  const name = row[0] ?? '';
  const metric = row[1] ?? '';
  for (let index = 4; index < headers.length; index++) {
    read++;
    const date = parseTimestamp(headers[index] ?? '');
    const valueText = (row[index] ?? '').trim();
    const value = Number(valueText);
    if (!date || valueText === '' || !Number.isFinite(value)) {
      discarded++;
      continue;
    }
    const timestamp = date.toISOString();
    const key = JSON.stringify([timestamp, name, metric, valueText]);
    if (seen.has(key)) {
      discarded++;
      continue;
    }
    seen.add(key);
    loaded++;
    records.push({
      timestamp,
      entity: name,
      metric,
      value
    });
  }
}

records.sort((a, b) => a.timestamp.localeCompare(b.timestamp));

const buckets = new Map();
for (const record of records) {
  const date = new Date(record.timestamp);
  date.setUTCMinutes(Math.floor(date.getUTCMinutes() / 10) * 10, 0, 0);
  const interval = date.toISOString();
  const bucket = buckets.get(interval) ?? { interval, sum: 0, count: 0, min: Infinity, max: -Infinity };
  bucket.sum += record.value;
  bucket.count++;
  bucket.min = Math.min(bucket.min, record.value);
  bucket.max = Math.max(bucket.max, record.value);
  buckets.set(interval, bucket);
}
const aggregates = [...buckets.values()]
  .sort((a, b) => a.interval.localeCompare(b.interval))
  .map((bucket) => ({ ...bucket, min: bucket.min, max: bucket.max }));

const from = records[0]?.timestamp ?? null;
const to = records.at(-1)?.timestamp ?? null;
const metadata = {
  sourceFiles: files.length,
  read,
  loaded,
  discarded,
  from,
  to,
  granularity: '10 minutes',
  timezone: 'America/Bogota',
  version: '1'
};

fs.writeFileSync(path.join(outDir, 'aggregates.json'), JSON.stringify({ metadata, intervals: aggregates }));
fs.writeFileSync(path.join(outDir, 'records.json'), JSON.stringify({ metadata, records }));
console.log(JSON.stringify(metadata));
