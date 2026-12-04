#!/usr/bin/env node
/**
 * Clean up the dictionaries:
 *   - straight apostrophe -> typographic apostrophe (a straight quote breaks
 *     the injected JavaScript)
 *   - in non-Devanagari languages: Devanagari digits -> Latin digits and the
 *     danda -> a full stop
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dir = resolve(root, 'public/i18n');
if (!existsSync(dir)) process.exit(0);

const NON_DEVA = new Set(['as', 'or', 'kn', 'ta', 'te', 'bn', 'ml', 'pa', 'ks', 'sd']);
const digits = '०१२३४५६७८९';

for (const file of readdirSync(dir).filter((f) => /^[a-z]{2,4}\.json$/.test(f))) {
  const p = resolve(dir, file);
  const pairs = JSON.parse(readFileSync(p, 'utf8'));
  let apos = 0;
  let script = 0;
  const code = file.replace(/\.json$/, '');
  const next = pairs.map(([hi, target]) => {
    let t = String(target);
    if (t.includes("'")) { apos += 1; t = t.replace(/'/g, '\u2019'); }
    if (NON_DEVA.has(code)) {
      if (/[\u0966-\u096f]/.test(t) || t.includes('\u0964')) {
        script += 1;
        t = t.replace(/[\u0966-\u096f]/g, (d) => String(digits.indexOf(d)))
             .replace(/\u0964/g, '.');
      }
    }
    return [hi, t];
  });
  if (apos || script) {
    writeFileSync(p, JSON.stringify(next, null, 1));
    console.log(file + ': ' + apos + ' apostrophes, ' + script + ' devanagari script fixes');
  }
}
