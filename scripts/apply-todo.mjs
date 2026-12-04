#!/usr/bin/env node
/**
 * Merge a repair file into a dictionary.
 *
 *   node scripts/apply-todo.mjs <code>
 *
 * Reads public/i18n/<code>.fix.json = [[index, translation], ...] and writes the
 * updated dictionary back to public/i18n/<code>.json.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const code = process.argv[2];
if (!code) { console.error('usage: node scripts/apply-todo.mjs <code>'); process.exit(1); }

const dictPath = resolve(root, 'public/i18n', code + '.json');
const fixPath = resolve(root, 'public/i18n', code + '.fix.json');
if (!existsSync(fixPath)) { console.error('missing ' + fixPath); process.exit(1); }

const pairs = JSON.parse(readFileSync(dictPath, 'utf8'));
const fixes = JSON.parse(readFileSync(fixPath, 'utf8'));
let applied = 0;
for (const [index, value] of fixes) {
  if (typeof value !== 'string' || !value.trim()) continue;
  if (index < 0 || index >= pairs.length) continue;
  pairs[index] = [pairs[index][0], value];
  applied += 1;
}
writeFileSync(dictPath, JSON.stringify(pairs, null, 1));
console.log(code + ': applied ' + applied + ' of ' + fixes.length + ' fixes');
