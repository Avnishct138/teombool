#!/usr/bin/env node
/**
 * List the entries of a dictionary that still need work.
 *
 *   node scripts/make-todo.mjs <code>
 *
 * Writes public/i18n/<code>.todo.json = [[index, hindi], ...] and prints the
 * count. "Needs work" = the translation is missing, identical to the Hindi
 * original, still full of Devanagari (for non-Devanagari languages) or still
 * contains a common Hindi word.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const code = process.argv[2];
if (!code) { console.error('usage: node scripts/make-todo.mjs <code>'); process.exit(1); }

const pairs = JSON.parse(readFileSync(resolve(root, 'public/i18n', code + '.json'), 'utf8'));
const DEV = /[\u0900-\u097F]/;
// Distinctive Hindi words — shared particles (hai, ka, ki, ke...) are normal in
// every Devanagari language and must not be counted.
const HINDI_WORDS = /(सर्वर|पेज|खोलें|आपके|हमारा|अनुवाद|विकल्प|भाषा|पुस्तक|विद्यार्थी|शिक्षा|अध्याय|उपलब्ध|ज़रूरी|चाहिए|अभी|मुख्य|गया हुआ)/;
const NON_DEVA = ['as', 'or', 'kn', 'ta', 'te', 'bn', 'ml', 'pa', 'ks', 'sd'].includes(code);

const todo = [];
pairs.forEach(([hi, target], i) => {
  const t = typeof target === 'string' ? target : '';
  const bad =
    !t.trim() ||
    t === hi ||
    (NON_DEVA && DEV.test(t)) ||
    HINDI_WORDS.test(t);
  if (bad) todo.push([i, hi]);
});

writeFileSync(resolve(root, 'public/i18n', code + '.todo.json'), JSON.stringify(todo, null, 1));
console.log(code + ': ' + todo.length + ' entries still need work (' + pairs.length + ' total)');
