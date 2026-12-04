/**
 * Translation engine.
 *
 * The translated pages are the Hindi pages with their visible strings swapped
 * for the equivalents in that language, so the versions can never drift apart
 * in structure. Each language has its own dictionary:
 *
 *   - English lives in ./en/dict*.mjs (bundled with the Worker)
 *   - every other language lives at public/i18n/<code>.json and is fetched
 *     once per Worker isolate, then cached in memory.
 *
 * A dictionary is a JSON array of [hindi, translation] pairs.
 */

import d1 from './en/dict1.mjs';
import d2 from './en/dict2.mjs';
import d3 from './en/dict3.mjs';
import d4 from './en/dict4.mjs';
import d5 from './en/dict5.mjs';
import d6 from './en/dict6.mjs';
import d7 from './en/dict7.mjs';
import d8 from './en/dict8.mjs';

const ENGLISH_PAIRS = [...d1, ...d2, ...d3, ...d4, ...d5, ...d6, ...d7, ...d8].filter(
  (pair) => pair && pair[0] && pair[1],
);

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Build a fast replacement engine for one dictionary. */
function buildEngine(pairs) {
  const entries = pairs.slice().sort((a, b) => b[0].length - a[0].length);
  const map = new Map(entries);
  const re = new RegExp(entries.map(([hi]) => escapeRe(hi)).join('|'), 'g');
  const fn = (text) => {
    if (typeof text !== 'string' || !text) return text;
    return text.replace(re, (match) => {
      const direct = map.get(match);
      if (direct !== undefined) return direct;
      const viaEscaped = map.get(escapeHtml(match));
      if (viaEscaped !== undefined) return escapeHtml(viaEscaped);
      return match;
    });
  };
  fn.size = entries.length;
  return fn;
}

const ENGINES = new Map();

/** The bundled English engine. */
function englishEngine() {
  if (!ENGINES.has('en')) ENGINES.set('en', buildEngine(ENGLISH_PAIRS));
  return ENGINES.get('en');
}

const loading = new Map();

/**
 * Get the translation engine for a language.
 * Dictionaries for other languages are static assets: fetch once, cache.
 */
export async function getEngine(code, env) {
  if (code === 'en') return englishEngine();
  if (ENGINES.has(code)) return ENGINES.get(code);
  if (!loading.has(code)) {
    loading.set(
      code,
      (async () => {
        if (!env || !env.ASSETS) return buildEngine([]);
        const res = await env.ASSETS.fetch(
          new Request('https://assets.local/i18n/' + code + '.json'),
        );
        if (!res.ok) return buildEngine([]);
        const data = await res.json();
        if (!Array.isArray(data)) return buildEngine([]);
        return buildEngine(data.filter((p) => Array.isArray(p) && p[0] && p[1]));
      })(),
    );
  }
  const engine = await loading.get(code);
  ENGINES.set(code, engine);
  return engine;
}

/**
 * Which languages actually have a dictionary.
 *
 * public/i18n/index.json lists the codes whose dictionary is present; the
 * switcher marks the others as "coming soon" instead of linking to a page
 * that would still be in Hindi.
 */
let availableSet = null;

export async function availableLanguages(env) {
  if (availableSet) return availableSet;
  const codes = new Set(['hi', 'en']);
  if (env && env.ASSETS) {
    try {
      const res = await env.ASSETS.fetch(new Request('https://assets.local/i18n/index.json'));
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list)) list.forEach((c) => codes.add(String(c)));
      }
    } catch {
      /* keep the built-in languages */
    }
  }
  availableSet = codes;
  return codes;
}

/**
 * Translate a full HTML document.
 *
 * URL attribute values are masked first: a path like /hi/पृथ्वी-दिवस contains
 * Hindi text, but it must stay a path and must not become /hi/Earth-दिवस.
 */
const URL_ATTRS = /(href|src|action|poster|formaction|data-url|data-href|data-src)="([^"]*)"/g;

export async function translateHtml(html, code, env) {
  if (typeof html !== 'string' || !html) return html;
  const engine = await getEngine(code, env);
  const saved = [];
  const masked = html.replace(URL_ATTRS, (match, name, value) => {
    // A relative path such as assets/curves.png would resolve against
    // /<code>/ and 404 on every translated page: make it site-absolute.
    const fixed = /^[A-Za-z0-9._-]+\/[^/]/.test(value) ? '/' + value : value;
    saved.push(fixed);
    return name + '="\u0000U' + (saved.length - 1) + '\u0000"';
  });
  const out = engine(masked).replace(/\u0000U(\d+)\u0000/g, (m, i) => saved[Number(i)]);
  return out;
}

/** Translate a plain string (used for the assistant client script). */
export async function translateText(text, code, env) {
  const engine = await getEngine(code, env);
  return engine(text);
}

/** How many pairs the bundled English dictionary has. */
export function dictionarySize() {
  return englishEngine().size;
}
