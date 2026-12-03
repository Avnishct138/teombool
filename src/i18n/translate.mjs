/**
 * The language-aware front end of the translation engine.
 *
 * One dictionary per language lives in ./<code>/dict.mjs; this module loads
 * them all and exposes translate(text, code) / translateHtml(html, code).
 */

import en from './en/index.mjs';
import es from './es/index.mjs';
import fr from './fr/index.mjs';
import de from './de/index.mjs';
import it from './it/index.mjs';
import pt from './pt/index.mjs';
import ar from './ar/index.mjs';
import ja from './ja/index.mjs';
import ko from './ko/index.mjs';
import ru from './ru/index.mjs';
import zh from './zh/index.mjs';

import { compile, translateWith, translateHtmlWith } from './engine.mjs';

const RAW_DICTIONARIES = { en, es, fr, de, it, pt, ar, ja, ko, ru, zh };

/**
 * Deduplicate a dictionary. The same source string can appear in more than
 * one dictionary file; the later file is the newer one and wins.
 */
function dedupe(pairs) {
  const map = new Map();
  for (const [k, v] of pairs) map.set(k, v);
  return [...map.entries()];
}

export const DICTIONARIES = Object.fromEntries(
  Object.entries(RAW_DICTIONARIES).map(([code, pairs]) => [code, dedupe(pairs)])
);

const compiled = new Map();

/** Build (and cache) the matcher for one language. */
function compiler(code) {
  if (compiled.has(code)) return compiled.get(code);
  const out = compile(DICTIONARIES[code] || []);
  compiled.set(code, out);
  return out;
}

/** Replace every known Hindi string with its equivalent in `code`. */
export function translate(text, code = 'en') {
  return translateWith(compiler(code), text);
}

/** Translate a full HTML document into `code`. */
export function translateHtml(html, code = 'en') {
  return translateHtmlWith(compiler(code), html);
}

/** How many dictionary entries a language has (used by the tests). */
export function dictionarySize(code = 'en') {
  return compiler(code).size;
}

/** Every language that currently ships a dictionary. */
export function availableLanguages() {
  return Object.keys(DICTIONARIES);
}
