#!/usr/bin/env node
/**
 * Convert a TAB separated translation file into the JSON dictionary the
 * Worker reads:  <hindi original>\t<translation>   (one pair per line)
 *
 *   node scripts/lines-to-json.mjs <code>
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const code = process.argv[2];
if (!code) {
  console.error('usage: node scripts/lines-to-json.mjs <code>');
  process.exit(1);
}

const txtPath = resolve(root, 'public/i18n', code + '.txt');
if (!existsSync(txtPath)) {
  console.error('missing ' + txtPath);
  process.exit(1);
}

const keys = JSON.parse(readFileSync(resolve(root, 'i18n-work/keys.json'), 'utf8'));
const lines = readFileSync(txtPath, 'utf8').split('\n');

const pairs = [];
let index = 0;
for (const raw of lines) {
  if (!raw.trim()) continue;
  const tab = raw.indexOf('\t');
  if (tab === -1) continue;
  const hi = raw.slice(0, tab);
  const target = raw.slice(tab + 1);
  pairs.push([hi, target]);
  index += 1;
}

if (pairs.length !== keys.length) {
  console.error('expected ' + keys.length + ' pairs, got ' + pairs.length);
  process.exit(1);
}

const mismatch = pairs.findIndex((p, i) => p[0] !== keys[i]);
if (mismatch !== -1) {
  console.error('key ' + mismatch + ' does not match the source list');
  console.error('  expected: ' + JSON.stringify(keys[mismatch]));
  console.error('  got     : ' + JSON.stringify(pairs[mismatch][0]));
  process.exit(1);
}

writeFileSync(resolve(root, 'public/i18n', code + '.json'), JSON.stringify(pairs, null, 1));
console.log('wrote public/i18n/' + code + '.json (' + pairs.length + ' pairs)');
