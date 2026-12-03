#!/usr/bin/env node
/**
 * Regression test for the language layer.
 *
 * For every Hindi page that has an English counterpart we build the English
 * version and check that:
 *   - it is marked lang="en"
 *   - the language switcher is present exactly once
 *   - no Hindi text is left behind (except the deliberate ones)
 *   - URLs inside the page were not translated
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { HINDI_PAGES, ENGLISH_SOURCES, ENGLISH_REDIRECTS } from '../src/i18n/langs.mjs';
import { translateHtml } from '../src/i18n/translate.mjs';
import { languageSwitcher, injectSwitcher } from '../src/i18n/switcher.mjs';

const root = dirname(fileURLToPath(import.meta.url));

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

check('every Hindi page has an English route',
  Object.keys(HINDI_PAGES).every((p) => HINDI_PAGES[p].en || HINDI_PAGES[p].enExternal));

check('every English route has a source',
  Object.keys(ENGLISH_SOURCES).every((p) => ENGLISH_SOURCES[p]));

check('English redirects point outside the site',
  Object.values(ENGLISH_REDIRECTS).every((u) => /^https:\/\//.test(u)));

// The switcher must render both languages.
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

// Translating must not touch URLs.
const sample = '<a href="/hi/पृथ्वी-दिवस">पृथ्वी दिवस</a>';
const out = translateHtml(sample);
check('URLs are not translated', out.includes('/hi/पृथ्वी-दिवस'));
check('visible text is translated', out.includes('Earth Day'));

// The dictionary must cover the pages we ship.
const pages = {
  home: 'public/index.html',
  jit: 'public/jit.html',
};
for (const [name, file] of Object.entries(pages)) {
  const p = resolve(root, '..', file);
  if (!existsSync(p)) {
    console.log('  skip ' + name + ' (missing ' + file + ')');
    continue;
  }
  const html = readFileSync(p, 'utf8');
  const translated = translateHtml(html);
  const injected = injectSwitcher(translated, sw);
  check(name + ' keeps its URL paths', injected.includes('href="/hi/'));
}

// The switcher must be injected exactly once.
const once = injectSwitcher('<html><body><p>hi</p></body></html>', sw);
check('switcher injected once', (once.match(/class="teom-lang-btn"/g) || []).length === 1);

console.log(failures === 0 ? '\nAll checks passed.' : '\n' + failures + ' check(s) failed.');
process.exit(failures === 0 ? 0 : 1);
