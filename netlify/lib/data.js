import fs from 'node:fs';
import path from 'node:path';

function ancestors(start) {
  const roots = [];
  let current = start;
  while (current && current !== path.dirname(current) && roots.length < 8) {
    roots.push(current);
    current = path.dirname(current);
  }
  if (current) roots.push(current);
  return roots;
}

export function loadProcessedJson(filename) {
  const roots = [process.cwd(), process.env.PWD, process.env.INIT_CWD]
    .filter(Boolean)
    .flatMap(ancestors);
  const candidates = [...new Set(roots.map((root) => path.join(root, 'data', 'processed', filename)))];
  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (!found) throw new Error(`Processed data file not found: ${filename}`);
  return JSON.parse(fs.readFileSync(found, 'utf8'));
}
