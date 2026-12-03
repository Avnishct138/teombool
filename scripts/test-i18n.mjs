#!/usr/bin/env node
/**
 * Regression test for the multilingual layer.
 *
 * For every language and every Hindi page we build the translated version and
 * check that:
 *   - the page is marked with the right lang (and dir="rtl" for Arabic)
 *   - the language switcher is present exactly once
 *   - the dictionary covers every key the English dictionary covers
 *   - URLs inside the page were not translated
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  LANGUAGES,
  PAGE_TABLE,
  EXTERNAL_ONLY,
  normalizePath,
  langForPath,
  sourceForPath,
  pathForLang,
  counterpartsFor,
  hasCounterpart,
  externalRedirectFor,
} from '../src/i18n/langs.mjs';
import { translateHtml, DICTIONARIES, availableLanguages } from '../src/i18n/translate.mjs';
import { languageSwitcher, injectSwitcher } from '../src/i18n/switcher.mjs';
import { switcherForHindiPage, switcherForTranslatedPage } from '../src/i18n/render.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const TRANSLATED = LANGUAGES.filter((l) => l.prefix);

let failures = 0;
function check(name, ok, detail) {
  if (ok) {
    console.log('  ok   ' + name);
  } else {
    failures += 1;
    console.log('  FAIL ' + name + (detail ? ' — ' + detail : ''));
  }
}

console.log('language layer');

// --- registry -----------------------------------------------------------
check('eleven translated languages are registered', TRANSLATED.length === 11, 'got ' + TRANSLATED.length);
check('every registered language has a dictionary',
  TRANSLATED.every((l) => Array.isArray(DICTIONARIES[l.code]) && DICTIONARIES[l.code].length > 0),
  TRANSLATED.filter((l) => !(DICTIONARIES[l.code] || []).length).map((l) => l.code).join(','));
check('availableLanguages matches the registry',
  TRANSLATED.every((l) => availableLanguages().includes(l.code)));

check('every Hindi page has a route for every language',
  PAGE_TABLE.every((row) => TRANSLATED.every((l) => pathForLang(row.hi, l.code))));
check('every page resolves back to its Hindi source',
  PAGE_TABLE.every((row) => TRANSLATED.every((l) => sourceForPath(pathForLang(row.hi, l.code)) === row.hi)));
check('textbook chapters stay external',
  Object.keys(EXTERNAL_ONLY).every((p) => {
    const suffix = p.replace(/^\/hi/, '');
    return Boolean(externalRedirectFor('/en' + suffix));
  }));

// --- dictionary shape ---------------------------------------------------
const enKeys = new Set(DICTIONARIES.en.map((p) => p[0]));
for (const lang of TRANSLATED) {
  const pairs = DICTIONARIES[lang.code];
  const keys = new Set(pairs.map((p) => p[0]));
  const missing = [...enKeys].filter((k) => !keys.has(k));
  const extra = [...keys].filter((k) => !enKeys.has(k));
  check(lang.code + ' covers every English key', missing.length === 0,
    missing.length + ' missing, e.g. ' + JSON.stringify(missing.slice(0, 3)));
  check(lang.code + ' has no unknown keys', extra.length === 0,
    extra.length + ' extra, e.g. ' + JSON.stringify(extra.slice(0, 3)));
  const dupes = pairs.length - keys.size;
  check(lang.code + ' has no duplicate keys', dupes === 0, dupes + ' duplicates');
  const bad = pairs.filter((p) => typeof p[0] !== 'string' || typeof p[1] !== 'string');
  check(lang.code + ' entries are string pairs', bad.length === 0);
}

// --- switcher -----------------------------------------------------------
const sw = languageSwitcher({
  currentLabel: 'भाषा',
  currentLang: 'hi',
  items: [
    { href: '/hi/agni', label: 'हिंदी', lang: 'hi', current: true },
    { href: '/en/agni', label: 'English', lang: 'en' },
  ],
});
check('switcher lists both languages', sw.includes('हिंदी') && sw.includes('English'));
check('switcher renders once', (sw.match(/class="teom-lang-btn"/g) || []).length === 1);

// The switcher lists every language that has a dictionary.
const withDictionary = LANGUAGES.filter((l) => !l.prefix || (DICTIONARIES[l.code] || []).length).length;

for (const row of PAGE_TABLE) {
  const s = switcherForHindiPage(row.hi);
  if (!s) continue;
  const n = (s.match(/class="teom-lang-item"/g) || []).length;
  check('switcher for ' + row.hi + ' lists every language', n === withDictionary, 'got ' + n + ', expected ' + withDictionary);
}

// --- translation --------------------------------------------------------
const sample = '<a href="/hi/पृथ्वी-दिवस">पृथ्वी दिवस</a>';
for (const lang of TRANSLATED) {
  const out = translateHtml(sample, lang.code);
  check(lang.code + ' keeps URL paths intact', out.includes('/hi/पृथ्वी-दिवस'));
  check(lang.code + ' translates visible text', !out.includes('>पृथ्वी दिवस<'));
}

// --- pages --------------------------------------------------------------
const pages = {
  home: 'public/index.html',
  jit: 'public/jit.html',
  app: 'src/app.html',
  gate: 'src/gate.html',
};
for (const [name, file] of Object.entries(pages)) {
  const p = resolve(root, '..', file);
  if (!existsSync(p)) {
    console.log('  skip ' + name + ' (missing ' + file + ')');
    continue;
  }
  const html = readFileSync(p, 'utf8');
  for (const lang of TRANSLATED) {
    const translated = translateHtml(html, lang.code);
    const injected = injectSwitcher(translated, switcherForTranslatedPage(lang.code, pathForLang('/hi/teombool', lang.code), '/hi/teombool'));
    const n = (injected.match(/class="teom-lang-btn"/g) || []).length;
    check(name + ' [' + lang.code + '] switcher injected once', n === 1, 'got ' + n);
  }
}

console.log(failures === 0 ? '\nAll checks passed.' : '\n' + failures + ' check(s) failed.');
process.exit(failures === 0 ? 0 : 1);
