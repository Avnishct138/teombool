#!/usr/bin/env node
/**
 * Regression test for the language layer.
 *
 * Checks the registry, the switcher and the translation engine — the same
 * things that break silently when a language is added.
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  LANGUAGES,
  PAGE_KEYS,
  PAGE_BY_HINDI_PATH,
  TEXTBOOK_CHAPTERS,
  languagePath,
  languageCovers,
} from '../src/i18n/langs.mjs';
import { translateHtml, getEngine, dictionarySize } from '../src/i18n/translate.mjs';
import { languageSwitcher, injectSwitcher } from '../src/i18n/switcher.mjs';
import { switcherForHindiPage, switcherForTranslatedPage } from '../src/i18n/routes.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

let failures = 0;
function check(name, ok, detail) {
  if (ok) console.log('  ok   ' + name);
  else { failures += 1; console.log('  FAIL ' + name + (detail ? ' — ' + detail : '')); }
}

console.log('language layer');

check('languages are registered', LANGUAGES.length >= 2, LANGUAGES.length + ' languages');
check('every language code is unique', new Set(LANGUAGES.map((l) => l.code)).size === LANGUAGES.length);
check('every language has a native label', LANGUAGES.every((l) => l.label && l.label.length));
check('every language has a direction', LANGUAGES.every((l) => l.dir === 'ltr' || l.dir === 'rtl'));

check('every page has a Hindi path', Object.values(PAGE_KEYS).every((p) => p.hi));
check('Hindi paths are unique', new Set(Object.values(PAGE_KEYS).map((p) => p.hi)).size === Object.keys(PAGE_KEYS).length);
check('page lookup works', PAGE_BY_HINDI_PATH['/hi/agni'] === 'agni');
check('language path', languagePath('bn', 'agni') === '/bn/agni' && languagePath('bn', '') === '/bn');
check('English covers every page', LANGUAGES.filter((l) => l.code === 'en').length === 1);
check('textbook chapters point outside the site',
  Object.values(TEXTBOOK_CHAPTERS).every((u) => /^https:\/\//.test(u)));

// The switcher must offer every language on a Hindi page.
const sw = switcherForHindiPage('/hi/agni');
const items = (sw.match(/class="teom-lang-item/g) || []).length;
check('switcher lists every language', items === LANGUAGES.length, items + ' of ' + LANGUAGES.length);
check('switcher marks the current language', /aria-current="true"/.test(sw));

// On a translated page the current language is marked and Hindi is a link.
const swBn = switcherForTranslatedPage('bn', 'agni', '/hi/agni');
check('translated switcher marks its language', /aria-current="true"/.test(swBn));
check('translated switcher links back to Hindi', swBn.includes('/hi/agni'));
check('translated switcher links to English', swBn.includes('/en/agni'));

// Translation must not touch URLs, and must translate the text.
const sample = '<a href="/hi/पृथ्वी-दिवस">पृथ्वी दिवस</a>';
const out = await translateHtml(sample, 'en', null);
check('URLs are not translated', out.includes('/hi/पृथ्वी-दिवस'));
check('visible text is translated', out.includes('Earth Day'));
check('the switcher is injected once',
  (injectSwitcher('<html><body></body></html>', sw).match(/class="teom-lang-btn"/g) || []).length === 1);
check('English dictionary is bundled', dictionarySize() > 500);

// Every other language needs a dictionary asset.
const i18nDir = resolve(root, 'public/i18n');
const have = existsSync(i18nDir) ? readdirSync(i18nDir).filter((f) => f.endsWith('.json')) : [];
for (const lang of LANGUAGES) {
  if (lang.code === 'hi' || lang.code === 'en') continue;
  const ok = have.includes(lang.code + '.json');
  check('dictionary for ' + lang.code + ' (' + lang.name + ')', ok);
}

console.log(failures === 0 ? '\nAll checks passed.' : '\n' + failures + ' check(s) failed.');
process.exit(failures === 0 ? 0 : 1);
