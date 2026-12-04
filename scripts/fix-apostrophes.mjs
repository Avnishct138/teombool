#!/usr/bin/env node
/**
 * Replace straight apostrophes in the dictionaries with the typographic one.
 * A straight quote inside a translated string breaks the injected JavaScript.
 *
 *   node scripts/fix-apostrophes.mjs
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dir = resolve(root, 'public/i18n');
if (!existsSync(dir)) process.exit(0);

for (const file of readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'index.json')) {
  const p = resolve(dir, file);
  const pairs = JSON.parse(readFileSync(p, 'utf8'));
  let fixed = 0;
  const next = pairs.map(([hi, target]) => {
    if (typeof target === 'string' && target.includes("'")) {
      fixed += 1;
      return [hi, target.replace(/'/g, '\u2019')];
    }
    return [hi, target];
  });
  if (fixed) {
    writeFileSync(p, JSON.stringify(next, null, 1));
    console.log(file + ': fixed ' + fixed + ' values');
  }
}
