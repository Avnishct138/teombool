#!/usr/bin/env node
/**
 * Merge the translation parts of one language into its dictionary.
 *
 *   node scripts/merge-parts.mjs <code>
 *
 * Every part file public/i18n/<code>.part<N>.json is a JSON array of
 * [index, translation] pairs, where index is the position in the master list
 * (i18n-work/keys.json). The merged dictionary is written to
 * public/i18n/<code>.json.
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const code = process.argv[2];
if (!code) { console.error('usage: node scripts/merge-parts.mjs <code>'); process.exit(1); }

const dir = resolve(root, 'public/i18n');
const keys = JSON.parse(readFileSync(resolve(root, 'i18n-work/keys.json'), 'utf8'));
const num = (f) => parseInt(f.replace(/[^0-9]/g, ''), 10) || 0;

const parts = readdirSync(dir)
  .filter((f) => f.startsWith(code + '.part') && f.endsWith('.json'))
  .sort((a, b) => num(a) - num(b));

if (!parts.length) { console.error('no part files for ' + code); process.exit(1); }

const merged = new Map();
for (const part of parts) {
  const data = JSON.parse(readFileSync(resolve(dir, part), 'utf8'));
  if (!Array.isArray(data)) { console.error(part + ' is not an array'); process.exit(1); }
  for (const entry of data) {
    if (!Array.isArray(entry) || entry.length !== 2) { console.error(part + ' has a bad entry'); process.exit(1); }
    merged.set(Number(entry[0]), String(entry[1]));
  }
}

const missing = [];
const pairs = keys.map((hi, i) => {
  if (!merged.has(i)) { missing.push(i); return [hi, '']; }
  return [hi, merged.get(i)];
});

writeFileSync(resolve(dir, code + '.json'), JSON.stringify(pairs, null, 1));
console.log(code + ': merged ' + parts.length + ' part files -> ' + pairs.length + ' entries, ' + missing.length + ' missing');
if (missing.length) console.log('  missing indexes: ' + missing.slice(0, 20).join(', '));
