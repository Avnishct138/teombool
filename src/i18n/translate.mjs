/**
 * Translation engine.
 *
 * The English pages are the Hindi pages with their visible strings swapped for
 * the English equivalents, so the two versions can never drift apart in
 * structure. The dictionary lives in ./en/dict*.json (one file per source
 * area) and is applied in a single pass with one alternation regex.
 */

import d1 from './en/dict1.mjs';
import d2 from './en/dict2.mjs';
import d3 from './en/dict3.mjs';
import d4 from './en/dict4.mjs';
import d5 from './en/dict5.mjs';
import d6 from './en/dict6.mjs';
import d7 from './en/dict7.mjs';
import d8 from './en/dict8.mjs';

const RAW = [...d1, ...d2, ...d3, ...d4, ...d5, ...d6, ...d7, ...d8].filter((pair) => pair && pair[0] && pair[1]);

// Longest key first: the regex engine then prefers the most specific match.
const ENTRIES = RAW.slice().sort((a, b) => b[0].length - a[0].length);

const MAP = new Map(ENTRIES);

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const ALTERNATION = ENTRIES.map(([hi]) => escapeRe(hi)).join('|');

const RE = new RegExp(ALTERNATION, 'g');

/** Replace every known Hindi string (and its HTML-escaped twin) with English. */
export function translate(text) {
  if (typeof text !== 'string' || !text) return text;
  return text.replace(RE, (match) => {
    const direct = MAP.get(match);
    if (direct !== undefined) return direct;
    const escaped = escapeHtml(match);
    const viaEscaped = MAP.get(escaped);
    if (viaEscaped !== undefined) return escapeHtml(viaEscaped);
    return match;
  });
}

/**
 * Translate a full HTML document.
 *
 * URL attribute values are masked first: a path like /hi/पृथ्वी-दिवस contains
 * Hindi text, but it must stay a path and must not become /hi/Earth-दिवस.
 */
const URL_ATTRS = /(href|src|action|poster|formaction|data-url|data-href|data-src)="([^"]*)"/g;

export function translateHtml(html) {
  if (typeof html !== 'string' || !html) return html;
  const saved = [];
  const masked = html.replace(URL_ATTRS, (match, name, value) => {
    saved.push(value);
    return name + '="\u0000U' + (saved.length - 1) + '\u0000"';
  });
  const out = translate(masked).replace(/\u0000U(\d+)\u0000/g, (m, i) => saved[Number(i)]);
  return out;
}

/** How many dictionary entries exist (used by the tests). */
export function dictionarySize() {
  return ENTRIES.length;
}
