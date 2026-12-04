#!/usr/bin/env node
/**
 * Validate the language dictionaries in public/i18n/.
 *
 *   node scripts/validate-languages.mjs
 *
 * Checks every dictionary file:
 *   - one entry per source string, same order, keys byte-identical
 *   - no empty translation
 *   - no straight apostrophe (it breaks the injected JavaScript)
 *   - the translation is actually different from the Hindi original
 *   - non-Devanagari languages do not keep Hindi words
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const i18nDir = resolve(root, 'public/i18n');
const keys = JSON.parse(readFileSync(resolve(root, 'i18n-work/keys.json'), 'utf8'));

const DEVANAGARI = /[\u0900-\u097F]/;
const HINDI_WORDS = /(सर्वर|पेज|खोलें|आपके|हमारा|इस पेज|अनुवाद|विकल्प|भाषा|पुस्तक|विद्यार्थी|शिक्षा|अध्याय|उपलब्ध|ज़रूरी|चाहिए|किया|गया|सकता|सकते|हैं|है|का|की|के|में|से|पर|और|लिए)/;

const files = existsSync(i18nDir)
  ? readdirSync(i18nDir).filter((f) => /^[a-z]{2,4}\.json$/.test(f)).sort()
  : [];

if (!files.length) {
  console.log('no dictionaries found in public/i18n/');
  process.exit(0);
}

let failures = 0;
for (const file of files) {
  const code = file.replace(/\.json$/, '');
  const dict = JSON.parse(readFileSync(resolve(i18nDir, file), 'utf8'));
  const problems = [];

  if (dict.length !== keys.length) problems.push('count ' + dict.length + ' != ' + keys.length);
  dict.forEach((pair, i) => {
    if (!Array.isArray(pair) || pair.length !== 2) { problems.push('entry ' + i + ' is not a pair'); return; }
    if (pair[0] !== keys[i]) problems.push('key ' + i + ' does not match the source list');
    if (!pair[1] || !String(pair[1]).trim()) problems.push('entry ' + i + ' has no translation');
  });

  const straight = dict.filter((p) => typeof p[1] === 'string' && p[1].includes("'")).length;
  if (straight) problems.push(straight + ' translations contain a straight apostrophe');

  const same = dict.filter((p) => p[1] === p[0]).length;
  if (same > 12) problems.push(same + ' translations are identical to the Hindi original');

  // Shared vocabulary (pustak, bhasha, adhyay...) is normal in the
  // Devanagari languages, so the Hindi-word check only applies elsewhere.
  const DEVA_LANGS = ['doi', 'kok', 'ne', 'mr', 'mai', 'sat', 'sa', 'brx', 'mni'];
  if (!DEVA_LANGS.includes(code)) {
    const hindiLeft = dict.filter((p) => typeof p[1] === 'string' && HINDI_WORDS.test(p[1])).length;
    if (hindiLeft > 3) problems.push(hindiLeft + ' translations still contain Hindi words');
  }

  const scriptCheck = ['as', 'or', 'kn', 'ta', 'te', 'bn', 'ml', 'pa'].includes(code);
  if (scriptCheck) {
    const wrong = dict.filter((p) => typeof p[1] === 'string' && DEVANAGARI.test(p[1])).length;
    if (wrong > 5) problems.push(wrong + ' translations still contain Devanagari');
  }

  if (problems.length) {
    failures += 1;
    console.log('FAIL ' + code + ': ' + problems.slice(0, 4).join(' | '));
  } else {
    console.log('ok   ' + code + ' (' + dict.length + ' strings)');
  }
}

console.log(failures === 0 ? '\nAll dictionaries look good.' : '\n' + failures + ' dictionary file(s) need work.');
process.exit(failures === 0 ? 0 : 1);
