#!/usr/bin/env node
/**
 * Rendered verification of the live site.
 *
 * Opens the site in headless Chromium at a phone viewport, counts what the
 * reader actually sees (language switcher, nav links, the title) and reports
 * console errors. Run with:
 *
 *   NODE_PATH=/usr/local/lib/node_modules node scripts/verify-render.mjs [code ...]
 */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ORIGIN = process.env.TEOM_ORIGIN || 'https://teom.avnishchandrathapliyal.workers.dev';
const CODES = process.argv.slice(2).length ? process.argv.slice(2) : ['hi', 'en', 'es', 'fr', 'de', 'it', 'pt', 'ar', 'ja', 'ko', 'ru', 'zh'];
const PAGES = [
  { name: 'home', hi: '/', suf: '' },
  { name: 'teombool', hi: '/hi/teombool', suf: '/teombool' },
  { name: 'agni', hi: '/hi/agni', suf: '/agni' },
  { name: 'jit', hi: '/jit', suf: '/jit' },
];

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
});

let failures = 0;
for (const code of CODES) {
  const prefix = code === 'hi' ? '' : '/' + code;
  for (const page of PAGES) {
    const path = code === 'hi' ? page.hi : prefix + page.suf;
    const url = ORIGIN + path;
    const tab = await context.newPage();
    const errors = [];
    tab.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 120)); });
    tab.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 120)));
    try {
      const res = await tab.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      const info = await tab.evaluate(() => ({
        lang: document.documentElement.lang,
        dir: document.documentElement.getAttribute('dir'),
        switchers: document.querySelectorAll('.teom-lang-btn').length,
        items: document.querySelectorAll('.teom-lang-item').length,
        title: (document.title || '').slice(0, 70),
        h1: (document.querySelector('h1') || {}).textContent?.trim().slice(0, 70) || '',
        devanagari: /[\u0900-\u097F]/.test(document.body.innerText),
      }));
      const wantLang = code === 'hi' ? 'hi' : code;
      const ok = res && res.status() === 200 && info.lang === wantLang && info.switchers === 1 && (code === 'hi' || !info.devanagari);
      if (!ok) failures += 1;
      console.log((ok ? '  ok   ' : '  FAIL ') + path +
        ' [' + (res ? res.status() : '?') + ' lang=' + info.lang + ' dir=' + info.dir +
        ' switcher=' + info.switchers + ' items=' + info.items +
        (info.devanagari ? ' DEVANAGARI-LEFT' : '') + ']' +
        ' title=' + JSON.stringify(info.title) +
        (errors.length ? ' errors=' + JSON.stringify(errors.slice(0, 2)) : ''));
      if (code === 'es' && page.name === 'home') {
        await tab.screenshot({ path: '/tmp/shot-es-home.png', fullPage: false });
      }
    } catch (err) {
      failures += 1;
      console.log('  FAIL ' + code + ' ' + page.name + ' — ' + err.message.slice(0, 120));
    }
    await tab.close();
  }
}
await browser.close();
console.log(failures === 0 ? '\nAll rendered checks passed.' : '\n' + failures + ' rendered check(s) failed.');
process.exit(failures === 0 ? 0 : 1);
