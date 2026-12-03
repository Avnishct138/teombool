#!/usr/bin/env node
/**
 * Live verification of the multilingual routes.
 *
 * Fetches every page in every language from the deployed Worker and checks:
 *   - the response is a 200 HTML page
 *   - <html lang> matches the language (and dir="rtl" for Arabic)
 *   - the language switcher is rendered exactly once
 *   - the switcher lists every language once
 *   - no Devanagari is left over in the visible text
 *
 *   node scripts/verify-live.mjs [origin]
 */
const ORIGIN = process.argv[2] || 'https://teom.avnishchandrathapliyal.workers.dev';

const LANGS = [
  { code: 'hi', label: 'हिंदी' },
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'it', label: 'Italiano' },
  { code: 'pt', label: 'Português' },
  { code: 'ar', label: 'العربية' },
  { code: 'ja', label: '日本語' },
  { code: 'ko', label: '한국어' },
  { code: 'ru', label: 'Русский' },
  { code: 'zh', label: '中文' },
];

// Every page exists in Hindi under /hi/... and under the language prefix
// without it. /jit is the same path in every language.
const EXPECTED_ITEMS = Number(process.env.EXPECTED_ITEMS || LANGS.length);

const PAGES = [
  { name: 'home', hi: '/', suf: '' },
  { name: 'jit', hi: '/jit', suf: '/jit' },
  { name: 'agni', hi: '/hi/agni', suf: '/agni' },
  { name: 'agni-lab', hi: '/hi/agni/lab', suf: '/agni/lab' },
  { name: 'ncert', hi: '/hi/ncert', suf: '/ncert' },
  { name: 'earthday', hi: '/hi/%E0%A4%AA%E0%A5%83%E0%A4%A5%E0%A5%8D%E0%A4%B5%E0%A5%80-%E0%A4%A6%E0%A4%BF%E0%A4%B5%E0%A4%B8', suf: '/earthday' },
  { name: 'earthday-community', hi: '/hi/%E0%A4%AA%E0%A5%83%E0%A4%A5%E0%A5%8D%E0%A4%B5%E0%A5%80-%E0%A4%B8%E0%A4%AE%E0%A5%81%E0%A4%A6%E0%A4%BE%E0%A4%AF', suf: '/earthday-community' },
  { name: 'earthday-3d', hi: '/hi/earthday-3d', suf: '/earthday-3d' },
  { name: 'teombool', hi: '/hi/teombool', suf: '/teombool' },
];

const DEVA = /[\u0900-\u097F][\u0900-\u097F\u200C\u200D\s\u0964\u0965\u2013\u2014\u00B7\u2022]*/g;

/** Pages that are textbook content: the Devanagari there is the book text. */
const ALLOWED = new Set(['ukb-guide']);

function runs(text) {
  const out = [];
  let m;
  DEVA.lastIndex = 0;
  while ((m = DEVA.exec(text))) {
    const s = m[0].trim();
    if (s.length > 1) out.push(s);
  }
  return out;
}

function visibleText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    // URLs keep their Hindi path on purpose, and the switcher names every
    // language — neither is a leftover translation.
    .replace(/(href|src|action)="[^"]*"/g, '$1=""')
    .replace(/<div class="teom-lang"[\s\S]*?<\/details>\s*<\/div>/g, '');
}

const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

let failures = 0;
let checks = 0;
function check(ok, label, detail) {
  checks += 1;
  if (!ok) {
    failures += 1;
    console.log('  FAIL ' + label + (detail ? ' — ' + detail : ''));
  }
}

for (const lang of LANGS) {
  for (const page of PAGES) {
    const path = lang.code === 'hi' ? page.hi : '/' + lang.code + page.suf;
    const url = ORIGIN + path;
    let res;
    let html = '';
    try {
      res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept': 'text/html' } });
      html = await res.text();
    } catch (err) {
      check(false, url, 'fetch failed: ' + err.message);
      continue;
    }
    const tag = path;
    check(res.status === 200, tag + ' HTTP 200', 'got ' + res.status);
    const langMatch = html.match(/<html[^>]*\slang="([^"]+)"/i);
    const wantLang = lang.code === 'hi' ? 'hi' : lang.code;
    check(Boolean(langMatch) && langMatch[1] === wantLang, tag + ' html lang', langMatch ? langMatch[1] : 'missing');
    if (lang.code === 'ar') {
      check(/<html[^>]*\sdir="rtl"/i.test(html), tag + ' dir=rtl');
    }
    const btn = (html.match(/class="teom-lang-btn"/g) || []).length;
    check(btn === 1, tag + ' switcher once', 'got ' + btn);
    const items = (html.match(/class="teom-lang-item"/g) || []).length;
    check(items === EXPECTED_ITEMS, tag + ' switcher lists ' + EXPECTED_ITEMS + ' languages', 'got ' + items);
    const left = lang.code === 'hi' ? [] : runs(visibleText(html));
    check(left.length === 0, tag + ' no leftover Hindi', left.slice(0, 3).map((s) => JSON.stringify(s.slice(0, 60))).join(' '));
    console.log((res.status === 200 && left.length === 0 ? '  ok   ' : '  ..   ') + tag + ' (' + items + ' langs)');
  }
}

console.log('\n' + (checks - failures) + '/' + checks + ' checks passed');
process.exit(failures === 0 ? 0 : 1);
