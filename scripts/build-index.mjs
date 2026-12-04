#!/usr/bin/env node
/**
 * Write public/i18n/index.json — the list of languages whose dictionary is
 * present. The Worker reads it once and marks the other languages as
 * "coming soon" in the switcher.
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dir = resolve(root, 'public/i18n');
const keys = JSON.parse(readFileSync(resolve(root, 'i18n-work/keys.json'), 'utf8'));

const codes = [];
for (const file of readdirSync(dir).filter((f) => /^[a-z]{2,4}\.json$/.test(f))) {
  const code = file.replace(/\.json$/, '');
  const pairs = JSON.parse(readFileSync(resolve(dir, file), 'utf8'));
  const complete = pairs.length === keys.length && pairs.every((p, i) => p[0] === keys[i] && p[1] && String(p[1]).trim());
  if (complete) codes.push(code);
  else console.log('skipped ' + code + ' (incomplete)');
}

codes.sort();
writeFileSync(resolve(dir, 'index.json'), JSON.stringify(codes));
console.log('index.json: ' + codes.length + ' languages -> ' + codes.join(', '));
